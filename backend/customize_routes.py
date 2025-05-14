from flask import Blueprint, request, jsonify, current_app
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