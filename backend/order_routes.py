from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from bson import ObjectId
from datetime import datetime
from promotion_routes import find_valid_promo
from cart_routes import parse_quantity

order_bp = Blueprint('orders', __name__)

DELIVERY_FEE = 50
FREE_DELIVERY_THRESHOLD = 1000
PAYMENT_METHODS = {'delivery': ('cod', 'card', 'gcash'), 'pickup': ('cash', 'card', 'gcash')}
VALID_STATUSES = ['pending', 'processing', 'delivered', 'cancelled']


def restock(db, items):
    for item in items:
        if not item.get('custom') and ObjectId.is_valid(item.get('productId', '')):
            db.products.update_one({"_id": ObjectId(item['productId'])}, {"$inc": {"stock": item['quantity']}})


def with_ids(order):
    order = serialize_document(order)
    order['id'] = order['orderId'] = order.pop('_id')
    return order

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
        return doc.isoformat() + 'Z'  # stored as naive UTC; mark it so browsers don't treat it as local time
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
                        "specialInstructions": 1,
                        "subtotal": 1,
                        "shippingFee": 1,
                        "discount": 1,
                        "promoCode": 1,
                        "paymentMethod": 1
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

        return jsonify([with_ids(o) for o in orders]), 200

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

        order = with_ids(order)
        order['customerName'] = f"{user.get('firstName', '')} {user.get('lastName', '')}".strip()
        owner = db.users.find_one({"_id": ObjectId(order['userId'])}) if user.get('role') == 'admin' else user
        if owner:
            order['customerName'] = f"{owner.get('firstName', '')} {owner.get('lastName', '')}".strip()
            order['customerEmail'] = owner.get('email')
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
        if new_status not in VALID_STATUSES:
            return jsonify({"error": f"Invalid status. Must be one of: {', '.join(VALID_STATUSES)}"}), 400
            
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
        
        if result.matched_count == 0:
            return jsonify({"error": "Failed to update order status"}), 500
        if new_status == 'cancelled':
            restock(db, order['items'])

        return jsonify({"message": "Order status updated successfully"}), 200
    except Exception as e:
        print(f"Error in update_order_status: {str(e)}")
        return jsonify({"error": str(e)}), 500

@order_bp.route('/api/orders', methods=['POST'])
@jwt_required()
def create_order():
    db = current_app.config['MONGO_DB']
    user_id = get_jwt_identity()
    data = request.get_json(silent=True) or {}

    raw_items = data.get('items')
    if not isinstance(raw_items, list) or not raw_items:
        return jsonify({"error": "Your order has no items"}), 400

    delivery = data.get('deliveryPreference', 'delivery')
    if delivery not in PAYMENT_METHODS:
        return jsonify({"error": "Delivery preference must be 'delivery' or 'pickup'"}), 400
    payment = data.get('paymentMethod')
    if payment not in PAYMENT_METHODS[delivery]:
        return jsonify({"error": f"Payment method must be one of: {', '.join(PAYMENT_METHODS[delivery])}"}), 400

    address = data.get('shippingAddress') if isinstance(data.get('shippingAddress'), dict) else {}
    address = {k: str(address.get(k, '')).strip() for k in ('street', 'barangay', 'city', 'province', 'zipCode')}
    if delivery == 'delivery':
        if not address['street'] or not address['city']:
            return jsonify({"error": "Street address and city are required for delivery"}), 400
        if not address['zipCode'].isdigit() or len(address['zipCode']) != 4:
            return jsonify({"error": "ZIP code must be 4 digits"}), 400

    # Pass 1: validate everything without touching stock.
    lines = []
    for raw in raw_items:
        pid = str(raw.get('productId', '')) if isinstance(raw, dict) else ''
        qty = parse_quantity(raw.get('quantity')) if isinstance(raw, dict) else None
        if not ObjectId.is_valid(pid) or qty is None:
            return jsonify({"error": "Each item needs a valid product and a quantity between 1 and 99"}), 400
        product = db.products.find_one({"_id": ObjectId(pid)})
        if not product:
            return jsonify({"error": "A product in your cart is no longer available"}), 404
        lines.append((product, qty))

    promo = None
    if data.get('promoCode'):
        promo = find_valid_promo(db, data['promoCode'])
        if not promo:
            return jsonify({"error": "This promo code is invalid or has expired"}), 400

    # Pass 2: atomic check-and-decrement so two buyers cannot oversell; roll back on any failure.
    reserved = []
    for product, qty in lines:
        if product.get('custom'):
            continue
        taken = db.products.update_one({"_id": product['_id'], "stock": {"$gte": qty}}, {"$inc": {"stock": -qty}})
        if taken.modified_count == 0:
            restock(db, reserved)
            left = db.products.find_one({"_id": product['_id']}, {"stock": 1}).get('stock', 0)
            return jsonify({"error": f"Only {left} {product['name']} left in stock" if left > 0
                            else f"{product['name']} is out of stock"}), 400
        reserved.append({"productId": str(product['_id']), "quantity": qty})

    items = [{
        "productId": str(product['_id']),
        "name": product['name'],
        "description": product.get('description', '') if product.get('custom') else '',
        "image": product.get('image', ''),
        "price": product['price'],
        "quantity": qty,
        "total": round(product['price'] * qty, 2),
        "custom": bool(product.get('custom')),
    } for product, qty in lines]
    subtotal = round(sum(i['total'] for i in items), 2)
    discount = round(subtotal * promo['discount'] / 100, 2) if promo else 0
    promo_code = promo['code'] if promo else None

    shipping = DELIVERY_FEE if delivery == 'delivery' and subtotal < FREE_DELIVERY_THRESHOLD else 0
    now = datetime.utcnow()
    order = {
        "userId": ObjectId(user_id),
        "items": items,
        "shippingAddress": address if delivery == 'delivery' else {},
        "subtotal": subtotal,
        "shippingFee": shipping,
        "discount": discount,
        "promoCode": promo_code,
        "total": round(subtotal - discount + shipping, 2),
        "paymentMethod": payment,
        "status": "pending",
        "createdAt": now,
        "updatedAt": now,
        "deliveryPreference": delivery,
        "specialInstructions": str(data.get('specialInstructions', '')).strip()[:500],
    }
    result = db.orders.insert_one(order)
    if promo_code:
        db.promotions.update_one({"code": promo_code}, {"$inc": {"timesUsed": 1}})
    db.cart.delete_one({"userId": ObjectId(user_id)})

    order['_id'] = result.inserted_id
    return jsonify(with_ids(order)), 201


@order_bp.route('/api/orders/<order_id>/cancel', methods=['POST'])
@jwt_required()
def cancel_own_order(order_id):
    """Customers may cancel their own order while it is still pending."""
    db = current_app.config['MONGO_DB']
    if not ObjectId.is_valid(order_id):
        return jsonify({"error": "Invalid order ID format"}), 400
    order = db.orders.find_one({"_id": ObjectId(order_id), "userId": ObjectId(get_jwt_identity())})
    if not order:
        return jsonify({"error": "Order not found"}), 404
    result = db.orders.update_one(
        {"_id": order['_id'], "status": "pending"},
        {"$set": {"status": "cancelled", "updatedAt": datetime.utcnow()}}
    )
    if result.modified_count == 0:
        return jsonify({"error": "Only pending orders can be cancelled"}), 400
    restock(db, order['items'])
    return jsonify({"message": "Order cancelled"}), 200
