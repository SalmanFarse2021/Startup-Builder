import requests
import os
from dotenv import load_dotenv

load_dotenv()

key = os.getenv("OPENAI_API_KEY")
url = "https://api.openai.com/v1/chat/completions"
headers = {
    "Authorization": f"Bearer {key}",
    "Content-Type": "application/json"
}
payload = {
    "model": "gpt-4o-mini",
    "messages": [{"role": "user", "content": "Hello"}]
}
try:
    response = requests.post(url, headers=headers, json=payload)
    print(f"OpenAI Status: {response.status_code}")
    if response.status_code == 200:
        print(f"  SUCCESS!")
        print(f"  Response: {response.json()['choices'][0]['message']['content']}")
    else:
        print(f"  Fail: {response.json().get('error', {}).get('message')}")
except Exception as e:
    print(f"  Error: {e}")
