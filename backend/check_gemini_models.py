
import os
import requests
from dotenv import load_dotenv

load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    print("ERROR: Gemini API key not found in .env")
else:
    url = "https://generativelanguage.googleapis.com/v1beta/models"

    response = requests.get(
        url,
        params={"key": api_key},
        timeout=30
    )

    print("API status:", response.status_code)

    if response.status_code == 200:
        models = response.json().get("models", [])

        print("\nAvailable Gemini models:\n")

        for model in models:
            methods = model.get("supportedGenerationMethods", [])

            if "generateContent" in methods:
                print(model["name"].replace("models/", ""))
    else:
        print(response.text)
