import os
import sys
from pymongo import MongoClient

# Database config
MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
DATABASE_NAME = os.getenv("DATABASE_NAME", "annotation_studio")

# Client initialization
client = None
db = None

def init_db():
    global client, db
    try:
        client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=2000)
        # Verify connection
        client.server_info()
        db = client[DATABASE_NAME]
        print(f"Successfully connected to MongoDB at {MONGO_URI}, database: {DATABASE_NAME}")
    except Exception as e:
        print(f"Error connecting to MongoDB: {e}", file=sys.stderr)
        # Create a mock database or exit depending on desired strictness. We will fall back gracefully or let it fail.
        db = None

def get_db():
    global db
    if db is None:
        init_db()
    return db
