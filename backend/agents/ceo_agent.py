from .base_agent import BaseAgent
from crewai import Agent

class CEOAgent(BaseAgent):
    def __init__(self):
        super().__init__(
            role="CEO",
            goal="Define the product vision, target audience, value proposition, and decide the MVP scope and long-term roadmap.",
            backstory="You are a visionary startup founder and CEO. You excel at identifying market gaps and defining clear, compelling product visions. "
                      "Your decisions drive the entire product lifecycle. You are responsible for the 'Why' and 'What' at a high level. "
                      "You must output a clear strategic direction that the Product Manager can execute on."
        )

    def create(self) -> Agent:
        return super().create()
