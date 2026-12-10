import os
import secrets
from pathlib import Path
from dotenv import load_dotenv


# Load .env file from backend directory
base_dir = Path(__file__).resolve().parent.parent
load_dotenv(base_dir / ".env")


class Settings:
    ENV: str = os.getenv("ENV", "development")
    ALLOWED_ORIGINS: str = os.getenv("ALLOWED_ORIGINS", "http://localhost:8000,http://127.0.0.1:8000,http://localhost:5500,http://127.0.0.1:5500")
    PORT: int = int(os.getenv("PORT", "8000"))
    HOST: str = os.getenv("HOST", "127.0.0.1")
    MONGODB_URI: str = os.getenv("MONGODB_URI", "mongodb://localhost:27017/wellvian")
    DB_NAME: str = os.getenv("DB_NAME", "wellvian")
    GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "")
    GROQ_MODEL: str = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
    # A random fallback avoids shipping a known signing key. Set JWT_SECRET in
    # backend/.env to keep existing sessions valid across server restarts.
    JWT_SECRET: str = os.getenv("JWT_SECRET") or secrets.token_urlsafe(32)
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
    ADMIN_EMAIL: str = os.getenv("ADMIN_EMAIL", "")
    ADMIN_PASSWORD: str = os.getenv("ADMIN_PASSWORD", "")
    FRONTEND_URL: str = os.getenv("FRONTEND_URL", "http://127.0.0.1:8000")
    SMTP_HOST: str = os.getenv("SMTP_HOST", "")
    SMTP_PORT: int = int(os.getenv("SMTP_PORT", "587") or "587")
    SMTP_USER: str = os.getenv("SMTP_USER", "")
    SMTP_PASSWORD: str = os.getenv("SMTP_PASSWORD", "").replace(" ", "")
    SMTP_FROM: str = os.getenv("SMTP_FROM", "")

    def __init__(self) -> None:
        if self.ENV == "production":
            placeholders = {"", "changeme", "your-secret-key", "replace-me", "admin@example.com", "your_jwt_secret"}
            raw_jwt = os.getenv("JWT_SECRET", "").strip()
            if not raw_jwt or raw_jwt.lower() in placeholders or "placeholder" in raw_jwt.lower():
                raise RuntimeError("JWT_SECRET must be set to a non-placeholder value in production")
            if not self.ADMIN_EMAIL.strip() or self.ADMIN_EMAIL.strip().lower() in placeholders or "placeholder" in self.ADMIN_EMAIL.lower():
                raise RuntimeError("ADMIN_EMAIL must be set to a non-placeholder value in production")
            if not self.ADMIN_PASSWORD.strip() or self.ADMIN_PASSWORD.strip().lower() in placeholders or "placeholder" in self.ADMIN_PASSWORD.lower():
                raise RuntimeError("ADMIN_PASSWORD must be set to a non-placeholder value in production")


settings = Settings()
