"use client";

import { useEffect, useState, Suspense, useRef } from "react";
import { useSearchParams } from "next/navigation";
import {
    Users, Briefcase, Code, Layout, TrendingUp, CheckCircle,
    Circle, Loader2, FileText, Database, Server, Smartphone, ArrowUpRight, Plus, Github, Download
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

// Types
import { api } from "@/lib/api";

function DashboardContent() {
    const searchParams = useSearchParams();
    const projectId = searchParams.get("projectId");
    const [runId, setRunId] = useState<string | null>(null);
    const [status, setStatus] = useState("pending");
    const [agentStatus, setAgentStatus] = useState<Record<string, string>>({});
    const [logs, setLogs] = useState<{ message: string; level: string }[]>([]);
    const [artifacts, setArtifacts] = useState<any[]>([]);
    const [selectedArtifact, setSelectedArtifact] = useState<any | null>(null);
    const [loadingAction, setLoadingAction] = useState<string | null>(null);
    const artifactRef = useRef<HTMLDivElement>(null);
    const pdfZipContainerRef = useRef<HTMLDivElement>(null);

    const handleDownloadPDF = async () => {
        if (!selectedArtifact) return;

        try {
            // Find the index to get the corresponding hidden light-mode element
            const index = artifacts.findIndex(a => a === selectedArtifact);
            const element = document.getElementById(`pdf-hidden-${index}`);

            if (!element) {
                console.error("PDF Element not found");
                return;
            }

            // Dynamically import html2pdf to avoid SSR issues
            // @ts-ignore
            const html2pdf = (await import('html2pdf.js')).default;

            const opt = {
                margin: [10, 10] as [number, number],
                filename: `${selectedArtifact.title.replace(/\s+/g, '_')}.pdf`,
                image: { type: 'jpeg' as const, quality: 0.98 },
                html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
                jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' as const }
            };

            html2pdf().set(opt).from(element).save();
        } catch (e) {
            console.error("PDF Download Error", e);
            alert("Failed to generate PDF");
        }
    };

    const handleDownloadPDFZip = async () => {
        if (!projectId || !artifacts.length) return;
        setLoadingAction("pdf_zip");
        try {
            // @ts-ignore
            const html2pdf = (await import('html2pdf.js')).default;
            const JSZip = (await import('jszip')).default;
            const zip = new JSZip();

            for (let i = 0; i < artifacts.length; i++) {
                const artifact = artifacts[i];
                const element = document.getElementById(`pdf-hidden-${i}`);
                console.log(`Processing artifact ${i}: ${artifact.title}`, element);

                if (element) {
                    const opt = {
                        margin: [10, 10] as [number, number],
                        filename: `${artifact.title.replace(/\s+/g, '_')}.pdf`,
                        image: { type: 'jpeg' as const, quality: 0.98 },
                        html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false },
                        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' as const }
                    };

                    try {
                        // Use .output('blob') for better compatibility with JSZip
                        const pdfBlob = await html2pdf().set(opt).from(element).output('blob');
                        zip.file(`${artifact.title.replace(/\s+/g, '_')}.pdf`, pdfBlob);
                    } catch (pdfErr) {
                        console.error(`Error generating PDF for ${artifact.title}`, pdfErr);
                    }
                } else {
                    console.warn(`Element pdf-hidden-${i} not found`);
                }
            }

            const content = await zip.generateAsync({ type: "blob" });
            const url = URL.createObjectURL(content);
            const a = document.createElement('a');
            a.href = url;
            a.download = `project-${projectId}-pdfs.zip`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

        } catch (e) {
            console.error("PDF Zip Error", e);
            alert("Failed to generate PDF Zip: " + (e instanceof Error ? e.message : String(e)));
        } finally {
            setLoadingAction(null);
        }
    };

    // Auto-start run if projectId exists and no runId
    useEffect(() => {
        if (!projectId) return;

        const initRun = async () => {
            const data = await api.startRun(projectId);
            setRunId(data.run_id);
            setStatus(data.status);
        };

        if (!runId) initRun();
    }, [projectId, runId]);

    // Subscribe to SSE Logs
    useEffect(() => {
        if (!projectId || !runId || status === "completed" || status === "failed") return;

        const eventSource = new EventSource(api.streamLogsUrl(projectId, runId));

        eventSource.onmessage = (event) => {
            const data = JSON.parse(event.data);
            if (data.type === "log") {
                setLogs(prev => [...prev, { message: data.message, level: data.level }]);
            } else if (data.type === "agent_status") {
                setAgentStatus(data.agent_status);
            } else if (data.type === "status") {
                setStatus(data.state);
                if (data.state === "completed") {
                    eventSource.close();
                    refreshArtifacts();
                }
            }
        };

        eventSource.onerror = (e) => {
            // EventSource will automatically retry on connection loss.
            // We only close it if we want to stop retrying.
            // For now, let's keep it open and rely on the browser's backoff.
            // We'll silence the error to avoid console noise unless it's critical.
            if (eventSource.readyState === EventSource.CLOSED) {
                eventSource.close();
            }
        };

        return () => eventSource.close();
    }, [projectId, runId, status]);

    const refreshArtifacts = async () => {
        if (!projectId) return;
        const data = await api.getArtifacts(projectId);
        setArtifacts(data.artifacts || []);
    };

    const handlePushGithub = async () => {
        if (!projectId) return;
        setLoadingAction("github");
        try {
            const res = await api.pushToGitHub(projectId);
            alert(`Pushed to GitHub: ${res.repo_url}`);
        } catch (e) {
            alert("Failed to push to GitHub");
        } finally {
            setLoadingAction(null);
        }
    };

    // Sidebar Project History (Mock for now or could fetch list)
    // For MVP, we'll keep the static list but add "New Project"

    const [projects, setProjects] = useState<any[]>([]);

    useEffect(() => {
        const fetchProjects = async () => {
            const data = await api.listProjects();
            setProjects(data.projects || []);
        };
        fetchProjects();
    }, []);

    return (
        <div className="min-h-screen bg-background text-foreground flex font-sans overflow-hidden">
            {/* Sidebar */}
            <motion.div
                initial={{ x: -50, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                className="w-72 border-r border-slate-800/50 bg-slate-900/50 backdrop-blur-xl p-6 flex flex-col justify-between"
            >
                <div>
                    <div className="flex items-center gap-3 mb-10">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                            <ArrowUpRight className="w-5 h-5 text-white" />
                        </div>
                        <h2 className="text-lg font-bold tracking-tight">Startup Builder</h2>
                    </div>

                    <div className="space-y-8">
                        <a href="/" className="w-full mb-2 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white py-2 rounded-lg font-medium transition-colors text-sm">
                            <Plus className="w-4 h-4" /> New Project
                        </a>

                        {projects.length > 0 && (
                            <div>
                                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">History</h3>
                                <div className="space-y-1 max-h-32 overflow-y-auto custom-scrollbar pr-1">
                                    {projects.map(p => (
                                        <a key={p.id} href={`/dashboard?projectId=${p.id}`} className={`block text-xs px-2 py-1.5 rounded truncate transition-colors ${projectId === p.id ? "bg-indigo-500/20 text-indigo-300" : "text-slate-400 hover:text-white hover:bg-white/5"}`}>
                                            {p.name || p.prompt}
                                        </a>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div>
                            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Run Status</h3>
                            <div className={`p-4 rounded-xl border flex items-center gap-3 transition-all duration-300 ${status === "running" ? "bg-indigo-500/10 border-indigo-500/40 shadow-[0_0_20px_rgba(99,102,241,0.1)]" :
                                status === "completed" ? "bg-emerald-500/10 border-emerald-500/40 shadow-[0_0_20px_rgba(16,185,129,0.1)]" :
                                    "bg-slate-800/50 border-slate-700"
                                }`}>
                                {status === "running" ? (
                                    <div className="relative">
                                        <div className="absolute inset-0 bg-indigo-500 rounded-full animate-ping opacity-25" />
                                        <Loader2 className="w-5 h-5 animate-spin text-indigo-400 relative z-10" />
                                    </div>
                                ) : <CheckCircle className="w-5 h-5 text-emerald-400" />}
                                <div className="flex flex-col">
                                    <span className="capitalize text-sm font-semibold">{status}</span>
                                    <span className="text-xs text-slate-500 relative top-[-2px]">{(status === "running" || status === "pending") ? "Agents Working..." : "All Tasks Done"}</span>
                                </div>
                            </div>
                        </div>

                        <div>
                            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Active Agents</h3>
                            <div className="space-y-2">
                                {[
                                    { id: "ceo", label: "CEO Strategy" },
                                    { id: "pm", label: "Product Requirements" },
                                    { id: "uiux", label: "UI/UX Design" },
                                    { id: "developer", label: "Tech Architecture" },
                                    { id: "marketing", label: "Marketing Launch" }
                                ].map((agent) => {
                                    const s = agentStatus[agent.id];
                                    return (
                                        <div key={agent.id} className="flex items-center gap-3 text-sm text-slate-400 px-2 py-1.5 rounded-lg hover:bg-white/5 transition-colors cursor-default">
                                            <div className={`w-1.5 h-1.5 rounded-full ${s === "completed" ? "bg-emerald-500" : s === "running" ? "bg-indigo-400 animate-pulse" : "bg-slate-700"}`} />
                                            {agent.label}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800/50 text-xs text-slate-500">
                    <p>Project ID: <span className="font-mono text-slate-300">{projectId?.slice(0, 8)}...</span></p>
                </div>
            </motion.div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col relative">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-900/10 via-background to-background pointer-events-none" />

                {/* Header */}
                <header className="h-20 border-b border-slate-800/50 flex items-center px-8 justify-between backdrop-blur-sm z-10">
                    <div>
                        <h1 className="text-xl font-semibold text-white">Mission Control</h1>
                        <p className="text-sm text-slate-400">Monitoring real-time agent activities</p>
                    </div>
                    <div className="flex gap-4">
                        <button
                            onClick={handlePushGithub}
                            disabled={loadingAction === "github"}
                            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-medium transition-colors border border-slate-700 flex items-center gap-2"
                        >
                            {loadingAction === "github" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Github className="w-4 h-4" />}
                            Push to Git
                        </button>

                        <button
                            onClick={handleDownloadPDFZip}
                            disabled={loadingAction === "pdf_zip"}
                            className="px-4 py-2 rounded-lg bg-pink-600 hover:bg-pink-500 text-sm font-medium transition-colors shadow-lg shadow-pink-500/20 flex items-center gap-2 disabled:opacity-50"
                        >
                            {loadingAction === "pdf_zip" ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />} Download PDF Zip
                        </button>
                    </div>
                </header>

                {/* Dashboard Grid */}
                <div className="flex-1 p-8 grid grid-cols-12 gap-6 overflow-hidden z-10">

                    {/* Terminal Section */}
                    <div className="col-span-8 flex flex-col bg-[#0F1117] border border-slate-800/80 rounded-2xl overflow-hidden shadow-2xl">
                        <div className="p-3 border-b border-slate-800/80 flex items-center justify-between bg-slate-900/50">
                            <div className="flex gap-2 px-2">
                                <div className="w-3 h-3 rounded-full bg-red-500/20 border border-red-500/50" />
                                <div className="w-3 h-3 rounded-full bg-yellow-500/20 border border-yellow-500/50" />
                                <div className="w-3 h-3 rounded-full bg-green-500/20 border border-green-500/50" />
                            </div>
                            <span className="text-xs font-mono text-slate-500 flex items-center gap-2">
                                <Server className="w-3 h-3" /> agent_workflow.log
                            </span>
                            <div className="w-16" />
                        </div>
                        <div className="flex-1 p-6 font-mono text-sm overflow-y-auto space-y-3 custom-scrollbar">
                            <AnimatePresence>
                                {logs.length === 0 && (
                                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-slate-600 italic">
                                        Waiting for agents to start...
                                    </motion.div>
                                )}
                                {logs.map((log, i) => (
                                    <motion.div
                                        key={i}
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        className={`pl-3 border-l-2 leading-relaxed ${log.level === "error" ? "text-red-400 border-red-500/50" :
                                            log.level === "success" ? "text-emerald-400 border-emerald-500/50" :
                                                "text-slate-300 border-indigo-500/30"
                                            }`}
                                    >
                                        <span className="text-indigo-400 mr-2">➜</span>
                                        {log.message}
                                        {i === logs.length - 1 && <span className="inline-block w-2 h-4 bg-indigo-500 ml-2 animate-pulse align-middle" />}
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                        </div>
                    </div>

                    {/* Artifacts Section */}
                    <div className="col-span-4 flex flex-col gap-6">
                        <div className="flex-1 bg-slate-900/40 border border-slate-800/60 rounded-2xl p-6 backdrop-blur-md hover:border-slate-700/60 transition-colors">
                            <h3 className="text-sm font-bold text-slate-400 mb-6 flex items-center gap-2 uppercase tracking-wider">
                                <FileText className="w-4 h-4 text-indigo-400" /> Generated Artifacts
                            </h3>

                            <div className="space-y-3 overflow-y-auto max-h-[500px] custom-scrollbar">
                                {artifacts.length > 0 ? (
                                    <>
                                        {artifacts.map((file, i) => (
                                            <motion.div
                                                key={file.id || i}
                                                initial={{ opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={{ delay: i * 0.1 }}
                                                onClick={() => setSelectedArtifact(file)}
                                                className="group flex items-center justify-between p-3 rounded-lg bg-slate-800/40 hover:bg-slate-800/80 border border-slate-700/30 hover:border-indigo-500/30 transition-all cursor-pointer"
                                            >
                                                <div className="flex items-center gap-3 overflow-hidden">
                                                    <div className="w-8 h-8 rounded bg-indigo-500/20 flex items-center justify-center text-indigo-400 group-hover:text-white group-hover:bg-indigo-500 transition-colors flex-shrink-0">
                                                        <FileText className="w-4 h-4" />
                                                    </div>
                                                    <span className="text-sm text-slate-300 font-medium group-hover:text-white transition-colors truncate">{file.title || file.name}</span>
                                                </div>
                                                <ArrowUpRight className="w-3 h-3 text-slate-600 group-hover:text-white flex-shrink-0" />
                                            </motion.div>
                                        ))}
                                        <div className="mt-8 p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm flex items-center gap-2">
                                            <CheckCircle className="w-4 h-4" />
                                            All artifacts successfully generated.
                                        </div>
                                    </>
                                ) : (
                                    <div className="flex flex-col items-center justify-center h-40 text-slate-500 gap-3 border-2 border-dashed border-slate-800 rounded-xl">
                                        <Loader2 className="w-6 h-6 animate-spin opacity-50" />
                                        <span className="text-xs">Generating assets...</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Artifact Preview Modal */}
                <AnimatePresence>
                    {selectedArtifact && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm"
                            onClick={() => setSelectedArtifact(null)}
                        >
                            <motion.div
                                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                                animate={{ scale: 1, opacity: 1, y: 0 }}
                                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                                className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl max-h-[85vh] overflow-hidden flex flex-col shadow-2xl"
                                onClick={(e) => e.stopPropagation()}
                            >
                                <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-900/50">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-lg bg-indigo-500/20 flex items-center justify-center text-indigo-400">
                                            <FileText className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-bold text-white">{selectedArtifact.title}</h3>
                                            <span className="text-xs text-slate-500 uppercase tracking-widest">{selectedArtifact.type}</span>
                                        </div>
                                    </div>
                                    <button onClick={() => setSelectedArtifact(null)} className="p-2 hover:bg-white/5 rounded-lg transition-colors text-slate-400 hover:text-white text-xl">
                                        &times;
                                    </button>
                                </div>
                                <div className="flex-1 p-8 overflow-y-auto custom-scrollbar bg-slate-950/30">
                                    <div ref={artifactRef} className="prose prose-invert max-w-none prose-pre:bg-slate-900 prose-pre:border prose-pre:border-slate-800 prose-headings:text-indigo-300 prose-p:text-slate-300 prose-strong:text-indigo-400 prose-em:text-purple-400 prose-ul:list-disc prose-ul:text-slate-300 prose-li:marker:text-indigo-500 prose-code:text-amber-300 p-4">
                                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                            {selectedArtifact.content}
                                        </ReactMarkdown>
                                    </div>
                                </div>
                                <div className="p-4 border-t border-slate-800 flex justify-end gap-3 bg-slate-900/50">
                                    <button
                                        onClick={handleDownloadPDF}
                                        className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-medium transition-colors shadow-lg shadow-indigo-500/20 flex items-center gap-2"
                                    >
                                        <FileText className="w-4 h-4" /> Download PDF
                                    </button>
                                    <button
                                        onClick={() => {
                                            const blob = new Blob([selectedArtifact.content], { type: 'text/markdown' });
                                            const url = URL.createObjectURL(blob);
                                            const a = document.createElement('a');
                                            a.href = url;
                                            a.download = `${selectedArtifact.title.replace(/\s+/g, '_')}.md`;
                                            a.click();
                                        }}
                                        className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-medium transition-colors border border-slate-700 flex items-center gap-2"
                                    >
                                        <Download className="w-4 h-4" /> Download .md
                                    </button>
                                </div>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Hidden Off-screen Container for PDF Generation */}
                <div style={{ position: 'fixed', left: 0, top: 0, width: '800px', zIndex: -50, opacity: 0, pointerEvents: 'none' }}>
                    {artifacts.map((file, i) => (
                        <div
                            key={`pdf-hidden-${i}`}
                            id={`pdf-hidden-${i}`}
                            style={{
                                padding: '40px',
                                backgroundColor: '#ffffff',
                                color: '#0f172a',
                                fontFamily: 'sans-serif'
                            }}
                        >
                            <div style={{
                                maxWidth: '100%',
                                lineHeight: '1.6'
                            }}>
                                <style>{`
                                    #pdf-hidden-${i} h1, #pdf-hidden-${i} h2, #pdf-hidden-${i} h3 { color: #0f172a; font-weight: bold; margin-top: 1.5em; margin-bottom: 0.5em; }
                                    #pdf-hidden-${i} h1 { font-size: 2.25em; border-bottom: 1px solid #e2e8f0; padding-bottom: 0.3em; }
                                    #pdf-hidden-${i} h2 { font-size: 1.5em; }
                                    #pdf-hidden-${i} p { margin-bottom: 1em; color: #334155; }
                                    #pdf-hidden-${i} ul { list-style-type: disc; padding-left: 1.5em; margin-bottom: 1em; }
                                    #pdf-hidden-${i} li { margin-bottom: 0.5em; color: #334155; }
                                    #pdf-hidden-${i} strong { color: #0f172a; font-weight: 700; }
                                    #pdf-hidden-${i} code { background-color: #f1f5f9; padding: 0.2em 0.4em; border-radius: 4px; font-family: monospace; font-size: 0.9em; color: #0f172a; }
                                    #pdf-hidden-${i} pre { background-color: #f8fafc; padding: 1em; border-radius: 8px; overflow-x: auto; border: 1px solid #e2e8f0; }
                                    #pdf-hidden-${i} pre code { background-color: transparent; padding: 0; color: #0f172a; }
                                    #pdf-hidden-${i} blockquote { border-left: 4px solid #e2e8f0; padding-left: 1em; color: #64748b; font-style: italic; }
                                `}</style>
                                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                    {file.content}
                                </ReactMarkdown>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

export default function Dashboard() {
    return (
        <Suspense fallback={<div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">Loading...</div>}>
            <DashboardContent />
        </Suspense>
    );
}
