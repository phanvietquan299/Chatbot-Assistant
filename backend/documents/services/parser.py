
import os
import re
from typing import Tuple, List, Dict


class DocumentParser:
    
    SUPPORTED_FORMATS = {'.pdf', '.docx', '.txt'}
    
    @staticmethod
    def parse_file(file_path: str) -> Tuple[str, Dict]:
        extension = os.path.splitext(file_path)[1].lower()
        
        if extension == '.pdf':
            return DocumentParser._parse_pdf(file_path)
        elif extension == '.docx':
            return DocumentParser._parse_docx(file_path)
        elif extension == '.txt':
            return DocumentParser._parse_txt(file_path)
        else:
            raise ValueError(f"Unsupported format: {extension}")
    
    @staticmethod
    def parse_file_with_pages(file_path: str) -> Tuple[Dict[int, str], Dict]:
        extension = os.path.splitext(file_path)[1].lower()
        
        if extension == '.pdf':
            return DocumentParser._parse_pdf_with_pages(file_path)
        elif extension == '.docx':
            return DocumentParser._parse_docx_with_pages(file_path)
        elif extension == '.txt':
            pages_dict, metadata = DocumentParser._parse_txt(file_path)
            return {1: pages_dict}, metadata
        else:
            raise ValueError(f"Unsupported format: {extension}")
    
    @staticmethod
    def _parse_pdf(file_path: str) -> Tuple[str, Dict]:
        try:
            import PyPDF2
        except ImportError:
            raise ImportError("PyPDF2 is required for PDF parsing. Install with: pip install PyPDF2")
        
        text_content = []
        try:
            with open(file_path, 'rb') as file:
                reader = PyPDF2.PdfReader(file)
                num_pages = len(reader.pages)
                
                for page_num, page in enumerate(reader.pages, 1):
                    try:
                        text = page.extract_text()
                        if text:
                            text_content.append(text)
                    except Exception as e:
                        print(f"Warning: Failed to extract text from page {page_num}: {e}")
                        continue
            
            full_text = "\n".join(text_content)
            metadata = {
                "format": "pdf",
                "total_pages": num_pages,
                "file_size": os.path.getsize(file_path)
            }
            return full_text, metadata
            
        except Exception as e:
            raise Exception(f"Error parsing PDF: {str(e)}")
    
    @staticmethod
    def _parse_docx(file_path: str) -> Tuple[str, Dict]:
        try:
            from docx import Document as DocxDocument
        except ImportError:
            raise ImportError("python-docx is required for DOCX parsing. Install with: pip install python-docx")
        
        try:
            doc = DocxDocument(file_path)
            paragraphs = []
            
            # Extract text from paragraphs
            for para in doc.paragraphs:
                if para.text.strip():
                    paragraphs.append(para.text)
            
            # Extract text from tables
            for table in doc.tables:
                for row in table.rows:
                    row_text = " | ".join(cell.text for cell in row.cells)
                    if row_text.strip():
                        paragraphs.append(row_text)
            
            full_text = "\n".join(paragraphs)
            metadata = {
                "format": "docx",
                "num_paragraphs": len(paragraphs),
                "has_tables": len(doc.tables) > 0,
                "file_size": os.path.getsize(file_path)
            }
            return full_text, metadata
            
        except Exception as e:
            raise Exception(f"Error parsing DOCX: {str(e)}")
    
    @staticmethod
    def _parse_txt(file_path: str) -> Tuple[str, Dict]:
        try:
            with open(file_path, 'r', encoding='utf-8') as file:
                content = file.read()
            
            metadata = {
                "format": "txt",
                "file_size": os.path.getsize(file_path)
            }
            return content, metadata
            
        except Exception as e:
            raise Exception(f"Error parsing TXT: {str(e)}")
    
    @staticmethod
    def _parse_pdf_with_pages(file_path: str) -> Tuple[Dict[int, str], Dict]:
        try:
            import PyPDF2
        except ImportError:
            raise ImportError("PyPDF2 is required for PDF parsing. Install with: pip install PyPDF2")
        
        pages_dict = {}
        try:
            with open(file_path, 'rb') as file:
                reader = PyPDF2.PdfReader(file)
                num_pages = len(reader.pages)
                
                for page_num, page in enumerate(reader.pages, 1):
                    try:
                        text = page.extract_text()
                        if text and text.strip():
                            pages_dict[page_num] = text
                    except Exception as e:
                        print(f"Warning: Failed to extract text from page {page_num}: {e}")
                        continue
            
            metadata = {
                "format": "pdf",
                "total_pages": num_pages,
                "file_size": os.path.getsize(file_path),
                "pages_extracted": len(pages_dict)
            }
            return pages_dict, metadata
            
        except Exception as e:
            raise Exception(f"Error parsing PDF: {str(e)}")
    
    @staticmethod
    def _parse_docx_with_pages(file_path: str) -> Tuple[Dict[int, str], Dict]:
        """Parse DOCX - treats whole document as page 1 since DOCX has no page boundaries"""
        try:
            from docx import Document as DocxDocument
        except ImportError:
            raise ImportError("python-docx is required for DOCX parsing. Install with: pip install python-docx")
        
        try:
            doc = DocxDocument(file_path)
            paragraphs = []
            sections = []
            
            for para in doc.paragraphs:
                if para.text.strip():
                    sections.append(para.text)
                    paragraphs.append(para.text)
            
            for table in doc.tables:
                for row in table.rows:
                    row_text = " | ".join(cell.text for cell in row.cells)
                    if row_text.strip():
                        paragraphs.append(row_text)
            
            full_text = "\n".join(paragraphs)
            pages_dict = {1: full_text}
            
            metadata = {
                "format": "docx",
                "num_paragraphs": len(paragraphs),
                "has_tables": len(doc.tables) > 0,
                "file_size": os.path.getsize(file_path),
                "pages_extracted": 1
            }
            return pages_dict, metadata
            
        except Exception as e:
            raise Exception(f"Error parsing DOCX: {str(e)}")
    
