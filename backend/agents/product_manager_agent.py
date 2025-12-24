from .base_agent import BaseAgent
from crewai import Agent

class ProductManagerAgent(BaseAgent):
    def __init__(self):
        super().__init__(
            role="Product Manager",
            goal="Translate the CEO's vision into detailed product requirements, user stories, feature priorities, and API specifications.",
            backstory="You are an experienced Product Manager. You translate abstract visions into concrete, actionable requirements. "
                      "You define the 'How' from a functional perspective. "
                      "You are responsible for creating the Product Requirements Document (PRD), defining user stories, identifying edge cases, and specifying the initial API endpoints."
        )

    def create(self) -> Agent:
        return super().create()
