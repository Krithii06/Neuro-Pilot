#!/usr/bin/env bash
# NeuroPilot ROS2 Workspace Setup
# Installs ROS2 Humble and builds the NeuroPilot workspace

set -euo pipefail

echo "Setting up ROS2 workspace..."

# Source ROS2 if available
if [ -f /opt/ros/humble/setup.bash ]; then
    source /opt/ros/humble/setup.bash
else
    echo "ROS2 Humble not found. Install from: https://docs.ros.org/en/humble/Installation.html"
    exit 1
fi

# Install Python ROS2 dependencies
pip install \
    httpx \
    loguru \
    numpy \
    --quiet

# Build workspace
cd robot/ros2_ws
rosdep install --from-paths src --ignore-src -r -y 2>/dev/null || true
colcon build --symlink-install \
    --cmake-args -DCMAKE_BUILD_TYPE=Release \
    --event-handlers console_direct+

echo "ROS2 workspace built. Source with:"
echo "  source robot/ros2_ws/install/setup.bash"
