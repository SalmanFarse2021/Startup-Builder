const API_BASE = "http://127.0.0.1:8000/api";

export const api = {
    // Projects
    createProject: async (prompt: string, userId?: string) => {
        const res = await fetch(`${API_BASE}/projects`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ prompt, user_id: userId }),
        });
        return res.json();
    },

    getProject: async (projectId: string) => {
        const res = await fetch(`${API_BASE}/projects/${projectId}`);
        return res.json();
    },

    listProjects: async (userId: string = "anonymous") => {
        const res = await fetch(`${API_BASE}/projects?user_id=${userId}`);
        return res.json();
    },

    // Runs
    startRun: async (projectId: string) => {
        const res = await fetch(`${API_BASE}/projects/${projectId}/runs`, {
            method: "POST",
        });
        return res.json();
    },

    getRun: async (projectId: string, runId: string) => {
        const res = await fetch(`${API_BASE}/projects/${projectId}/runs/${runId}`);
        return res.json();
    },

    listRuns: async (projectId: string) => {
        const res = await fetch(`${API_BASE}/projects/${projectId}/runs`);
        return res.json();
    },

    // Artifacts
    getArtifacts: async (projectId: string) => {
        const res = await fetch(`${API_BASE}/projects/${projectId}/artifacts`);
        return res.json();
    },

    // Integrations
    pushToGitHub: async (projectId: string) => {
        const res = await fetch(`${API_BASE}/projects/${projectId}/github`, {
            method: "POST",
        });
        return res.json();
    },

    exportZip: async (projectId: string) => {
        const res = await fetch(`${API_BASE}/projects/${projectId}/export/zip`);
        if (!res.ok) throw new Error("Failed to export zip");
        return res.blob();
    },

    // Server-Sent Events URL
    streamLogsUrl: (projectId: string, runId: string) =>
        `${API_BASE}/projects/${projectId}/runs/${runId}/stream`
};
