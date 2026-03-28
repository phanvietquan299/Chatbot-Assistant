from django.core.management.base import BaseCommand

from chat.services.embedding_service import EmbeddingService


class Command(BaseCommand):
    help = "Initialize ChromaDB connection and ensure the documents collection exists."

    def add_arguments(self, parser):
        parser.add_argument("--host", type=str, default=None, help="Chroma host")
        parser.add_argument("--port", type=int, default=None, help="Chroma port")
        parser.add_argument("--timeout", type=int, default=10, help="Connection timeout in seconds")

    def handle(self, *args, **options):
        host = options.get("host")
        port = options.get("port")
        timeout = options.get("timeout", 10)

        self.stdout.write(self.style.NOTICE("Initializing ChromaDB..."))
        try:
            EmbeddingService.initialize(chroma_host=host, chroma_port=port, timeout=timeout)
            stats = EmbeddingService.get_collection_stats()
            self.stdout.write(
                self.style.SUCCESS(
                    f"Chroma ready. Collection={stats.get('collection_name')} total_chunks={stats.get('total_chunks')}"
                )
            )
        except Exception as exc:
            self.stderr.write(self.style.ERROR(f"Failed to initialize ChromaDB: {exc}"))
            raise
