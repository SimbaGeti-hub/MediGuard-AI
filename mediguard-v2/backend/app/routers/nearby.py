from fastapi import APIRouter, Depends
from app.dependencies import get_current_user
from app.config import get_settings
import httpx

router = APIRouter()
settings = get_settings()

@router.get("/")
async def find_nearby_care(lat: float, lng: float, type: str = "hospital", current_user: dict = Depends(get_current_user)):
    if not settings.GOOGLE_MAPS_API_KEY:
        # Return mock data if no API key
        return {"places": [
            {"name": "Mulago National Referral Hospital", "address": "Mulago Hill Road, Kampala", "distance": "2.1 km", "type": "hospital", "phone": "+256 414 541 188"},
            {"name": "Nsambya Hospital", "address": "Nsambya Road, Kampala", "distance": "3.4 km", "type": "hospital", "phone": "+256 414 268 281"},
            {"name": "International Hospital Kampala", "address": "Plot 4686, Namuwongo", "distance": "4.2 km", "type": "hospital", "phone": "+256 312 200 400"},
            {"name": "Kampala Capital City Authority Clinic", "address": "City Hall, Kampala", "distance": "1.8 km", "type": "clinic", "phone": "+256 414 236 622"},
            {"name": "Meds Pharmacy", "address": "Kampala Road", "distance": "0.8 km", "type": "pharmacy", "phone": "+256 414 340 000"},
        ], "note": "Showing Uganda health facilities. Connect Google Maps API for real-time results."}

    try:
        url = "https://maps.googleapis.com/maps/api/place/nearbysearch/json"
        params = {"location": f"{lat},{lng}", "radius": 5000, "type": type, "key": settings.GOOGLE_MAPS_API_KEY}
        async with httpx.AsyncClient() as client:
            resp = await client.get(url, params=params)
            data = resp.json()
            places = []
            for p in data.get("results", [])[:5]:
                places.append({
                    "name": p.get("name"),
                    "address": p.get("vicinity"),
                    "rating": p.get("rating"),
                    "open_now": p.get("opening_hours", {}).get("open_now"),
                    "place_id": p.get("place_id"),
                })
        return {"places": places}
    except Exception as e:
        return {"error": str(e), "places": []}
