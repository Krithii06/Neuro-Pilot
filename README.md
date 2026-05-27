# NeuroPilot

**AI Runtime & Autonomy Platform for Intelligent Robotics Systems**

A production-grade robotics platform demonstrating enterprise-level Edge AI, sensor fusion, autonomous decision-making, and real-time mission control.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                   DESKTOP MISSION CONTROL                        │
│            Tauri + React + TypeScript + Three.js                 │
│   [Mission Control] [AI Runtime] [Telemetry] [Digital Twin]      │
└───────────────────────────┬─────────────────────────────────────┘
                            │ WebSocket (ws://8081)
┌───────────────────────────▼─────────────────────────────────────┐
│                 TELEMETRY SERVICE (Rust/Axum)                    │
│           Real-time WebSocket fan-out broker                     │
│                    HTTP API :8080 · WS :8081                     │
└──────┬──────────────┬──────────────┬─────────────┬──────────────┘
       │              │              │             │
┌──────▼──────┐ ┌─────▼──────┐ ┌────▼────┐ ┌─────▼──────┐
│  AI RUNTIME │ │  SENSOR    │ │AUTONOMY │ │DIAGNOSTICS │
│  (Python)   │ │  FUSION    │ │ ENGINE  │ │  ENGINE    │
│  :8090      │ │  (Python)  │ │(Python) │ │ (Python)   │
│  ONNX/TRT   │ │  EKF :8091 │ │ :8092   │ │  :8093     │
└──────┬──────┘ └─────┬──────┘ └────┬────┘ └────────────┘
       │              │              │
┌──────▼──────────────▼──────────────▼──────────────────────────┐
│                  ROS2 RUNTIME LAYER                             │
│         neuropilot_core · neuropilot_ai · neuropilot_sensors    │
└───────────────────────────┬────────────────────────────────────┘
                            │ HAL (I2C / UART / CAN / SPI)
┌───────────────────────────▼────────────────────────────────────┐
│                  EMBEDDED HARDWARE                              │
│    Jetson Orin Nano / Raspberry Pi 5 / ESP32 / STM32           │
│    Camera · IMU · LiDAR · Encoders · Motors · Battery          │
└────────────────────────────────────────────────────────────────┘
```

---

## Technology Stack

| Layer | Technology |
|---|---|
| Desktop App | Tauri + React 18 + TypeScript + Three.js |
| UI | TailwindCSS + Framer Motion + Recharts |
| State | Zustand + Immer |
| Telemetry Service | Rust + Axum + Tokio |
| AI Runtime | Python + FastAPI + ONNX Runtime + TensorRT |
| Sensor Fusion | Python + FastAPI + NumPy (EKF) |
| Autonomy Engine | Python + FastAPI (Behavior Tree) |
| Diagnostics | Python + FastAPI (Rules Engine) |
| Robotics | ROS2 Humble + Gazebo |
| Embedded | Python + C++ (Jetson/Pi), Rust (STM32) |
| Monitoring | Prometheus + Grafana |
| Containerization | Docker + Docker Compose |

---

## Project Structure

```
NeuroPilot/
├── apps/
│   └── desktop/              # Tauri Mission Control App
│       ├── src/              # React + TypeScript frontend
│       └── src-tauri/        # Rust Tauri backend
├── services/
│   ├── telemetry-service/    # Rust WebSocket broker
│   ├── ai-runtime-service/   # Python ONNX inference engine
│   ├── sensor-fusion-service/# Python EKF fusion
│   ├── autonomy-service/     # Python behavior tree
│   └── diagnostics-service/  # Python fault detection
├── robot/
│   ├── embedded/             # Robot runtime (Python)
│   │   ├── runtime/          # Main runtime loop
│   │   ├── hal/              # Hardware Abstraction Layer
│   │   ├── sensors/          # IMU, encoders, ultrasonic
│   │   ├── actuators/        # Motor controller + PID
│   │   ├── comms/            # Telemetry publisher
│   │   └── safety/           # Safety monitor (100 Hz)
│   └── ros2_ws/              # ROS2 Humble workspace
│       └── src/
│           ├── neuropilot_msgs/    # Custom message types
│           ├── neuropilot_core/    # Core nodes + launch
│           ├── neuropilot_sensors/ # Sensor nodes
│           └── neuropilot_ai/      # AI inference bridge
├── ai/
│   ├── inference/            # Inference engine utilities
│   └── models/               # ONNX model directory
├── simulation/
│   ├── gazebo/               # Gazebo worlds + models
│   └── digital_twin/         # Digital twin system
├── infrastructure/
│   ├── docker/               # Dockerfiles + Prometheus
│   └── ci/                   # GitHub Actions CI/CD
├── scripts/
│   └── setup/                # Setup and installation scripts
├── docker-compose.yml        # Production stack
├── docker-compose.dev.yml    # Development stack
├── Makefile                  # All build/run commands
└── turbo.json                # Turborepo pipeline config
```

---

## Quick Start

### Option 1 — Simulation Mode (No Hardware Required)

```bash
# 1. Clone and install
git clone <repo>
cd NeuroPilot
bash scripts/setup/setup.sh

# 2. Start desktop app
cd apps/desktop && npm install && npm run dev
# → Opens at http://localhost:1420

# 3. Click "Launch Simulation" in the UI
#    Full platform demo with simulated sensor data
```

### Option 2 — Full Docker Stack + Desktop

```bash
# Start all backend services
make docker-up

# In another terminal — start desktop app
make dev-desktop
```

### Option 3 — Development (All Services)

```bash
# Install everything
make setup

# Start services via Docker (background)
make docker-up-dev

# Start desktop app
make dev-desktop
```

---

## Service Endpoints

| Service | URL | Description |
|---|---|---|
| Desktop App | http://localhost:1420 | Tauri Mission Control |
| Telemetry HTTP | http://localhost:8080 | REST API |
| Telemetry WS | ws://localhost:8081/ws/telemetry | Real-time stream |
| AI Runtime | http://localhost:8090 | Inference API |
| Sensor Fusion | http://localhost:8091 | EKF fusion state |
| Autonomy | http://localhost:8092 | Decision engine |
| Diagnostics | http://localhost:8093 | Fault detection |
| Prometheus | http://localhost:9090 | Metrics |
| Grafana | http://localhost:3000 | Dashboards (admin/neuropilot) |

---

## Desktop App Views

| View | Description |
|---|---|
| **Mission Control** | Full dashboard — 3D twin, telemetry, AI, motors |
| **AI Runtime** | Inference metrics, model management, FPS graphs |
| **Telemetry** | Historical charts — battery, temp, velocity, FPS |
| **Digital Twin** | Live 3D robot visualization with obstacle map |
| **Diagnostics** | AI-powered fault log with explanations |
| **Simulation** | Simulation control panel |

---

## Robotics Pipeline

```
Sensors (IMU/Camera/LiDAR/Encoders)
    ↓  [100 Hz sensor loop]
Embedded Runtime (HAL abstraction)
    ↓  [Sensor synchronization]
Sensor Fusion Engine (EKF)
    ↓  [Fused pose + velocity]
Edge AI Inference (ONNX/TensorRT)
    ↓  [Detections + distance]
Autonomy Decision Engine (Behavior Tree)
    ↓  [Velocity commands]
Motor Controller (PID + differential drive)
    ↓  [PWM/CAN outputs]
Feedback Loop (encoder → PID)
    ↓
Diagnostics Engine (100 Hz monitoring)
    ↓  [WebSocket stream]
Desktop Mission Control (Tauri)
```

---

## Embedded Hardware Support

| Platform | Support | Notes |
|---|---|---|
| NVIDIA Jetson Orin Nano | ✅ Full | TensorRT inference, CUDA |
| Raspberry Pi 5 | ✅ Full | CPU inference, ONNX |
| ESP32 | ✅ Partial | UART sensor bridge |
| STM32 | ✅ Partial | Motor controller, CAN |

---

## AI Model Integration

Place ONNX models in `ai/models/`. Load via API:

```bash
curl -X POST http://localhost:8090/api/models/load \
  -H "Content-Type: application/json" \
  -d '{
    "model_id": "my-detector",
    "model_path": "./ai/models/yolov8n.onnx",
    "model_type": "detection",
    "device": "cpu"
  }'
```

Run inference:
```bash
curl -X POST http://localhost:8090/api/inference/detect \
  -F "model_id=my-detector" \
  -F "confidence=0.65" \
  -F "file=@frame.jpg"
```

---

## ROS2 Integration

```bash
# Source ROS2
source /opt/ros/humble/setup.bash

# Build workspace
cd robot/ros2_ws
colcon build --symlink-install

# Source workspace
source install/setup.bash

# Launch full stack
ros2 launch neuropilot_core neuropilot.launch.py simulation:=true

# Key topics
ros2 topic list
# /neuropilot/robot_state
# /neuropilot/cmd_vel
# /neuropilot/drive_mode
# /neuropilot/emergency_stop
# /neuropilot/ai_detections
```

---

## Key Design Decisions

- **Rust telemetry service** — zero-cost async fan-out, handles 1000+ concurrent WS clients
- **ONNX Runtime** — hardware-agnostic AI inference, runs on CPU/CUDA/TensorRT with same API
- **EKF sensor fusion** — stable pose estimation under sensor noise and intermittent readings
- **Behavior tree autonomy** — deterministic, debuggable, extensible (RL-ready)
- **HAL abstraction** — identical code runs on Jetson/Pi and in simulation
- **Zustand + Immer** — immutable state with minimal re-renders for 100 Hz telemetry
- **Tauri** — native desktop performance, Rust security model, small binary

---

## Development Roadmap

| Phase | Status | Description |
|---|---|---|
| 1 | ✅ | Project foundation, monorepo, Docker |
| 2 | ✅ | Desktop app — mission control UI |
| 3 | ✅ | Telemetry service (Rust WebSocket) |
| 4 | ✅ | AI Runtime (ONNX inference) |
| 5 | ✅ | Sensor Fusion (EKF) |
| 6 | ✅ | Autonomy Engine (behavior tree) |
| 7 | ✅ | Diagnostics Engine (AI fault detection) |
| 8 | ✅ | Embedded runtime (Python HAL) |
| 9 | ✅ | ROS2 workspace + nodes |
| 10 | ✅ | Digital Twin (Three.js 3D) |
| 11 | ✅ | Simulation mode |
| 12 | 🔜 | Gazebo full integration |
| 13 | 🔜 | SLAM integration |
| 14 | 🔜 | RL policy hot-swap |
| 15 | 🔜 | Multi-robot coordination |

---

*NeuroPilot v0.1.0 — AI Runtime & Autonomy Platform*
