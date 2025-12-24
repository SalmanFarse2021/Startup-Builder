"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Sparkles, Box, Code, Component, Megaphone, Terminal, Zap } from "lucide-react";
import { motion } from "framer-motion";

import { api } from "@/lib/api";

export default function Home() {
  const [idea, setIdea] = useState("");
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idea.trim()) return;

    setLoading(true);
    try {
      // Use the centralized API wrapper
      const data = await api.createProject(idea);
      if (data && data.id) {
        router.push(`/dashboard?projectId=${data.id}`);
      } else {
        throw new Error("Invalid response from server");
      }
    } catch (error) {
      console.error("Error creating project:", error);
      alert("Failed to connect to backend. Please ensure the backend server is running on port 8000.");
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen relative overflow-hidden flex flex-col items-center justify-center">
      {/* Dynamic Background */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[20%] w-[500px] h-[500px] bg-indigo-600/20 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[20%] w-[500px] h-[500px] bg-purple-600/20 rounded-full blur-[120px]" />
        <div className="absolute top-[40%] left-[50%] translate-x-[-50%] w-[800px] h-[400px] bg-blue-500/10 rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 w-full max-w-4xl px-6 flex flex-col items-center text-center mt-20">

        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-semibold tracking-wide uppercase mb-8"
        >
          <Sparkles className="w-3 h-3" />
          <span>AI-Powered Venture Builder</span>
        </motion.div>

        {/* Hero Title */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="text-5xl md:text-7xl font-bold tracking-tight mb-8 text-white"
        >
          Build your next startup <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400">
            at the speed of thought.
          </span>
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto mb-12 leading-relaxed font-light"
        >
          From napkin sketch to deployed MVP. Our autonomous agent swarm handles the <span className="text-slate-200 font-medium">Strategy</span>, <span className="text-slate-200 font-medium">Design</span>, and <span className="text-slate-200 font-medium">Code</span>—so you can focus on the vision.
        </motion.p>

        {/* Input Form */}
        <motion.form
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          onSubmit={handleSubmit}
          className="w-full max-w-xl relative group z-30"
        >
          <div className="relative flex items-center bg-slate-900/50 backdrop-blur-sm rounded-xl p-1.5 border border-slate-700/50 focus-within:border-indigo-500/50 focus-within:ring-2 focus-within:ring-indigo-500/10 transition-all shadow-xl">
            <input
              type="text"
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              placeholder="What are you building today?"
              className="flex-1 bg-transparent border-none outline-none text-white px-5 py-3 placeholder:text-slate-500 text-lg font-normal"
              disabled={loading}
              autoFocus
            />
            <button
              type="submit"
              disabled={loading || !idea.trim()}
              className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3 rounded-lg font-semibold transition-all shadow-lg hover:shadow-indigo-500/20 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>Start Building</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
          <p className="mt-4 text-xs text-slate-500">
            Try: "A marketplace for vintage cameras" or "SaaS for dental clinics"
          </p>
        </motion.form>

        {/* Feature Cards Carousel */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-4 w-full"
        >
          {[
            { title: "CEO Agent", icon: Box, desc: "Bootstraps Strategy", color: "text-indigo-400" },
            { title: "Product Agent", icon: Terminal, desc: "Writes the PRD", color: "text-emerald-400" },
            { title: "Design Agent", icon: Component, desc: "Crafts the UI", color: "text-pink-400" },
            { title: "Dev Agent", icon: Code, desc: "Deploys Code", color: "text-cyan-400" }
          ].map((item, i) => (
            <div key={i} className="group p-5 rounded-xl bg-slate-900/40 border border-slate-800/60 hover:border-slate-700 hover:bg-slate-800/40 transition-all cursor-default text-left">
              <div className={`mb-3 ${item.color}`}>
                <item.icon className="w-6 h-6" />
              </div>
              <h3 className="font-semibold text-slate-200 text-sm mb-0.5">{item.title}</h3>
              <p className="text-xs text-slate-500">{item.desc}</p>
            </div>
          ))}
        </motion.div>
      </div>
    </main>
  );
}
