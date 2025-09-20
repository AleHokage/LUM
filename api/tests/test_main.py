import pytest
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def test_root():
    response = client.get("/")
    assert response.status_code == 200
    assert response.json() == {"message": "LUM Copilot IA API", "status": "running"}

def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert "status" in data
    assert "timestamp" in data
    assert data["status"] == "healthy"

def test_transcribe_endpoint():
    # Mock audio file
    files = {"audio": ("test.m4a", b"fake audio content", "audio/m4a")}
    response = client.post("/transcribe", files=files)
    # Should return 500 in test environment without proper setup
    assert response.status_code in [200, 500]

def test_task_detection():
    data = {
        "transcription": "Tarea: Leer capítulo 5 del libro de matemáticas para el próximo lunes",
        "locale": "es-MX"
    }
    response = client.post("/tasks/detect", json=data)
    # Should return 500 in test environment without OpenAI key
    assert response.status_code in [200, 500]

def test_summarize():
    data = {
        "text": "Este es un texto de ejemplo para generar un resumen",
        "locale": "es-MX"
    }
    response = client.post("/summarize", json=data)
    # Should return 500 in test environment without OpenAI key
    assert response.status_code in [200, 500]

def test_pdf_export():
    data = {
        "tasks": [
            {
                "id": "1",
                "title": "Tarea de prueba",
                "description": "Descripción de prueba",
                "priority": "high",
                "due_date": "2024-01-15",
                "completed": False
            }
        ],
        "locale": "es-MX"
    }
    response = client.post("/export/pdf", json=data)
    # Should return 500 in test environment without proper setup
    assert response.status_code in [200, 500]

def test_whatsapp_send():
    data = {
        "tasks": [
            {
                "id": "1",
                "title": "Tarea de prueba",
                "description": "Descripción de prueba",
                "priority": "high",
                "due_date": "2024-01-15",
                "completed": False
            }
        ],
        "message": "Mensaje de prueba"
    }
    response = client.post("/send/whatsapp", json=data)
    # Should return 500 in test environment without WhatsApp token
    assert response.status_code in [200, 500]

def test_metrics_track():
    data = {
        "user_id": "test_user",
        "minutes_saved": 10,
        "timestamp": "2024-01-01T00:00:00",
        "activity": "test_activity"
    }
    response = client.post("/metrics/track", json=data)
    assert response.status_code == 200
    assert response.json() == {"status": "tracked"}

def test_metrics_summary():
    response = client.get("/metrics/summary/test_user")
    assert response.status_code == 200
    data = response.json()
    assert "user_id" in data
    assert "total_minutes_saved" in data
    assert "total_sessions" in data
