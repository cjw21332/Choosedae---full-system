from flask import Blueprint, jsonify, request, current_app, send_from_directory
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime
from bson import ObjectId
import os
from werkzeug.utils import secure_filename

from models.product_model import serialize_product

product_bp = Blueprint('products', __name__)

ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif'}
MAX_FILE_SIZE = 2 * 1024 * 1024  # 2MB

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@product_bp.route("/api/products/featured", methods=["GET"])
def get_featured_products():
    """Get featured products for the home page."""
    try:
        db = current_app.config['MONGO_DB']
        featured_products = list(db.products.find({"featured": True}))
        return jsonify([serialize_product(p) for p in featured_products]), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@product_bp.route("/api/products", methods=["GET"])
def get_products():
    """Get products with optional filtering."""
    try:
        db = current_app.config['MONGO_DB']
        query = {}
        
        # Category filter
        category = request.args.get('category')
        if category and category != 'all':
            query['category'] = category
            
        # Search filter
        search = request.args.get('search')
        if search:
            query['$or'] = [
                {'name': {'$regex': search, '$options': 'i'}},
                {'description': {'$regex': search, '$options': 'i'}}
            ]
            
        # Price range filter
        min_price = request.args.get('minPrice', type=float)
        max_price = request.args.get('maxPrice', type=float)
        if min_price is not None or max_price is not None:
            query['price'] = {}
            if min_price is not None:
                query['price']['$gte'] = min_price
            if max_price is not None:
                query['price']['$lte'] = max_price

        products = list(db.products.find(query))
        return jsonify([serialize_product(p) for p in products]), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@product_bp.route("/api/products", methods=["POST"])
@jwt_required()
def create_product():
    """Create a new product."""
    try:
        user_id = get_jwt_identity()
        db = current_app.config['MONGO_DB']
        
        # Check if user is admin
        user = db.users.find_one({"_id": ObjectId(user_id)})
        if not user or user.get('role') != 'admin':
            return jsonify({"error": "Unauthorized"}), 403

        # Handle image upload
        if 'image' not in request.files:
            return jsonify({"error": "No image file provided"}), 400
            
        image = request.files['image']
        if not image or not allowed_file(image.filename):
            return jsonify({"error": "Invalid file format. Allowed formats: png, jpg, jpeg, gif"}), 400
            
        # Check file size
        image.seek(0, os.SEEK_END)
        size = image.tell()
        if size > MAX_FILE_SIZE:
            return jsonify({"error": "File size exceeds 2MB limit"}), 400
        image.seek(0)
        
        # Save image
        filename = secure_filename(image.filename)
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        unique_filename = f"{timestamp}_{filename}"
        image_path = os.path.join('uploads/products', unique_filename)
        full_path = os.path.join(current_app.static_folder, 'products', unique_filename)
        image.save(full_path)

        # Create product document
        product = {
            "name": request.form.get('name'),
            "description": request.form.get('description', ''),
            "price": float(request.form.get('price')),
            "image": f"/uploads/products/{unique_filename}",
            "category": request.form.get('category'),
            "featured": request.form.get('featured', 'false').lower() == 'true',
            "stock": int(request.form.get('stock', 0)),
            "createdAt": datetime.utcnow(),
            "updatedAt": datetime.utcnow()
        }
        
        result = db.products.insert_one(product)
        product['_id'] = result.inserted_id
        
        return jsonify(serialize_product(product)), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@product_bp.route("/api/products/<product_id>", methods=["PUT"])
@jwt_required()
def update_product(product_id):
    """Update a product."""
    try:
        user_id = get_jwt_identity()
        db = current_app.config['MONGO_DB']
        
        # Check if user is admin
        user = db.users.find_one({"_id": ObjectId(user_id)})
        if not user or user.get('role') != 'admin':
            return jsonify({"error": "Unauthorized"}), 403

        update_data = {
            "name": request.form.get('name'),
            "description": request.form.get('description'),
            "price": float(request.form['price']) if 'price' in request.form else None,
            "category": request.form.get('category'),
            "featured": request.form.get('featured', 'false').lower() == 'true',
            "stock": int(request.form['stock']) if 'stock' in request.form else None,
            "updatedAt": datetime.utcnow()
        }

        # Handle image update if provided
        if 'image' in request.files:
            image = request.files['image']
            if image and allowed_file(image.filename):
                # Check file size
                image.seek(0, os.SEEK_END)
                size = image.tell()
                if size > MAX_FILE_SIZE:
                    return jsonify({"error": "File size exceeds 2MB limit"}), 400
                image.seek(0)
                
                # Save new image
                filename = secure_filename(image.filename)
                timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
                unique_filename = f"{timestamp}_{filename}"
                image_path = os.path.join('uploads/products', unique_filename)
                full_path = os.path.join(current_app.static_folder, 'products', unique_filename)
                image.save(full_path)
                
                # Update image path
                update_data["image"] = f"/uploads/products/{unique_filename}"
                
                # Delete old image if exists
                old_product = db.products.find_one({"_id": ObjectId(product_id)})
                if old_product and old_product.get('image'):
                    old_path = os.path.join(current_app.static_folder, old_product['image'].lstrip('/uploads/'))
                    if os.path.exists(old_path):
                        os.remove(old_path)
        
        # Remove None values
        update_data = {k: v for k, v in update_data.items() if v is not None}

        result = db.products.update_one(
            {"_id": ObjectId(product_id)},
            {"$set": update_data}
        )
        
        if result.modified_count == 0:
            return jsonify({"error": "Product not found"}), 404
            
        updated_product = db.products.find_one({"_id": ObjectId(product_id)})
        return jsonify(serialize_product(updated_product)), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@product_bp.route("/api/products/<product_id>", methods=["DELETE"])
@jwt_required()
def delete_product(product_id):
    """Delete a product."""
    try:
        user_id = get_jwt_identity()
        db = current_app.config['MONGO_DB']
        
        # Check if user is admin
        user = db.users.find_one({"_id": ObjectId(user_id)})
        if not user or user.get('role') != 'admin':
            return jsonify({"error": "Unauthorized"}), 403

        # Get product to delete its image
        product = db.products.find_one({"_id": ObjectId(product_id)})
        if product and product.get('image'):
            image_path = os.path.join(current_app.static_folder, product['image'].lstrip('/uploads/'))
            if os.path.exists(image_path):
                os.remove(image_path)

        result = db.products.delete_one({"_id": ObjectId(product_id)})
        if result.deleted_count == 0:
            return jsonify({"error": "Product not found"}), 404
            
        return jsonify({"message": "Product deleted successfully"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# Serve static files
@product_bp.route('/api/uploads/<path:filename>')
def serve_static(filename):
    return send_from_directory(current_app.static_folder, filename)