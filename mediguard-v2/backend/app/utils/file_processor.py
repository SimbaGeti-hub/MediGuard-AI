import base64
import io
from PIL import Image
import pypdf

async def extract_text_from_pdf(file_bytes: bytes) -> str:
    reader = pypdf.PdfReader(io.BytesIO(file_bytes))
    text = ""
    for page in reader.pages:
        text += page.extract_text() or ""
    return text.strip()

async def process_image_for_vision(file_bytes: bytes, media_type: str) -> str:
    return base64.b64encode(file_bytes).decode("utf-8")

async def process_uploaded_file(file_bytes: bytes, filename: str, content_type: str) -> dict:
    text_content = ""
    base64_content = ""
    file_type = "unknown"

    if content_type == "application/pdf" or filename.endswith(".pdf"):
        file_type = "pdf"
        text_content = await extract_text_from_pdf(file_bytes)
    elif content_type.startswith("image/"):
        file_type = "image"
        base64_content = await process_image_for_vision(file_bytes, content_type)
    elif content_type in ["text/plain", "text/csv"] or filename.endswith((".txt", ".csv")):
        file_type = "text"
        text_content = file_bytes.decode("utf-8", errors="ignore")

    return {
        "file_type": file_type,
        "filename": filename,
        "text_content": text_content[:8000] if text_content else "",
        "base64_content": base64_content,
        "content_type": content_type,
        "size_bytes": len(file_bytes),
    }
