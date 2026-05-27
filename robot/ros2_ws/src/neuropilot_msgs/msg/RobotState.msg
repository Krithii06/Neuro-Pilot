std_msgs/Header header

# Robot identification
string robot_id
string status
string drive_mode

# Pose
geometry_msgs/Pose pose
float64 pose_confidence

# Velocity
geometry_msgs/Twist velocity

# Battery
float32 battery_percentage
float32 battery_voltage
float32 battery_current
float32 battery_temperature

# Thermals
float32 cpu_temp
float32 gpu_temp
float32 motor_controller_temp

# Safety
bool emergency_stop
bool obstacle_detected
float32 min_obstacle_distance_m
bool watchdog_healthy
