import os
import secrets
from pathlib import Path
from dotenv import load_dotenv


# Load .env file from backend directory
base_dir = Path(__file__).resolve().parent.parent
load_dotenv(base_dir / ".env")


class Settings:
    PORT: int = int(os.getenv("PORT", "8000"))
    HOST: str = os.getenv("HOST", "127.0.0.1")
    MONGODB_URI: str = os.getenv("MONGODB_URI", "mongodb://localhost:27017/wellvian")
    DB_NAME: str = os.getenv("DB_NAME", "wellvian")
    GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "")
    GROQ_MODEL: str = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
    GOOGLE_CLIENT_ID: str = os.getenv("GOOGLE_CLIENT_ID", "")
    # A random fallback avoids shipping a known signing key. Set JWT_SECRET in
    # backend/.env to keep existing sessions valid across server restarts.
    JWT_SECRET: str = os.getenv("JWT_SECRET") or secrets.token_urlsafe(32)
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
    ADMIN_EMAIL: str = os.getenv("ADMIN_EMAIL", "")
    ADMIN_PASSWORD: str = os.getenv("ADMIN_PASSWORD", "")


settings = Settings()
