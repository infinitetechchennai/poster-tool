import os
from dotenv import load_dotenv
from pydantic_settings import BaseSettings

# Load environment variables from backend/.env or root .env
_backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
_backend_env = os.path.join(_backend_dir, ".env")
_root_env = os.path.join(_backend_dir, "..", ".env")

if os.path.exists(_backend_env):
    load_dotenv(_backend_env)
elif os.path.exists(_root_env):
    load_dotenv(_root_env)
else:
    load_dotenv()

class Settings(BaseSettings):
    PROJECT_NAME: str = "InfiniteTech AI Poster Studio"
    VERSION: str = "2.1.0"
    
    # Database
    PGDATABASE: str = os.environ.get("PGDATABASE", "ai_img")
    PGUSER: str = os.environ.get("PGUSER", "postgres")
    PGPASSWORD: str = os.environ.get("PGPASSWORD", "1234")
    PGHOST: str = os.environ.get("PGHOST", "localhost")
    PGPORT: str = os.environ.get("PGPORT", "5432")
    
    # Google Chrome Binary (Headless Rendering)
    CHROME_BIN: str = os.environ.get("CHROME_BIN", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
    
    # Groq AI Service (Server-side Only — Never expose to client!)
    GROQ_API_KEY: str = os.environ.get("GROQ_API_KEY", "")
    GROQ_MODEL: str = os.environ.get("GROQ_MODEL", "qwen/qwen3.8-27b")
    
    # Pollinations AI
    POLLINATIONS_API_KEY: str = os.environ.get("POLLINATIONS_API_KEY", "")
    POLLINATIONS_BASE_URL: str = os.environ.get("POLLINATIONS_BASE_URL", "https://gen.pollinations.ai")
    POLLINATIONS_DEFAULT_MODEL: str = os.environ.get("POLLINATIONS_DEFAULT_MODEL", "black-forest-labs/flux.1-schnell")

    # Google Business Profile OAuth 2.0 & API (Server-side Only — Never expose secrets!)
    GOOGLE_CLIENT_ID: str = os.environ.get("GOOGLE_CLIENT_ID", "")
    GOOGLE_CLIENT_SECRET: str = os.environ.get("GOOGLE_CLIENT_SECRET", "")
    GOOGLE_REDIRECT_URI: str = os.environ.get("GOOGLE_REDIRECT_URI", "http://127.0.0.1:8000/api/google/oauth/callback")
    GOOGLE_OAUTH_SCOPES: str = os.environ.get(
        "GOOGLE_OAUTH_SCOPES",
        "https://www.googleapis.com/auth/business.manage openid email"
    )
    PUBLIC_BASE_URL: str = os.environ.get("PUBLIC_BASE_URL", "")
    FRONTEND_URL: str = os.environ.get("FRONTEND_URL", "http://localhost:5173")
    
    # Paths
    BASE_DIR: str = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
    ASSETS_DIR: str = os.path.join(BASE_DIR, "assets")
    TEMPLATES_DIR: str = os.path.join(BASE_DIR, "templates")
    OUTPUT_DIR: str = os.path.join(BASE_DIR, "output_posters")
    GENERATED_IMAGES_DIR: str = os.path.join(ASSETS_DIR, "generated-images")

    @property
    def db_config(self):
        return {
            "dbname": self.PGDATABASE,
            "user": self.PGUSER,
            "password": self.PGPASSWORD,
            "host": self.PGHOST,
            "port": self.PGPORT
        }

settings = Settings()
