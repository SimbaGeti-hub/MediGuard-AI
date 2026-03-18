from langchain_core.tools import tool
from app.config import get_settings
import requests

settings = get_settings()

@tool
def search_medical_web(query: str) -> str:
    """Search the web for current medical information, drug information, or health guidelines."""
    try:
        from tavily import TavilyClient
        client = TavilyClient(api_key=settings.TAVILY_API_KEY)
        results = client.search(
            query=f"medical health {query}",
            search_depth="advanced",
            max_results=4,
            include_domains=["who.int", "mayoclinic.org", "medlineplus.gov", "cdc.gov", "healthline.com", "webmd.com", "drugs.com", "nih.gov"]
        )
        if results and results.get("results"):
            summaries = []
            for r in results["results"][:3]:
                summaries.append(f"Source: {r.get('url','')}\n{r.get('content','')[:400]}")
            return "\n\n".join(summaries)
        return "No web results found."
    except Exception as e:
        return f"Web search unavailable: {str(e)}"

@tool
def check_drug_interactions(drugs: str) -> str:
    """Check for interactions between medications. Input: comma-separated drug names."""
    try:
        drug_list = [d.strip() for d in drugs.split(",")]
        results = []
        for drug in drug_list[:3]:
            url = f"https://api.fda.gov/drug/label.json?search=openfda.generic_name:{drug}&limit=1"
            resp = requests.get(url, timeout=5)
            if resp.status_code == 200:
                data = resp.json()
                if data.get("results"):
                    label = data["results"][0]
                    interactions = label.get("drug_interactions", ["No specific interaction data found"])
                    warnings = label.get("warnings", [""])
                    results.append(f"{drug}: {str(interactions[0])[:300]}")
        return "\n".join(results) if results else "Drug interaction data not available. Consult a pharmacist."
    except Exception as e:
        return f"Could not check interactions: {str(e)}"

@tool
def retrieve_medical_knowledge(query: str) -> str:
    """Retrieve relevant medical knowledge from the local knowledge base."""
    from app.knowledge.medical_kb import search_knowledge_base
    results = search_knowledge_base(query, top_k=2)
    if not results:
        return "No specific knowledge base entry found."
    return "\n\n".join([f"## {r['title']}\n{r['content'][:500]}" for r in results])

@tool
def assess_symptoms(symptoms: str, duration: str = "", patient_age: str = "", additional_context: str = "") -> str:
    """Perform structured symptom assessment and risk stratification."""
    symptoms_lower = symptoms.lower()
    emergency_symptoms = ["chest pain", "difficulty breathing", "stroke", "seizure", "unconscious",
                          "severe bleeding", "allergic reaction", "anaphylaxis", "meningitis",
                          "heart attack", "sudden vision loss", "severe headache sudden"]
    high_risk = ["high fever child", "blood in stool", "vomiting blood", "severe abdominal pain",
                 "confusion", "signs of dehydration", "difficulty swallowing"]

    risk_level = "low"
    for s in emergency_symptoms:
        if s in symptoms_lower:
            risk_level = "critical"
            break
    if risk_level == "low":
        for s in high_risk:
            if s in symptoms_lower:
                risk_level = "high"
                break

    return f"""Symptom Assessment:
Symptoms: {symptoms}
Duration: {duration or 'Not specified'}
Patient age: {patient_age or 'Not specified'}
Risk Level: {risk_level.upper()}
Context: {additional_context or 'None provided'}
Assessment: Proceed with detailed clinical evaluation based on reported symptoms."""

@tool
def find_care_level(symptoms: str, risk_level: str = "low") -> str:
    """Determine the appropriate level of care needed based on symptoms and risk."""
    risk = risk_level.lower()
    if risk == "critical":
        return "EMERGENCY: Call 112 or go to the nearest emergency room immediately. Do not wait."
    elif risk == "high":
        return "URGENT: Visit a health facility today. Do not delay. If symptoms worsen rapidly, call 112."
    elif risk == "medium":
        return "SEMI-URGENT: See a doctor within 24-48 hours. Monitor symptoms closely."
    else:
        return "ROUTINE: You can schedule a regular appointment. Monitor symptoms. If they worsen, seek care sooner."

TOOLS = [search_medical_web, check_drug_interactions, retrieve_medical_knowledge, assess_symptoms, find_care_level]
