from django.core.management.base import BaseCommand
from django.db.models import Count
from documents.models import Document, DocumentChunk
from chat.services.embedding_service import EmbeddingService
from subjects.models import Subject
import json


class Command(BaseCommand):
    help = "Diagnose document upload and synchronization issues"

    def add_arguments(self, parser):
        parser.add_argument('--subject-id', type=int, help='Filter by subject ID')
        parser.add_argument('--test-search', action='store_true', help='Test ChromaDB search')
        parser.add_argument('--verbose', action='store_true', help='Show detailed information')

    def handle(self, *args, **options):
        self.stdout.write(self.style.SUCCESS("=== Document Synchronization Diagnostic ===\n"))

        # 1. Check Database Status
        self.check_database_status(options)

        # 2. Check ChromaDB Status
        self.check_chromadb_status(options)

        # 3. Test Search (if requested)
        if options.get('test_search'):
            self.test_chromadb_search(options)

    def check_database_status(self, options):
        self.stdout.write(self.style.SUCCESS("1. DATABASE STATUS:"))
        
        # Check documents
        docs = Document.objects.select_related('subject', 'uploaded_by')
        subject_id = options.get('subject_id')
        if subject_id:
            docs = docs.filter(subject_id=subject_id)
        
        total_docs = docs.count()
        self.stdout.write(f"   Total documents: {total_docs}")
        
        if total_docs == 0:
            self.stdout.write(self.style.WARNING("   ⚠️  No documents found in database"))
            return
        
        # Group by subject
        by_subject = docs.values('subject__subject_code').annotate(count=Count('id'))
        self.stdout.write("\n   Documents by subject:")
        for item in by_subject:
            self.stdout.write(f"     - {item['subject__subject_code']}: {item['count']}")
        
        # Check chunks
        chunks_total = DocumentChunk.objects.count()
        chunks_active = DocumentChunk.objects.filter(is_active=True).count()
        self.stdout.write(f"\n   DocumentChunks:")
        self.stdout.write(f"     - Total: {chunks_total}")
        self.stdout.write(f"     - Active: {chunks_active}")
        
        # Check for documents without chunks
        docs_without_chunks = docs.annotate(chunk_count=Count('chunks')).filter(chunk_count=0)
        if docs_without_chunks.exists():
            self.stdout.write(self.style.WARNING(f"\n   ⚠️  {docs_without_chunks.count()} documents without chunks:"))
            for doc in docs_without_chunks[:10]:
                self.stdout.write(f"     - {doc.title} (ID: {doc.id}) - Created: {doc.created_at}")
                self.stdout.write(f"       Subject: {doc.subject.subject_code}, File: {doc.file}")
        else:
            self.stdout.write(self.style.SUCCESS("\n   ✓ All documents have chunks"))
        
        if options.get('verbose'):
            self.stdout.write("\n   Detailed document info:")
            for doc in docs[:10]:
                chunk_count = doc.chunks.filter(is_active=True).count()
                self.stdout.write(f"     - {doc.title}")
                self.stdout.write(f"       ID: {doc.id}, Subject: {doc.subject.subject_code}")
                self.stdout.write(f"       Chunks: {chunk_count}, File Size: {doc.get_file_size_mb()}MB")
                self.stdout.write(f"       Uploaded: {doc.created_at}")

    def check_chromadb_status(self, options):
        self.stdout.write(self.style.SUCCESS("\n2. CHROMADB STATUS:"))
        
        try:
            collection = EmbeddingService.get_collection()
            stats = EmbeddingService.get_collection_stats()
            
            self.stdout.write(f"   ✓ ChromaDB connected")
            self.stdout.write(f"   - Collection: {stats['collection_name']}")
            self.stdout.write(f"   - Total chunks stored: {stats['total_chunks']}")
            
            if stats['total_chunks'] == 0:
                self.stdout.write(self.style.WARNING("   ⚠️  No chunks in ChromaDB"))
            
            # Sample metadata
            if options.get('verbose'):
                try:
                    sample = collection.get(limit=5)
                    self.stdout.write("\n   Sample chunks in ChromaDB:")
                    for idx, (id_, metadata) in enumerate(zip(sample.get('ids', []), sample.get('metadatas', []))):
                        self.stdout.write(f"     [{idx+1}] ID: {id_}")
                        if metadata:
                            self.stdout.write(f"         Subject ID: {metadata.get('subject_id', 'N/A')}")
                            self.stdout.write(f"         Document: {metadata.get('document_title', 'N/A')}")
                except Exception as e:
                    self.stdout.write(f"   Could not fetch sample: {e}")
        
        except Exception as e:
            self.stdout.write(self.style.ERROR(f"   ✗ ChromaDB connection failed: {e}"))

    def test_chromadb_search(self, options):
        self.stdout.write(self.style.SUCCESS("\n3. CHROMADB SEARCH TEST:"))
        
        subject_id = options.get('subject_id')
        
        if not subject_id:
            # Get first subject with documents
            subject = Subject.objects.filter(documents__isnull=False).first()
            if not subject:
                self.stdout.write(self.style.WARNING("   No subjects with documents found"))
                return
            subject_id = subject.id
        
        subject = Subject.objects.get(id=subject_id)
        self.stdout.write(f"   Testing search for subject: {subject.subject_code}")
        
        try:
            # Test with filter
            results_filtered = EmbeddingService.search_similar(
                "test",
                top_k=5,
                filter_dict={"subject_id": subject_id}
            )
            self.stdout.write(f"   - Results with subject_id filter: {len(results_filtered)}")
            
            # Test without filter
            results_global = EmbeddingService.search_similar(
                "test",
                top_k=5,
                filter_dict=None
            )
            self.stdout.write(f"   - Results without filter: {len(results_global)}")
            
            if results_filtered:
                self.stdout.write(f"\n   Sample filtered result:")
                result = results_filtered[0]
                self.stdout.write(f"     - Similarity: {result.get('similarity', 'N/A'):.3f}")
                self.stdout.write(f"     - Document: {result.get('metadata', {}).get('document_title', 'N/A')}")
                self.stdout.write(f"     - Content: {result.get('content', '')[:100]}...")
        
        except Exception as e:
            self.stdout.write(self.style.ERROR(f"   Search test failed: {e}"))
