# LocalAI workspace

This folder is the isolated workspace for building and evaluating a local
Course Assistant model. The first target is Qwen3-4B fine-tuned with QLoRA on
Kaggle, exported for Ollama inference. The pilot is limited to public OER with
recorded source URLs/licenses and 100 examples before any expansion. It
complements the existing RAG pipeline; it does not replace document retrieval
or the hosted Groq provider.

## Existing application architecture

- `backend/chat/services/agent_service.py` plans one tool at a time and accepts
  `knowledge_search`, `database_lookup`, `quiz_generator`, `web_search`, and
  `self_generate`. Its LLM planner expects JSON with `tool`, `reason`, and
  `params`; the actual registry/parser in source is authoritative.
- `backend/chat/services/chat_service.py` stores conversation messages,
  performs the selected retrieval/tool action, calls the configured model, and
  persists the answer and source metadata.
- `backend/documents/services/parser.py` extracts PDF, DOCX, and TXT content.
  `backend/documents/services/chunker.py` splits page-aware text into 500
  character chunks with 100 character overlap by default.
- `backend/documents/services/ingestion.py` stores chunk text and metadata in
  PostgreSQL and sends the chunk text to ChromaDB, which creates embeddings.
  `backend/chat/services/level4_service.py` combines semantic search from
  ChromaDB with keyword search from PostgreSQL; the current hybrid score is
  70% semantic and 30% keyword.
- `backend/chat/services/llm_provider.py` already has an Ollama `/api/generate`
  path configured by `OLLAMA_BASE_URL` and `OLLAMA_MODEL`. Docker Compose does
  not yet run an Ollama service. The frontend provider/model selector currently
  does not expose Ollama, even though the backend model configuration supports
  it.

## Planned workflow

1. **Inspect and specify** — keep the existing parser, chunker, tool names,
   quiz schema, prompts, and API responses as the compatibility baseline.
2. **Extract a clean corpus** — support the formats in the task specification,
   preserve page/heading/table/source metadata, detect empty or scanned PDFs,
   and track source/license information. Keep private documents and student
   information out of external generation unless explicitly authorized.
3. **Generate a pilot dataset** — start near 1,000 Vietnamese/English examples
   grounded in extracted content. Use Groq as the configurable teacher, with
   bounded requests, retries, checkpoints, and resumability.
4. **Validate and split** — validate the actual tool and quiz schemas, record
   rejected samples, review quality, and split by source document to avoid
   evaluation leakage. Keep a human-reviewed unseen-document test set.
5. **Establish a baseline** — evaluate the base Qwen model and current app
   behavior before training so fine-tuning can be compared against them.
6. **Fine-tune on Kaggle** — use Qwen3-4B with QLoRA/Unsloth when compatible,
   with a Transformers/PEFT fallback, reproducible configs, checkpoints, and
   GPU-aware precision.
7. **Evaluate and export** — test document grounding, unsupported questions,
   Vietnamese/English, tool JSON, quiz validity, and regressions. Export and
   quantize only after the evaluation gate passes.
8. **Run locally and integrate** — serve the exported model with Ollama,
   configure the backend URL/model, then expose Ollama in the admin and chat
   selectors. Preserve the existing hosted providers and RAG path.

Fine-tuning should teach response behavior, task formats, and tool selection;
it should not be used to memorize course files that change. At inference time,
the existing RAG pipeline remains responsible for retrieving current course
knowledge and supplying evidence to the model.

## Workspace layout

- `configs/` — dataset, generation, evaluation, and training configuration.
- `data/` — raw, extracted, synthetic, processed, and evaluation data.
- `prompts/` — versioned generation and validation prompts.
- `scripts/` — standalone extraction, generation, validation, split, and export
  commands.
- `notebooks/` — Kaggle setup, inspection, baseline, training, evaluation, and
  export notebooks.
- `tests/` — deterministic pipeline and schema tests.
- `reports/` — generated quality and model evaluation reports.

Large/private datasets, credentials, checkpoints, and model weights must not
be committed. See `.gitignore` before adding data.

## Pilot commands

Run commands from this directory. Copy `.env.example` to `.env` for local use,
then export only the needed values into the process environment; never commit
`.env` or paste credentials into Markdown.

1. Add public OER files to `data/raw_documents/` and create `manifest.csv` using
   `data/raw_documents/manifest.example.csv` as a template. Include the source
   URL and license for every file.
2. Install the standalone extraction dependencies with
   `python -m pip install -r requirements.txt`.
3. Extract page-aware chunks:

   ```sh
   python scripts/extract_documents.py
   ```

4. Preview the bounded pilot plan without calling a model:

   ```sh
   python scripts/generate_dataset.py --dry-run --count 100
   ```

5. To generate, expose `GROQ_API_KEY` and optionally `GROQ_MODEL` through the
   shell/Kaggle Secrets, then run `python scripts/generate_dataset.py
   --count 100`. The default config caps the pilot at 100 requests, 500
   completion tokens per request, and an estimated 80,000 total tokens. The
   script checkpoints each accepted sample, resumes from existing rows, retries
   transient/rate-limit failures, and records invalid/failed rows separately.
   The request-count and per-request completion limits are hard caps; the
   aggregate token limit is an estimate based on API usage and may be exceeded
   by at most the final in-flight request.
6. Validate structure and inspect the report and rejected examples:

   ```sh
   python scripts/validate_dataset.py
   ```

7. After manual review, require at least three independent source-document
   groups and split without document leakage:

   ```sh
   python scripts/split_dataset.py
   ```

   Attach the reviewed splits to Kaggle and follow
   `notebooks/04_qlora_finetuning.ipynb`. It uses the standard Transformers +
   PEFT QLoRA path and masks loss on system/user prompt tokens. Kaggle/GPU and
   dependency compatibility still need to be verified in the target notebook
   runtime; this repository cannot submit Kaggle jobs from this session.

Run local deterministic tests with `python -m unittest discover -s tests -v`.
If a T4 runs out of memory, first reduce `MAX_LENGTH` to 1024; keep
`per_device_train_batch_size=1` and reduce LoRA rank only if needed.

The deterministic validator checks structural validity, duplicates, source
metadata, quiz/tool shapes, and simple PII indicators. It cannot prove factual
grounding or license suitability; review accepted samples and source licenses
before training. Scanned PDFs with no extractable text fail explicitly; OCR is
not yet implemented.

## Current status

The standalone extraction, bounded Groq generation, deterministic validation,
document-level splitting, and an initial Kaggle QLoRA notebook are scaffolded.
No OER files have been added, no Groq requests have been made, and no dataset
or model has been generated/trained. The first actionable gate is adding
licensed source files plus their manifest and running the local tests and dry
run.
