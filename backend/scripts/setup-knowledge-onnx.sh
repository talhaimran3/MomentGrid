#!/usr/bin/env bash
set -euo pipefail

PYTHON="${PYTHON_BIN:-python3}"
VENV="$HOME/.momentgrid/knowledge-onnx-venv"
MODEL="$HOME/.momentgrid/knowledge-onnx-model"
mkdir -p "$MODEL"

"$PYTHON" -m venv "$VENV"
"$VENV/bin/python" -m pip install --no-cache-dir 'onnxruntime>=1.20,<2' 'numpy>=1.26,<3' 'tokenizers==0.23.3' pypdf

REPO="https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2/resolve/321b1453a093b6ed637ddb765600dbdd288610c8"
download() {
  if [ ! -s "$MODEL/$2" ]; then
    curl --fail --location --retry 2 --output "$MODEL/$2.part" "$REPO/$1"
    mv "$MODEL/$2.part" "$MODEL/$2"
  fi
}
download onnx/model_quint8_avx2.onnx model.onnx
download tokenizer.json tokenizer.json
( cd "$MODEL" && printf "%s\n" \
  "b941bf19f1f1283680f449fa6a7336bb5600bdcd5f84d10ddc5cd72218a0fd21  model.onnx" \
  "be50c3628f2bf5bb5e3a7f17b1f74611b2561a3a27eeab05e5aa30f411572037  tokenizer.json" | sha256sum -c - )

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
KNOWLEDGE_MODEL_DIR="$MODEL" "$VENV/bin/python" "$SCRIPT_DIR/../media-worker/knowledge/knowledge.py" embed <<<'{"provider":"onnx","texts":["MomentGrid embedding health check"]}' | "$VENV/bin/python" -c 'import json,sys; v=json.load(sys.stdin)["vectors"][0]; assert len(v)==384; print("ONNX: valid 384-dimensional embedding")'
du -sh "$VENV" "$MODEL"
printf '\nAdd or update these variables in backend/.env and the worker environment:\nKNOWLEDGE_ONNX_PYTHON_PATH=%s/bin/python\nKNOWLEDGE_ONNX_MODEL_DIR=%s\n' "$VENV" "$MODEL"
