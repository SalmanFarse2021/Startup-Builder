from crewai import Agent
from langchain_google_genai import ChatGoogleGenerativeAI
import os

class BaseAgent:
    def __init__(self, role: str, goal: str, backstory: str, tools=None):
        self.role = role
        self.goal = goal
        self.backstory = backstory
        self.tools = tools or []
        self.llm = self._get_llm()

    def _get_llm(self):
        from langchain_openai import ChatOpenAI
        return ChatOpenAI(
            model="gpt-4o-mini",
            temperature=0.7,
            openai_api_key=os.getenv("OPENAI_API_KEY")
        )

    def create(self) -> Agent:
        return Agent(
            role=self.role,
            goal=self.goal,
            backstory=self.backstory,
            verbose=False,
            allow_delegation=True,
            llm=self.llm,
            tools=self.tools
        )
