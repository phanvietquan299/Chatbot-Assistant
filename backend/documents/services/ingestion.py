import os
from typing import Optional
from documents.models import Document, DocumentChunk
from documents.services.parser import DocumentParser
from documents.services.chunker import TextChunker
from chat.services.embedding_service import EmbeddingService


class DocumentIngestion:

    @staticmethod
    def process_document(document: Document, file_path: str) -> bool:
        try:
            print(f"  Processing document: {document.title}")
            
            # Step 1: Parse with page tracking
            print("    Step 1: Parsing with page tracking...")
            pages_dict, parse_metadata = DocumentParser.parse_file_with_pages(file_path)
            
            if not pages_dict:
                print(f"    No pages extracted from document")
                return False
            
            total_chars = sum(len(text) for text in pages_dict.values())
            print(f"    Extracted {len(pages_dict)} pages, {total_chars} characters")
            
            # Step 2: Chunk with page awareness
            print("    Step 2: Chunking with page awareness...")
            chunks = TextChunker.chunk_text_by_page(
                pages_dict=pages_dict,
                chunk_size=500,
                overlap=100
            )
            print(f"    Created {len(chunks)} chunks")
            
            if not chunks:
                print(f"    No chunks created")
                return False
            
            # Step 3: Embed and store
            print("    Step 3: Embedding & Storing...")
            chroma_ids = EmbeddingService.embed_and_store(
                chunks=chunks,
                document_id=document.id,
                document_title=document.title,
                subject_id=document.subject_id
            )
            
            # Step 4: Save chunks to database
            print("    Step 4: Saving to database...")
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
            
            print(f"    Successfully processed {document.title}")
            print(f"    Total chunks: {len(chroma_ids)}")
            return True
            
        except Exception as e:
            print(f"    Error processing document: {str(e)}")
            return False
    
    @staticmethod
    def reprocess_document(document: Document, file_path: str) -> bool:
        try:
            # Delete old chunks from ChromaDB
            EmbeddingService.delete_document_chunks(document.id)
            
            # Delete old chunks from database
            DocumentChunk.objects.filter(document=document).delete()
            
            print(f"  Cleared old chunks for {document.title}")
            
            # Process again
            return DocumentIngestion.process_document(document, file_path)
            
        except Exception as e:
            print(f"    Error reprocessing document: {str(e)}")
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
