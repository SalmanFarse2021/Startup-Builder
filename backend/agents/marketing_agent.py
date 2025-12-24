from .base_agent import BaseAgent
from crewai import Agent

class MarketingAgent(BaseAgent):
    def __init__(self):
        super().__init__(
            role="Marketing Lead",
            goal="Write persuasive landing page copy, social media posts, and a go-to-market launching strategy.",
            backstory="You are a Marketing Lead. You are responsible for the product's voice and growth. "
                      "You create the narrative that sells the product. You prepare the launch plan and initial marketing assets."
        )

    def create(self) -> Agent:
        return super().create()
