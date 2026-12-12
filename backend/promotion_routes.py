from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from bson import ObjectId
from datetime import datetime
import re

promotion_bp = Blueprint('promotions', __name__)
CODE_RE = re.compile(r"^[A-Z0-9]{3,20}$")


def serialize(p):
    return {
        "id": str(p['_id']),
        "code": p['code'],
        "title": p.get('title', ''),
        "description": p.get('description', ''),
        "discount": p.get('discount', 0),
        "active": p.get('active', True),
        "validUntil": p['validUntil'].strftime('%Y-%m-%d') if p.get('validUntil') else None,
        "timesUsed": p.get('timesUsed', 0),
    }


def find_valid_promo(db, code):
    """Return the promotion document if the code is usable right now, else None."""
    if not code:
        return None
    promo = db.promotions.find_one({"code": str(code).strip().upper(), "active": True})
    if not promo:
        return None
    if promo.get('validUntil') and promo['validUntil'] < datetime.utcnow():
        return None
    return promo


def _is_admin(db):
    user = db.users.find_one({"_id": ObjectId(get_jwt_identity())})
    return bool(user and user.get('role') == 'admin')


def _parse(data, partial=False):
    out = {}
    if 'code' in data or not partial:
        code = str(data.get('code', '')).strip().upper()
        if not CODE_RE.match(code):
            return None, "Code must be 3-20 letters or numbers"
        out['code'] = code
    if 'title' in data or not partial:
        title = str(data.get('title', '')).strip()
        if not title:
            return None, "Title is required"
        out['title'] = title
    if 'description' in data or not partial:
        out['description'] = str(data.get('description', '')).strip()
    if 'discount' in data or not partial:
        try:
            discount = float(data.get('discount'))
        except (TypeError, ValueError):
            return None, "Discount must be a number"
        if not 1 <= discount <= 90:
            return None, "Discount must be between 1% and 90%"
        out['discount'] = discount
    if 'active' in data:
        out['active'] = bool(data['active'])
    elif not partial:
        out['active'] = True
    if 'validUntil' in data or not partial:
        try:
            # End of the chosen day, so a promo "valid until" today still works today.
            out['validUntil'] = datetime.strptime(str(data.get('validUntil')), '%Y-%m-%d').replace(hour=23, minute=59, second=59)
        except ValueError:
            return None, "Valid until must be a date (YYYY-MM-DD)"
    return out, None


@promotion_bp.route('/api/promotions/validate', methods=['POST'])
@jwt_required()
def validate_code():
    db = current_app.config['MONGO_DB']
    promo = find_valid_promo(db, (request.get_json(silent=True) or {}).get('code'))
    if not promo:
        return jsonify({"message": "This promo code is invalid or has expired"}), 404
    return jsonify(serialize(promo)), 200


@promotion_bp.route('/api/admin/promotions', methods=['GET'])
@jwt_required()
def list_promotions():
    db = current_app.config['MONGO_DB']
    if not _is_admin(db):
        return jsonify({"message": "Unauthorized"}), 403
    return jsonify([serialize(p) for p in db.promotions.find().sort("createdAt", -1)]), 200


@promotion_bp.route('/api/admin/promotions', methods=['POST'])
@jwt_required()
def create_promotion():
    db = current_app.config['MONGO_DB']
    if not _is_admin(db):
        return jsonify({"message": "Unauthorized"}), 403
    data, error = _parse(request.get_json(silent=True) or {})
    if error:
        return jsonify({"message": error}), 400
    if db.promotions.find_one({"code": data['code']}):
        return jsonify({"message": "A promotion with this code already exists"}), 400
    data['createdAt'] = datetime.utcnow()
    data['timesUsed'] = 0
    data['_id'] = db.promotions.insert_one(data).inserted_id
    return jsonify(serialize(data)), 201


@promotion_bp.route('/api/admin/promotions/<promo_id>', methods=['PUT'])
@jwt_required()
def update_promotion(promo_id):
    db = current_app.config['MONGO_DB']
    if not _is_admin(db):
        return jsonify({"message": "Unauthorized"}), 403
    if not ObjectId.is_valid(promo_id):
        return jsonify({"message": "Invalid promotion ID"}), 400
    data, error = _parse(request.get_json(silent=True) or {}, partial=True)
    if error:
        return jsonify({"message": error}), 400
    if 'code' in data and db.promotions.find_one({"code": data['code'], "_id": {"$ne": ObjectId(promo_id)}}):
        return jsonify({"message": "A promotion with this code already exists"}), 400
    result = db.promotions.update_one({"_id": ObjectId(promo_id)}, {"$set": data})
    if result.matched_count == 0:
        return jsonify({"message": "Promotion not found"}), 404
    return jsonify(serialize(db.promotions.find_one({"_id": ObjectId(promo_id)}))), 200


@promotion_bp.route('/api/admin/promotions/<promo_id>', methods=['DELETE'])
@jwt_required()
def delete_promotion(promo_id):
    db = current_app.config['MONGO_DB']
    if not _is_admin(db):
        return jsonify({"message": "Unauthorized"}), 403
    if not ObjectId.is_valid(promo_id):
        return jsonify({"message": "Invalid promotion ID"}), 400
    if db.promotions.delete_one({"_id": ObjectId(promo_id)}).deleted_count == 0:
        return jsonify({"message": "Promotion not found"}), 404
    return jsonify({"message": "Promotion deleted"}), 200


@promotion_bp.route('/api/promotions', methods=['GET'])
def public_promotions():
    """Active, unexpired codes for display on the storefront."""
    db = current_app.config['MONGO_DB']
    now = datetime.utcnow()
    promos = db.promotions.find({"active": True, "$or": [{"validUntil": None}, {"validUntil": {"$gte": now}}]})
    return jsonify([{k: v for k, v in serialize(p).items() if k != 'timesUsed'} for p in promos]), 200
