from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime, timedelta
from bson import ObjectId
import re
import random
import string

auth_bp = Blueprint('auth', __name__)

def init_auth_routes(users_collection, send_otp_email_func=None):
    def is_valid_email(email):
        email_pattern = re.compile(r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$")
        return bool(email_pattern.match(email))

    def is_valid_phone(phone):
        phone_pattern = re.compile(r"^\+?[\d\s-]{10,}$")
        return bool(phone_pattern.match(phone))

    def generate_otp():
        """Generate a 6-digit OTP"""
        return ''.join(random.choices(string.digits, k=6))

    @auth_bp.route('/api/auth/register', methods=['POST'])
    def register():
        try:
            data = request.get_json()
            
            # Validate required fields
            required_fields = ['firstName', 'lastName', 'email', 'password']
            if not all(field in data for field in required_fields):
                return jsonify({"message": "Missing required fields"}), 400
            
            # Validate email format
            if not is_valid_email(data['email']):
                return jsonify({"message": "Invalid email format"}), 400
            
            # Check if email already exists
            if users_collection.find_one({"email": data['email'].lower()}):
                return jsonify({"message": "Email already registered"}), 400
            
            # Validate phone number if provided
            if 'phone' in data and not is_valid_phone(data['phone']):
                return jsonify({"message": "Invalid phone number format"}), 400
            
            # Create user document
            user = {
                "firstName": data['firstName'],
                "lastName": data['lastName'],
                "email": data['email'].lower(),
                "password": generate_password_hash(data['password']),
                "phone": data.get('phone', ''),
                "role": "user",
                "createdAt": datetime.utcnow(),
                "deliveryPreference": "delivery",
                "address": data.get('address', {}),
                "birthday": data.get('birthday'),
                "referralCode": data.get('referralCode')
            }
            
            # Insert user into database
            result = users_collection.insert_one(user)
            
            # Create access token
            access_token = create_access_token(identity=str(result.inserted_id))
            
            return jsonify({
                "message": "Registration successful",
                "token": access_token,
                "user": {
                    "id": str(result.inserted_id),
                    "firstName": user["firstName"],
                    "lastName": user["lastName"],
                    "email": user["email"],
                    "role": user["role"]
                }
            }), 201
            
        except Exception as e:
            return jsonify({"message": f"Registration failed: {str(e)}"}), 500

    @auth_bp.route('/api/auth/login', methods=['POST'])
    def login():
        try:
            data = request.get_json()
            
            if not data or 'email' not in data or 'password' not in data:
                return jsonify({"message": "Missing email or password"}), 400
            
            user = users_collection.find_one({"email": data['email'].lower()})
            
            if not user or not check_password_hash(user['password'], data['password']):
                return jsonify({"message": "Invalid email or password"}), 401
            
            access_token = create_access_token(identity=str(user['_id']))
            
            return jsonify({
                "token": access_token,
                "user": {
                    "id": str(user['_id']),
                    "firstName": user['firstName'],
                    "lastName": user['lastName'],
                    "email": user['email'],
                    "role": user['role']
                }
            }), 200
            
        except Exception as e:
            return jsonify({"message": f"Login failed: {str(e)}"}), 500

    @auth_bp.route('/api/auth/forgot-password', methods=['POST'])
    def forgot_password():
        try:
            data = request.get_json()
            
            if not data or not data.get('email'):
                return jsonify({"message": "Email is required"}), 400
            
            email = data['email'].lower()
            user = users_collection.find_one({"email": email})
            
            if not user:
                # Don't reveal if email exists or not
                return jsonify({
                    "message": "If your email is registered, you will receive a reset code"
                }), 200
            
            # Generate OTP and store it with expiry
            otp = generate_otp()
            expiry = datetime.utcnow() + timedelta(minutes=5)
            
            users_collection.update_one(
                {"email": email},
                {
                    "$set": {
                        "reset_otp": otp,
                        "reset_otp_expiry": expiry
                    }
                }
            )
            
            # Send OTP email if the function is available
            if send_otp_email_func:
                try:
                    send_otp_email_func(email, otp)
                except Exception as e:
                    print(f"Error sending email: {str(e)}")
                    return jsonify({
                        "message": "Failed to send OTP email"
                    }), 500
            
            return jsonify({
                "message": "OTP sent successfully",
                "email": email
            }), 200
            
        except Exception as e:
            return jsonify({"message": f"Failed to process request: {str(e)}"}), 500

    @auth_bp.route('/api/auth/verify-otp', methods=['POST'])
    def verify_otp():
        try:
            data = request.get_json()
            
            if not data or not data.get('email') or not data.get('otp'):
                return jsonify({"message": "Email and OTP are required"}), 400
            
            email = data['email'].lower()
            otp = data['otp']
            
            user = users_collection.find_one({
                "email": email,
                "reset_otp": otp,
                "reset_otp_expiry": {"$gt": datetime.utcnow()}
            })
            
            if not user:
                return jsonify({"message": "Invalid or expired OTP"}), 400
            
            # Generate a temporary token for password reset
            temp_token = create_access_token(
                identity=str(user['_id']),
                expires_delta=timedelta(minutes=15)
            )
            
            # Clear the OTP after successful verification
            users_collection.update_one(
                {"email": email},
                {"$unset": {"reset_otp": "", "reset_otp_expiry": ""}}
            )
            
            return jsonify({
                "message": "OTP verified successfully",
                "token": temp_token
            }), 200
            
        except Exception as e:
            return jsonify({"message": f"Failed to verify OTP: {str(e)}"}), 500

    @auth_bp.route('/api/auth/reset-password', methods=['POST'])
    @jwt_required()
    def reset_password():
        try:
            data = request.get_json()
            
            if not data or not data.get('password'):
                return jsonify({"message": "New password is required"}), 400
            
            user_id = get_jwt_identity()
            
            # Update password
            users_collection.update_one(
                {"_id": ObjectId(user_id)},
                {"$set": {"password": generate_password_hash(data['password'])}}
            )
            
            return jsonify({
                "message": "Password has been reset successfully"
            }), 200
            
        except Exception as e:
            return jsonify({"message": f"Failed to reset password: {str(e)}"}), 500

    @auth_bp.route('/api/auth/user', methods=['GET'])
    @jwt_required()
    def get_user():
        try:
            current_user_id = get_jwt_identity()
            user = users_collection.find_one({"_id": ObjectId(current_user_id)})
            
            if not user:
                return jsonify({"message": "User not found"}), 404
            
            return jsonify({
                "id": str(user['_id']),
                "firstName": user['firstName'],
                "lastName": user['lastName'],
                "email": user['email'],
                "phone": user.get('phone', ''),
                "role": user['role'],
                "deliveryPreference": user.get('deliveryPreference', 'delivery'),
                "address": user.get('address', {}),
                "birthday": user.get('birthday')
            }), 200
            
        except Exception as e:
            return jsonify({"message": f"Failed to get user: {str(e)}"}), 500

    @auth_bp.route('/api/auth/user', methods=['PUT'])
    @jwt_required()
    def update_user():
        try:
            current_user_id = get_jwt_identity()
            data = request.get_json()
            
            allowed_fields = {
                'firstName', 'lastName', 'phone', 'address',
                'deliveryPreference', 'birthday'
            }
            
            update_data = {k: v for k, v in data.items() if k in allowed_fields}
            
            if not update_data:
                return jsonify({"message": "No valid fields to update"}), 400
            
            users_collection.update_one(
                {"_id": ObjectId(current_user_id)},
                {"$set": update_data}
            )
            
            return jsonify({"message": "Profile updated successfully"}), 200
            
        except Exception as e:
            return jsonify({"message": f"Failed to update profile: {str(e)}"}), 500

    return auth_bp