import json
import os

# docker compose exec backend python manage.py shell -c "from documents.testChromaDB import test_chromadb_connection; test_chromadb_connection()"
# Run this test to verify ChromaDB connection and basic operations.

chroma_host = os.getenv("CHROMA_HOST", "chroma")
chroma_port = int(os.getenv("CHROMA_PORT", 8000))

def test_chromadb_connection():
    from chat.services.embedding_service import EmbeddingService

    EmbeddingService.initialize(chroma_host=chroma_host, chroma_port=chroma_port)
    collection = EmbeddingService.get_collection()

    results = collection.get(
        limit=10,
        offset=0,
        include=["documents", "metadatas"]
    )

    print("ChromaDB Connection Test Results:")
    print(json.dumps(results, indent=2, ensure_ascii=False))
    return results
