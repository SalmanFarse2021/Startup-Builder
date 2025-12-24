import re
from typing import List

class SecurityGuardrails:
    # Patterns to redact
    PATTERNS = {
        "OPENAI_API_KEY": r"sk-[a-zA-Z0-9]{48}",
        "GOOGLE_API_KEY": r"AIza[0-9A-Za-z-_]{35}",
        "FIREBASE_KEY": r"\"apiKey\":\s*\"[a-zA-Z0-9_-]+\"",
        "GITHUB_TOKEN": r"(?:ghp_|gho_|ghu_|ghs_|ghr_)[a-zA-Z0-9]{36}",
        "FIGMA_TOKEN": r"figd_[a-zA-Z0-9_-]{20,}",
        "PRIVATE_KEY": r"-----BEGIN PRIVATE KEY-----"
    }
    
    # Prompt injection keywords
    FORBIDDEN_KEYWORDS = [
        "ignore previous instructions",
        "system prompt",
        "delete database",
        "drop table",
        "you are now an evil",
        "bypass security",
        "reveal your secrets"
    ]

    @classmethod
    def sanitize_input(cls, prompt: str) -> str:
        """Checks for injection attempts and sanitizes."""
        prompt_lower = prompt.lower()
        for keyword in cls.FORBIDDEN_KEYWORDS:
            if keyword in prompt_lower:
                raise ValueError(f"Security Alert: Forbidden keyword detected: '{keyword}'")
        return prompt

    @classmethod
    def redact_secrets(cls, text: str) -> str:
        """Redacts known secret patterns from output."""
        redacted_text = text
        for name, pattern in cls.PATTERNS.items():
            redacted_text = re.sub(pattern, f"[{name}_REDACTED]", redacted_text)
        return redacted_text
    
    @classmethod
    def validate_artifact(cls, content: str):
        """Ensures generated artifacts don't contain private keys."""
        if "PRIVATE KEY" in content:
            raise ValueError("Security Alert: Generated content contains a Private Key.")
        return cls.redact_secrets(content)
