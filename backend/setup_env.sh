#!/bin/bash

# ANPR Backend Virtual Environment Bootstrapper
# Enforces Python 3.11/3.10 as mandated by student project rules.

echo "--- ANPR Backend Setup Environment ---"

# Step 1: Detect Compliant Python
PYTHON_VER=$(which python3.11 || which python3.10)

if [ -z "$PYTHON_VER" ]; then
    echo "[ERROR] Compliant Python (3.11/3.10) not found."
    echo "Please run: sudo apt update && sudo apt install python3.11 python3.11-venv python3.11-dev"
    exit 1
fi

echo "[INFO] Using $PYTHON_VER as compliant base."

# Step 2: Create Venv
if [ ! -d ".venv" ]; then
    echo "[INFO] Initializing isolated Virtual Environment (.venv)..."
    $PYTHON_VER -m venv .venv
else
    echo "[INFO] Virtual Environment already exists."
fi

# Step 3: Install Pinned Dependencies (CPU ONLY)
echo "[INFO] Syncing mission-critical dependencies (CPU ARCH)..."
source .venv/bin/activate
pip install --upgrade pip

# Force CPU torch to avoid CUDA/NVDIA downloads (Mandated by GEMINI.md)
echo "[INFO] Forcing CPU-only PyTorch for lab machine stability..."
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cpu

# Install remaining requirements
pip install -r ../requirements.txt

# Step 4: Verify
echo "[INFO] Running diagnostics..."
python diagnostics.py

echo "--- Setup Complete ---"
echo "Run: source backend/.venv/bin/activate && python backend/app.py"
