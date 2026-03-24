
import os
import time
from typing import List, Dict, Optional
import json


class EmbeddingService:
    _client = None
    _collection = None
    _initialized = False
    _init_attempts = 0
    
    @classmethod
    def initialize(cls, chroma_host: str = None, chroma_port: int = None, timeout: int = 10):

        try:
            import chromadb
            from chromadb.config import Settings
        except ImportError:
            raise ImportError("chromadb is required. Install with: pip install chromadb")
        
        # Use environment variables if not provided as parameters
        if chroma_host is None:
            chroma_host = os.getenv("CHROMA_HOST", "localhost")
        if chroma_port is None:
            chroma_port = int(os.getenv("CHROMA_PORT", 8000))
        
        cls._init_attempts += 1
        print(f"Initializing ChromaDB (attempt {cls._init_attempts}) at {chroma_host}:{chroma_port}")
        
        # Get timeout from environment or use default
        timeout = int(os.getenv("CHROMA_TIMEOUT", timeout))
        
        # Try to connect to ChromaDB server (Docker)
        try:
            cls._client = chromadb.HttpClient(
                host=chroma_host,
                port=chroma_port,
                settings=chromadb.config.Settings(
                    chroma_api_impl="rest",
                    is_persistent=False,
                    anonymized_telemetry=False,
                )
            )
            print(f"✓ Connected to ChromaDB at {chroma_host}:{chroma_port}")
            cls._initialized = True
        except Exception as e:
            print(f"Could not connect to ChromaDB server: {e}")
            print("Falling back to in-process ChromaDB")
            # Fallback to in-process
            try:
                cls._client = chromadb.Client()
                cls._initialized = True
                print("Using in-process ChromaDB")
            except Exception as e2:
                print(f"Failed to initialize in-process ChromaDB: {e2}")
                cls._initialized = False
                raise
        
        # Get or create collection for embeddings
        try:
            cls._collection = cls._client.get_or_create_collection(
                name="documents",
                metadata={"hnsw:space": "cosine"}
            )
            print("Collection initialized")
        except Exception as e:
            print(f"Error creating collection: {e}")
            raise
    
    @classmethod
    def get_collection(cls):
        if cls._collection is None:
            cls.initialize()
        return cls._collection
    
    @classmethod
    def embed_and_store(
        cls,
        chunks: List[Dict],
        document_id: int,
        document_title: str,
        subject_id: int = None
    ) -> List[str]:
        collection = cls.get_collection()
        chroma_ids = []
        
        for idx, chunk in enumerate(chunks):
            content = chunk['content']
            page_num = chunk.get('page_number', 1)
            
            # Generate unique ID for ChromaDB
            chroma_id = f"doc_{document_id}_chunk_{idx}"
            
            # Metadata to store with embedding
            metadata = {
                "document_id": document_id,
                "document_title": document_title,
                "chunk_index": idx,
                "page_number": page_num,
            }
            
            # Include subject_id if provided (for filtering)
            if subject_id is not None:
                metadata["subject_id"] = subject_id
            
            # Store in ChromaDB
            # ChromaDB will automatically generate embeddings using default model
            collection.add(
                ids=[chroma_id],
                documents=[content],
                metadatas=[metadata]
            )
            
            chroma_ids.append(chroma_id)
            print(f"Stored chunk {idx}: {chroma_id}")
        
        return chroma_ids
    
    @classmethod
    def search_similar(
        cls,
        query: str,
        top_k: int = 3,
        filter_dict: Optional[Dict] = None
    ) -> List[Dict]:

        collection = cls.get_collection()
        
        try:
            print(f"[Embed] Searching ChromaDB: query={query[:50]}, filter={filter_dict}")
            
            if filter_dict:
                results = collection.query(
                    query_texts=[query],
                    n_results=top_k,
                    where=filter_dict
                )
            else:
                results = collection.query(
                    query_texts=[query],
                    n_results=top_k
                )
            
            print(f"[Embed] ChromaDB returned {len(results.get('documents', [[]])[0])} documents")
            
            # Format results
            formatted_results = []
            if results['documents'] and len(results['documents']) > 0:
                for idx, doc in enumerate(results['documents'][0]):
                    distance = results['distances'][0][idx] if results['distances'] else 0
                    metadata = results['metadatas'][0][idx] if results['metadatas'] else {}
                    
                    # Convert distance to similarity score (0-1)
                    # For cosine: distance 0 = identical, 2 = opposite
                    similarity = 1 - (distance / 2)
                    
                    formatted_results.append({
                        'content': doc,
                        'similarity': similarity,
                        'metadata': metadata,
                        'chroma_id': results['ids'][0][idx] if results['ids'] else None,
                    })
                    print(f"[Embed] Result {idx+1}: similarity={similarity:.3f}, id={results['ids'][0][idx]}")
            
            return formatted_results
            
        except Exception as e:
            print(f"[Embed] Error searching ChromaDB: {e}")
            return []
    
    @classmethod
    def delete_document_chunks(cls, document_id: int) -> bool:
        try:
            collection = cls.get_collection()
            result = collection.delete(
                where={"document_id": document_id}
            )
            print(f"  Deleted chunks for document {document_id}")
            return True
        except Exception as e:
            print(f"Error deleting from ChromaDB: {e}")
            return False
    
    @classmethod
    def get_collection_stats(cls) -> Dict:
        collection = cls.get_collection()
        count = collection.count()
        return {
            "total_chunks": count,
            "collection_name": collection.name
        }
