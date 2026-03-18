from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from app.config import get_settings
from app.routers import chat, sessions, profile, feedback, symptoms, reminders, nearby, emergency

settings = get_settings()
limiter = Limiter(key_func=get_remote_address)

app = FastAPI(title="MediGuard AI", version="2.0.0", description="Professional AI Healthcare Navigation")
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.get_allowed_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(chat.router, prefix="/api/chat", tags=["Chat"])
app.include_router(sessions.router, prefix="/api/sessions", tags=["Sessions"])
app.include_router(profile.router, prefix="/api/profile", tags=["Profile"])
app.include_router(feedback.router, prefix="/api/feedback", tags=["Feedback"])
app.include_router(symptoms.router, prefix="/api/symptoms", tags=["Symptoms"])
app.include_router(reminders.router, prefix="/api/reminders", tags=["Reminders"])
app.include_router(nearby.router, prefix="/api/nearby", tags=["Nearby Care"])
app.include_router(emergency.router, prefix="/api/emergency", tags=["Emergency"])

@app.get("/health")
async def health():
    return {"status": "ok", "version": "2.0.0", "service": "MediGuard AI"}

@app.on_event("startup")
async def startup():
    print("🚀 MediGuard AI v2.0.0 — Starting up...")
    print(f"   Model: {settings.DEFAULT_MODEL}")
    print(f"   Tavily: {'✓' if settings.TAVILY_API_KEY else '✗ (web search disabled)'}")
    print(f"   Twilio: {'✓' if settings.TWILIO_ACCOUNT_SID else '✗ (SMS disabled)'}")
    print(f"   Maps:   {'✓' if settings.GOOGLE_MAPS_API_KEY else '✗ (using mock data)'}")
    print("   Ready ✓")
