cmake_minimum_required(VERSION 3.8)
project(neuropilot_msgs)

if(CMAKE_COMPILER_IS_GNUCXX OR CMAKE_CXX_COMPILER_ID MATCHES "Clang")
  add_compile_options(-Wall -Wextra -Wpedantic)
endif()

find_package(ament_cmake REQUIRED)
find_package(rosidl_default_generators REQUIRED)
find_package(std_msgs REQUIRED)
find_package(geometry_msgs REQUIRED)

rosidl_generate_interfaces(${PROJECT_NAME}
  "msg/RobotState.msg"
  "msg/ImuExtended.msg"
  "msg/MotorCommand.msg"
  "msg/MotorState.msg"
  "msg/AIDetection.msg"
  "msg/SensorFusedState.msg"
  "msg/SystemHealth.msg"
  "srv/SetDriveMode.srv"
  "srv/EmergencyStop.srv"
  "srv/LoadAIModel.srv"
  DEPENDENCIES std_msgs geometry_msgs
)

ament_package()
