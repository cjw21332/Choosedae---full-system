from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from flask_jwt_extended import JWTManager, get_jwt_identity, jwt_required
from pymongo import MongoClient, ASCENDING
from datetime import datetime, timedelta
import os
from bson import ObjectId
# Import route modules
from auth_routes import init_auth_routes
from user_routes import init_user_routes
from product_routes import product_bp
from order_routes import order_bp
from feedback_routes import feedback_bp
from customize_routes import customize_bp
from mailer import send_otp_email
from werkzeug.security import generate_password_hash
from cart_routes import cart_bp



app = Flask(__name__, static_folder='uploads')
CORS(app, resources={r"/api/*": {"origins": "http://localhost:5173"}})

# Ensure upload directories exist
os.makedirs(os.path.join(app.static_folder, 'products'), exist_ok=True)

# Configuration
app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY", "your-secret-key")  # Change this in production!
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(hours=24)
jwt = JWTManager(app)


# MongoDB connection and initialization
try:
    mongo_uri = os.getenv("MONGODB_URI", "mongodb://localhost:27017/")
    client = MongoClient(mongo_uri)
    db = client["choosedae_db"]
    app.config['MONGO_DB'] = db

    print("MongoDB connected and initialized successfully!")
except Exception as e:
    print(f"MongoDB connection error: {str(e)}")
    raise

# Define collections OUTSIDE the try block so it's accessible globally
collections = {
    "users": db.users,
    "products": db.products,
    "orders": db.orders,
    "cart": db.cart,
    "password_resets": db.password_resets,
    "feedback": db.feedback,
    "customization_options": db.customization_options
}

# Create indexes
collections["users"].create_index([("email", ASCENDING)], unique=True)
collections["password_resets"].create_index([("email", ASCENDING)])
collections["password_resets"].create_index([("expiresAt", ASCENDING)], expireAfterSeconds=0)
collections["products"].create_index([("name", "text"), ("description", "text")])
collections["orders"].create_index([("userId", ASCENDING)])
collections["cart"].create_index([("userId", ASCENDING)])
collections["feedback"].create_index([("userId", ASCENDING)])
collections["feedback"].create_index([("createdAt", ASCENDING)])
collections["customization_options"].create_index([("category", ASCENDING)])
collections["customization_options"].create_index([("available", ASCENDING)])

# Insert featured products if they don't exist
existing_ids = [ObjectId("663e9824761f7c8911c1e8f7"), ObjectId("663e9824761f7c8911c1e8f8"), ObjectId("663e9824761f7c8911c1e8f9")]

# Check if products already exist
existing_products = collections["products"].find({"_id": {"$in": existing_ids}})
existing_ids_in_db = [p["_id"] for p in existing_products]

products_to_insert = [
    {
        "_id": ObjectId("663e9824761f7c8911c1e8f7"),
        "name": "Blueberry Float",
        "description": "Refreshing blueberry-flavored float with vanilla ice cream",
        "price": 55,
        "image": "/uploads/products/blueberry_float.png",
        "category": "Floats",
        "featured": True,
        "stock": 10,
        "createdAt": datetime.utcnow(),
        "updatedAt": datetime.utcnow()
    },
    {
        "_id": ObjectId("663e9824761f7c8911c1e8f8"),
        "name": "Coffee Float",
        "description": "Rich coffee float topped with creamy vanilla ice cream",
        "price": 65,
        "image": "/uploads/products/coffee_float.png",
        "category": "Floats",
        "featured": True,
        "stock": 10,
        "createdAt": datetime.utcnow(),
        "updatedAt": datetime.utcnow()
    },
    {
        "_id": ObjectId("663e9824761f7c8911c1e8f9"),
        "name": "Fries & Ice Cream Combo",
        "description": "Crispy fries served with creamy vanilla ice cream",
        "price": 59,
        "image": "/uploads/products/friesandicecreamcombo.png",
        "category": "Combo",
        "featured": True,
        "stock": 10,
        "createdAt": datetime.utcnow(),
        "updatedAt": datetime.utcnow()
    }
]

# Insert only if not already in DB
products_to_add = [p for p in products_to_insert if p["_id"] not in existing_ids_in_db]
if products_to_add:
    collections["products"].insert_many(products_to_add)
    print("Sample featured products inserted.")
else:
    print("Sample featured products already exist.")

# Add this: insert default admin user if not exists
from werkzeug.security import generate_password_hash

admin_email = "admin@choosedae.com"
if not collections["users"].find_one({"email": admin_email}):
    admin_user = {
        "email": admin_email,
        "password": generate_password_hash("admin123"),  # Always hash!
        "role": "admin",
        "createdAt": datetime.utcnow(),
        "updatedAt": datetime.utcnow(),
        "isVerified": True
    }
    collections["users"].insert_one(admin_user)
    print("Default admin user created.")
else:
    print("Admin user already exists.")

# Initialize route blueprints
auth_bp = init_auth_routes(collections["users"], send_otp_email)
user_bp = init_user_routes(collections["users"], collections["orders"])

# Register blueprints
app.register_blueprint(auth_bp)
app.register_blueprint(user_bp)
app.register_blueprint(product_bp)
app.register_blueprint(order_bp)
app.register_blueprint(feedback_bp)
app.register_blueprint(customize_bp)
app.register_blueprint(cart_bp)

@app.route('/api/health', methods=['GET', 'OPTIONS'])
def health_check():
    if request.method == 'OPTIONS':
        return jsonify({"message": "CORS preflight OK"}), 200

    return jsonify({"status": "ok"}), 200


# Serve static files (product images)
@app.route('/api/uploads/<path:filename>')
def serve_static(filename):
    return send_from_directory(app.static_folder, filename)

# Error handlers
@app.errorhandler(404)
def not_found_error(error):
    return jsonify({"message": "Resource not found"}), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({"message": "Internal server error"}), 500

if __name__ == "__main__":
    port = int(os.getenv("PORT", 5000))
    app.run(debug=True, port=port)