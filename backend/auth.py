from flask import jsonify, request
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from werkzeug.security import generate_password_hash, check_password_hash
from bson import ObjectId
import random
import string
from datetime import datetime, timedelta
from mailer import send_otp_email

def init_auth(app, users_collection):
    def generate_otp():
        """Generate a 6-digit OTP"""
        return ''.join(random.choices(string.digits, k=6))

    @app.route('/api/auth/forgot-password', methods=['POST'])
    def forgot_password():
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
        expiry = datetime.utcnow() + timedelta(minutes=1)
        
        users_collection.update_one(
            {"email": email},
            {
                "$set": {
                    "reset_otp": otp,
                    "reset_otp_expiry": expiry
                }
            }
        )
        
        # Send OTP email
        try:
            send_otp_email(email, otp)
            return jsonify({
                "message": "OTP sent successfully",
                "email": email
            }), 200
        except Exception as e:
            print(f"Error sending email: {str(e)}")
            return jsonify({
                "message": "Failed to send OTP email"
            }), 500

    @app.route('/api/auth/verify-otp', methods=['POST'])
    def verify_otp():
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

    @app.route('/api/auth/reset-password', methods=['POST'])
    @jwt_required()
    def reset_password():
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

    @app.route('/api/auth/change-password', methods=['POST'])
    @jwt_required()
    def change_password():
        data = request.get_json()
        user_id = get_jwt_identity()
        
        if not data or not data.get('currentPassword') or not data.get('newPassword'):
            return jsonify({"message": "Current and new passwords are required"}), 400
        
        user = users_collection.find_one({"_id": ObjectId(user_id)})
        if not user or not check_password_hash(user['password'], data['currentPassword']):
            return jsonify({"message": "Current password is incorrect"}), 400
        
        users_collection.update_one(
            {"_id": ObjectId(user_id)},
            {"$set": {"password": generate_password_hash(data['newPassword'])}}
        )
        
        return jsonify({"message": "Password updated successfully"}), 200

    @app.route('/api/auth/user', methods=['GET'])
    @jwt_required()
    def get_user():
        current_user_id = get_jwt_identity()
        user = users_collection.find_one({"_id": ObjectId(current_user_id)})
        
        if not user:
            return jsonify({"message": "User not found"}), 404
        
        return jsonify({
            "id": str(user["_id"]),
            "firstName": user["firstName"],
            "lastName": user["lastName"],
            "email": user["email"],
            "phone": user["phone"],
            "role": user["role"],
            "deliveryPreference": user["deliveryPreference"],
            "address": user.get("address"),
            "preferredBranch": user.get("preferredBranch"),
            "birthday": user.get("birthday")
        }), 200

    @app.route('/api/auth/user', methods=['PUT'])
    @jwt_required()
    def update_user():
        current_user_id = get_jwt_identity()
        data = request.get_json()
        
        allowed_fields = {
            'firstName', 'lastName', 'phone', 'address',
            'deliveryPreference', 'preferredBranch', 'birthday'
        }
        
        update_data = {k: v for k, v in data.items() if k in allowed_fields}
        
        if not update_data:
            return jsonify({"message": "No valid fields to update"}), 400
        
        users_collection.update_one(
            {"_id": ObjectId(current_user_id)},
            {"$set": update_data}
        )
        
        return jsonify({"message": "Profile updated successfully"}), 200

    return {
        "forgot_password": forgot_password,
        "verify_otp": verify_otp,
        "reset_password": reset_password,
        "change_password": change_password,
        "get_user": get_user,
        "update_user": update_user
    }