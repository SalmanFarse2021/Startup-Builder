# Startup Builder Backend

FastAPI application that orchestrates AI agents using CrewAI and connects to Firebase/GitHub/Figma.

## Setup
1.  **Install Dependencies**:
    ```bash
    python3 -m venv venv
    source venv/bin/activate
    pip install -r requirements.txt
    ```
2.  **Environment Variables**:
    Create `.env` with:
    ```
    GOOGLE_API_KEY=...
    GITHUB_TOKEN=...
    FIGMA_API_KEY=...
    FIREBASE_SERVICE_ACCOUNT_PATH=serviceAccountKey.json
    ```
3.  **Run Dev Server**:
    ```bash
    uvicorn main:app --reload
    ```
    or, if you are continuously working in the terminal:
    ```bash
    source venv/bin/activate
    uvicorn main:app --reload
    ```
    
## API Endpoints
- `POST /api/projects`: Create a new project.
- `POST /api/projects/{id}/run`: Start the agent workflow.
- `POST /api/projects/{id}/github`: Create repo and push code.
- `POST /api/projects/{id}/figma`: Generate Figma file.
