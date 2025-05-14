from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from bson import ObjectId
from datetime import datetime

order_bp = Blueprint('orders', __name__)

def serialize_document(doc):
    if isinstance(doc, list):
        return [serialize_document(item) for item in doc]
    elif isinstance(doc, dict):
        return {
            key: serialize_document(value)
            for key, value in doc.items()
        }
    elif isinstance(doc, ObjectId):
        return str(doc)
    elif isinstance(doc, datetime):
        return doc.isoformat()
    else:
        return doc

@order_bp.route('/api/orders', methods=['GET'])
@jwt_required()
def get_orders():
    try:
        db = current_app.config['MONGO_DB']
        user_id = get_jwt_identity()

        user = db.users.find_one({"_id": ObjectId(user_id)})
        if not user:
            return jsonify({"error": "User not found"}), 404

        if user.get('role') == 'admin':
            pipeline = [
                {
                    "$lookup": {
                        "from": "users",
                        "let": { "userId": "$userId" },
                        "pipeline": [
                            {
                                "$match": {
                                    "$expr": { "$eq": ["$_id", "$$userId"] }
                                }
                            },
                            {
                                "$project": {
                                    "firstName": 1,
                                    "lastName": 1,
                                    "email": 1
                                }
                            }
                        ],
                        "as": "userDetails"
                    }
                },
                {
                    "$unwind": {
                        "path": "$userDetails",
                        "preserveNullAndEmptyArrays": True
                    }
                },
                {
                    "$project": {
                        "_id": 1,
                        "userId": 1,
                        "customerName": {
                            "$concat": [
                                "$userDetails.firstName",
                                " ",
                                "$userDetails.lastName"
                            ]
                        },
                        "customerEmail": "$userDetails.email",
                        "items": 1,
                        "total": 1,
                        "status": 1,
                        "createdAt": 1,
                        "updatedAt": 1,
                        "shippingAddress": 1,
                        "deliveryPreference": 1,
                        "specialInstructions": 1
                    }
                },
                { "$sort": { "createdAt": -1 } }
            ]
            orders = list(db.orders.aggregate(pipeline))
        else:
            orders = list(db.orders.find(
                {"userId": ObjectId(user_id)},
                sort=[("createdAt", -1)]
            ))

        serialized_orders = serialize_document(orders)
        return jsonify(serialized_orders), 200

    except Exception as e:
        print(f"Error in get_orders: {str(e)}")
        return jsonify({"error": str(e)}), 500

@order_bp.route('/api/orders/<order_id>', methods=['GET'])
@jwt_required()
def get_order(order_id):
    try:
        db = current_app.config['MONGO_DB']
        user_id = get_jwt_identity()

        if not ObjectId.is_valid(order_id):
            return jsonify({"error": "Invalid order ID format"}), 400

        order = db.orders.find_one({"_id": ObjectId(order_id)})
        if not order:
            return jsonify({"error": "Order not found"}), 404

        user = db.users.find_one({"_id": ObjectId(user_id)})
        if not user:
            return jsonify({"error": "User not found"}), 404

        if user.get('role') != 'admin' and str(order['userId']) != user_id:
            return jsonify({"error": "Unauthorized"}), 403

        order['id'] = str(order['_id'])
        order['orderId'] = str(order['_id'])
        order['userId'] = str(order['userId'])
        del order['_id']

        return jsonify(order), 200
    except Exception as e:
        print(f"Error in get_order: {str(e)}")
        return jsonify({"error": str(e)}), 500

@order_bp.route('/api/orders/<order_id>/status', methods=['PUT'])
@jwt_required()
def update_order_status(order_id):
    try:
        db = current_app.config['MONGO_DB']
        user_id = get_jwt_identity()
        
        # Validate ObjectId format
        if not ObjectId.is_valid(order_id):
            return jsonify({"error": "Invalid order ID format"}), 400
        
        # Verify admin role
        user = db.users.find_one({"_id": ObjectId(user_id)})
        if not user or user.get('role') != 'admin':
            return jsonify({"error": "Unauthorized"}), 403
            
        data = request.get_json()
        if not data or 'status' not in data:
            return jsonify({"error": "Status is required"}), 400
            
        new_status = data['status']
        valid_statuses = ['pending', 'processing', 'delivered', 'cancelled']
        if new_status not in valid_statuses:
            return jsonify({"error": f"Invalid status. Must be one of: {', '.join(valid_statuses)}"}), 400
            
        # Get current order
        order = db.orders.find_one({"_id": ObjectId(order_id)})
        if not order:
            return jsonify({"error": "Order not found"}), 404
            
        # Prevent status update if order is already delivered or cancelled
        if order['status'] in ['delivered', 'cancelled']:
            return jsonify({"error": f"Cannot update status. Order is already {order['status']}"}), 400
            
        # Update order status
        result = db.orders.update_one(
            {"_id": ObjectId(order_id)},
            {
                "$set": {
                    "status": new_status,
                    "updatedAt": datetime.utcnow()
                }
            }
        )
        
        if result.modified_count == 0:
            return jsonify({"error": "Failed to update order status"}), 500
            
        return jsonify({"message": "Order status updated successfully"}), 200
    except Exception as e:
        print(f"Error in update_order_status: {str(e)}")
        return jsonify({"error": str(e)}), 500

@order_bp.route('/api/orders', methods=['POST'])
@jwt_required()
def create_order():
    try:
        db = current_app.config['MONGO_DB']
        user_id = get_jwt_identity()
        data = request.get_json()

        if not data or 'items' not in data or 'shippingAddress' not in data:
            return jsonify({"error": "Invalid request data"}), 400

        total = 0
        items = []
        for item in data['items']:
            if not ObjectId.is_valid(item['productId']):
                return jsonify({"error": f"Invalid product ID format: {item['productId']}"}), 400

            product = db.products.find_one({"_id": ObjectId(item['productId'])})
            if not product:
                return jsonify({"error": f"Product not found: {item['productId']}"}), 404

            item_total = product['price'] * item['quantity']
            items.append({
                "productId": str(product['_id']),
                "name": product['name'],
                "price": product['price'],
                "quantity": item['quantity'],
                "total": item_total
            })
            total += item_total

        order = {
            "userId": ObjectId(user_id),
            "items": items,
            "shippingAddress": data['shippingAddress'],
            "total": total,
            "status": "pending",
            "createdAt": datetime.utcnow(),
            "updatedAt": datetime.utcnow(),
            "deliveryPreference": data.get('deliveryPreference', 'delivery'),
            "specialInstructions": data.get('specialInstructions', '')
        }

        result = db.orders.insert_one(order)

        new_order = db.orders.find_one({"_id": result.inserted_id})
        new_order['id'] = str(new_order['_id'])
        new_order['orderId'] = str(new_order['_id'])
        new_order['userId'] = str(new_order['userId'])
        del new_order['_id']

        db.cart.delete_one({"userId": ObjectId(user_id)})

        return jsonify(new_order), 201

    except Exception as e:
        print(f"Error in create_order: {str(e)}")
        return jsonify({"error": str(e)}), 500