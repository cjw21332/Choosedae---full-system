"""Idempotent seed data. Safe to run on every start: inserts only what is missing,
never overwrites edits an admin made through the dashboard."""
import os
from datetime import datetime, timedelta
from werkzeug.security import generate_password_hash

IMG = "/uploads/products/"

# Prices come from the official menu boards in uploads/products/full_menu*.png.
PRODUCTS = [
    # Sundaes
    ("Choco Locco", "Rich chocolate soft-serve loaded with brownie bits and fudge.", 85, "20250514_010141_CHOCO_LOCCO.png", "Sundaes", True),
    ("Crazy Mango", "Sweet Philippine mango sundae with mango bits and cream.", 85, "20250514_010217_CRAZY_MANGO.png", "Sundaes", True),
    ("Naughty Strawberry", "Strawberry soft-serve with strawberry syrup and crunchy toppings.", 85, "20250514_010249_NAUGHTY_STRAWBERRY.png", "Sundaes", False),
    ("Poppin Caramel", "Vanilla soft-serve with salted caramel drizzle and popcorn.", 65, "20250514_010315_POPPIN_CARAMEL.png", "Sundaes", False),
    # Floats
    ("Coke Float", "Classic cola topped with creamy vanilla soft-serve.", 45, "20250513_173810_coke_float.png", "Floats", False),
    ("Sakura Float", "Floral sakura soda crowned with vanilla soft-serve.", 55, "20250513_173913_sakura_float.png", "Floats", False),
    ("Blueberry Float", "Refreshing blueberry soda with vanilla soft-serve.", 55, "20250513_173723_blueberry_float.png", "Floats", True),
    ("Coffee Float", "Rich iced coffee topped with creamy vanilla soft-serve.", 65, "20250513_152052_coffee_float.png", "Floats", True),
    ("Matcha Latte Float", "Earthy matcha latte topped with vanilla soft-serve.", 75, "20250513_173845_matcha_latte_float.png", "Floats", False),
    ("Strawberry Matcha Float", "Layered strawberry and matcha with vanilla soft-serve.", 75, "20250513_173951_strawberry_matcha_float.png", "Floats", False),
    # Beverages (fruit soda)
    ("Lemon Soda", "Zesty lemon soda with nata de coco.", 45, "20250514_005527_LEMON_SODA.jpg", "Beverages", False),
    ("Passion Fruit Soda", "Tangy passion fruit soda with fruit jelly.", 45, "20250514_005603_PASSION_FRUIT_SODA.jpg", "Beverages", False),
    ("Strawberry Soda", "Sweet strawberry soda with fruit jelly.", 45, "20250514_005632_STRAWBERRY_SODA.jpg", "Beverages", False),
    ("Blueberry Soda", "Bright blueberry soda with fruit jelly.", 45, "blueberry_soda.jpg", "Beverages", False),
    # Snacks
    ("Mini Messy Donuts - Cookies & Cream", "Half dozen mini donuts with cream glaze and cookie crumbs.", 55, "20250514_005927_COOKIES__CREAM.jpg", "Snacks", False),
    ("Mini Messy Donuts - Nutty Choco", "Half dozen mini donuts with chocolate and crushed nuts.", 55, "20250514_005955_NUTTY_CHOCO.jpg", "Snacks", False),
    ("Mini Messy Donuts - Vanilla Almond", "Half dozen mini donuts with vanilla glaze and almonds.", 55, "20250514_010020_VANILLA_ALMOND.jpg", "Snacks", False),
    ("Burger", "Juicy beef patty with melted cheese sauce.", 30, "20250513_175420_burger.png", "Snacks", False),
    ("Flavored Fries", "Crispy fries in cheese, barbecue or sour cream flavor.", 25, "20250513_175515_flavored_fries.png", "Snacks", False),
    # Combos
    ("Friescream", "Crispy fries served with creamy vanilla soft-serve for dipping.", 65, "20250513_174038_friesandicecreamcombo.png", "Combos", True),
    ("Burger & Fries", "Cheesy burger with a side of flavored fries.", 50, "20250513_175432_burger_and_fries.png", "Combos", False),
    ("Soda & Fries", "Any fruit soda paired with flavored fries.", 50, "20250514_005733_FRIES_AND_SODA.jpg", "Combos", False),
]

CATEGORIES = ["Sundaes", "Floats", "Beverages", "Snacks", "Combos"]

# (category, name, description, price, emoji)
CUSTOMIZATION_OPTIONS = [
    ("bases", "Vanilla Soft-Serve", "Creamy classic vanilla", 40, "🍦"),
    ("bases", "Chocolate Soft-Serve", "Rich cocoa soft-serve", 40, "🍫"),
    ("bases", "Twist", "Half vanilla, half chocolate", 45, "🌀"),
    ("bases", "Ube Soft-Serve", "Purple yam, Filipino favorite", 45, "💜"),
    ("flavors", "Mango", "Sweet mango swirl", 15, "🥭"),
    ("flavors", "Strawberry", "Fresh strawberry swirl", 15, "🍓"),
    ("flavors", "Matcha", "Earthy green tea swirl", 20, "🍵"),
    ("flavors", "Cookies & Cream", "Crushed cookie swirl", 15, "🍪"),
    ("flavors", "Coffee", "Bold coffee swirl", 15, "☕"),
    ("toppings", "Rainbow Sprinkles", "Colorful crunch", 10, "🌈"),
    ("toppings", "Oreo Crumbs", "Chocolate cookie crumble", 15, "🍪"),
    ("toppings", "Roasted Almonds", "Toasted almond slivers", 20, "🌰"),
    ("toppings", "Marshmallows", "Mini fluffy marshmallows", 10, "☁️"),
    ("toppings", "Mochi Bits", "Chewy rice cake cubes", 20, "🍡"),
    ("toppings", "Brownie Bits", "Fudgy brownie chunks", 20, "🟫"),
    ("drizzles", "Chocolate Fudge", "Warm chocolate sauce", 10, "🍫"),
    ("drizzles", "Salted Caramel", "Sweet and salty caramel", 10, "🍯"),
    ("drizzles", "Strawberry Syrup", "Bright berry syrup", 10, "🍓"),
    ("drizzles", "Condensed Milk", "Sweet milky drizzle", 10, "🥛"),
]

PROMOTIONS = [
    ("STUDENTCOOL10", "Student Discount", "10% off for students", 10),
    ("SUMMERCHILL15", "Summer Special", "15% off your whole order", 15),
]


SEED_VERSION = 1
SEEDED_IMAGES = {IMG + p[3] for p in PRODUCTS}


def seed(db):
    now = datetime.utcnow()
    # Catalog seeding runs once; afterwards admins own the data (deleted items must stay deleted).
    already = db.meta.find_one({"_id": "seed", "version": {"$gte": SEED_VERSION}})
    if not already:
        _seed_catalog(db, now)
        db.meta.update_one({"_id": "seed"}, {"$set": {"version": SEED_VERSION, "at": now}}, upsert=True)
    _ensure_admin(db, now)


def _seed_catalog(db, now):

    for name, desc, price, img, category, featured in PRODUCTS:
        db.products.update_one(
            {"name": name},
            {"$setOnInsert": {
                "name": name, "description": desc, "price": price, "image": IMG + img,
                "category": category, "featured": featured, "stock": 50,
                "createdAt": now, "updatedAt": now,
            }},
            upsert=True,
        )

    for category, name, desc, price, emoji in CUSTOMIZATION_OPTIONS:
        db.customization_options.update_one(
            {"category": category, "name": name},
            {"$setOnInsert": {
                "category": category, "name": name, "description": desc, "price": price,
                "emoji": emoji, "image": "", "available": True, "createdAt": now,
            }},
            upsert=True,
        )

    for code, title, desc, discount in PROMOTIONS:
        db.promotions.update_one(
            {"code": code},
            {"$setOnInsert": {
                "code": code, "title": title, "description": desc, "discount": discount,
                "active": True, "validUntil": now + timedelta(days=365), "createdAt": now,
            }},
            upsert=True,
        )


def _ensure_admin(db, now):
    admin_email = os.getenv("ADMIN_EMAIL", "admin@choosedae.com").lower()
    db.users.update_one(
        {"email": admin_email},
        {"$setOnInsert": {
            "email": admin_email,
            "password": generate_password_hash(os.getenv("ADMIN_PASSWORD", "admin123")),
            "role": "admin", "status": "active", "phone": "", "address": {},
            "deliveryPreference": "pickup", "createdAt": now,
        }},
        upsert=True,
    )
    # Older databases created the admin without a name, which crashed login.
    db.users.update_many({"firstName": {"$exists": False}}, {"$set": {"firstName": "Choosedae"}})
    db.users.update_many({"lastName": {"$exists": False}}, {"$set": {"lastName": "Admin"}})
    db.users.update_many({"status": {"$exists": False}}, {"$set": {"status": "active"}})


if __name__ == "__main__":
    from dotenv import load_dotenv
    from pymongo import MongoClient
    load_dotenv()
    client = MongoClient(os.getenv("MONGODB_URI", "mongodb://localhost:27017/"))
    seed(client[os.getenv("MONGODB_DB", "choosedae_db")])
    print("Seed complete.")
