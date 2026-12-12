from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime
from bson import ObjectId
from mailer import send_custom_email, smtp_configured

FEEDBACK_STATUSES = ('pending', 'read', 'replied', 'resolved')
ISSUE_TYPES = ('general', 'order', 'product', 'delivery', 'payment', 'account', 'suggestion', 'other')

feedback_bp = Blueprint('feedback', __name__)

@feedback_bp.route('/api/admin/feedback', methods=['GET'])
@jwt_required()
def get_all_feedback():
    try:
        db = current_app.config['MONGO_DB']
        user_id = get_jwt_identity()
        
        # Check if user is admin
        user = db.users.find_one({"_id": ObjectId(user_id)})
        if not user or user.get('role') != 'admin':
            return jsonify({"error": "Unauthorized"}), 403

        # Aggregate feedback with user details
        feedback = list(db.feedback.aggregate([
            {
                "$lookup": {
                    "from": "users",
                    "localField": "userId",
                    "foreignField": "_id",
                    "as": "user"
                }
            },
            {"$unwind": {"path": "$user", "preserveNullAndEmptyArrays": True}},
            {
                "$project": {
                    "_id": 1,
                    "subject": 1,
                    "message": 1,
                    "issueType": 1,
                    "priority": 1,
                    "status": 1,
                    "response": 1,
                    "createdAt": 1,
                    "user": {
                        "firstName": 1,
                        "lastName": 1,
                        "email": 1
                    }
                }
            },
            {"$sort": {"createdAt": -1}}
        ]))

        # Convert ObjectId to string
        for item in feedback:
            item['_id'] = str(item['_id'])

        return jsonify(feedback), 200

    except Exception as e:
        print(f"Error fetching feedback: {str(e)}")
        return jsonify({"error": "Failed to fetch feedback"}), 500

@feedback_bp.route('/api/feedback/submit', methods=['POST'])
@jwt_required()
def submit_feedback():
    try:
        user_id = get_jwt_identity()
        data = request.get_json(silent=True) or {}
        message = str(data.get('message', '')).strip()
        subject = str(data.get('subject', '')).strip() or 'General Feedback'
        if len(message) < 10:
            return jsonify({"error": "Message must be at least 10 characters"}), 400
        if len(message) > 2000 or len(subject) > 150:
            return jsonify({"error": "Message is too long"}), 400
        issue_type = data.get('issueType', 'general')
        if issue_type not in ISSUE_TYPES:
            issue_type = 'other'

        db = current_app.config['MONGO_DB']
        
        feedback = {
            "userId": ObjectId(user_id),
            "subject": subject,
            "message": message,
            "issueType": issue_type,
            "priority": data.get('priority') if data.get('priority') in ('low', 'normal', 'high') else 'normal',
            "status": "pending",
            "createdAt": datetime.utcnow()
        }
        
        result = db.feedback.insert_one(feedback)
        
        return jsonify({
            "message": "Feedback submitted successfully",
            "id": str(result.inserted_id)
        }), 201
        
    except Exception as e:
        print(f"Error submitting feedback: {str(e)}")
        return jsonify({"error": "Failed to submit feedback"}), 500

@feedback_bp.route('/api/admin/feedback/<feedback_id>/status', methods=['PUT'])
@jwt_required()
def update_feedback_status(feedback_id):
    try:
        user_id = get_jwt_identity()
        db = current_app.config['MONGO_DB']
        
        # Check if user is admin
        user = db.users.find_one({"_id": ObjectId(user_id)})
        if not user or user.get('role') != 'admin':
            return jsonify({"error": "Unauthorized"}), 403
            
        data = request.get_json(silent=True) or {}
        if data.get('status') not in FEEDBACK_STATUSES:
            return jsonify({"error": f"Status must be one of: {', '.join(FEEDBACK_STATUSES)}"}), 400

        result = db.feedback.update_one(
            {"_id": ObjectId(feedback_id)},
            {"$set": {"status": data['status']}}
        )

        if result.matched_count == 0:
            return jsonify({"error": "Feedback not found"}), 404
            
        return jsonify({"message": "Status updated successfully"}), 200
        
    except Exception as e:
        print(f"Error updating feedback status: {str(e)}")
        return jsonify({"error": "Failed to update status"}), 500

@feedback_bp.route('/api/admin/feedback/<feedback_id>/reply', methods=['POST'])
@jwt_required()
def reply_to_feedback(feedback_id):
    try:
        user_id = get_jwt_identity()
        db = current_app.config['MONGO_DB']
        
        # Check if user is admin
        user = db.users.find_one({"_id": ObjectId(user_id)})
        if not user or user.get('role') != 'admin':
            return jsonify({"error": "Unauthorized"}), 403
            
        data = request.get_json(silent=True) or {}
        reply = str(data.get('response', '')).strip()
        if not reply:
            return jsonify({"error": "Response is required"}), 400

        result = db.feedback.update_one(
            {"_id": ObjectId(feedback_id)},
            {
                "$set": {
                    "response": reply,
                    "status": "replied",
                    "repliedAt": datetime.utcnow()
                }
            }
        )

        if result.matched_count == 0:
            return jsonify({"error": "Feedback not found"}), 404
            
        # Get feedback details to send email
        feedback = db.feedback.find_one({"_id": ObjectId(feedback_id)})
        if feedback:
            user = db.users.find_one({"_id": feedback['userId']})
            if user and smtp_configured():
                try:
                    send_custom_email(user['email'], f"Re: {feedback.get('subject', 'Your message')}", reply)
                except Exception as mail_error:
                    print(f"Reply saved but email failed: {mail_error}")

        return jsonify({"message": "Reply sent successfully"}), 200

        
    except Exception as e:
        print(f"Error sending reply: {str(e)}")
        return jsonify({"error": "Failed to send reply"}), 500


@feedback_bp.route('/api/feedback/mine', methods=['GET'])
@jwt_required()
def my_feedback():
    db = current_app.config['MONGO_DB']
    items = list(db.feedback.find({"userId": ObjectId(get_jwt_identity())}).sort("createdAt", -1))
    return jsonify([{
        "id": str(f['_id']),
        "subject": f.get('subject', ''),
        "message": f.get('message', ''),
        "issueType": f.get('issueType', 'general'),
        "status": f.get('status', 'pending'),
        "response": f.get('response'),
        "createdAt": f['createdAt'].isoformat() + 'Z' if f.get('createdAt') else None,
    } for f in items]), 200
