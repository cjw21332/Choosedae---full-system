from flask import Blueprint, jsonify, request, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime
from bson import ObjectId
import os
from werkzeug.utils import secure_filename

import re

from models.product_model import serialize_product
from seed import SEEDED_IMAGES

product_bp = Blueprint('products', __name__)

ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif'}
MAX_FILE_SIZE = 2 * 1024 * 1024  # 2MB

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


def image_disk_path(image_url):
    # image_url looks like /uploads/products/x.png; static_folder is the uploads dir.
    if not image_url or not image_url.startswith('/uploads/'):
        return None
    return os.path.join(current_app.static_folder, image_url[len('/uploads/'):])


def parse_product_form(form, partial=False):
    """Validate the multipart product form. Returns (data, error)."""
    data = {}
    name = (form.get('name') or '').strip()
    category = (form.get('category') or '').strip()
    if name:
        data['name'] = name
    elif not partial:
        return None, "Name is required"
    if category:
        data['category'] = category
    elif not partial:
        return None, "Category is required"
    if 'description' in form or not partial:
        data['description'] = (form.get('description') or '').strip()
    try:
        if 'price' in form or not partial:
            data['price'] = round(float(form.get('price', '')), 2)
            if data['price'] <= 0:
                return None, "Price must be greater than 0"
        if 'stock' in form or not partial:
            data['stock'] = int(float(form.get('stock', 0) or 0))
            if data['stock'] < 0:
                return None, "Stock cannot be negative"
    except ValueError:
        return None, "Price and stock must be numbers"
    if 'featured' in form or not partial:
        data['featured'] = (form.get('featured') or 'false').lower() == 'true'
    return data, None

@product_bp.route("/api/products/featured", methods=["GET"])
def get_featured_products():
    """Get featured products for the home page."""
    try:
        db = current_app.config['MONGO_DB']
        featured_products = list(db.products.find({"featured": True, "custom": {"$ne": True}}))
        return jsonify([serialize_product(p) for p in featured_products]), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@product_bp.route("/api/products", methods=["GET"])
def get_products():
    """Get products with optional filtering."""
    try:
        db = current_app.config['MONGO_DB']
        query = {"custom": {"$ne": True}}

        # Category filter
        category = request.args.get('category')
        if category and category != 'all':
            query['category'] = category
            
        # Search filter
        search = request.args.get('search')
        if search:
            pattern = re.escape(search)
            query['$or'] = [
                {'name': {'$regex': pattern, '$options': 'i'}},
                {'description': {'$regex': pattern, '$options': 'i'}}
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

        fields, error = parse_product_form(request.form)
        if error:
            return jsonify({"error": error}), 400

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
        full_path = os.path.join(current_app.static_folder, 'products', unique_filename)
        image.save(full_path)

        product = {
            **fields,
            "image": f"/uploads/products/{unique_filename}",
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

        if not ObjectId.is_valid(product_id):
            return jsonify({"error": "Invalid product ID"}), 400
        update_data, error = parse_product_form(request.form, partial=True)
        if error:
            return jsonify({"error": error}), 400
        update_data["updatedAt"] = datetime.utcnow()

        # Handle image update if provided
        if 'image' in request.files:
            image = request.files['image']
            if image and image.filename and not allowed_file(image.filename):
                return jsonify({"error": "Invalid file format. Allowed formats: png, jpg, jpeg, gif"}), 400
            if image and image.filename:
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
                full_path = os.path.join(current_app.static_folder, 'products', unique_filename)
                image.save(full_path)
                
                # Update image path
                update_data["image"] = f"/uploads/products/{unique_filename}"
                
                # Delete old image if exists
                old_product = db.products.find_one({"_id": ObjectId(product_id)})
                old_path = image_disk_path(old_product.get('image')) if old_product else None
                if old_path and os.path.exists(old_path):
                    os.remove(old_path)

        result = db.products.update_one(
            {"_id": ObjectId(product_id)},
            {"$set": update_data}
        )
        
        if result.matched_count == 0:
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

        if not ObjectId.is_valid(product_id):
            return jsonify({"error": "Invalid product ID"}), 400
        product = db.products.find_one({"_id": ObjectId(product_id)})
        image_path = image_disk_path(product.get('image')) if product else None
        # Keep the file if another product (e.g. a seeded duplicate) still uses it.
        if (image_path and os.path.exists(image_path) and product['image'] not in SEEDED_IMAGES
                and db.products.count_documents({"image": product['image']}) <= 1):
            os.remove(image_path)
        db.cart.update_many({}, {"$pull": {"items": {"productId": ObjectId(product_id)}}})

        result = db.products.delete_one({"_id": ObjectId(product_id)})
        if result.deleted_count == 0:
            return jsonify({"error": "Product not found"}), 404
            
        return jsonify({"message": "Product deleted successfully"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
