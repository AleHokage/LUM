from fastapi import FastAPI, File, UploadFile, HTTPException, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import os
import tempfile
import json
from datetime import datetime
import logging

from llm import LLMService
from pdf_utils import PDFGenerator
from metrics import MetricsTracker

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="LUM Copilot IA API",
    description="AI-powered study companion backend",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure properly for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize services
llm_service = LLMService()
pdf_generator = PDFGenerator()
metrics_tracker = MetricsTracker()

# Pydantic models
class TranscriptionRequest(BaseModel):
    audio_file: str

class TranscriptionResponse(BaseModel):
    transcription: str
    confidence: float
    duration: float

class TaskDetectionRequest(BaseModel):
    transcription: str
    locale: str = "es-MX"

class Task(BaseModel):
    id: str
    title: str
    description: str
    priority: str
    due_date: Optional[str] = None
    completed: bool = False

class TaskDetectionResponse(BaseModel):
    tasks: List[Task]
    summary: str

class SummaryRequest(BaseModel):
    text: str
    locale: str = "es-MX"

class SummaryResponse(BaseModel):
    summary: str
    key_points: List[str]
    flashcards: List[Dict[str, str]]

class PDFExportRequest(BaseModel):
    tasks: List[Task]
    locale: str = "es-MX"

class WhatsAppRequest(BaseModel):
    tasks: List[Task]
    message: str

class MetricsData(BaseModel):
    user_id: str
    minutes_saved: int
    timestamp: datetime
    activity: str

# Dependency to get locale from Accept-Language header
def get_locale(request: Request) -> str:
    accept_language = request.headers.get("Accept-Language", "es-MX")
    if accept_language.startswith("es"):
        return "es-MX"
    return "en-US"

@app.get("/")
async def root():
    return {"message": "LUM Copilot IA API", "status": "running"}

@app.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now().isoformat()}

@app.post("/transcribe", response_model=TranscriptionResponse)
async def transcribe_audio(
    audio: UploadFile = File(...),
    locale: str = Depends(get_locale)
):
    """Transcribe audio file to text using Whisper"""
    try:
        logger.info(f"Transcribing audio file: {audio.filename}")
        
        # Save uploaded file temporarily
        with tempfile.NamedTemporaryFile(delete=False, suffix=".m4a") as temp_file:
            content = await audio.read()
            temp_file.write(content)
            temp_file_path = temp_file.name
        
        try:
            # Transcribe using Whisper
            transcription_result = await llm_service.transcribe_audio(temp_file_path)
            
            return TranscriptionResponse(
                transcription=transcription_result["text"],
                confidence=transcription_result.get("confidence", 0.0),
                duration=transcription_result.get("duration", 0.0)
            )
        finally:
            # Clean up temporary file
            os.unlink(temp_file_path)
            
    except Exception as e:
        logger.error(f"Transcription failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Transcription failed: {str(e)}")

@app.post("/tasks/detect", response_model=TaskDetectionResponse)
async def detect_tasks(
    request: TaskDetectionRequest,
    locale: str = Depends(get_locale)
):
    """Detect tasks from transcription text"""
    try:
        logger.info(f"Detecting tasks from transcription (locale: {locale})")
        
        # Use LLM to detect tasks
        tasks_data = await llm_service.detect_tasks(
            request.transcription, 
            locale=locale
        )
        
        # Convert to Task objects
        tasks = [
            Task(
                id=f"task_{i+1}",
                title=task["title"],
                description=task["description"],
                priority=task["priority"],
                due_date=task.get("due_date"),
                completed=False
            )
            for i, task in enumerate(tasks_data["tasks"])
        ]
        
        return TaskDetectionResponse(
            tasks=tasks,
            summary=tasks_data["summary"]
        )
        
    except Exception as e:
        logger.error(f"Task detection failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Task detection failed: {str(e)}")

@app.post("/summarize", response_model=SummaryResponse)
async def summarize_text(
    request: SummaryRequest,
    locale: str = Depends(get_locale)
):
    """Generate summary and flashcards from text"""
    try:
        logger.info(f"Generating summary (locale: {locale})")
        
        summary_data = await llm_service.generate_summary(
            request.text,
            locale=locale
        )
        
        return SummaryResponse(
            summary=summary_data["summary"],
            key_points=summary_data["key_points"],
            flashcards=summary_data["flashcards"]
        )
        
    except Exception as e:
        logger.error(f"Summary generation failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Summary generation failed: {str(e)}")

@app.post("/export/pdf")
async def export_pdf(
    request: PDFExportRequest,
    locale: str = Depends(get_locale)
):
    """Generate PDF from tasks"""
    try:
        logger.info(f"Generating PDF with {len(request.tasks)} tasks (locale: {locale})")
        
        # Generate PDF
        pdf_path = await pdf_generator.generate_tasks_pdf(
            request.tasks,
            locale=locale
        )
        
        # Return PDF file
        return FileResponse(
            pdf_path,
            media_type="application/pdf",
            filename=f"lum-tasks-{datetime.now().strftime('%Y%m%d-%H%M%S')}.pdf"
        )
        
    except Exception as e:
        logger.error(f"PDF generation failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"PDF generation failed: {str(e)}")

@app.post("/send/whatsapp")
async def send_whatsapp(request: WhatsAppRequest):
    """Send tasks via WhatsApp"""
    try:
        logger.info(f"Sending {len(request.tasks)} tasks via WhatsApp")
        
        # Format tasks for WhatsApp
        message = f"{request.message}\n\n"
        for i, task in enumerate(request.tasks, 1):
            message += f"{i}. {task.title}\n"
            if task.description:
                message += f"   {task.description}\n"
            message += f"   Prioridad: {task.priority}\n"
            if task.due_date:
                message += f"   Fecha límite: {task.due_date}\n"
            message += "\n"
        
        # Send via WhatsApp API (placeholder)
        whatsapp_result = await llm_service.send_whatsapp_message(message)
        
        return {"status": "sent", "message_id": whatsapp_result.get("message_id")}
        
    except Exception as e:
        logger.error(f"WhatsApp send failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"WhatsApp send failed: {str(e)}")

@app.post("/metrics/track")
async def track_metrics(data: MetricsData):
    """Track user metrics"""
    try:
        logger.info(f"Tracking metrics for user {data.user_id}")
        
        await metrics_tracker.track_usage(
            data.user_id,
            data.minutes_saved,
            data.activity
        )
        
        return {"status": "tracked"}
        
    except Exception as e:
        logger.error(f"Metrics tracking failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Metrics tracking failed: {str(e)}")

@app.get("/metrics/summary/{user_id}")
async def get_metrics_summary(user_id: str):
    """Get user metrics summary"""
    try:
        summary = await metrics_tracker.get_user_summary(user_id)
        return summary
        
    except Exception as e:
        logger.error(f"Metrics retrieval failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Metrics retrieval failed: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
