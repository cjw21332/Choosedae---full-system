from typing import TypedDict, Optional
from datetime import datetime
from bson import ObjectId

class Product(TypedDict):
    name: str
    description: str
    price: float
    image: str
    category: str
    featured: bool
    stock: int
    createdAt: datetime
    updatedAt: datetime

def serialize_product(product) -> dict:
    """Serialize MongoDB product document to JSON-friendly dict."""
    return {
        "id": str(product.get("_id", "")),
        "name": product.get("name", ""),
        "description": product.get("description", ""),
        "price": product.get("price", 0),
        "image": product.get("image", ""),
        "category": product.get("category", ""),
        "featured": product.get("featured", False),
        "stock": product.get("stock", 0),
        "createdAt": product.get("createdAt").isoformat() if product.get("createdAt") else None,
        "updatedAt": product.get("updatedAt").isoformat() if product.get("updatedAt") else None
    }