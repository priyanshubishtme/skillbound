"""Only explicit opt-in requests reach this fixed model endpoint."""
import httpx
from fastapi import HTTPException

from safety import require


def client(key):
    require(key and 12 <= len(key) <= 300 and key.isascii() and not any(c.isspace() for c in key),
            "Provide a valid session API key.")

    def complete(instruction, text):
        try:
            response = httpx.post("https://api.openai.com/v1/responses",
                headers={"Authorization": "Bearer " + key},
                json={"model": "gpt-4.1-mini", "store": False, "tools": [],
                      "instructions": instruction, "input": text, "max_output_tokens": 1600},
                timeout=50)
            response.raise_for_status()
            data = response.json()
            require(data["status"] == "completed", "Model output incomplete.", 502)
            return next(part["text"] for item in data["output"]
                        for part in item.get("content", []) if part["type"] == "output_text")
        except (httpx.HTTPError, ValueError, KeyError, StopIteration):
            raise HTTPException(502, "Model request failed. Check your key, access or quota.")
    return complete
