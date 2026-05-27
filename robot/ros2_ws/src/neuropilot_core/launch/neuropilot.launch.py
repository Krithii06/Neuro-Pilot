"""
NeuroPilot Full ROS2 Stack Launch File
Launches all NeuroPilot nodes: sensors, AI, autonomy, control, telemetry.
"""

from launch import LaunchDescription
from launch_ros.actions import Node
from launch.actions import DeclareLaunchArgument, GroupAction
from launch.substitutions import LaunchConfiguration, PathJoinSubstitution
from launch_ros.substitutions import FindPackageShare


def generate_launch_description():
    # Arguments
    simulation_arg = DeclareLaunchArgument(
        "simulation", default_value="false", description="Run in simulation mode"
    )
    robot_id_arg = DeclareLaunchArgument(
        "robot_id", default_value="neuropilot-001", description="Robot identifier"
    )

    simulation = LaunchConfiguration("simulation")
    robot_id = LaunchConfiguration("robot_id")

    nodes = [
        # Telemetry bridge node
        Node(
            package="neuropilot_core",
            executable="telemetry_bridge",
            name="neuropilot_telemetry_bridge",
            output="screen",
            parameters=[{
                "telemetry_host": "localhost",
                "telemetry_port": 8080,
                "robot_id": robot_id,
            }],
        ),

        # Autonomy node
        Node(
            package="neuropilot_core",
            executable="autonomy_node",
            name="neuropilot_autonomy",
            output="screen",
            parameters=[{
                "autonomy_service_url": "http://localhost:8092",
                "command_rate_hz": 10.0,
            }],
        ),

        # Sensor fusion bridge (ROS2 ↔ Python fusion service)
        Node(
            package="neuropilot_sensors",
            executable="imu_publisher",
            name="neuropilot_imu",
            output="screen",
            parameters=[{
                "simulation": simulation,
                "publish_rate_hz": 100.0,
            }],
        ),

        # AI inference bridge
        Node(
            package="neuropilot_ai",
            executable="inference_bridge",
            name="neuropilot_ai_bridge",
            output="screen",
            parameters=[{
                "ai_service_url": "http://localhost:8090",
                "model_id": "neuropilot-detect-v2",
                "publish_rate_hz": 30.0,
            }],
        ),
    ]

    return LaunchDescription([
        simulation_arg,
        robot_id_arg,
        *nodes,
    ])
