# NeuroPilot Platform Makefile
# AI Runtime & Autonomy Platform for Intelligent Robotics Systems

.PHONY: all setup dev build test clean docker-up docker-down ros-build help

SHELL := /bin/bash
PROJECT_ROOT := $(shell dirname $(realpath $(firstword $(MAKEFILE_LIST))))
COMPOSE_FILE := docker-compose.yml
COMPOSE_DEV_FILE := docker-compose.dev.yml

# ============================================================
# COLORS FOR OUTPUT
# ============================================================
RED    := \033[0;31m
GREEN  := \033[0;32m
YELLOW := \033[1;33m
BLUE   := \033[0;34m
CYAN   := \033[0;36m
RESET  := \033[0m

# ============================================================
# DEFAULT TARGET
# ============================================================
all: help

# ============================================================
# SETUP
# ============================================================
setup: setup-node setup-python setup-rust
	@echo -e "$(GREEN)✓ NeuroPilot setup complete$(RESET)"

setup-node:
	@echo -e "$(CYAN)→ Installing Node.js dependencies...$(RESET)"
	npm install

setup-python:
	@echo -e "$(CYAN)→ Setting up Python environment...$(RESET)"
	python3 -m venv .venv
	.venv/bin/pip install --upgrade pip
	.venv/bin/pip install -r services/ai-runtime-service/requirements.txt
	.venv/bin/pip install -r services/sensor-fusion-service/requirements.txt
	.venv/bin/pip install -r services/autonomy-service/requirements.txt
	.venv/bin/pip install -r services/diagnostics-service/requirements.txt

setup-rust:
	@echo -e "$(CYAN)→ Building Rust services...$(RESET)"
	cd services/telemetry-service && cargo build

setup-ros:
	@echo -e "$(CYAN)→ Building ROS2 workspace...$(RESET)"
	cd robot/ros2_ws && colcon build --symlink-install

# ============================================================
# DEVELOPMENT
# ============================================================
dev:
	@echo -e "$(CYAN)→ Starting NeuroPilot development environment...$(RESET)"
	npm run dev

dev-desktop:
	@echo -e "$(CYAN)→ Starting Desktop Application...$(RESET)"
	npm run desktop

dev-services:
	@echo -e "$(CYAN)→ Starting backend services...$(RESET)"
	docker-compose -f $(COMPOSE_DEV_FILE) up telemetry ai-runtime sensor-fusion autonomy diagnostics

dev-ai:
	@echo -e "$(CYAN)→ Starting AI Runtime Service...$(RESET)"
	cd services/ai-runtime-service && ../.venv/bin/python -m uvicorn src.main:app --reload --port 8090

dev-telemetry:
	@echo -e "$(CYAN)→ Starting Telemetry Service...$(RESET)"
	cd services/telemetry-service && cargo run

# ============================================================
# BUILD
# ============================================================
build:
	@echo -e "$(CYAN)→ Building all services...$(RESET)"
	npm run build

build-desktop:
	@echo -e "$(CYAN)→ Building Desktop Application...$(RESET)"
	cd apps/desktop && npm run tauri build

build-docker:
	@echo -e "$(CYAN)→ Building Docker images...$(RESET)"
	docker-compose -f $(COMPOSE_FILE) build

# ============================================================
# TESTING
# ============================================================
test:
	npm run test

test-services:
	cd services/ai-runtime-service && .venv/bin/pytest
	cd services/sensor-fusion-service && .venv/bin/pytest
	cd services/autonomy-service && .venv/bin/pytest

test-rust:
	cd services/telemetry-service && cargo test

# ============================================================
# DOCKER
# ============================================================
docker-up:
	@echo -e "$(CYAN)→ Starting NeuroPilot Docker stack...$(RESET)"
	docker-compose -f $(COMPOSE_FILE) up -d
	@echo -e "$(GREEN)✓ Services started$(RESET)"

docker-up-dev:
	docker-compose -f $(COMPOSE_DEV_FILE) up -d

docker-down:
	@echo -e "$(YELLOW)→ Stopping NeuroPilot Docker stack...$(RESET)"
	docker-compose -f $(COMPOSE_FILE) down

docker-logs:
	docker-compose -f $(COMPOSE_FILE) logs -f

docker-status:
	docker-compose -f $(COMPOSE_FILE) ps

# ============================================================
# ROS2
# ============================================================
ros-build:
	@echo -e "$(CYAN)→ Building ROS2 workspace...$(RESET)"
	cd robot/ros2_ws && colcon build --symlink-install

ros-launch:
	@echo -e "$(CYAN)→ Launching NeuroPilot ROS2 stack...$(RESET)"
	source robot/ros2_ws/install/setup.bash && \
	ros2 launch neuropilot_core neuropilot.launch.py

ros-sim:
	@echo -e "$(CYAN)→ Launching Gazebo simulation...$(RESET)"
	source robot/ros2_ws/install/setup.bash && \
	ros2 launch neuropilot_sim gazebo_sim.launch.py

# ============================================================
# SIMULATION
# ============================================================
sim-start:
	@echo -e "$(CYAN)→ Starting simulation environment...$(RESET)"
	docker-compose -f $(COMPOSE_DEV_FILE) up gazebo -d

# ============================================================
# UTILITIES
# ============================================================
clean:
	npm run clean
	find . -name "__pycache__" -type d -exec rm -rf {} + 2>/dev/null || true
	find . -name "*.pyc" -delete 2>/dev/null || true
	cd services/telemetry-service && cargo clean

lint:
	npm run lint
	cd services/ai-runtime-service && .venv/bin/ruff check src/

format:
	npm run format
	cd services/ai-runtime-service && .venv/bin/ruff format src/

# ============================================================
# HELP
# ============================================================
help:
	@echo ""
	@echo -e "$(CYAN)╔══════════════════════════════════════════════════════════╗$(RESET)"
	@echo -e "$(CYAN)║          NeuroPilot — Robotics AI Platform               ║$(RESET)"
	@echo -e "$(CYAN)╚══════════════════════════════════════════════════════════╝$(RESET)"
	@echo ""
	@echo -e "$(YELLOW)Setup:$(RESET)"
	@echo "  make setup            — Full environment setup"
	@echo "  make setup-node       — Install Node.js dependencies"
	@echo "  make setup-python     — Setup Python virtual environment"
	@echo "  make setup-rust       — Build Rust services"
	@echo "  make setup-ros        — Build ROS2 workspace"
	@echo ""
	@echo -e "$(YELLOW)Development:$(RESET)"
	@echo "  make dev              — Start all development services"
	@echo "  make dev-desktop      — Start desktop application only"
	@echo "  make dev-services     — Start backend services via Docker"
	@echo "  make dev-ai           — Start AI runtime service"
	@echo "  make dev-telemetry    — Start telemetry service"
	@echo ""
	@echo -e "$(YELLOW)Docker:$(RESET)"
	@echo "  make docker-up        — Start full production stack"
	@echo "  make docker-down      — Stop all containers"
	@echo "  make docker-logs      — Tail container logs"
	@echo "  make docker-status    — Show container status"
	@echo ""
	@echo -e "$(YELLOW)ROS2:$(RESET)"
	@echo "  make ros-build        — Build ROS2 workspace"
	@echo "  make ros-launch       — Launch full ROS2 stack"
	@echo "  make ros-sim          — Launch with Gazebo simulation"
	@echo ""
	@echo -e "$(YELLOW)Testing:$(RESET)"
	@echo "  make test             — Run all tests"
	@echo "  make test-services    — Test Python services"
	@echo "  make test-rust        — Test Rust telemetry service"
	@echo ""
