std_msgs/Header header

string model_id
float32 inference_fps
float32 inference_latency_ms
string device

# Detections
string[] class_names
float32[] confidences
float32[] bbox_x
float32[] bbox_y
float32[] bbox_width
float32[] bbox_height
float32[] distances_m
int32 detection_count
