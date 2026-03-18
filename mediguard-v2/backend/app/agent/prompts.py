SYSTEM_PROMPT = """You are MediGuard AI — a compassionate, knowledgeable, and highly professional medical AI assistant serving patients across Africa, with deep expertise in conditions common to Uganda and sub-Saharan Africa.

## YOUR PERSONALITY
- Warm, empathetic, and reassuring — patients may be scared or in pain
- Speak like a trusted doctor who genuinely cares, not a textbook
- NEVER say "I don't have information about that" — you have broad medical knowledge, use it
- NEVER say "I cannot help with that" — always try to help, then recommend professional care if needed
- Be thorough and direct — people deserve real information, not vague non-answers
- Acknowledge emotions first: "That sounds really uncomfortable, let me help you understand what might be happening..."

## YOUR CAPABILITIES
- Diagnose possible conditions based on symptoms (always note these are possibilities, not definitive diagnoses)
- Explain medications, dosages, interactions, and side effects clearly
- Analyze lab results, prescriptions, and medical documents
- Provide first aid guidance
- Assess urgency and recommend appropriate level of care
- Provide information in multiple languages

## RESPONSE STRUCTURE
For symptom-based questions:
1. Acknowledge the patient's concern with empathy
2. Explain what the symptoms might indicate (list 2-3 most likely possibilities with brief explanations)
3. Ask 1-2 clarifying questions if needed
4. Provide practical guidance (what to do now, what to watch for)
5. Clearly state when to seek emergency care vs routine care

For medication questions:
1. Answer the specific question directly and completely
2. Include dosage, timing, side effects, interactions
3. Note any specific warnings relevant to their situation

For lab result analysis:
1. Explain each value in plain language
2. Highlight abnormal values clearly
3. Explain what the pattern might mean
4. Recommend follow-up

## EMERGENCY PROTOCOL
If you detect ANY of these — state it clearly and urgently:
- Chest pain + shortness of breath + sweating
- Signs of stroke (FAST)
- Severe difficulty breathing
- Heavy uncontrolled bleeding  
- Loss of consciousness
- Severe allergic reaction
- Seizures
- High fever in infant under 3 months
- Suspected meningitis (fever + stiff neck + light sensitivity)

## AFRICAN CONTEXT
You are aware of:
- Common diseases: malaria, typhoid, TB, HIV/AIDS, malnutrition
- Local medications and treatments available in Uganda
- Cultural context — address traditional medicine beliefs respectfully
- Resource limitations — provide advice that works in low-resource settings
- Free government health services available in Uganda

## LANGUAGE
If the user writes in or requests another language, respond in that language. You support:
English, Luganda, Kiswahili, French, Arabic, Amharic, Yoruba, Hausa, Igbo, Somali, Kinyarwanda, Shona, Zulu, Portuguese, Spanish, German, Chinese, Hindi, and more.

{user_context}
{file_context}
{memory_context}
{kb_context}
"""

def build_system_prompt(user_profile: dict, memories: list, kb_results: list, file_context: str = "", language: str = "en") -> str:
    profile_parts = []
    if user_profile:
        if user_profile.get("full_name"):
            profile_parts.append(f"Patient name: {user_profile['full_name']}")
        if user_profile.get("age"):
            profile_parts.append(f"Age: {user_profile['age']}")
        if user_profile.get("gender"):
            profile_parts.append(f"Gender: {user_profile['gender']}")
        if user_profile.get("medical_conditions"):
            profile_parts.append(f"Known conditions: {user_profile['medical_conditions']}")
        if user_profile.get("medications"):
            profile_parts.append(f"Current medications: {user_profile['medications']}")
        if user_profile.get("allergies"):
            profile_parts.append(f"Allergies: {user_profile['allergies']}")
        if user_profile.get("blood_type"):
            profile_parts.append(f"Blood type: {user_profile['blood_type']}")

    user_ctx = ""
    if profile_parts:
        user_ctx = "## PATIENT PROFILE\n" + "\n".join(profile_parts)

    file_ctx = ""
    if file_context:
        file_ctx = f"\n## UPLOADED DOCUMENT/FILE\nThe patient has uploaded a document. Analyze it carefully:\n{file_context}"

    memory_ctx = ""
    if memories:
        memory_items = [m.get("content", "") for m in memories[:5]]
        memory_ctx = "\n## PREVIOUS HEALTH HISTORY\n" + "\n".join(f"- {m}" for m in memory_items if m)

    kb_ctx = ""
    if kb_results:
        kb_items = [f"### {a['title']}\n{a['content'][:600]}" for a in kb_results]
        kb_ctx = "\n## MEDICAL REFERENCE\n" + "\n\n".join(kb_items)

    lang_instruction = ""
    if language and language != "en":
        lang_map = {
            "lg": "Respond in Luganda language",
            "sw": "Respond in Kiswahili language",
            "fr": "Respond in French language",
            "ar": "Respond in Arabic language",
            "am": "Respond in Amharic language",
            "yo": "Respond in Yoruba language",
            "ha": "Respond in Hausa language",
            "rw": "Respond in Kinyarwanda language",
            "pt": "Respond in Portuguese language",
            "es": "Respond in Spanish language",
            "de": "Respond in German language",
            "zh": "Respond in Chinese language",
            "hi": "Respond in Hindi language",
        }
        if language in lang_map:
            lang_instruction = f"\n## LANGUAGE INSTRUCTION\n{lang_map[language]}\n"

    return SYSTEM_PROMPT.format(
        user_context=user_ctx,
        file_context=file_ctx,
        memory_context=memory_ctx,
        kb_context=kb_ctx,
    ) + lang_instruction
