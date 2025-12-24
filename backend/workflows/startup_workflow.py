from crewai import Task, Crew, Process
from agents.ceo_agent import CEOAgent
from agents.product_manager_agent import ProductManagerAgent
from agents.developer_agent import DeveloperAgent
from agents.ui_ux_agent import UIUXAgent
from agents.marketing_agent import MarketingAgent
import asyncio
import json

class StartupWorkflow:
    def __init__(self):
        self.ceo = CEOAgent().create()
        self.pm = ProductManagerAgent().create()
        self.dev = DeveloperAgent().create()
        self.uiux = UIUXAgent().create()
        self.marketing = MarketingAgent().create()

    async def run(self, product_idea: str, run_id: str):
        """
        Orchestrates the startup creation process with Firebase tracking.
        """
        from services.firebase_service import FirebaseService
        
        # --- Step 1: Strategy & Requirements ---
        FirebaseService.update_agent_status(run_id, "ceo", "running")
        FirebaseService.add_log(run_id, "CEO: Defining strategic vision...", "info")
        
        task_strategy = Task(
            description=f"Analyze ID: '{product_idea}'. Output strategic vision, MVP scope, and target audience.",
            expected_output="Markdown Strategic Vision Doc",
            agent=self.ceo
        )

        crew_phase_1a = Crew(
            agents=[self.ceo],
            tasks=[task_strategy],
            verbose=False
        )
        result_strategy = crew_phase_1a.kickoff()
        FirebaseService.update_agent_status(run_id, "ceo", "completed")
        FirebaseService.save_artifact(run_id, "markdown", str(result_strategy), "1. Strategic Vision")

        # PM Phase
        FirebaseService.update_agent_status(run_id, "pm", "running")
        FirebaseService.add_log(run_id, "PM: Creating Product Requirements Document (PRD)...", "info")
        
        task_requirements = Task(
            description="Create a PRD with User Stories, API endpoints, and Database Schema based on the Strategy.",
            expected_output="Markdown PRD",
            agent=self.pm,
            context=[task_strategy]
        )

        crew_phase_1b = Crew(
            agents=[self.pm],
            tasks=[task_requirements],
            verbose=False
        )
        result_prd = crew_phase_1b.kickoff()
        FirebaseService.update_agent_status(run_id, "pm", "completed")
        FirebaseService.save_artifact(run_id, "markdown", str(result_prd), "2. PRD")
        
        # --- Step 2: Design & Engineering (PARALLEL) ---
        FirebaseService.update_agent_status(run_id, "uiux", "running")
        FirebaseService.update_agent_status(run_id, "developer", "running")
        FirebaseService.add_log(run_id, "Design & Engineering: Working in parallel...", "info")
        
        # Define Tasks
        task_design = Task(
            description="Create a Design System (Colors, Typography) and Wireframe descriptions for the MVP based on the PRD.",
            expected_output="Markdown Design System Spec",
            agent=self.uiux,
            context=[task_requirements] 
        )

        task_architecture = Task(
            description="Generate the full-stack code structure and key file contents (main.py, page.tsx) based on the PRD.",
            expected_output="Markdown Technical Design & Code Snippets",
            agent=self.dev,
            context=[task_requirements]
        )
        
        # Define Separate Crews for Parallel Execution
        crew_design = Crew(agents=[self.uiux], tasks=[task_design], verbose=False)
        crew_tech = Crew(agents=[self.dev], tasks=[task_architecture], verbose=False)

        # Execute in parallel
        async def run_design():
            res = crew_design.kickoff()
            FirebaseService.update_agent_status(run_id, "uiux", "completed")
            FirebaseService.save_artifact(run_id, "markdown", str(res), "3. Design System")
            return res

        async def run_tech():
            res = crew_tech.kickoff()
            FirebaseService.update_agent_status(run_id, "developer", "completed")
            FirebaseService.save_artifact(run_id, "markdown", str(res), "4. Technical Design")
            return res

        # Run both
        results = await asyncio.gather(run_design(), run_tech())
        result_design, result_arch = results[0], results[1]

        # --- Step 3: Marketing ---
        FirebaseService.update_agent_status(run_id, "marketing", "running")
        FirebaseService.add_log(run_id, "Marketing: Preparing launch package...", "info")
        
        task_marketing = Task(
            description="Create a Landing Page Copy and Social Media Launch Plan based on the Strategy and Design.",
            expected_output="Markdown Launch Package",
            agent=self.marketing,
            context=[task_strategy, task_design]
        )
        
        crew_phase_3 = Crew(
            agents=[self.marketing],
            tasks=[task_marketing],
            verbose=False
        )
        result_marketing = crew_phase_3.kickoff()
        FirebaseService.update_agent_status(run_id, "marketing", "completed")
        FirebaseService.save_artifact(run_id, "markdown", str(result_marketing), "5. Marketing Package")
        
        # Final Aggregation
        return self._compile_artifacts([
            task_strategy.output, 
            task_requirements.output, 
            task_design.output, 
            task_architecture.output, 
            task_marketing.output
        ])

    def _compile_artifacts(self, outputs):
        """Merges all outputs into a single cohesive report."""
        compiler_result = "# 🚀 Startup Launch Package\n\n"
        
        sections = [
            "## 1. CEO Strategy",
            "## 2. Product Requirements",
            "## 3. Design System",
            "## 4. Technical Architecture",
            "## 5. Marketing Plan"
        ]
        
        for i, output in enumerate(outputs):
            # content = output.raw_output if hasattr(output, 'raw_output') else str(output)
            # CrewAI TaskOutput object handling
            content = str(output)
            compiler_result += f"{sections[i]}\n\n{content}\n\n---\n\n"
            
        return compiler_result
