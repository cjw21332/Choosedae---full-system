from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity, get_jwt
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime, timedelta
from bson import ObjectId
import re
import secrets

auth_bp = Blueprint('auth', __name__)

EMAIL_RE = re.compile(r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$")
PHONE_RE = re.compile(r"^\+?[\d\s-]{10,15}$")
MIN_PASSWORD = 8
MAX_OTP_ATTEMPTS = 5


def public_user(user):
    return {
        "id": str(user['_id']),
        "firstName": user.get('firstName', ''),
        "lastName": user.get('lastName', ''),
        "email": user['email'],
        "phone": user.get('phone', ''),
        "role": user.get('role', 'user'),
        "deliveryPreference": user.get('deliveryPreference', 'delivery'),
        "address": user.get('address', {}),
        "birthday": user.get('birthday'),
    }


def init_auth_routes(users_collection, send_otp_email_func=None):

    @auth_bp.route('/api/auth/register', methods=['POST'])
    def register():
        data = request.get_json(silent=True) or {}
        first = str(data.get('firstName', '')).strip()
        last = str(data.get('lastName', '')).strip()
        email = str(data.get('email', '')).strip().lower()
        password = str(data.get('password', ''))
        phone = str(data.get('phone', '')).strip()

        if not first or not last or not email or not password:
            return jsonify({"message": "First name, last name, email and password are required"}), 400
        if not EMAIL_RE.match(email):
            return jsonify({"message": "Invalid email format"}), 400
        if len(password) < MIN_PASSWORD:
            return jsonify({"message": f"Password must be at least {MIN_PASSWORD} characters"}), 400
        if phone and not PHONE_RE.match(phone):
            return jsonify({"message": "Invalid phone number format"}), 400
        if users_collection.find_one({"email": email}):
            return jsonify({"message": "Email already registered"}), 400

        address = data.get('address') if isinstance(data.get('address'), dict) else {}
        user = {
            "firstName": first,
            "lastName": last,
            "email": email,
            "password": generate_password_hash(password),
            "phone": phone,
            "role": "user",
            "status": "active",
            "createdAt": datetime.utcnow(),
            "lastLogin": datetime.utcnow(),
            "deliveryPreference": "delivery",
            "address": {k: str(address.get(k, '')).strip() for k in ('street', 'barangay', 'city', 'province', 'zipCode')},
            "birthday": data.get('birthday') or None,
            "referralCode": data.get('referralCode') or None,
        }
        result = users_collection.insert_one(user)
        user['_id'] = result.inserted_id
        return jsonify({
            "message": "Registration successful",
            "token": create_access_token(identity=str(result.inserted_id)),
            "user": public_user(user),
        }), 201

    @auth_bp.route('/api/auth/login', methods=['POST'])
    def login():
        data = request.get_json(silent=True) or {}
        email = str(data.get('email', '')).strip().lower()
        password = str(data.get('password', ''))
        if not email or not password:
            return jsonify({"message": "Email and password are required"}), 400

        user = users_collection.find_one({"email": email})
        if not user or not check_password_hash(user['password'], password):
            return jsonify({"message": "Invalid email or password"}), 401
        if user.get('status') == 'suspended':
            return jsonify({"message": "Your account has been suspended. Please contact support."}), 403

        users_collection.update_one({"_id": user['_id']}, {"$set": {"lastLogin": datetime.utcnow()}})
        return jsonify({
            "token": create_access_token(identity=str(user['_id'])),
            "user": public_user(user),
        }), 200

    @auth_bp.route('/api/auth/forgot-password', methods=['POST'])
    def forgot_password():
        data = request.get_json(silent=True) or {}
        email = str(data.get('email', '')).strip().lower()
        if not email:
            return jsonify({"message": "Email is required"}), 400

        generic = {"message": "If your email is registered, you will receive a reset code", "email": email}
        user = users_collection.find_one({"email": email})
        if not user:
            return jsonify(generic), 200  # don't reveal whether the email exists

        otp = f"{secrets.randbelow(10**6):06d}"
        users_collection.update_one(
            {"email": email},
            {"$set": {"reset_otp": otp, "reset_otp_expiry": datetime.utcnow() + timedelta(minutes=5), "reset_attempts": 0}}
        )
        if send_otp_email_func:
            try:
                send_otp_email_func(email, otp)
            except Exception as e:
                print(f"Error sending email: {e}")
                return jsonify({"message": "Failed to send the reset email. Please try again later."}), 502
        return jsonify(generic), 200

    @auth_bp.route('/api/auth/verify-otp', methods=['POST'])
    def verify_otp():
        data = request.get_json(silent=True) or {}
        email = str(data.get('email', '')).strip().lower()
        otp = str(data.get('otp', '')).strip()
        if not email or not otp:
            return jsonify({"message": "Email and OTP are required"}), 400

        user = users_collection.find_one({"email": email})
        if (not user or not user.get('reset_otp') or user.get('reset_otp_expiry', datetime.min) < datetime.utcnow()
                or user.get('reset_attempts', 0) >= MAX_OTP_ATTEMPTS):
            return jsonify({"message": "Invalid or expired code. Request a new one."}), 400
        if not secrets.compare_digest(user['reset_otp'], otp):
            users_collection.update_one({"_id": user['_id']}, {"$inc": {"reset_attempts": 1}})
            return jsonify({"message": "Incorrect code"}), 400

        users_collection.update_one(
            {"_id": user['_id']},
            {"$unset": {"reset_otp": "", "reset_otp_expiry": "", "reset_attempts": ""}}
        )
        token = create_access_token(
            identity=str(user['_id']),
            expires_delta=timedelta(minutes=15),
            additional_claims={"purpose": "password_reset"},
        )
        return jsonify({"message": "OTP verified successfully", "token": token}), 200

    @auth_bp.route('/api/auth/reset-password', methods=['POST'])
    @jwt_required()
    def reset_password():
        # Only the short-lived token from verify-otp may reset without the current password.
        if get_jwt().get("purpose") != "password_reset":
            return jsonify({"message": "Invalid reset token"}), 403
        data = request.get_json(silent=True) or {}
        password = str(data.get('password', ''))
        if len(password) < MIN_PASSWORD:
            return jsonify({"message": f"Password must be at least {MIN_PASSWORD} characters"}), 400
        users_collection.update_one(
            {"_id": ObjectId(get_jwt_identity())},
            {"$set": {"password": generate_password_hash(password)}}
        )
        return jsonify({"message": "Password has been reset successfully"}), 200

    @auth_bp.route('/api/auth/change-password', methods=['POST'])
    @jwt_required()
    def change_password():
        data = request.get_json(silent=True) or {}
        current = str(data.get('currentPassword', ''))
        new = str(data.get('newPassword', ''))
        if not current or not new:
            return jsonify({"message": "Current and new passwords are required"}), 400
        if len(new) < MIN_PASSWORD:
            return jsonify({"message": f"Password must be at least {MIN_PASSWORD} characters"}), 400
        user = users_collection.find_one({"_id": ObjectId(get_jwt_identity())})
        if not user or not check_password_hash(user['password'], current):
            return jsonify({"message": "Current password is incorrect"}), 400
        users_collection.update_one({"_id": user['_id']}, {"$set": {"password": generate_password_hash(new)}})
        return jsonify({"message": "Password updated successfully"}), 200

    @auth_bp.route('/api/auth/user', methods=['GET'])
    @jwt_required()
    def get_user():
        user = users_collection.find_one({"_id": ObjectId(get_jwt_identity())})
        if not user:
            return jsonify({"message": "User not found"}), 404
        if user.get('status') == 'suspended':
            return jsonify({"message": "Your account has been suspended"}), 403
        return jsonify(public_user(user)), 200

    @auth_bp.route('/api/auth/user', methods=['PUT'])
    @jwt_required()
    def update_user():
        data = request.get_json(silent=True) or {}
        allowed = {'firstName', 'lastName', 'phone', 'address', 'deliveryPreference', 'birthday'}
        update = {k: v for k, v in data.items() if k in allowed}
        if not update:
            return jsonify({"message": "No valid fields to update"}), 400
        for key in ('firstName', 'lastName'):
            if key in update:
                update[key] = str(update[key]).strip()
                if not update[key]:
                    return jsonify({"message": "Name cannot be empty"}), 400
        if update.get('phone') and not PHONE_RE.match(str(update['phone']).strip()):
            return jsonify({"message": "Invalid phone number format"}), 400
        if 'deliveryPreference' in update and update['deliveryPreference'] not in ('delivery', 'pickup'):
            return jsonify({"message": "Invalid delivery preference"}), 400
        if 'address' in update and not isinstance(update['address'], dict):
            return jsonify({"message": "Invalid address"}), 400

        users_collection.update_one({"_id": ObjectId(get_jwt_identity())}, {"$set": update})
        user = users_collection.find_one({"_id": ObjectId(get_jwt_identity())})
        return jsonify({"message": "Profile updated successfully", "user": public_user(user)}), 200

    return auth_bp
