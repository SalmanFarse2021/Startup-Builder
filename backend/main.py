from fastapi import FastAPI, BackgroundTasks, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import Optional, List
import json
import asyncio
import time
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
import os
from dotenv import load_dotenv

load_dotenv()

from services.firebase_service import FirebaseService, db, firestore
from workflows.startup_workflow import StartupWorkflow
from services.github_service import GitHubService
from services.figma_service import FigmaService
from utils.security import SecurityGuardrails

limiter = Limiter(key_func=get_remote_address)
app = FastAPI(title="Startup Builder API", version="1.0.0")
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Pydantic Models ---

class CreateProjectRequest(BaseModel):
    prompt: str
    name: Optional[str] = None
    user_id: Optional[str] = "anonymous"
@app.get("/health")
def health_check():
    return {"status": "ok"}

class ProjectResponse(BaseModel):
    id: str
    name: str
    status: str
    created_at: str

class RunResponse(BaseModel):
    id: str
    status: str
    message: str

class ArtifactResponse(BaseModel):
    id: str
    type: str
    name: str
    url: str

# --- Background Tasks ---

def run_workflow_background(run_id: str, prompt: str):
    """Executes the AI workflow and updates status/logs."""
    try:
        FirebaseService.update_run_status(run_id, "running")
        FirebaseService.add_log(run_id, "System: Initializing Agent Swarm...", "info")
        
        # Initialize workflow
        workflow = StartupWorkflow()
        
        # Execute workflow
        result = asyncio.run(workflow.run(prompt, run_id))
        
        # Validate & Sanitize Output
        sanitized_result = SecurityGuardrails.validate_artifact(str(result))
        
        # Save Final Result
        FirebaseService.save_artifact(run_id, "markdown", sanitized_result, "Final Implementation Plan")
        
        FirebaseService.update_run_status(run_id, "completed", sanitized_result)
        FirebaseService.add_log(run_id, "System: Workflow Completed Successfully.", "success")
        
    except Exception as e:
        import traceback
        error_details = traceback.format_exc()
        print(f"Workflow Error: {error_details}")
        FirebaseService.update_run_status(run_id, "failed", str(e))
        FirebaseService.add_log(run_id, f"System: Error - {str(e)}", "error")
        # Log more details if it's a known error type
        if "Errno 5" in str(e):
             FirebaseService.add_log(run_id, "System Hint: This often happens when background tasks try to write to stdout. Verbose logging has been disabled to prevent this.", "warning")

# --- Routes ---

@app.get("/")
def read_root():
    return {"message": "Startup Builder API v1.0.1"}

# 1. Project Management

@app.post("/api/projects", response_model=ProjectResponse, status_code=201)
# @limiter.limit("5/minute")
def create_project(req: CreateProjectRequest, request: Request):
    # Security: Sanitize Input
    try:
        clean_prompt = SecurityGuardrails.sanitize_input(req.prompt)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
        
    project_id = FirebaseService.create_project(clean_prompt, req.user_id)
    return {
        "id": project_id,
        "name": req.name or "New Project",
        "status": "created",
        "created_at": "now"
    }

@app.get("/api/projects")
def list_projects(user_id: Optional[str] = "anonymous"):
    """List all projects for a user."""
    # Simplified query without order_by
    projects_ref = db.collection("projects").where("user_id", "==", user_id).stream()
    return {"projects": [{"id": p.id, **p.to_dict()} for p in projects_ref]}

@app.get("/api/projects/{project_id}")
def get_project(project_id: str):
    project = FirebaseService.get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return {"id": project_id, **project}

# 2. Workflow Orchestration

@app.post("/api/projects/{project_id}/runs", status_code=202)
# @limiter.limit("3/minute")
def start_run(project_id: str, background_tasks: BackgroundTasks, request: Request):
    doc = FirebaseService.get_project(project_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Project not found")
    
    run_id = FirebaseService.create_run(project_id)
    prompt = doc.get("prompt", "")
    
    background_tasks.add_task(run_workflow_background, run_id, prompt)
    
    return {"run_id": run_id, "status": "pending", "message": "Agents initializing..."}

@app.get("/api/projects/{project_id}/runs")
def list_runs(project_id: str):
    # Temporarily remove order_by
    runs_ref = db.collection("runs").where("project_id", "==", project_id).stream()
    return {"runs": [{"id": r.id, **r.to_dict()} for r in runs_ref]}

@app.get("/api/projects/{project_id}/runs/{run_id}")
def get_run(project_id: str, run_id: str):
    run = FirebaseService.get_run(run_id)
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")
    return {"id": run_id, **run}

# 3. Streaming Logs (SSE)

@app.get("/api/projects/{project_id}/runs/{run_id}/stream")
async def stream_logs(project_id: str, run_id: str):
    """Streams logs and status updates to the frontend via SSE."""
    async def event_generator():
        yield f"data: {json.dumps({'type': 'status', 'state': 'connected'})}\n\n"
        last_log_count = 0
        last_agent_status = {}
        
        last_heartbeat = time.time()
        while True:
            run = FirebaseService.get_run(run_id)
            if not run:
                yield f"data: {json.dumps({'type': 'error', 'message': 'Run not found'})}\n\n"
                break
                
            status = run.get("status")
            logs = run.get("logs", [])
            agent_status = run.get("agent_status", {})
            
            current_time = time.time()
            
            # Emit new logs
            if len(logs) > last_log_count:
                new_logs = logs[last_log_count:]
                for log in new_logs:
                    clean_msg = SecurityGuardrails.redact_secrets(log.get("message"))
                    payload = {
                        "type": "log",
                        "message": clean_msg,
                        "level": log.get("level", "info"),
                        "timestamp": log.get("timestamp")
                    }
                    yield f"data: {json.dumps(payload)}\n\n"
                    last_heartbeat = current_time
                last_log_count = len(logs)

            # Emit agent status changes
            if agent_status != last_agent_status:
                yield f"data: {json.dumps({'type': 'agent_status', 'agent_status': agent_status})}\n\n"
                last_agent_status = agent_status.copy()
                last_heartbeat = current_time
            
            if status == "completed":
                yield f"data: {json.dumps({'type': 'status', 'state': 'completed'})}\n\n"
                break
            
            if status == "failed":
                yield f"data: {json.dumps({'type': 'status', 'state': 'failed', 'error': run.get('result')})}\n\n"
                break
            
            # Heartbeat to keep connection alive
            if current_time - last_heartbeat > 15:
                yield f"data: {json.dumps({'type': 'heartbeat', 'timestamp': current_time})}\n\n"
                last_heartbeat = current_time
                
            await asyncio.sleep(1)

    return StreamingResponse(event_generator(), media_type="text/event-stream")

# 4. Artifacts

@app.get("/api/projects/{project_id}/artifacts")
def list_artifacts(project_id: str):
    artifacts = FirebaseService.get_artifacts(project_id)
    # Security: Ensure no secrets in listed snippets (if applied)
    return {"artifacts": artifacts}

@app.get("/api/projects/{project_id}/export/zip")
def export_zip(project_id: str):
    import io
    import zipfile
    
    artifacts = FirebaseService.get_artifacts(project_id)
    if not artifacts:
         raise HTTPException(status_code=404, detail="No artifacts found for this project")
         
    zip_buffer = io.BytesIO()
    with zipfile.ZipFile(zip_buffer, "w", zipfile.ZIP_DEFLATED) as zip_file:
        for artifact in artifacts:
            filename = artifact.get("title", "artifact").replace(" ", "_") + ".md"
            content = artifact.get("content", "")
            zip_file.writestr(filename, content)
            
    zip_buffer.seek(0)
    
    return StreamingResponse(
        iter([zip_buffer.getvalue()]), 
        media_type="application/zip",
        headers={"Content-Disposition": f"attachment; filename=project-{project_id}.zip"}
    )

# 5. Integrations

@app.post("/api/projects/{project_id}/github")
@limiter.limit("1/minute")
def push_to_github(project_id: str, request: Request):
    doc = FirebaseService.get_project(project_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Project not found")
        
    prompt = doc.get("prompt", "startup")
    repo_name = prompt.replace(" ", "-").lower()[:20] + "-startup"
    
    repo_url = GitHubService.create_repo(repo_name)
    result = GitHubService.push_code(repo_url, {"README.md": f"# {prompt}\n\nGenerated by Startup Builder"})
    
    return {"repo_url": repo_url, "status": result}

@app.post("/api/projects/{project_id}/figma")
@limiter.limit("1/minute")
def generate_figma(project_id: str, request: Request):
    doc = FirebaseService.get_project(project_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Project not found")
        
    prompt = doc.get("prompt", "startup")
    file_url = FigmaService.create_file(prompt)
    
    return {"file_url": file_url}
