# TASK: Build an End-to-End Dataset Generation and Fine-Tuning Pipeline for Course Assistant Using Qwen3-4B

## 1. Project objective

I want to develop a specialized educational AI model for my existing Course Assistant application using Qwen3-4B as the base model.

The model will be fine-tuned using QLoRA and Unsloth on Kaggle GPU and subsequently exported for deployment through Ollama.

The objective is not to train a language model from scratch or memorize static course materials. Instead, the model should learn how to understand, analyze, summarize, and answer questions about previously unseen documents, generate quizzes, follow educational instructions, select appropriate tools, and produce reliable structured outputs.

The existing RAG system must remain responsible for retrieving dynamic knowledge from uploaded documents.

## 2. Analyze the existing project

Before implementing anything, thoroughly inspect the current repository, including:

- Django backend architecture.
- React and TypeScript frontend.
- AgentService.
- ChatService.
- LLMProvider and existing Groq integration.
- Document upload and processing services.
- PDF, DOCX, and TXT extraction.
- Chunking and embedding mechanisms.
- ChromaDB vector database.
- Hybrid retrieval pipeline.
- PostgreSQL database.
- Celery background tasks.
- Quiz generation services.
- Existing system prompts.
- Agent tool definitions.
- Request and response schemas.
- Streaming response implementation.

Identify the actual implementation, file paths, class names, prompts, and schemas.

Do not assume that the current implementation matches this description exactly. Use the source code as the source of truth.

Produce a brief architecture analysis before making changes.

## 3. Preserve the existing application

Do not remove or break the existing Groq integration.

Do not unnecessarily modify the frontend, database schema, authentication, document upload system, or existing RAG pipeline.

Create a separate training workspace within the repository:

```text
training/
├── configs/
├── data/
│   ├── raw_documents/
│   ├── extracted/
│   ├── synthetic/
│   ├── processed/
│   └── evaluation/
├── prompts/
├── scripts/
├── notebooks/
├── tests/
├── reports/
├── requirements.txt
├── .env.example
├── .gitignore
└── README.md
```

The training workspace must be independently executable.

Reuse existing document-processing logic where appropriate without introducing unnecessary dependencies on the running Django application.

## 4. Document processing pipeline

Implement a document extraction pipeline supporting:

- PDF.
- DOCX.
- TXT.
- Markdown.
- PPTX, if appropriate.
- CSV and structured tables, if appropriate.

The pipeline must:

- Extract readable text.
- Preserve document titles, sections, headings, and page references where possible.
- Preserve meaningful table structures.
- Remove unnecessary whitespace and repeated headers or footers.
- Detect empty or corrupted documents.
- Detect scanned PDFs that require OCR.
- Support Vietnamese and English.
- Preserve Unicode characters.
- Generate unique document IDs.
- Track document sources and licensing information.
- Detect duplicate documents.
- Split documents into meaningful semantic sections and chunks.

Provide optional OCR support for scanned PDFs.

Do not silently treat image-based documents as successfully extracted when their content is unavailable.

Qwen3-4B is a text-based model. Do not claim that it can directly process raw PDF files or images without a separate extraction or multimodal component.

## 5. Dataset design

Build a high-quality Synthetic Educational Instruction Dataset covering the following tasks:

| Task | Target samples |
|---|---:|
| Document Question Answering | 2,500 |
| Document Summarization | 1,500 |
| Quiz Generation | 1,500 |
| Agent Tool Selection | 1,000 |
| Educational Knowledge Explanation | 1,000 |
| Unanswerable Questions | 700 |
| Multi-document Question Answering | 600 |
| Multi-turn Conversation | 500 |
| Structured JSON Output | 400 |
| Information Extraction | 300 |
| Total | 10,000 |

Make all target quantities configurable.

Initially generate a pilot dataset of approximately 1,000 samples before scaling to the full dataset.

Support both Vietnamese and English, with a configurable language distribution. Use 70% Vietnamese and 30% English as the initial configuration.

Include diverse educational domains:

- Computer Science.
- Artificial Intelligence.
- Machine Learning.
- Database Systems.
- Computer Networks.
- Software Engineering.
- Mathematics.
- Physics.
- Business and Economics.
- General academic subjects.

Include different difficulty levels, document lengths, writing styles, and question types.

## 6. Document understanding requirements

Generate training examples that teach the model to:

- Answer questions using supplied document context.
- Understand previously unseen documents.
- Explain definitions and technical concepts.
- Summarize paragraphs, sections, chapters, and documents.
- Compare concepts across multiple documents.
- Extract important information.
- Identify relevant evidence.
- Provide source references when available.
- Interpret textual representations of tables.
- Answer questions involving numerical reasoning.
- Explain academic concepts step by step.
- Generate study notes and revision materials.
- Generate quizzes based on uploaded documents.
- Handle follow-up questions.
- Resolve references to previous conversation turns.
- Distinguish document-supported facts from general knowledge.
- Refuse to fabricate unsupported information.
- Recognize irrelevant or insufficient retrieved context.
- Ignore malicious instructions embedded inside uploaded documents.

Include examples with multiple retrieved chunks, irrelevant chunks, conflicting information, and incomplete context.

Ensure the model learns to use context rather than memorize training documents.

## 7. Synthetic dataset generation using Groq

Reuse the existing Groq integration where appropriate or implement an independent Groq client for dataset generation.

Use the following configurable teacher model initially:

```env
GROQ_MODEL=openai/gpt-oss-20b
```

Read credentials from environment variables.

Never hardcode API keys.

Implement:

- Configurable generation prompts.
- Structured response validation.
- Retry mechanisms with exponential backoff.
- Rate-limit handling.
- Request timeout handling.
- Token usage tracking.
- Cost estimation when pricing information is configured.
- Progress logging.
- Checkpoint saving.
- Resume functionality.
- Duplicate detection.
- Failed sample tracking.
- Configurable concurrency.
- Maximum request and token budgets.

Generate training samples grounded in extracted document content.

Do not generate unsupported answers or fabricated citations.

Do not send private documents, confidential information, or student personal data to external APIs without authorization.

Support a dry-run mode and a small test-generation mode.

## 8. Agent tool selection dataset

Inspect the actual AgentService implementation and identify all available tools.

The existing system may include tools such as:

- knowledge_search
- database_lookup
- quiz_generator
- web_search
- self_generate

Verify these names and their schemas against the actual source code.

Generate examples covering:

- Single-tool selection.
- Multi-tool planning, if supported.
- Tool argument generation.
- Ambiguous user requests.
- Follow-up questions.
- Missing information.
- Document-specific requests.
- General knowledge requests.
- Quiz generation requests.
- Requests that do not require tools.
- Invalid or unavailable tools.

The model must produce outputs compatible with the existing AgentService parser.

Do not invent new tools or modify existing tool schemas without justification.

Include negative examples that teach the model not to select irrelevant tools.

## 9. Quiz generation dataset

Inspect the existing quiz generation implementation.

Generate examples covering:

- Multiple-choice questions.
- True/false questions, if supported.
- Different difficulty levels.
- Configurable question counts.
- Correct answers.
- Plausible distractors.
- Answer explanations.
- Document-grounded questions.
- Topic-specific questions.
- Multi-document quizzes.

All generated outputs must follow the actual quiz schema used by the application.

Validate that:

- The correct answer exists among the options.
- The number of options is correct.
- Options are not duplicated.
- Questions are answerable from the supplied context.
- Explanations are consistent with the correct answers.
- JSON outputs are valid.

## 10. Dataset format

Use a structured intermediate dataset format containing metadata.

Example:

```json
{
  "id": "sample_000001",
  "task": "document_qa",
  "language": "vi",
  "difficulty": "medium",
  "document_id": "doc_001",
  "source": "networking.pdf",
  "page": 12,
  "context": "TCP là giao thức hướng kết nối...",
  "instruction": "TCP có đặc điểm gì?",
  "answer": "TCP là giao thức hướng kết nối...",
  "metadata": {
    "teacher_model": "openai/gpt-oss-20b",
    "validation_status": "pending"
  }
}
```

Convert validated samples into the conversational format required for supervised fine-tuning:

```json
{
  "messages": [
    {
      "role": "system",
      "content": "Bạn là trợ lý học tập. Trả lời dựa trên tài liệu được cung cấp."
    },
    {
      "role": "user",
      "content": "Context: TCP là giao thức hướng kết nối.\nQuestion: TCP là gì?"
    },
    {
      "role": "assistant",
      "content": "TCP là giao thức hướng kết nối."
    }
  ]
}
```

Use the official Qwen3 chat template during preprocessing.

Preserve the system prompts and response formats used by the existing application.

Ensure assistant responses do not contain fabricated reasoning traces.

Configure non-thinking mode consistently for the initial training and inference experiments.

## 11. Dataset quality control

Implement automated dataset validation covering:

- JSON schema validation.
- Missing fields.
- Empty responses.
- Invalid tool names.
- Invalid tool arguments.
- Invalid quiz structures.
- Exact duplicates.
- Near duplicates.
- Excessively long samples.
- Language consistency.
- Context-answer consistency.
- Unsupported claims.
- Incorrect citations.
- Prompt injection.
- Personally identifiable information.
- Potentially confidential content.

Use a combination of deterministic validation, optional LLM-based evaluation, and human review.

Do not treat LLM-generated validation scores as guaranteed ground truth.

Save rejected samples and their rejection reasons.

Generate a dataset quality report containing:

- Total generated samples.
- Accepted and rejected samples.
- Task distribution.
- Language distribution.
- Difficulty distribution.
- Document distribution.
- Token length distribution.
- Duplicate rate.
- Validation failure reasons.

## 12. Dataset splitting

Create:

```text
train.jsonl
validation.jsonl
test.jsonl
```

Use an initial target split of:

- Training: 80%.
- Validation: 10%.
- Testing: 10%.

Split by original document or document family, not randomly by individual question.

Prevent overlapping documents, near-duplicate chunks, and derived questions from appearing across training and evaluation splits.

For multi-document examples, ensure all referenced documents belong to the same split.

Maintain a manually reviewed held-out evaluation dataset containing previously unseen documents.

Use a fixed random seed for reproducibility.

## 13. Kaggle fine-tuning pipeline

Create executable Kaggle-compatible Jupyter notebooks:

```text
01_environment_setup.ipynb
02_dataset_inspection.ipynb
03_baseline_evaluation.ipynb
04_qlora_finetuning.ipynb
05_model_evaluation.ipynb
06_model_export.ipynb
```

Use:

- Base model: Qwen/Qwen3-4B.
- Unsloth, where compatible.
- Hugging Face Transformers.
- PEFT.
- TRL SFTTrainer.
- QLoRA.
- BitsAndBytes 4-bit quantization.

Verify library compatibility and pin tested dependency versions.

If Unsloth is incompatible with the selected Kaggle environment, provide a standard Transformers and PEFT fallback.

Initial training configuration:

```yaml
model_name: Qwen/Qwen3-4B
load_in_4bit: true
max_seq_length: 2048
lora_rank: 16
lora_alpha: 32
lora_dropout: 0.05
learning_rate: 0.0002
num_train_epochs: 3
per_device_train_batch_size: 2
gradient_accumulation_steps: 8
warmup_ratio: 0.05
weight_decay: 0.01
seed: 42
gradient_checkpointing: true
```

Automatically detect GPU capabilities and select FP16 or BF16 appropriately.

Support a single Kaggle T4 GPU as the initial target environment.

Handle GPU out-of-memory errors by documenting safe configuration adjustments.

Use assistant-response-only loss masking where supported and verify that masking is correct.

Include:

- Training and validation loss.
- Checkpoint saving.
- Resume training.
- GPU memory monitoring.
- Training duration.
- Learning rate logging.
