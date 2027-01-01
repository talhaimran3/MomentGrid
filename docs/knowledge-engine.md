# Knowledge & Intelligence

This opt-in layer extends the existing assistant, not a new paid AI provider. Each owner controls repository, approved uploads, application activity and conversation memory separately. AI sharing and automatic refresh are independently disabled by default. Existing assistant approvals remain in place. The assistant cannot execute arbitrary SQL, shell commands, or write source files via this feature.

## Setup

From the repository root, apply the migration to your configured PostgreSQL database:
```bash
cd backend
npx prisma migrate deploy
npx prisma generate
cd ..
npm run dev
```
Restart your existing media worker as well. The migration requires PostgreSQL pgvector support and permission to create the vector extension. Do not enable a paid database tier to use it.

Keyword retrieval works without installing an embedding model. For the legacy PyTorch option, install an optional local CPU model in an existing Python 3.11/3.12 environment with enough disk/RAM. Example from the repository root:
```bash
python3 -m venv "$HOME/.momentgrid/knowledge-venv"
source "$HOME/.momentgrid/knowledge-venv/bin/activate"
python -m pip install torch --index-url https://download.pytorch.org/whl/cpu
python -m pip install sentence-transformers pypdf huggingface_hub
hf download sentence-transformers/all-MiniLM-L6-v2 "config.json" "config_sentence_transformers.json" "model.safetensors" "modules.json" "sentence_bert_config.json" "special_tokens_map.json" "tokenizer.json" "tokenizer_config.json" "vocab.txt" "1_Pooling/config.json" --local-dir "$HOME/.momentgrid/knowledge-model"
```
Set these absolute paths in backend/.env (and the worker environment):
```dotenv
KNOWLEDGE_PYTHON_PATH=/home/codespace/.momentgrid/knowledge-venv/bin/python
KNOWLEDGE_MODEL_DIR=/home/codespace/.momentgrid/knowledge-model
```
The public model download is a one-time setup; runtime inference is offline and CPU-only. No external embedding API or billable fallback is used. Existing AI chat still uses your existing configured free-only model router; check its provider terms before allowing redacted context sharing. Free infrastructure quotas still apply.

## Usage

Open Knowledge & Intelligence. Enable sources, save settings, and refresh the index. Use local search before enabling AI sharing. Test the model independently. Ask Assistant about export errors, code, instructions and workspace facts; source cards identify retrieved excerpts. The Studio assistant can use optional retrieved knowledge, but editing still requires existing confirmation. Enable low-risk refresh separately if desired and ask exactly "Refresh knowledge index." Daily indexing is optional. Clear knowledge removes derived records, not your original project or chat.

## Limits and privacy

Only the checked-out Git HEAD is read (not arbitrary filesystem paths, secrets, symlinks, or uncommitted changes). Repository scope includes supported tracked source/docs across app directories, V2 scans every eligible tracked regular text file, with a 512 KiB per-file safety limit, 12 MiB aggregate repository input, 120-second scan deadline, and 16,000 repository chunks plus 600 activity/upload/memory chunks per owner. Oversized, unreadable, empty or budget-exceeding files are reported as skipped. Repository indexing is complete when the run reports all eligible files indexed; it never silently truncates long source files. Upload explicitly approved text, supported code, PDF/DOCX; maximum 512 KiB per file and 20 documents per owner. Scanned PDFs and media binaries are not OCR/transcribed by this engine. Existing transcript metadata is reused. Local extraction for PDF/DOCX requires Python and optional dependencies. No direct remote R2 media reading. Recent activity is scoped to existing owner records and aggregated route/status counts, not raw request bodies, environment files or credentials. Raw terminal logs are not captured automatically; add approved redacted excerpts as documents. Application events expire after 30 days. Redaction is best effort and not a replacement for reviewing documents; anonymous identifiers and sensitive prose may remain. Disable AI sharing for material that must never leave the app. An index refresh updates derived source data; source permissions and deleted-document checks are enforced on retrieval. Data already sent to model providers cannot be recalled.

Run history shows keyword or hybrid mode, capped/partial source counts and failures. No paid services are created. Existing database/Redis/Codespaces quotas are still your responsibility.

## Lightweight quantized ONNX (recommended)

New knowledge workspaces select ONNX by default. Existing workspaces retain their PyTorch selection. Both are optional and keyword-only indexing needs no installed model. There is no external embedding API.

On an x86-64 CPU supporting AVX2, from the repository root, run:
```bash
PYTHON_BIN=python3.12 bash backend/scripts/setup-knowledge-onnx.sh
```

This creates a separate small Python environment and downloads only the quantized ONNX weights and tokenizer, then checks offline 384-dimensional output. The script verifies the pinned model and tokenizer checksums and prints the two paths to set in backend/.env and the worker environment; it does not overwrite credentials or existing settings. Use a supported Python interpreter available on your machine. Runtime uses ONNX Runtime CPU, NumPy and tokenizers, not PyTorch. The optional pypdf package handles document extraction.

Apply the new Prisma migration and generate the client, restart the backend and worker, choose **Quantized ONNX** in Knowledge & Intelligence, save settings, test the model, and refresh the index. Existing PyTorch vectors are labelled with their provider. Only vectors from the selected provider are compared, with keyword fallback until the new index is ready. The original PyTorch environment is not removed automatically; you can keep it if other features use it.

## Knowledge Engine V2

Apply the additive repository metadata migration with Prisma and restart the backend and media worker. No new provider or Python dependency is required. The first refresh rebuilds legacy repository chunks to add Git blob hashes, source line ranges and symbol tokens. Subsequent refreshes reuse unchanged complete chunks for the selected provider, update changed blobs and remove deleted tracked files. If Git is unavailable, the previous committed index is retained. The index preserves owner isolation and redaction. An embedding failure leaves keyword retrieval available; the affected file is eligible for retry on a later refresh.

Search combines content, filename, function/symbol terms and cosine similarity, with code weighting and source diversity. The Assistant can search the repository, read an exact tracked file in bounded line ranges, trace direct static imports (not a complete runtime call graph), and correlate a recent owned failed Studio job with candidate source evidence. These tools require knowledge, repository and AI context-sharing permission; error correlation also requires activity permission. They never execute source or modify files.

The index is capped to protect existing free infrastructure. Large repositories may require tighter eligibility or budgeting; no paid infrastructure is automatically provisioned. Redaction is best effort. For local database integration tests, optionally install PGlite 0.3.14 outside the repo and set TEST_KNOWLEDGE_PGLITE_DIR to its package directory. Set TEST_KNOWLEDGE_ONNX=1 and the existing ONNX paths to test genuine offline vectors. Run node --test backend/tests/knowledge-v2.test.js from the repository root.
