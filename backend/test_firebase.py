import firebase_admin
from firebase_admin import credentials, firestore
import os
from dotenv import load_dotenv

load_dotenv()

cred_path = os.getenv("FIREBASE_SERVICE_ACCOUNT_PATH")
print(f"Testing Firebase with: {cred_path}")

try:
    cred = credentials.Certificate(cred_path)
    firebase_admin.initialize_app(cred)
    db = firestore.client()
    print("Connection successful!")
    
    # Test query
    docs = db.collection("projects").limit(1).get()
    print(f"Query successful! Found {len(docs)} documents.")
except Exception as e:
    print(f"Error: {e}")
    import traceback
    traceback.print_exc()
