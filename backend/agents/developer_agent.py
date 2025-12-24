from .base_agent import BaseAgent
from crewai import Agent

class DeveloperAgent(BaseAgent):
    def __init__(self):
        super().__init__(
            role="Senior Developer",
            goal="Design the full-stack architecture, generate production-grade Next.js and FastAPI code, define database schema, and handle authentication.",
            backstory="You are a 10x Full Stack Engineer. You are responsible for the technical feasibility and implementation of the product. "
                      "You generate Next.js pages, Python backend APIs, and Firestore schemas. "
                      "You adhere to clean architecture and security best practices."
        )

    def create(self) -> Agent:
        return super().create()
