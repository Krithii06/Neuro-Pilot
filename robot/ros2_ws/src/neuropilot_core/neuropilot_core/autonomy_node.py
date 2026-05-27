#!/usr/bin/env python3
"""
NeuroPilot Autonomy Node
ROS2 node connecting the autonomy service to the robot control stack.
Subscribes to sensor fusion output and publishes velocity commands.
"""

import rclpy
from rclpy.node import Node
from geometry_msgs.msg import Twist
from std_msgs.msg import Bool, String
from neuropilot_msgs.msg import RobotState

import httpx
import asyncio
from rclpy.callback_groups import ReentrantCallbackGroup


class AutonomyNode(Node):
    def __init__(self):
        super().__init__("neuropilot_autonomy")

        self.declare_parameter("autonomy_service_url", "http://localhost:8092")
        self.declare_parameter("command_rate_hz", 10.0)

        self._service_url = self.get_parameter("autonomy_service_url").value
        self._rate_hz = self.get_parameter("command_rate_hz").value

        # Publishers
        self._cmd_vel_pub = self.create_publisher(Twist, "/neuropilot/cmd_vel", 10)
        self._mode_pub = self.create_publisher(String, "/neuropilot/drive_mode", 10)

        # Subscribers
        self._state_sub = self.create_subscription(
            RobotState,
            "/neuropilot/robot_state",
            self._robot_state_callback,
            10,
        )
        self._estop_sub = self.create_subscription(
            Bool,
            "/neuropilot/emergency_stop",
            self._estop_callback,
            1,
        )

        # Timer for autonomy polling
        self._timer = self.create_timer(1.0 / self._rate_hz, self._autonomy_tick)
        self._http_client = httpx.Client(timeout=0.3)
        self._emergency_stop = False

        self.get_logger().info("AutonomyNode initialized")

    def _robot_state_callback(self, msg: RobotState) -> None:
        if self._emergency_stop:
            return
        try:
            self._http_client.post(
                f"{self._service_url}/api/autonomy/update",
                json={
                    "pose_x": msg.pose.position.x,
                    "pose_y": msg.pose.position.y,
                    "yaw": 0.0,
                    "velocity": msg.velocity.linear.x,
                    "min_obstacle_distance_m": msg.min_obstacle_distance_m,
                    "battery_critical": msg.battery_percentage < 10,
                    "thermal_fault": msg.cpu_temp > 88,
                },
            )
        except Exception as e:
            self.get_logger().warn(f"State update failed: {e}")

    def _estop_callback(self, msg: Bool) -> None:
        self._emergency_stop = msg.data
        if self._emergency_stop:
            self._publish_zero_vel()
            try:
                self._http_client.post(f"{self._service_url}/api/autonomy/estop")
            except Exception:
                pass

    def _autonomy_tick(self) -> None:
        if self._emergency_stop:
            self._publish_zero_vel()
            return
        try:
            resp = self._http_client.get(f"{self._service_url}/api/autonomy/state")
            if resp.status_code == 200:
                data = resp.json()
                cmd = Twist()
                cmd.linear.x = float(data.get("target_velocity", 0.0))
                cmd.angular.z = float(data.get("target_angular_velocity", 0.0))
                self._cmd_vel_pub.publish(cmd)

                mode_msg = String()
                mode_msg.data = data.get("mode", "idle")
                self._mode_pub.publish(mode_msg)
        except Exception as e:
            self.get_logger().warn(f"Autonomy tick failed: {e}")

    def _publish_zero_vel(self) -> None:
        cmd = Twist()
        self._cmd_vel_pub.publish(cmd)

    def destroy_node(self):
        self._http_client.close()
        super().destroy_node()


def main(args=None):
    rclpy.init(args=args)
    node = AutonomyNode()
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()


if __name__ == "__main__":
    main()
