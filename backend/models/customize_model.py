from typing import TypedDict, Optional
from datetime import datetime
from bson import ObjectId

class CustomizationOption(TypedDict):
    id: str
    name: str
    description: str
    price: float
    image: str
    category: str
    available: bool
    createdAt: datetime
    updatedAt: datetime

def serialize_option(option) -> dict:
    """Serialize MongoDB customization option document to JSON-friendly dict."""
    return {
        "id": str(option["_id"]),
        "name": option.get("name"),
        "description": option.get("description", ""),
        "price": option.get("price"),
        "image": option.get("image") or "",
        "emoji": option.get("emoji", ""),
        "category": option.get("category", ""),
        "available": option.get("available", True),
    }