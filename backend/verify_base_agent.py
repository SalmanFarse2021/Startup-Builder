from agents.base_agent import BaseAgent
from dotenv import load_dotenv
import os

load_dotenv()

print("Testing Gemini connection via BaseAgent...")
try:
    agent_base = BaseAgent(
        role="Tester",
        goal="Confirm if the LLM is working",
        backstory="You are a system tester."
    )
    agent = agent_base.create()
    
    # Try a simple prompt
    # Note: agent.execute_task is more complex, let's just test the llm directly
    llm = agent_base.llm
    response = llm.invoke("Hello, are you working? Please respond with 'YES' if you are.")
    print(f"Response: {response.content}")
    if "YES" in response.content.upper():
        print("SUCCESS: Gemini is working!")
    else:
        print(f"Partial Success: Gemini responded but not as expected: {response.content}")
except Exception as e:
    print(f"FAILURE: {e}")
