import os
import shutil
from fastapi import APIRouter, File, UploadFile, HTTPException
from pydantic import BaseModel
from app.services.rag_service import rag_service
from app.core.config import settings

router = APIRouter()

class QueryRequest(BaseModel):
    question: str

class QueryResponse(BaseModel):
    answer: str

class StatusResponse(BaseModel):
    status: str
    openai_configured: bool
    gemini_configured: bool

@router.post("/upload")
async def upload_document(file: UploadFile = File(...)):
    ext = file.filename.split(".")[-1].lower()
    if ext not in ["pdf", "docx", "txt"]:
        raise HTTPException(status_code=400, detail="Unsupported file type. Use PDF, DOCX, or TXT.")
        
    temp_dir = "./temp_files"
    if not os.path.exists(temp_dir):
        os.makedirs(temp_dir)
        
    file_path = os.path.join(temp_dir, file.filename)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    try:
        chunks_count = rag_service.process_document(file_path, ext)
        return {"message": f"Successfully processed {file.filename}", "chunks_count": chunks_count}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if os.path.exists(file_path):
            os.remove(file_path)

@router.post("/query", response_model=QueryResponse)
async def query_rag(request: QueryRequest):
    try:
        answer = rag_service.query(request.question)
        return QueryResponse(answer=answer)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/status", response_model=StatusResponse)
async def get_status():
    openai_ready = bool(settings.OPENAI_API_KEY and settings.OPENAI_API_KEY != "your_openai_api_key_here")
    gemini_ready = bool(settings.GEMINI_API_KEY and settings.GEMINI_API_KEY != "your_gemini_api_key_here")
    
    return StatusResponse(
        status="Online",
        openai_configured=openai_ready,
        gemini_configured=gemini_ready
    )
