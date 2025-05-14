from pymongo import MongoClient

try:
    client = MongoClient("mongodb://localhost:27017/")
    db = client['choosedae_db']
    print("MongoDB connected successfully!")
except Exception as e:
    print(f"Failed to connect to MongoDB: {str(e)}")
    raise