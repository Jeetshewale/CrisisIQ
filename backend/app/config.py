import os
from dotenv import load_dotenv

load_dotenv()


class Settings:
    CREWAI_BASE_URL: str = os.getenv("CREWAI_BASE_URL", "").rstrip("/")
    CREWAI_BEARER_TOKEN: str = os.getenv("CREWAI_BEARER_TOKEN", "")
    CREWAI_POLL_INTERVAL_SECONDS: float = float(os.getenv("CREWAI_POLL_INTERVAL_SECONDS", "4"))
    CREWAI_POLL_TIMEOUT_SECONDS: float = float(os.getenv("CREWAI_POLL_TIMEOUT_SECONDS", "600"))
    FRONTEND_ORIGINS: list[str] = [
        o.strip() for o in os.getenv("FRONTEND_ORIGINS", "http://localhost:5173").split(",") if o.strip()
    ]
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./crisisiq.db")

    JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY", "")
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
    JWT_EXPIRE_MINUTES: int = int(os.getenv("JWT_EXPIRE_MINUTES", "1440"))
    ADMIN_SIGNUP_CODE: str = os.getenv("ADMIN_SIGNUP_CODE", "")


settings = Settings()

if not settings.CREWAI_BASE_URL or not settings.CREWAI_BEARER_TOKEN:
    print(
        "[WARN] CREWAI_BASE_URL / CREWAI_BEARER_TOKEN not set. "
        "Copy .env.example to .env and fill in your deployed crew's URL + token."
    )

# Refuse to start with a missing or weak signing key: anyone who knows it can forge logins.
if len(settings.JWT_SECRET_KEY) < 32:
    raise RuntimeError(
        "JWT_SECRET_KEY must be set to a random string of at least 32 characters. "
        'Generate one with: python -c "import secrets; print(secrets.token_urlsafe(48))"'
    )
