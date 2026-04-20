import os
import logging

from celery import shared_task

from documents.models import Document
from documents.services.ingestion import DocumentIngestion

logger = logging.getLogger(__name__)


@shared_task(bind=True, max_retries=3, default_retry_delay=30)
def process_document_task(self, document_id: int, file_path: str = "", reprocess: bool = False):
    document = Document.objects.filter(id=document_id).first()
    if not document:
        logger.warning("Document %s not found. Skip ingestion.", document_id)
        return {"status": "skipped", "reason": "document_not_found", "document_id": document_id}

    target_file_path = file_path or (document.file.path if document.file else "")
    if not target_file_path or not os.path.exists(target_file_path):
        logger.error("Document %s file not found at path=%s", document_id, target_file_path)
        return {"status": "failed", "reason": "file_not_found", "document_id": document_id}

    try:
        logger.info(f"Processing document task: {document.title} (ID: {document_id})")
        logger.info(f"  Reprocess: {reprocess}")
        logger.info(f"  Subject: {document.subject.subject_code if document.subject else 'N/A'}")
        
        if reprocess:
            success = DocumentIngestion.reprocess_document(document, target_file_path)
        else:
            success = DocumentIngestion.process_document(document, target_file_path)

        if not success:
            logger.error(f"Document ingestion failed for document_id={document_id}")
            raise RuntimeError(f"Document ingestion failed for document_id={document_id}")

        logger.info(f"✓ Document task completed successfully: {document.title}")
        return {"status": "success", "document_id": document_id, "reprocess": reprocess}
    except Exception as exc:
        logger.exception("Document ingestion task failed for document_id=%s", document_id)
        if self.request.retries < self.max_retries:
            logger.warning(f"Retrying document task {document_id} (attempt {self.request.retries + 1}/{self.max_retries})")
            raise self.retry(exc=exc)
        return {
            "status": "failed",
            "reason": "exception",
            "error": str(exc),
            "document_id": document_id,
        }
