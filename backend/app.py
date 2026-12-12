import os
from datetime import timedelta

from dotenv import load_dotenv
load_dotenv()  # must run before route modules read env (mailer)

from flask import Flask, jsonify, send_from_directory, json
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from pymongo import MongoClient, ASCENDING

from auth_routes import init_auth_routes
from user_routes import init_user_routes
from product_routes import product_bp
from order_routes import order_bp
from feedback_routes import feedback_bp
from customize_routes import customize_bp
from cart_routes import cart_bp
from promotion_routes import promotion_bp
from mailer import send_otp_email
from seed import seed

app = Flask(__name__, static_folder='uploads')

cors_origins = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
CORS(app, resources={r"/api/*": {"origins": cors_origins}})

os.makedirs(os.path.join(app.static_folder, 'products'), exist_ok=True)

jwt_secret = os.getenv("JWT_SECRET_KEY")
if not jwt_secret:
    print("WARNING: JWT_SECRET_KEY not set; using an insecure development key. Set it in backend/.env.")
    jwt_secret = "dev-only-insecure-key"
app.config["JWT_SECRET_KEY"] = jwt_secret
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(hours=24)
app.config["MAX_CONTENT_LENGTH"] = 4 * 1024 * 1024  # images are capped at 2MB in product_routes
jwt = JWTManager(app)

client = MongoClient(os.getenv("MONGODB_URI", "mongodb://localhost:27017/"), serverSelectionTimeoutMS=5000)
db = client[os.getenv("MONGODB_DB", "choosedae_db")]
app.config['MONGO_DB'] = db
client.admin.command("ping")  # fail fast with a clear error if MongoDB is not running
print("MongoDB connected.")

db.users.create_index([("email", ASCENDING)], unique=True)
db.products.create_index([("name", "text"), ("description", "text")])
db.orders.create_index([("userId", ASCENDING)])
db.cart.create_index([("userId", ASCENDING)])
db.feedback.create_index([("userId", ASCENDING)])
db.feedback.create_index([("createdAt", ASCENDING)])
db.customization_options.create_index([("category", ASCENDING)])
db.promotions.create_index([("code", ASCENDING)], unique=True)

seed(db)

app.register_blueprint(init_auth_routes(db.users, send_otp_email))
app.register_blueprint(init_user_routes(db.users, db.orders))
app.register_blueprint(product_bp)
app.register_blueprint(order_bp)
app.register_blueprint(feedback_bp)
app.register_blueprint(customize_bp)
app.register_blueprint(cart_bp)
app.register_blueprint(promotion_bp)


@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({"status": "ok"}), 200


@app.route('/api/uploads/<path:filename>')
def serve_static(filename):
    return send_from_directory(app.static_folder, filename)


@app.errorhandler(404)
def not_found_error(error):
    return jsonify({"message": "Resource not found"}), 404


@app.errorhandler(413)
def too_large(error):
    return jsonify({"message": "Upload is too large (max 2MB image)"}), 413


@app.errorhandler(500)
def internal_error(error):
    return jsonify({"message": "Internal server error"}), 500


@app.after_request
def add_message_alias(response):
    # Routes return {"error": ...}; the frontend reads "message". Expose both.
    if response.is_json and response.status_code >= 400:
        data = response.get_json(silent=True)
        if isinstance(data, dict) and "error" in data and "message" not in data:
            data["message"] = data["error"]
            response.set_data(json.dumps(data))
    return response


if __name__ == "__main__":
    port = int(os.getenv("PORT", 5000))
    app.run(debug=os.getenv("FLASK_DEBUG", "1") == "1", port=port, use_reloader=False)
