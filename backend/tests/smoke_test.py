"""End-to-end smoke test against a running API (python tests/smoke_test.py).
Creates a throwaway customer, exercises every main flow, then deletes it."""
import json
import os
import sys
import time
import urllib.error
import urllib.request

BASE = os.getenv("API_URL", "http://127.0.0.1:5000/api")
ADMIN = (os.getenv("ADMIN_EMAIL", "admin@choosedae.com"), os.getenv("ADMIN_PASSWORD", "admin123"))


def call(method, path, body=None, token=None):
    req = urllib.request.Request(BASE + path, method=method, data=json.dumps(body).encode() if body is not None else None)
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            return r.status, json.loads(r.read() or b"null")
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read() or b"null")


passed = 0


def check(label, cond, detail=""):
    global passed
    if not cond:
        print(f"FAIL  {label} {detail}")
        sys.exit(1)
    passed += 1
    print(f"ok    {label}")


email = f"smoke{int(time.time())}@example.com"
s, r = call("POST", "/auth/register", {"firstName": "Smoke", "lastName": "Test", "email": email, "password": "short"})
check("register rejects short password", s == 400)
s, r = call("POST", "/auth/register", {"firstName": "Smoke", "lastName": "Test", "email": email, "password": "password123",
                                       "phone": "09171234567", "address": {"street": "1 Test St", "zipCode": "1100"}})
check("register", s == 201 and r["token"], r)
user = r["token"]
s, _ = call("POST", "/auth/login", {"email": email, "password": "wrong-pass"})
check("wrong password -> 401", s == 401)
s, r = call("POST", "/auth/login", {"email": ADMIN[0], "password": ADMIN[1]})
check("admin login (was a 500)", s == 200 and r["user"]["role"] == "admin", r)
admin = r["token"]

s, products = call("GET", "/products")
check("menu has seeded products", s == 200 and len(products) >= 20)
p = next(x for x in products if x["name"] == "Coffee Float")
stock_before = p["stock"]

s, _ = call("POST", "/cart/add", {"productId": p["id"], "quantity": 0}, user)
check("cart rejects quantity 0", s == 400)
call("POST", "/cart/add", {"productId": p["id"], "quantity": 1}, user)
call("POST", "/cart/add", {"productId": p["id"], "quantity": 2}, user)
s, cart = call("GET", "/cart", None, user)
check("adding twice merges lines", len(cart) == 1 and cart[0]["quantity"] == 3, cart)

s, opts = call("GET", "/customize/options")
check("customizer options seeded", all(opts[k] for k in ("bases", "flavors", "toppings", "drizzles")))
s, _ = call("POST", "/customize/add-to-cart", {"base": opts["bases"][0]["id"], "flavors": []}, user)
check("custom sundae needs a flavor", s == 400)
sel = {"base": opts["bases"][0]["id"], "flavors": [opts["flavors"][0]["id"]], "toppings": [opts["toppings"][0]["id"]], "drizzle": None}
s, r = call("POST", "/customize/add-to-cart", sel, user)
expected = opts["bases"][0]["price"] + opts["flavors"][0]["price"] + opts["toppings"][0]["price"]
check("custom sundae priced server-side", s == 201 and r["price"] == expected, r)
s, cart = call("GET", "/cart", None, user)
check("cart holds both lines", len(cart) == 2)
s, menu = call("GET", "/products")
check("custom sundae hidden from menu", all(x["name"] != "Custom Sundae" for x in menu))

s, _ = call("POST", "/promotions/validate", {"code": "NOPE"}, user)
check("bad promo rejected", s == 404)
s, _ = call("POST", "/promotions/validate", {"code": "studentcool10"}, user)
check("promo code case-insensitive", s == 200)

items = [{"productId": c["productId"], "quantity": c["quantity"]} for c in cart]
s, _ = call("POST", "/orders", {"items": items, "deliveryPreference": "delivery", "paymentMethod": "cod",
                                "shippingAddress": {"street": "", "city": "Quezon City", "zipCode": "1100"}}, user)
check("delivery needs a street", s == 400)
s, order = call("POST", "/orders", {"items": items, "deliveryPreference": "delivery", "paymentMethod": "cod", "promoCode": "STUDENTCOOL10",
                                    "shippingAddress": {"street": "1 Test St", "barangay": "Bagbag", "city": "Quezon City", "zipCode": "1100"}}, user)
subtotal = 3 * p["price"] + expected
check("order created", s == 201 and order.get("orderId"), order)
check("server computes subtotal/discount/delivery",
      order["subtotal"] == subtotal and order["discount"] == round(subtotal * 0.10, 2) and order["shippingFee"] == 50
      and order["total"] == round(subtotal - order["discount"] + 50, 2), order)
s, cart = call("GET", "/cart", None, user)
check("cart emptied after order", cart == [])
s, after = call("GET", "/products")
check("stock decremented", next(x for x in after if x["id"] == p["id"])["stock"] == stock_before - 3)

s, mine = call("GET", "/orders", None, user)
check("order list has ids (was #undefined)", mine and mine[0]["orderId"] == order["orderId"] and mine[0]["createdAt"].endswith("Z"))
s, receipt = call("GET", f"/orders/{order['orderId']}", None, user)
check("receipt loads", s == 200 and receipt["customerName"] == "Smoke Test")
s, _ = call("GET", f"/orders/{order['orderId']}", None, admin)
check("admin can open any receipt", s == 200)

s, _ = call("POST", "/orders", {"items": [{"productId": p["id"], "quantity": 99}], "deliveryPreference": "pickup", "paymentMethod": "cash"}, user)
check("cannot oversell stock", s == 400)

s, _ = call("PUT", f"/orders/{order['orderId']}/status", {"status": "processing"}, user)
check("customer cannot change order status", s == 403)
s, _ = call("POST", f"/orders/{order['orderId']}/cancel", None, user)
check("customer cancels pending order", s == 200)
s, after = call("GET", "/products")
check("cancel restocks", next(x for x in after if x["id"] == p["id"])["stock"] == stock_before)

s, _ = call("POST", "/feedback/submit", {"subject": "Hi", "message": "short"}, user)
check("feedback needs 10+ chars", s == 400)
s, fb = call("POST", "/feedback/submit", {"subject": "Smoke", "message": "Testing the feedback loop end to end.", "issueType": "general"}, user)
check("feedback submitted", s == 201)
s, _ = call("POST", f"/admin/feedback/{fb['id']}/reply", {"response": "Thanks!"}, admin)
check("admin replies", s == 200)
s, mine = call("GET", "/feedback/mine", None, user)
check("customer sees the reply", mine and mine[0]["response"] == "Thanks!")

s, users = call("GET", "/admin/users", None, user)
check("customer blocked from admin API", s == 403)
s, users = call("GET", "/admin/users", None, admin)
uid = next(u["id"] for u in users if u["email"] == email)
s, _ = call("PUT", f"/admin/users/{uid}/status", {"isActive": False}, admin)
check("admin suspends user", s == 200)
s, r = call("POST", "/auth/login", {"email": email, "password": "password123"})
check("suspended user cannot log in", s == 403, r)
s, _ = call("POST", f"/admin/users/{uid}/reset-password", None, admin)
check("admin reset-code (was NameError)", s == 200)

s, r = call("POST", "/auth/reset-password", {"password": "hijacked123"}, user)
check("normal login token cannot reset password", s == 403)

s, promo = call("POST", "/admin/promotions", {"code": "SMOKE5", "title": "Smoke", "discount": 5, "validUntil": "2099-01-01"}, admin)
check("admin creates promotion", s == 201, promo)
s, _ = call("DELETE", f"/admin/promotions/{promo['id']}", None, admin)
check("admin deletes promotion", s == 200)

s, _ = call("DELETE", f"/admin/users/{uid}", None, admin)
check("cleanup: test user deleted", s == 200)

# Remove the order, feedback and private sundae the run created so admin views stay clean.
from bson import ObjectId
from pymongo import MongoClient
db = MongoClient(os.getenv("MONGODB_URI", "mongodb://localhost:27017/"))[os.getenv("MONGODB_DB", "choosedae_db")]
db.orders.delete_many({"userId": ObjectId(uid)})
db.feedback.delete_many({"userId": ObjectId(uid)})
db.products.delete_many({"custom": True, "ownerId": ObjectId(uid)})
db.cart.delete_many({"userId": ObjectId(uid)})
db.promotions.update_one({"code": "STUDENTCOOL10"}, {"$inc": {"timesUsed": -1}})  # undo the test order's promo use
print(f"\nAll {passed} checks passed.")
