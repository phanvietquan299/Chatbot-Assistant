from celery import shared_task

from documents.models import Document
from documents.services.ingestion import DocumentIngestion


@shared_task(bind=True, autoretry_for=(Exception,), retry_backoff=True, retry_kwargs={"max_retries": 3})
def process_document_task(self, document_id, file_path, reprocess=False):
    print(f"[INFO] Start processing document: document_id={document_id}, reprocess={reprocess}")
    try:
        document = Document.objects.get(id=document_id)
    except Document.DoesNotExist:
        print(f"[ERROR] Document {document_id} does not exist. Skipping processing.")
        return False

    if not document.file:
        print(f"[ERROR] Document {document_id} has no file attached. Skipping processing.")
        return False

    if reprocess:
        print(f"[INFO] Starting document reprocessing for document_id={document_id}")
        return DocumentIngestion.reprocess_document(document, file_path)

    print(f"[INFO] Starting document processing for document_id={document_id}")
    return DocumentIngestion.process_document(document, file_path)
