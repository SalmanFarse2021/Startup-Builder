import firebase_admin
from firebase_admin import credentials, firestore
import os
from datetime import datetime
from typing import Dict, Any, Optional

# Initialize Firebase Admin
cred_path = os.getenv("FIREBASE_SERVICE_ACCOUNT_PATH", "serviceAccountKey.json")
if not os.path.isabs(cred_path):
    cred_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), cred_path)

if not firebase_admin._apps:
    try:
        print(f"DEBUG: Initializing Firebase with {cred_path}")
        cred = credentials.Certificate(cred_path)
        firebase_admin.initialize_app(cred)
        print("DEBUG: Firebase initialized successfully")
    except Exception as e:
        print(f"DEBUG: Firebase initialization failed: {e}")
        raise e

db = firestore.client()

class FirebaseService:
    @staticmethod
    def create_project(prompt: str, user_id: str = "anonymous") -> str:
        """Creates a new project record."""
        doc_ref = db.collection("projects").document()
        doc_ref.set({
            "prompt": prompt,
            "name": " ".join(prompt.split(" ")[:4]) if prompt else "New Project",
            "description": prompt,
            "user_id": user_id,
            "status": "active",
            "created_at": firestore.SERVER_TIMESTAMP,
            "updated_at": firestore.SERVER_TIMESTAMP
        })
        return doc_ref.id

    @staticmethod
    def get_project(project_id: str) -> Optional[Dict[str, Any]]:
        """Retrieves a project by ID."""
        doc = db.collection("projects").document(project_id).get()
        if doc.exists:
            return doc.to_dict()
        return None

    @staticmethod
    def create_run(project_id: str) -> str:
        """Creates a new run record for a project."""
        doc_ref = db.collection("runs").document()
        doc_ref.set({
            "project_id": project_id,
            "status": "pending",
            "agent_status": {}, # Track individual agent progress
            "created_at": firestore.SERVER_TIMESTAMP,
            "started_at": firestore.SERVER_TIMESTAMP,
            "logs": []
        })
        return doc_ref.id
    
    @staticmethod
    def get_run(run_id: str) -> Optional[Dict[str, Any]]:
        """Retrieves a run by ID."""
        doc = db.collection("runs").document(run_id).get()
        if doc.exists:
            return doc.to_dict()
        return None

    @staticmethod
    def update_run_status(run_id: str, status: str, result: str = None):
        """Updates the status of a run."""
        data = {"status": status}
        if status == "completed":
            data["completed_at"] = firestore.SERVER_TIMESTAMP
        if result:
            data["result"] = result
        db.collection("runs").document(run_id).update(data)

    @staticmethod
    def save_artifact(run_id: str, type: str, content: str, title: str):
        """Saves a generated artifact (PRD, Code, etc.)."""
        # Get project_id from run
        run_doc = db.collection("runs").document(run_id).get()
        project_id = run_doc.to_dict().get("project_id") if run_doc.exists else None
        
        doc_ref = db.collection("artifacts").document()
        doc_ref.set({
            "run_id": run_id,
            "project_id": project_id,
            "type": type,
            "title": title,
            "content": content,
            "version": 1, # Minimal versioning for now
            "created_at": firestore.SERVER_TIMESTAMP
        })
        return doc_ref.id
        
    @staticmethod
    def get_artifacts(project_id: str):
        """List artifacts for a project."""
        docs = db.collection("artifacts").where("project_id", "==", project_id).stream()
        artifacts = [{"id": d.id, **d.to_dict()} for d in docs]
        return sorted(artifacts, key=lambda x: x.get("title", ""))

    @staticmethod
    def add_log(run_id: str, message: str, level: str = "info"):
        """Adds a log entry to a run."""
        db.collection("runs").document(run_id).update({
            "logs": firestore.ArrayUnion([{
                "message": message,
                "level": level,
                "timestamp": datetime.now().isoformat()
            }])
        })

    @staticmethod
    def update_agent_status(run_id: str, agent_role: str, status: str):
        """Updates the status of a specific agent within a run."""
        db.collection("runs").document(run_id).update({
            f"agent_status.{agent_role}": status
        })
