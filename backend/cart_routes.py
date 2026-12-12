from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from bson import ObjectId, errors as bson_errors
from datetime import datetime
import traceback


cart_bp = Blueprint('cart', __name__)
MAX_QTY = 99


def parse_quantity(value):
    """Return an int in 1..MAX_QTY, or None if invalid."""
    if isinstance(value, bool):
        return None
    try:
        qty = int(value)
    except (TypeError, ValueError):
        return None
    return qty if 1 <= qty <= MAX_QTY and qty == value else None

@cart_bp.route('/api/cart', methods=['GET', 'OPTIONS'])
@jwt_required(optional=True)
def get_cart():
    if request.method == 'OPTIONS':
        return jsonify({"message": "CORS preflight OK"}), 200

    try:
        user_id = get_jwt_identity()
        if not user_id:
            return jsonify({"error": "User not authenticated"}), 401

        db = current_app.config['MONGO_DB']

        cart = next(db.cart.aggregate([
            {"$match": {"userId": ObjectId(user_id)}},
            {"$unwind": "$items"},
            {
                "$lookup": {
                    "from": "products",
                    "localField": "items.productId",
                    "foreignField": "_id",
                    "as": "product"
                }
            },
            {"$unwind": "$product"},
            {
                "$group": {
                    "_id": "$_id",
                    "items": {
                        "$push": {
                            "productId": "$items.productId",
                            "quantity": "$items.quantity",
                            "product": "$product"
                        }
                    }
                }
            }
        ]), None)

        if not cart:
            return jsonify([]), 200

        cart_items = []
        for item in cart['items']:
            cart_items.append({
                "productId": str(item['productId']),
                "quantity": item['quantity'],
                "product": {
                    "id": str(item['product']['_id']),
                    "name": item['product'].get('name', ''),
                    "description": item['product'].get('description', ''),
                    "price": item['product'].get('price', 0),
                    "image": item['product'].get('image', ''),
                    "category": item['product'].get('category', ''),
                    "stock": item['product'].get('stock', 0),
                    "custom": item['product'].get('custom', False)
                }
            })

        return jsonify(cart_items), 200

    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

@cart_bp.route('/api/cart/add', methods=['POST'])
@jwt_required()
def add_to_cart():
    try:
        user_id = get_jwt_identity()
        data = request.get_json(silent=True) or {}
        quantity = parse_quantity(data.get('quantity'))
        if 'productId' not in data or quantity is None:
            return jsonify({"error": f"Product ID and a quantity between 1 and {MAX_QTY} are required"}), 400

        try:
            product_obj_id = ObjectId(data['productId'])
        except bson_errors.InvalidId:
            return jsonify({"error": "Invalid product ID format"}), 400

        db = current_app.config['MONGO_DB']

        product = db.products.find_one({"_id": product_obj_id})
        if not product:
            return jsonify({"error": "Product not found"}), 404
        if not product.get('custom') and product.get('stock', 0) <= 0:
            return jsonify({"error": f"{product['name']} is out of stock"}), 400

        # Increment if already in cart, otherwise push a new line.
        bumped = db.cart.update_one(
            {"userId": ObjectId(user_id), "items.productId": product_obj_id},
            {"$inc": {"items.$.quantity": quantity}}
        )
        if bumped.matched_count:
            return jsonify({"message": "Item added to cart"}), 200

        db.cart.update_one(
            {"userId": ObjectId(user_id)},
            {
                "$push": {
                    "items": {
                        "productId": product_obj_id,
                        "quantity": quantity
                    }
                }
            },
            upsert=True
        )

        return jsonify({"message": "Item added to cart"}), 200

    except Exception as e:
        print(f"Error adding to cart: {str(e)}")
        return jsonify({"error": "Server error: " + str(e)}), 500
    
@cart_bp.route('/api/cart/update', methods=['PUT'])
@jwt_required()
def update_cart():
    try:
        user_id = get_jwt_identity()
        data = request.get_json(silent=True) or {}
        quantity = parse_quantity(data.get('quantity'))
        if 'productId' not in data or quantity is None or not ObjectId.is_valid(str(data['productId'])):
            return jsonify({"error": f"Product ID and a quantity between 1 and {MAX_QTY} are required"}), 400

        db = current_app.config['MONGO_DB']
        
        # Update quantity
        result = db.cart.update_one(
            {
                "userId": ObjectId(user_id),
                "items.productId": ObjectId(data['productId'])
            },
            {
                "$set": {
                    "items.$.quantity": quantity
                }
            }
        )
        
        if result.matched_count == 0:
            return jsonify({"error": "Item not found in cart"}), 404

        return jsonify({"message": "Cart updated"}), 200
        
    except Exception as e:
        print(f"Error updating cart: {str(e)}")
        return jsonify({"error": str(e)}), 500

@cart_bp.route('/api/cart/remove/<product_id>', methods=['DELETE'])
@jwt_required()
def remove_from_cart(product_id):
    try:
        user_id = get_jwt_identity()
        db = current_app.config['MONGO_DB']
        
        if not ObjectId.is_valid(product_id):
            return jsonify({"error": "Invalid product ID"}), 400
        result = db.cart.update_one(
            {"userId": ObjectId(user_id)},
            {
                "$pull": {
                    "items": {
                        "productId": ObjectId(product_id)
                    }
                }
            }
        )
        
        if result.modified_count == 0:
            return jsonify({"error": "Item not found in cart"}), 404
            
        return jsonify({"message": "Item removed from cart"}), 200
        
    except Exception as e:
        print(f"Error removing from cart: {str(e)}")
        return jsonify({"error": str(e)}), 500

@cart_bp.route('/api/cart/clear', methods=['DELETE'])
@jwt_required()
def clear_cart():
    try:
        user_id = get_jwt_identity()
        db = current_app.config['MONGO_DB']
        
        # Clear cart
        result = db.cart.delete_one({"userId": ObjectId(user_id)})
        
        return jsonify({"message": "Cart cleared"}), 200
        
    except Exception as e:
        print(f"Error clearing cart: {str(e)}")
        return jsonify({"error": str(e)}), 500