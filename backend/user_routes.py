from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from bson import ObjectId
from datetime import datetime, timedelta
import re
import secrets
from mailer import send_otp_email, send_custom_email

user_bp = Blueprint('users', __name__)

def init_user_routes(users_collection, orders_collection):
    def is_admin(user_id):
        user = users_collection.find_one({"_id": ObjectId(user_id)})
        return user and user.get('role') == 'admin'

    @user_bp.route('/api/admin/users', methods=['GET'])
    @jwt_required()
    def get_users():
        try:
            current_user_id = get_jwt_identity()
            if not is_admin(current_user_id):
                return jsonify({"error": "Unauthorized"}), 403

            # Get query parameters
            search = request.args.get('search', '')
            role = request.args.get('role', '')
            status = request.args.get('status', '')

            # Build query
            query = {}
            if search:
                pattern = re.escape(search)
                query['$or'] = [
                    {'firstName': {'$regex': pattern, '$options': 'i'}},
                    {'lastName': {'$regex': pattern, '$options': 'i'}},
                    {'email': {'$regex': pattern, '$options': 'i'}}
                ]
            if role:
                query['role'] = role
            if status:
                query['status'] = status

            # Get users with their order counts
            pipeline = [
                {'$match': query},
                {
                    '$lookup': {
                        'from': 'orders',
                        'localField': '_id',
                        'foreignField': 'userId',
                        'as': 'orders'
                    }
                },
                {
                    '$project': {
                        'firstName': 1,
                        'lastName': 1,
                        'email': 1,
                        'role': 1,
                        'status': {'$ifNull': ['$status', 'active']},
                        'phone': 1,
                        'createdAt': 1,
                        'lastLogin': 1,
                        'orderCount': {'$size': '$orders'},
                        'totalSpent': {
                            '$sum': '$orders.total'
                        }
                    }
                }
            ]

            users = list(users_collection.aggregate(pipeline))
            
            # Convert ObjectId to string
            for user in users:
                user['id'] = str(user['_id'])
                del user['_id']

            return jsonify(users), 200

        except Exception as e:
            return jsonify({"error": str(e)}), 500

    @user_bp.route('/api/admin/users/metrics', methods=['GET'])
    @jwt_required()
    def get_user_metrics():
        try:
            current_user_id = get_jwt_identity()
            if not is_admin(current_user_id):
                return jsonify({"error": "Unauthorized"}), 403

            total_users = users_collection.count_documents({})
            active_users = users_collection.count_documents({"status": "active"})
            suspended_users = users_collection.count_documents({"status": "suspended"})
            
            # Get new users this month
            start_of_month = datetime.utcnow().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
            new_users = users_collection.count_documents({"createdAt": {"$gte": start_of_month}})

            # Calculate average orders per user
            total_orders = orders_collection.count_documents({})
            avg_orders = round(total_orders / total_users if total_users > 0 else 0, 2)

            metrics = {
                "totalUsers": total_users,
                "activeUsers": active_users,
                "suspendedUsers": suspended_users,
                "newUsersThisMonth": new_users,
                "averageOrdersPerUser": avg_orders
            }

            return jsonify(metrics), 200

        except Exception as e:
            return jsonify({"error": str(e)}), 500

    @user_bp.route('/api/admin/users/<user_id>/role', methods=['PUT'])
    @jwt_required()
    def update_user_role(user_id):
        try:
            current_user_id = get_jwt_identity()
            if not is_admin(current_user_id):
                return jsonify({"error": "Unauthorized"}), 403

            data = request.get_json(silent=True) or {}
            if data.get('role') not in ('user', 'admin'):
                return jsonify({"error": "Role must be 'user' or 'admin'"}), 400
            if user_id == current_user_id:
                return jsonify({"error": "You cannot change your own role"}), 400

            result = users_collection.update_one(
                {"_id": ObjectId(user_id)},
                {"$set": {"role": data['role']}}
            )

            if result.matched_count == 0:
                return jsonify({"error": "User not found"}), 404

            return jsonify({"message": "User role updated successfully"}), 200

        except Exception as e:
            return jsonify({"error": str(e)}), 500

    @user_bp.route('/api/admin/users/<user_id>/status', methods=['PUT'])
    @jwt_required()
    def update_user_status(user_id):
        try:
            current_user_id = get_jwt_identity()
            if not is_admin(current_user_id):
                return jsonify({"error": "Unauthorized"}), 403

            data = request.get_json(silent=True) or {}
            if not isinstance(data.get('isActive'), bool):
                return jsonify({"error": "isActive boolean is required"}), 400
            if user_id == current_user_id:
                return jsonify({"error": "You cannot suspend your own account"}), 400

            status = "active" if data['isActive'] else "suspended"
            
            result = users_collection.update_one(
                {"_id": ObjectId(user_id)},
                {"$set": {"status": status}}
            )

            if result.matched_count == 0:
                return jsonify({"error": "User not found"}), 404

            return jsonify({"message": f"User {status} successfully"}), 200

        except Exception as e:
            return jsonify({"error": str(e)}), 500

    @user_bp.route('/api/admin/users/<user_id>', methods=['DELETE'])
    @jwt_required()
    def delete_user(user_id):
        try:
            current_user_id = get_jwt_identity()
            if not is_admin(current_user_id):
                return jsonify({"error": "Unauthorized"}), 403

            if user_id == current_user_id:
                return jsonify({"error": "You cannot delete your own account"}), 400
            result = users_collection.delete_one({"_id": ObjectId(user_id)})

            if result.deleted_count == 0:
                return jsonify({"error": "User not found"}), 404

            return jsonify({"message": "User deleted successfully"}), 200

        except Exception as e:
            return jsonify({"error": str(e)}), 500

    @user_bp.route('/api/admin/users/<user_id>/reset-password', methods=['POST'])
    @jwt_required()
    def reset_user_password(user_id):
        try:
            current_user_id = get_jwt_identity()
            if not is_admin(current_user_id):
                return jsonify({"error": "Unauthorized"}), 403

            user = users_collection.find_one({"_id": ObjectId(user_id)})
            if not user:
                return jsonify({"error": "User not found"}), 404

            # Generate and send OTP
            otp = f"{secrets.randbelow(10**6):06d}"
            expiry = datetime.utcnow() + timedelta(minutes=5)

            users_collection.update_one(
                {"_id": ObjectId(user_id)},
                {
                    "$set": {
                        "reset_otp": otp,
                        "reset_otp_expiry": expiry,
                        "reset_attempts": 0
                    }
                }
            )

            send_otp_email(user['email'], otp)

            return jsonify({"message": "Password reset email sent"}), 200

        except Exception as e:
            return jsonify({"error": str(e)}), 500

    @user_bp.route('/api/admin/users/<user_id>/email', methods=['POST'])
    @jwt_required()
    def send_email_to_user(user_id):
        try:
            current_user_id = get_jwt_identity()
            if not is_admin(current_user_id):
                return jsonify({"error": "Unauthorized"}), 403

            data = request.get_json(silent=True) or {}
            if not str(data.get('subject', '')).strip() or not str(data.get('message', '')).strip():
                return jsonify({"error": "Subject and message are required"}), 400

            user = users_collection.find_one({"_id": ObjectId(user_id)})
            if not user:
                return jsonify({"error": "User not found"}), 404

            # Send email using the custom email function
            send_custom_email(user['email'], data['subject'], data['message'])

            return jsonify({"message": "Email sent successfully"}), 200

        except Exception as e:
            return jsonify({"error": str(e)}), 500

    return user_bp