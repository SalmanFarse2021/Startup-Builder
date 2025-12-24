from agents.base_agent import BaseAgent
from langchain_google_genai import ChatGoogleGenerativeAI
from dotenv import load_dotenv
import os

load_dotenv()
google_api_key = os.getenv("GOOGLE_API_KEY")

models_to_try = [
    "gemini-2.0-flash",
    "gemini-1.5-flash",
    "gemini-1.5-flash-latest",
    "gemini-pro-latest",
    "gemini-2.0-flash-lite",
    "gemini-2.5-flash"
]

for model in models_to_try:
    print(f"Testing Gemini model: {model}...")
    try:
        llm = ChatGoogleGenerativeAI(
            model=model,
            google_api_key=google_api_key,
            temperature=0.7
        )
        response = llm.invoke("Hello, are you working? Please respond with 'YES' if you are.")
        print(f"  Response: {response.content}")
        if "YES" in response.content.upper():
            print(f"  SUCCESS: {model} is working!")
            break
    except Exception as e:
        print(f"  FAILURE for {model}: {e}")
