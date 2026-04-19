import os
import logging
from typing import Optional
from documents.models import Document, DocumentChunk
from documents.services.parser import DocumentParser
from documents.services.chunker import TextChunker
from chat.services.embedding_service import EmbeddingService

logger = logging.getLogger(__name__)


class DocumentIngestion:

    @staticmethod
    def process_document(document: Document, file_path: str) -> bool:
        try:
            logger.info(f"Starting document processing: {document.title} (ID: {document.id})")
            logger.info(f"  Subject ID: {document.subject_id}")
            logger.info(f"  File path: {file_path}")
            
            # Step 1: Parse with page tracking
            logger.info("Step 1: Parsing with page tracking...")
            pages_dict, parse_metadata = DocumentParser.parse_file_with_pages(file_path)
            
            if not pages_dict:
                logger.error(f"No pages extracted from document {document.id}")
                return False
            
            total_chars = sum(len(text) for text in pages_dict.values())
            logger.info(f"Extracted {len(pages_dict)} pages, {total_chars} characters")
            
            # Step 2: Chunk with page awareness
            logger.info("Step 2: Chunking with page awareness...")
            chunks = TextChunker.chunk_text_by_page(
                pages_dict=pages_dict,
                chunk_size=500,
                overlap=100
            )
            logger.info(f"Created {len(chunks)} chunks")
            
            if not chunks:
                logger.error(f"No chunks created for document {document.id}")
                return False
            
            # Step 3: Embed and store
            logger.info("Step 3: Embedding & Storing...")
            chroma_ids = EmbeddingService.embed_and_store(
                chunks=chunks,
                document_id=document.id,
                document_title=document.title,
                subject_id=document.subject_id
            )
            logger.info(f"Successfully created {len(chroma_ids)} embeddings in ChromaDB")
            
            # Step 4: Save chunks to database
            logger.info("Step 4: Saving to database...")
            for idx, (chunk, chroma_id) in enumerate(zip(chunks, chroma_ids)):
                DocumentChunk.objects.create(
                    document=document,
                    chunk_index=idx,
                    content=chunk['content'],
                    page_number=chunk.get('page_number', 1),
                    chroma_id=chroma_id,
                    chunk_metadata={
                        "document_title": document.title,
                        "file_type": document.file_type,
                        "parse_metadata": parse_metadata
                    },
                    is_active=True
                )
            
            logger.info(f"✓ Successfully processed document: {document.title}")
            logger.info(f"  Total chunks stored: {len(chroma_ids)}")
            return True
            
        except Exception as e:
            logger.error(f"✗ Error processing document {document.id}: {str(e)}", exc_info=True)
            return False
    
    
    @staticmethod
    def reprocess_document(document: Document, file_path: str) -> bool:
        try:
            logger.info(f"Reprocessing document: {document.title} (ID: {document.id})")
            
            # Delete old chunks from ChromaDB
            logger.info("  Deleting old chunks from ChromaDB...")
            EmbeddingService.delete_document_chunks(document.id)
            
            # Delete old chunks from database
            logger.info("  Deleting old chunks from database...")
            DocumentChunk.objects.filter(document=document).delete()
            
            logger.info("  Cleared old chunks for reprocessing")
            
            # Process again
            logger.info("  Starting reprocessing...")
            return DocumentIngestion.process_document(document, file_path)
            
        except Exception as e:
            logger.error(f"Error reprocessing document {document.id}: {str(e)}", exc_info=True)
            return False
    
    @staticmethod
    def get_document_stats(document: Document) -> dict:
        chunks = DocumentChunk.objects.filter(
            document=document,
            is_active=True
        ).count()
        
        return {
            "document_id": document.id,
            "title": document.title,
            "total_chunks": chunks,
            "file_size_mb": document.get_file_size_mb(),
            "created_at": document.created_at
        }
