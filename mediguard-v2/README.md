# MediGuard AI v2.0.0

## Features
- 🤖 GPT-4o + LangGraph ReAct Agent
- 🌐 Live web search via Tavily
- 📁 File upload (PDFs, images, lab results)
- 🗣️ Voice input (Web Speech API)
- 🌍 8 languages (EN, LG, SW, FR, AR, PT, ES, RW)
- 🌙 Dark/Light mode
- 📊 Health dashboard & symptom trends
- 💊 Medication reminders
- 🗺️ Nearby care finder
- 📋 Doctor handoff summary
- 🚨 Emergency detection + SMS alerts
- 🔒 Rate limiting & auth

## Setup

### 1. Backend
```
cd backend
py -3.11 -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env    # Fill in your keys
uvicorn app.main:app --reload
```

### 2. Frontend
```
cd frontend
npm install
copy .env.local.example .env.local    # Fill in your keys
npm run dev
```

### 3. Supabase
Run migrations 001-007 in order in the SQL Editor.

### Required Keys
- SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY (from supabase.com → Settings → API)
- OPENAI_API_KEY (from platform.openai.com)
- TAVILY_API_KEY (from tavily.com — free tier)

### Optional Keys
- TWILIO_* (SMS emergency alerts)
- GOOGLE_MAPS_API_KEY (real-time nearby care)
