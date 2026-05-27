#!/usr/bin/env bash
# NeuroPilot Platform Setup Script
# Installs all dependencies and prepares the development environment

set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
RESET='\033[0m'

log_info()  { echo -e "${CYAN}→${RESET} $1"; }
log_ok()    { echo -e "${GREEN}✓${RESET} $1"; }
log_warn()  { echo -e "${YELLOW}⚠${RESET} $1"; }
log_error() { echo -e "${RED}✗${RESET} $1" >&2; }

echo ""
echo -e "${CYAN}╔════════════════════════════════════════════╗${RESET}"
echo -e "${CYAN}║   NeuroPilot Platform Setup                ║${RESET}"
echo -e "${CYAN}╚════════════════════════════════════════════╝${RESET}"
echo ""

# ============================================================
# CHECK PREREQUISITES
# ============================================================
log_info "Checking prerequisites..."

check_cmd() {
    if command -v "$1" &>/dev/null; then
        log_ok "$1 found: $(command -v $1)"
    else
        log_error "$1 not found — please install it first"
        exit 1
    fi
}

check_cmd node
check_cmd npm
check_cmd python3
check_cmd cargo
check_cmd docker
check_cmd docker-compose

NODE_VER=$(node --version)
PYTHON_VER=$(python3 --version)
log_ok "Node: $NODE_VER"
log_ok "Python: $PYTHON_VER"

# ============================================================
# ENVIRONMENT
# ============================================================
if [ ! -f .env.local ]; then
    log_info "Creating .env.local from .env.example..."
    cp .env.example .env.local
    log_ok ".env.local created — edit it with your configuration"
fi

# ============================================================
# NODE.JS DEPENDENCIES
# ============================================================
log_info "Installing Node.js dependencies..."
npm install
log_ok "Node.js dependencies installed"

# ============================================================
# PYTHON VIRTUAL ENVIRONMENT
# ============================================================
log_info "Setting up Python virtual environment..."
python3 -m venv .venv
source .venv/bin/activate

pip install --upgrade pip --quiet

for SERVICE in ai-runtime-service sensor-fusion-service autonomy-service diagnostics-service; do
    log_info "Installing Python deps for $SERVICE..."
    pip install -r services/$SERVICE/requirements.txt --quiet
    log_ok "$SERVICE deps installed"
done

# ============================================================
# RUST SERVICES
# ============================================================
log_info "Building Rust telemetry service..."
(cd services/telemetry-service && cargo build 2>&1 | tail -3)
log_ok "Rust telemetry service built"

# ============================================================
# CREATE REQUIRED DIRECTORIES
# ============================================================
log_info "Creating runtime directories..."
mkdir -p ai/models ai/cache/tensorrt logs

# ============================================================
# DONE
# ============================================================
echo ""
echo -e "${GREEN}╔════════════════════════════════════════════╗${RESET}"
echo -e "${GREEN}║   NeuroPilot Setup Complete!               ║${RESET}"
echo -e "${GREEN}╚════════════════════════════════════════════╝${RESET}"
echo ""
echo "  Next steps:"
echo ""
echo "  1. Start services:       make docker-up"
echo "  2. Start desktop app:    make dev-desktop"
echo "  3. Open mission control: http://localhost:1420"
echo ""
echo "  Or run everything:       make dev"
echo ""
