from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime
from bson import ObjectId
from models.customize_model import serialize_option

customize_bp = Blueprint('customize', __name__)

@customize_bp.route('/api/customize/options', methods=['GET'])
def get_options():
    try:
        db = current_app.config['MONGO_DB']
        
        # Get all customization options
        options = list(db.customization_options.find())
        
        # Group options by category
        categorized_options = {
            'bases': [],
            'flavors': [],
            'toppings': [],
            'drizzles': []
        }
        
        for option in options:
            if option['category'] in categorized_options and option.get('available', True):
                categorized_options[option['category']].append(serialize_option(option))
        
        return jsonify(categorized_options), 200
        
    except Exception as e:
        print(f"Error fetching customization options: {str(e)}")
        return jsonify({"error": "Failed to fetch customization options"}), 500

@customize_bp.route('/api/customize/calculate-price', methods=['POST'])
def calculate_price():
    try:
        db = current_app.config['MONGO_DB']
        data = request.get_json()
        
        total = 0
        
        # Calculate base price
        if data.get('base'):
            base = db.customization_options.find_one({
                "_id": ObjectId(data['base']),
                "category": "bases"
            })
            if base:
                total += base['price']
        
        # Calculate flavors price
        for flavor_id in data.get('flavors', []):
            flavor = db.customization_options.find_one({
                "_id": ObjectId(flavor_id),
                "category": "flavors"
            })
            if flavor:
                total += flavor['price']
        
        # Calculate toppings price
        for topping_id in data.get('toppings', []):
            topping = db.customization_options.find_one({
                "_id": ObjectId(topping_id),
                "category": "toppings"
            })
            if topping:
                total += topping['price']
        
        # Calculate drizzle price
        if data.get('drizzle'):
            drizzle = db.customization_options.find_one({
                "_id": ObjectId(data['drizzle']),
                "category": "drizzles"
            })
            if drizzle:
                total += drizzle['price']
        
        return jsonify({"total": total}), 200
        
    except Exception as e:
        print(f"Error calculating price: {str(e)}")
        return jsonify({"error": "Failed to calculate price"}), 500


def resolve_selection(db, data):
    """Validate a sundae selection. Returns (parts, total, error)."""
    data = data if isinstance(data, dict) else {}

    def fetch(ids, category):
        ids = [i for i in ids if i]
        if not all(ObjectId.is_valid(str(i)) for i in ids):
            return None
        found = list(db.customization_options.find(
            {"_id": {"$in": [ObjectId(str(i)) for i in ids]}, "category": category, "available": {"$ne": False}}))
        return found if len(found) == len(set(map(str, ids))) else None

    base = fetch([data.get('base')], 'bases')
    flavors = fetch(list(data.get('flavors') or []), 'flavors')
    toppings = fetch(list(data.get('toppings') or []), 'toppings')
    drizzle = fetch([data.get('drizzle')] if data.get('drizzle') else [], 'drizzles')
    if not base:
        return None, 0, "Choose a base for your sundae"
    if flavors is None or toppings is None or drizzle is None:
        return None, 0, "One of the selected options is no longer available"
    if not 1 <= len(flavors) <= 3:
        return None, 0, "Choose between 1 and 3 flavors"
    if len(toppings) > 5:
        return None, 0, "Choose up to 5 toppings"
    parts = {"base": base, "flavors": flavors, "toppings": toppings, "drizzle": drizzle}
    total = sum(o['price'] for group in parts.values() for o in group)
    return parts, total, None


@customize_bp.route('/api/customize/add-to-cart', methods=['POST'])
@jwt_required()
def add_custom_to_cart():
    db = current_app.config['MONGO_DB']
    data = request.get_json(silent=True) or {}
    parts, total, error = resolve_selection(db, data)
    if error:
        return jsonify({"error": error}), 400
    qty = data.get('quantity', 1)
    if not isinstance(qty, int) or isinstance(qty, bool) or not 1 <= qty <= 20:
        return jsonify({"error": "Quantity must be between 1 and 20"}), 400

    names = lambda group: ', '.join(o['name'] for o in group) or 'none'
    description = (f"Base: {names(parts['base'])} | Flavors: {names(parts['flavors'])} | "
                   f"Toppings: {names(parts['toppings'])} | Drizzle: {names(parts['drizzle'])}")
    user_id = ObjectId(get_jwt_identity())
    # A private, hidden product so the normal cart/order flow prices it server-side.
    product_id = db.products.insert_one({
        "name": "Custom Sundae", "description": description, "price": total,
        "image": "/uploads/products/20250514_010315_POPPIN_CARAMEL.png", "category": "Custom",
        "custom": True, "ownerId": user_id, "featured": False, "stock": 0,
        "createdAt": datetime.utcnow(), "updatedAt": datetime.utcnow(),
    }).inserted_id
    db.cart.update_one({"userId": user_id},
                       {"$push": {"items": {"productId": product_id, "quantity": qty}}}, upsert=True)
    return jsonify({"message": "Custom sundae added to cart", "price": total}), 201
