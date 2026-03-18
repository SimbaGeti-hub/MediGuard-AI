import json
import asyncio
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from fastapi.responses import StreamingResponse
from langchain_core.messages import HumanMessage, SystemMessage, AIMessage
from app.dependencies import get_current_user
from app.agent.graph import get_graph
from app.db.sessions import create_session, update_session_title
from app.db.messages import save_message, get_session_messages
from app.db.profiles import get_profile
from app.db.symptoms import save_symptom
from app.schemas.chat import ChatRequest, HITLApprovalRequest
from langchain_openai import ChatOpenAI
from app.config import get_settings as get_app_settings
from app.utils.file_processor import process_uploaded_file

app_settings = get_app_settings()
router = APIRouter()


@router.post("/stream")
async def stream_chat(
    request: ChatRequest,
    current_user: dict = Depends(get_current_user),
):
    user_id = current_user["user_id"]
    user_message = request.message.strip()
    if not user_message:
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    profile = await get_profile(user_id)
    session_id = request.session_id
    if not session_id:
        session = await create_session(user_id)
        session_id = session["id"]

    await save_message(
        session_id=session_id,
        user_id=user_id,
        role="user",
        content=user_message,
    )

    async def event_generator():
        title_task = asyncio.create_task(
            _generate_title_and_return(session_id, user_message)
        )

        graph = get_graph()
        config = {"configurable": {"thread_id": session_id}}

        initial_state = {
            "messages": [HumanMessage(content=user_message)],
            "user_id": user_id,
            "session_id": session_id,
            "user_profile": profile,
            "user_settings": {"model": app_settings.DEFAULT_MODEL},
            "long_term_memories": [],
            "language": request.language or "en",
            "file_context": "",
        }

        full_response_parts = []
        risk_level = "low"
        tokens_used = 0
        cost_usd = 0.0
        react_steps = []
        hitl_triggered = False

        try:
            async for chunk in graph.astream(
                initial_state, config=config, stream_mode="updates"
            ):
                for node_name, node_output in chunk.items():

                    if node_name == "safety_classifier":
                        emergency = node_output.get("emergency_detected", False)
                        risk_level = node_output.get("risk_level", "low")
                        if emergency:
                            yield f"data: {json.dumps({'type': 'emergency', 'risk_level': risk_level})}\n\n"
                        else:
                            yield f"data: {json.dumps({'type': 'thinking', 'message': 'Analyzing your concern...'})}\n\n"

                    elif node_name == "agent_reasoner":
                        for msg in node_output.get("messages", []):
                            if (
                                isinstance(msg, AIMessage)
                                and msg.content
                                and not getattr(msg, "tool_calls", None)
                            ):
                                content = msg.content
                                full_response_parts.append(content)
                                print(f"[Stream] Captured {len(content)} chars")
                                words = content.split(" ")
                                for i, word in enumerate(words):
                                    yield f"data: {json.dumps({'type': 'message', 'content': word + (' ' if i < len(words) - 1 else ''), 'done': False})}\n\n"
                                    await asyncio.sleep(0.018)

                        t = node_output.get("tokens_used", 0)
                        if t:
                            tokens_used = t
                            cost_usd = node_output.get("cost_usd", 0.0)
                            yield f"data: {json.dumps({'type': 'token_update', 'tokens': t, 'cost': cost_usd})}\n\n"

                        steps = node_output.get("react_steps", [])
                        if steps:
                            react_steps = steps

                    elif node_name == "tool_executor":
                        for tool_name in node_output.get("tool_results", {}).keys():
                            yield f"data: {json.dumps({'type': 'tool_use', 'tool': tool_name})}\n\n"

                    elif node_name == "hitl_checkpoint":
                        hitl_triggered = node_output.get("hitl_triggered", False)
                        if node_output.get("hitl_required"):
                            yield f"data: {json.dumps({'type': 'hitl_required', 'reason': node_output.get('hitl_reason', ''), 'session_id': session_id})}\n\n"

                    elif node_name == "response_formatter":
                        detected = node_output.get("detected_symptoms", [])
                        if detected:
                            await save_symptom(user_id, session_id, detected, risk_level)

            final_response = " ".join(full_response_parts).strip()
            print(f"[Stream] Final response: {len(final_response)} chars")

            if final_response:
                await save_message(
                    session_id=session_id,
                    user_id=user_id,
                    role="assistant",
                    content=final_response,
                    agent_steps=react_steps,
                    tokens_used=tokens_used,
                    cost_usd=cost_usd,
                    model_used=app_settings.DEFAULT_MODEL,
                    risk_level=risk_level,
                    hitl_triggered=hitl_triggered,
                )
                print(f"[Saved] assistant → session {session_id}")
            else:
                print(f"[ERROR] No response captured for session {session_id}")

            try:
                new_title = await asyncio.wait_for(title_task, timeout=8.0)
                if new_title:
                    yield f"data: {json.dumps({'type': 'title_updated', 'session_id': session_id, 'title': new_title})}\n\n"
            except asyncio.TimeoutError:
                pass

            yield f"data: {json.dumps({'type': 'done', 'session_id': session_id})}\n\n"

        except Exception as e:
            print(f"[Stream error] {e}")
            import traceback
            traceback.print_exc()
            yield f"data: {json.dumps({'type': 'error', 'message': str(e)})}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
            "Access-Control-Allow-Origin": "*",
        },
    )


@router.post("/upload")
async def upload_file_for_analysis(
    file: UploadFile = File(...),
    session_id: str = Form(None),
    language: str = Form("en"),
    current_user: dict = Depends(get_current_user),
):
    user_id = current_user["user_id"]

    if file.size and file.size > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large. Maximum 10MB.")

    file_bytes = await file.read()
    processed = await process_uploaded_file(file_bytes, file.filename, file.content_type)

    profile = await get_profile(user_id)
    if not session_id:
        session = await create_session(user_id)
        session_id = session["id"]

    if processed["file_type"] == "image":
        prompt_message = f"The patient uploaded a medical image ({file.filename}). Please analyze it."
        file_context = f"[IMAGE UPLOADED: {file.filename}]"
    else:
        text = processed["text_content"]
        prompt_message = f"The patient uploaded a medical document ({file.filename}). Please analyze and explain it in plain language."
        file_context = f"DOCUMENT CONTENT:\n{text}"

    await save_message(
        session_id=session_id,
        user_id=user_id,
        role="user",
        content=f"[Uploaded file: {file.filename}] Please analyze this.",
    )

    async def event_generator():
        title_task = asyncio.create_task(
            _generate_title_and_return(session_id, f"Analysis of {file.filename}")
        )

        graph = get_graph()
        config = {"configurable": {"thread_id": session_id + "_file"}}

        if processed["file_type"] == "image":
            messages = [HumanMessage(content=[
                {"type": "image_url", "image_url": {"url": f"data:{file.content_type};base64,{processed['base64_content']}"}},
                {"type": "text", "text": "Please analyze this medical image. Describe findings and provide relevant medical context."},
            ])]
        else:
            messages = [HumanMessage(content=prompt_message)]

        initial_state = {
            "messages": messages,
            "user_id": user_id,
            "session_id": session_id,
            "user_profile": profile,
            "user_settings": {"model": "gpt-4o"},
            "long_term_memories": [],
            "language": language,
            "file_context": file_context,
        }

        full_response_parts = []

        try:
            async for chunk in graph.astream(initial_state, config=config, stream_mode="updates"):
                for node_name, node_output in chunk.items():
                    if node_name == "agent_reasoner":
                        for msg in node_output.get("messages", []):
                            if (
                                isinstance(msg, AIMessage)
                                and msg.content
                                and not getattr(msg, "tool_calls", None)
                            ):
                                content = msg.content
                                full_response_parts.append(content)
                                words = content.split(" ")
                                for i, word in enumerate(words):
                                    yield f"data: {json.dumps({'type': 'message', 'content': word + (' ' if i < len(words) - 1 else ''), 'done': False})}\n\n"
                                    await asyncio.sleep(0.018)

            final_response = " ".join(full_response_parts).strip()
            if final_response:
                await save_message(
                    session_id=session_id,
                    user_id=user_id,
                    role="assistant",
                    content=final_response,
                    model_used="gpt-4o",
                )
                print(f"[Saved] file upload → session {session_id}")

            try:
                new_title = await asyncio.wait_for(title_task, timeout=8.0)
                if new_title:
                    yield f"data: {json.dumps({'type': 'title_updated', 'session_id': session_id, 'title': new_title})}\n\n"
            except asyncio.TimeoutError:
                pass

            yield f"data: {json.dumps({'type': 'done', 'session_id': session_id})}\n\n"

        except Exception as e:
            print(f"[Upload error] {e}")
            yield f"data: {json.dumps({'type': 'error', 'message': str(e)})}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
            "Access-Control-Allow-Origin": "*",
        },
    )


@router.get("/{session_id}/messages")
async def get_messages(
    session_id: str,
    current_user: dict = Depends(get_current_user),
):
    messages = await get_session_messages(session_id, current_user["user_id"])
    return {"messages": messages}


@router.post("/hitl/approve")
async def approve_hitl(
    request: HITLApprovalRequest,
    current_user: dict = Depends(get_current_user),
):
    graph = get_graph()
    config = {"configurable": {"thread_id": request.session_id}}
    graph.update_state(config, {"hitl_approved": request.approved, "hitl_required": False})
    return {"status": "approved" if request.approved else "rejected"}


@router.post("/doctor-summary/{session_id}")
async def generate_doctor_summary(
    session_id: str,
    current_user: dict = Depends(get_current_user),
):
    messages = await get_session_messages(session_id, current_user["user_id"])
    if not messages:
        raise HTTPException(status_code=404, detail="No messages found")

    conversation = "\n".join([
        f"{m['role'].upper()}: {m['content']}" for m in messages
    ])

    llm = ChatOpenAI(model="gpt-4o", temperature=0, api_key=app_settings.OPENAI_API_KEY)
    response = await llm.ainvoke([
        SystemMessage(content="You are a medical scribe. Generate a structured clinical summary."),
        HumanMessage(content=f"""Generate a structured doctor's summary from this conversation:

{conversation}

Format as:
**Chief Complaint:**
**Reported Symptoms:**
**Duration:**
**Severity:**
**Relevant History:**
**Medications Mentioned:**
**AI Assessment:**
**Recommended Follow-up:**
**Questions for Doctor:**"""),
    ])

    return {"summary": response.content, "session_id": session_id}


async def _generate_title_and_return(session_id: str, first_message: str) -> str:
    try:
        from app.db.supabase import get_supabase_client
        client = get_supabase_client()

        result = client.table("chat_sessions").select("title").eq("id", session_id).execute()
        current = result.data[0].get("title", "") if result.data else ""
        if current not in ["", "New Conversation", None]:
            return current

        llm = ChatOpenAI(
            model="gpt-4o-mini",
            temperature=0,
            max_tokens=15,
            api_key=app_settings.OPENAI_API_KEY,
        )

        response = await llm.ainvoke([
            HumanMessage(
                content=(
                    "Write a 3-5 word title for this health question. "
                    "Return ONLY the title, no punctuation, no quotes:\n"
                    f"{first_message[:200]}"
                )
            )
        ])

        title = response.content.strip().strip('"').strip("'")[:60]
        if title:
            await update_session_title(session_id, title)
            print(f"[Title] '{title}' → {session_id}")
            return title

    except Exception as e:
        print(f"[Title error] {e}")

    return ""