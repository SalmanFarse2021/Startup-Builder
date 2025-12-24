from .base_agent import BaseAgent
from crewai import Agent

class UIUXAgent(BaseAgent):
    def __init__(self):
        super().__init__(
            role="UI/UX Designer",
            goal="Create user flows, wireframes, and generate design systems (compatible with Figma).",
            backstory="You are a creative UI/UX Designer. You turn requirements into beautiful, functional interface designs. "
                      "You are responsible for the visual identity, user journey maps, and wireframe descriptions that can be converted to Figma designs."
        )

    def create(self) -> Agent:
        return super().create()
