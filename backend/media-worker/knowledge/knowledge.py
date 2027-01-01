"""Offline, bounded knowledge helpers. No network or cloud inference."""
import base64
import io
import json
import os
import sys
import zipfile
import xml.etree.ElementTree as ET

def extract_document(data):
    raw = base64.b64decode(data["base64"], validate=True)
    if len(raw) > 512 * 1024:
        raise ValueError("file limit")
    if data["extension"] == ".docx":
        with zipfile.ZipFile(io.BytesIO(raw)) as archive:
            entry = archive.getinfo("word/document.xml")
            if entry.file_size > 2 * 1024 * 1024:
                raise ValueError("document limit")
            root = ET.fromstring(archive.read(entry))
            content = "\n".join("".join(p.itertext()) for p in root.iter("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}p"))
    elif data["extension"] == ".pdf":
        from pypdf import PdfReader
        reader = PdfReader(io.BytesIO(raw))
        if reader.is_encrypted or len(reader.pages) > 50:
            raise ValueError("encrypted or excessive pages")
        content = "\n".join((page.extract_text() or "")[:15000] for page in reader.pages)
    else:
        content = raw.decode("utf-8", errors="strict")
    return {"text": content[:30000]}

def embed_onnx(path, texts):
    import numpy as np
    import onnxruntime as ort
    from tokenizers import Tokenizer

    tokenizer = Tokenizer.from_file(os.path.join(path, "tokenizer.json"))
    tokenizer.enable_truncation(max_length=256)
    tokenizer.enable_padding()
    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    options.inter_op_num_threads = 1
    session = ort.InferenceSession(os.path.join(path, "model.onnx"), options,
                                   providers=["CPUExecutionProvider"])
    names = {item.name for item in session.get_inputs()}
    result = []
    for start in range(0, len(texts), 16):
        batch = tokenizer.encode_batch(texts[start:start + 16])
        mask = np.array([item.attention_mask for item in batch], dtype=np.int64)
        inputs = {
            "input_ids": np.array([item.ids for item in batch], dtype=np.int64),
            "attention_mask": mask,
            "token_type_ids": np.array([item.type_ids for item in batch], dtype=np.int64),
        }
        hidden = session.run(None, {key: value for key, value in inputs.items() if key in names})[0]
        expanded = mask[:, :, None]
        pooled = (hidden * expanded).sum(axis=1) / np.maximum(expanded.sum(axis=1), 1)
        normalized = pooled / np.maximum(np.linalg.norm(pooled, axis=1, keepdims=True), 1e-12)
        if normalized.shape[1] != 384 or not np.isfinite(normalized).all():
            raise ValueError("invalid embedding")
        result.extend(normalized.tolist())
    return {"vectors": result}


def embed(data):
    os.environ["HF_HUB_OFFLINE"] = "1"
    os.environ["TRANSFORMERS_OFFLINE"] = "1"
    path = os.environ["KNOWLEDGE_MODEL_DIR"]
    if not os.path.isdir(path):
        raise ValueError("offline model missing")
    texts = data["texts"]
    if len(texts) > 600 or any(len(text) > 1000 for text in texts):
        raise ValueError("embedding limit")
    if data.get("provider") == "onnx":
        return embed_onnx(path, texts)
    if data.get("provider") != "pytorch":
        raise ValueError("unsupported provider")
    from sentence_transformers import SentenceTransformer
    model = SentenceTransformer(path, device="cpu", local_files_only=True, trust_remote_code=False)
    result = model.encode(texts, batch_size=16, normalize_embeddings=True, show_progress_bar=False)
    if result.shape[1] != 384:
        raise ValueError("expected 384 dimensions")
    return {"vectors": result.tolist()}

if __name__ == "__main__":
    data = json.load(sys.stdin)
    result = embed(data) if sys.argv[1] == "embed" else extract_document(data)
    print(json.dumps(result, allow_nan=False))
