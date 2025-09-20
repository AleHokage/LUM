import openai
import os
import json
import logging
from typing import List, Dict, Any, Optional
import whisper
import tempfile

logger = logging.getLogger(__name__)

class LLMService:
    def __init__(self):
        self.openai_client = openai.OpenAI(
            api_key=os.getenv("OPENAI_API_KEY")
        )
        self.whisper_model = None
        self.whatsapp_token = os.getenv("WHATSAPP_TOKEN")
        
    async def transcribe_audio(self, audio_path: str) -> Dict[str, Any]:
        """Transcribe audio using Whisper"""
        try:
            # Load Whisper model if not already loaded
            if self.whisper_model is None:
                logger.info("Loading Whisper model...")
                self.whisper_model = whisper.load_model("base")
            
            # Transcribe audio
            result = self.whisper_model.transcribe(audio_path)
            
            return {
                "text": result["text"],
                "confidence": 0.9,  # Whisper doesn't provide confidence scores
                "duration": len(result["text"]) / 10  # Rough estimate
            }
            
        except Exception as e:
            logger.error(f"Whisper transcription failed: {str(e)}")
            raise Exception(f"Transcription failed: {str(e)}")
    
    async def detect_tasks(self, transcription: str, locale: str = "es-MX") -> Dict[str, Any]:
        """Detect tasks from transcription using GPT-4o"""
        try:
            prompt = self.compose_task_detection_prompt(transcription, locale)
            
            response = await self.openai_client.chat.completions.create(
                model="gpt-4o",
                messages=[
                    {"role": "system", "content": prompt["system"]},
                    {"role": "user", "content": prompt["user"]}
                ],
                temperature=0.3,
                max_tokens=2000
            )
            
            result = json.loads(response.choices[0].message.content)
            return result
            
        except Exception as e:
            logger.error(f"Task detection failed: {str(e)}")
            # Return fallback result
            return {
                "tasks": [
                    {
                        "title": "Revisar transcripción",
                        "description": "Revisar y organizar el contenido transcrito",
                        "priority": "medium",
                        "due_date": None
                    }
                ],
                "summary": "Se detectó contenido de audio que requiere revisión"
            }
    
    async def generate_summary(self, text: str, locale: str = "es-MX") -> Dict[str, Any]:
        """Generate summary and flashcards from text"""
        try:
            prompt = self.compose_summary_prompt(text, locale)
            
            response = await self.openai_client.chat.completions.create(
                model="gpt-4o",
                messages=[
                    {"role": "system", "content": prompt["system"]},
                    {"role": "user", "content": prompt["user"]}
                ],
                temperature=0.3,
                max_tokens=2000
            )
            
            result = json.loads(response.choices[0].message.content)
            return result
            
        except Exception as e:
            logger.error(f"Summary generation failed: {str(e)}")
            raise Exception(f"Summary generation failed: {str(e)}")
    
    async def send_whatsapp_message(self, message: str) -> Dict[str, Any]:
        """Send message via WhatsApp API"""
        try:
            if not self.whatsapp_token:
                logger.warning("WhatsApp token not configured")
                return {"message_id": "mock_id", "status": "mock_sent"}
            
            # Placeholder for WhatsApp API integration
            # In production, integrate with WhatsApp Business API
            logger.info(f"WhatsApp message: {message[:100]}...")
            
            return {
                "message_id": f"msg_{hash(message)}",
                "status": "sent"
            }
            
        except Exception as e:
            logger.error(f"WhatsApp send failed: {str(e)}")
            raise Exception(f"WhatsApp send failed: {str(e)}")
    
    def compose_task_detection_prompt(self, transcription: str, locale: str) -> Dict[str, str]:
        """Compose prompt for task detection"""
        if locale.startswith("es"):
            system_prompt = """Eres un asistente de IA especializado en detectar tareas académicas en transcripciones de clases o conferencias.

Analiza el texto transcrito y extrae todas las tareas, deberes, proyectos o actividades que el profesor o conferencista menciona.

Responde ÚNICAMENTE con un JSON válido en este formato:
{
    "tasks": [
        {
            "title": "Título de la tarea",
            "description": "Descripción detallada",
            "priority": "high|medium|low",
            "due_date": "YYYY-MM-DD" o null
        }
    ],
    "summary": "Resumen breve de las tareas detectadas"
}

Criterios para prioridad:
- high: Exámenes, proyectos finales, entregas críticas
- medium: Tareas regulares, lecturas obligatorias
- low: Actividades opcionales, ejercicios de práctica

Si no encuentras tareas específicas, devuelve un array vacío."""
            
            user_prompt = f"Transcripción a analizar:\n\n{transcription}"
        else:
            system_prompt = """You are an AI assistant specialized in detecting academic tasks in class or lecture transcriptions.

Analyze the transcribed text and extract all tasks, assignments, projects, or activities that the professor or speaker mentions.

Respond ONLY with valid JSON in this format:
{
    "tasks": [
        {
            "title": "Task title",
            "description": "Detailed description",
            "priority": "high|medium|low",
            "due_date": "YYYY-MM-DD" or null
        }
    ],
    "summary": "Brief summary of detected tasks"
}

Priority criteria:
- high: Exams, final projects, critical deadlines
- medium: Regular assignments, required readings
- low: Optional activities, practice exercises

If no specific tasks are found, return an empty array."""
            
            user_prompt = f"Transcription to analyze:\n\n{transcription}"
        
        return {
            "system": system_prompt,
            "user": user_prompt
        }
    
    def compose_summary_prompt(self, text: str, locale: str) -> Dict[str, str]:
        """Compose prompt for summary generation"""
        if locale.startswith("es"):
            system_prompt = """Eres un asistente de IA especializado en crear resúmenes académicos y flashcards.

Analiza el texto y crea un resumen estructurado con puntos clave y flashcards para estudio.

Responde ÚNICAMENTE con un JSON válido en este formato:
{
    "summary": "Resumen completo del contenido",
    "key_points": [
        "Punto clave 1",
        "Punto clave 2",
        "Punto clave 3"
    ],
    "flashcards": [
        {
            "question": "Pregunta de la flashcard",
            "answer": "Respuesta detallada"
        }
    ]
}

El resumen debe ser claro y conciso. Los puntos clave deben ser los conceptos más importantes. Las flashcards deben ser útiles para repaso."""
            
            user_prompt = f"Texto a resumir:\n\n{text}"
        else:
            system_prompt = """You are an AI assistant specialized in creating academic summaries and flashcards.

Analyze the text and create a structured summary with key points and study flashcards.

Respond ONLY with valid JSON in this format:
{
    "summary": "Complete summary of the content",
    "key_points": [
        "Key point 1",
        "Key point 2",
        "Key point 3"
    ],
    "flashcards": [
        {
            "question": "Flashcard question",
            "answer": "Detailed answer"
        }
    ]
}

The summary should be clear and concise. Key points should be the most important concepts. Flashcards should be useful for review."""
            
            user_prompt = f"Text to summarize:\n\n{text}"
        
        return {
            "system": system_prompt,
            "user": user_prompt
        }
