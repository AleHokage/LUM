import os
import tempfile
from datetime import datetime
from typing import List, Dict, Any
from reportlab.lib.pagesizes import letter, A4
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.lib import colors
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
import logging

logger = logging.getLogger(__name__)

class PDFGenerator:
    def __init__(self):
        self.setup_fonts()
    
    def setup_fonts(self):
        """Setup fonts for proper accent support"""
        try:
            # Try to register DejaVu Sans for proper accent support
            font_path = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
            if os.path.exists(font_path):
                pdfmetrics.registerFont(TTFont('DejaVuSans', font_path))
                self.default_font = 'DejaVuSans'
            else:
                # Fallback to default font
                self.default_font = 'Helvetica'
                logger.warning("DejaVuSans font not found, using Helvetica")
        except Exception as e:
            logger.error(f"Font setup failed: {str(e)}")
            self.default_font = 'Helvetica'
    
    async def generate_tasks_pdf(self, tasks: List[Dict[str, Any]], locale: str = "es-MX") -> str:
        """Generate PDF with tasks"""
        try:
            # Create temporary file
            temp_file = tempfile.NamedTemporaryFile(delete=False, suffix=".pdf")
            temp_path = temp_file.name
            temp_file.close()
            
            # Create PDF document
            doc = SimpleDocTemplate(
                temp_path,
                pagesize=A4,
                rightMargin=72,
                leftMargin=72,
                topMargin=72,
                bottomMargin=18
            )
            
            # Get styles
            styles = getSampleStyleSheet()
            
            # Create custom styles
            title_style = ParagraphStyle(
                'CustomTitle',
                parent=styles['Heading1'],
                fontName=self.default_font,
                fontSize=24,
                spaceAfter=30,
                alignment=1,  # Center alignment
                textColor=colors.HexColor('#172026')
            )
            
            heading_style = ParagraphStyle(
                'CustomHeading',
                parent=styles['Heading2'],
                fontName=self.default_font,
                fontSize=16,
                spaceAfter=12,
                textColor=colors.HexColor('#FFD700')
            )
            
            body_style = ParagraphStyle(
                'CustomBody',
                parent=styles['Normal'],
                fontName=self.default_font,
                fontSize=12,
                spaceAfter=6,
                textColor=colors.HexColor('#1E293B')
            )
            
            # Build content
            story = []
            
            # Title
            title_text = "Tareas LUM Copilot IA" if locale.startswith("es") else "LUM Copilot IA Tasks"
            story.append(Paragraph(title_text, title_style))
            story.append(Spacer(1, 20))
            
            # Date
            date_text = f"Generado el: {datetime.now().strftime('%d/%m/%Y %H:%M')}"
            story.append(Paragraph(date_text, body_style))
            story.append(Spacer(1, 20))
            
            # Tasks section
            tasks_title = "Tareas Detectadas" if locale.startswith("es") else "Detected Tasks"
            story.append(Paragraph(tasks_title, heading_style))
            story.append(Spacer(1, 12))
            
            if not tasks:
                no_tasks_text = "No se encontraron tareas" if locale.startswith("es") else "No tasks found"
                story.append(Paragraph(no_tasks_text, body_style))
            else:
                # Create tasks table
                table_data = []
                
                # Table header
                if locale.startswith("es"):
                    header = ["#", "Tarea", "Descripción", "Prioridad", "Fecha Límite"]
                else:
                    header = ["#", "Task", "Description", "Priority", "Due Date"]
                
                table_data.append(header)
                
                # Add tasks
                for i, task in enumerate(tasks, 1):
                    priority_text = self.get_priority_text(task.get("priority", "medium"), locale)
                    due_date = task.get("due_date", "")
                    
                    row = [
                        str(i),
                        task.get("title", ""),
                        task.get("description", ""),
                        priority_text,
                        due_date if due_date else "-"
                    ]
                    table_data.append(row)
                
                # Create table
                table = Table(table_data, colWidths=[0.5*inch, 2*inch, 2.5*inch, 1*inch, 1*inch])
                table.setStyle(TableStyle([
                    ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#172026')),
                    ('TEXTCOLOR', (0, 0), (-1, 0), colors.HexColor('#FFD700')),
                    ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
                    ('FONTNAME', (0, 0), (-1, 0), self.default_font),
                    ('FONTSIZE', (0, 0), (-1, 0), 12),
                    ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
                    ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#F8FAFC')),
                    ('FONTNAME', (0, 1), (-1, -1), self.default_font),
                    ('FONTSIZE', (0, 1), (-1, -1), 10),
                    ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#E2E8F0')),
                    ('VALIGN', (0, 0), (-1, -1), 'TOP'),
                ]))
                
                story.append(table)
            
            # Footer
            story.append(Spacer(1, 30))
            footer_text = "Propiedad exclusiva de Alejandro Flores Romero. Prohibido reutilizar sin consentimiento."
            story.append(Paragraph(footer_text, body_style))
            
            # Build PDF
            doc.build(story)
            
            logger.info(f"PDF generated successfully: {temp_path}")
            return temp_path
            
        except Exception as e:
            logger.error(f"PDF generation failed: {str(e)}")
            raise Exception(f"PDF generation failed: {str(e)}")
    
    def get_priority_text(self, priority: str, locale: str) -> str:
        """Get localized priority text"""
        if locale.startswith("es"):
            priority_map = {
                "high": "Alta",
                "medium": "Media",
                "low": "Baja"
            }
        else:
            priority_map = {
                "high": "High",
                "medium": "Medium",
                "low": "Low"
            }
        
        return priority_map.get(priority, priority_map["medium"])
    
    async def generate_flashcards_pdf(self, flashcards: List[Dict[str, str]], locale: str = "es-MX") -> str:
        """Generate PDF with flashcards"""
        try:
            # Create temporary file
            temp_file = tempfile.NamedTemporaryFile(delete=False, suffix=".pdf")
            temp_path = temp_file.name
            temp_file.close()
            
            # Create PDF document
            doc = SimpleDocTemplate(
                temp_path,
                pagesize=A4,
                rightMargin=72,
                leftMargin=72,
                topMargin=72,
                bottomMargin=18
            )
            
            # Get styles
            styles = getSampleStyleSheet()
            
            # Create custom styles
            title_style = ParagraphStyle(
                'CustomTitle',
                parent=styles['Heading1'],
                fontName=self.default_font,
                fontSize=24,
                spaceAfter=30,
                alignment=1,
                textColor=colors.HexColor('#172026')
            )
            
            card_style = ParagraphStyle(
                'CardStyle',
                parent=styles['Normal'],
                fontName=self.default_font,
                fontSize=12,
                spaceAfter=12,
                textColor=colors.HexColor('#1E293B'),
                borderWidth=1,
                borderColor=colors.HexColor('#E2E8F0'),
                borderPadding=10
            )
            
            # Build content
            story = []
            
            # Title
            title_text = "Flashcards LUM Copilot IA" if locale.startswith("es") else "LUM Copilot IA Flashcards"
            story.append(Paragraph(title_text, title_style))
            story.append(Spacer(1, 20))
            
            # Flashcards
            for i, card in enumerate(flashcards, 1):
                question_text = f"<b>Pregunta {i}:</b> {card.get('question', '')}"
                answer_text = f"<b>Respuesta:</b> {card.get('answer', '')}"
                
                story.append(Paragraph(question_text, card_style))
                story.append(Paragraph(answer_text, card_style))
                story.append(Spacer(1, 20))
            
            # Footer
            story.append(Spacer(1, 30))
            footer_text = "Propiedad exclusiva de Alejandro Flores Romero. Prohibido reutilizar sin consentimiento."
            story.append(Paragraph(footer_text, card_style))
            
            # Build PDF
            doc.build(story)
            
            logger.info(f"Flashcards PDF generated successfully: {temp_path}")
            return temp_path
            
        except Exception as e:
            logger.error(f"Flashcards PDF generation failed: {str(e)}")
            raise Exception(f"Flashcards PDF generation failed: {str(e)}")
