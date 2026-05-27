import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Grid, Environment, Line } from "@react-three/drei";
import { useRef, useMemo } from "react";
import * as THREE from "three";
import { useRobotStore } from "@/store/robotStore";
import { Box } from "lucide-react";

// ============================================================
// 3D DIGITAL TWIN VIEWER
// Real-time 3D visualization of the robot's pose,
// path trajectory, and sensor detection zones.
// ============================================================

function RobotMesh({ pose }: { pose: { x: number; y: number; z: number; roll: number; pitch: number; yaw: number } }) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (!groupRef.current) return;
    groupRef.current.position.set(pose.x, pose.z + 0.15, -pose.y);
    groupRef.current.rotation.set(pose.pitch, -pose.yaw, pose.roll);
  });

  return (
    <group ref={groupRef}>
      {/* Robot body */}
      <mesh castShadow>
        <boxGeometry args={[0.45, 0.2, 0.35]} />
        <meshStandardMaterial color="#1e3a5f" metalness={0.8} roughness={0.2} />
      </mesh>

      {/* Top sensor dome */}
      <mesh position={[0, 0.15, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.1, 0.1, 16]} />
        <meshStandardMaterial color="#06b6d4" emissive="#06b6d4" emissiveIntensity={0.3} metalness={0.6} roughness={0.3} />
      </mesh>

      {/* Front indicator */}
      <mesh position={[0.24, 0, 0]}>
        <boxGeometry args={[0.04, 0.04, 0.04]} />
        <meshStandardMaterial color="#3b82f6" emissive="#3b82f6" emissiveIntensity={0.8} />
      </mesh>

      {/* Wheels */}
      {[
        [-0.2, -0.1, 0.19],
        [0.2, -0.1, 0.19],
        [-0.2, -0.1, -0.19],
        [0.2, -0.1, -0.19],
      ].map((pos, i) => (
        <mesh key={i} position={pos as [number, number, number]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 0.05, 12]} />
          <meshStandardMaterial color="#0f1a2e" metalness={0.4} roughness={0.6} />
        </mesh>
      ))}

      {/* Obstacle detection glow when obstacle is near */}
      <pointLight color="#3b82f6" intensity={0.5} distance={1.5} />
    </group>
  );
}

function PathTrail({ points }: { points: { x: number; y: number }[] }) {
  const linePoints = useMemo(
    () => points.map((p) => new THREE.Vector3(p.x, 0.02, -p.y)),
    [points]
  );

  if (linePoints.length < 2) return null;

  return (
    <Line
      points={linePoints}
      color="#3b82f6"
      lineWidth={1.5}
      opacity={0.5}
      transparent
    />
  );
}

function AutonomyPath({ pathPoints }: { pathPoints: { x: number; y: number }[] }) {
  const linePoints = useMemo(
    () => pathPoints.map((p) => new THREE.Vector3(p.x, 0.05, -p.y)),
    [pathPoints]
  );

  if (linePoints.length < 2) return null;

  return (
    <Line
      points={linePoints}
      color="#10b981"
      lineWidth={1}
      opacity={0.4}
      transparent
      dashed
      dashSize={0.2}
      gapSize={0.1}
    />
  );
}

function ObstacleMarkers({ obstacles }: { obstacles: { x: number; y: number; probability: number }[] }) {
  return (
    <>
      {obstacles.map((obs, i) => (
        <mesh key={i} position={[obs.x, 0.1, -obs.y]}>
          <sphereGeometry args={[0.05 + obs.probability * 0.05, 8, 8]} />
          <meshStandardMaterial
            color="#ef4444"
            emissive="#ef4444"
            emissiveIntensity={obs.probability * 0.5}
            transparent
            opacity={obs.probability * 0.8}
          />
        </mesh>
      ))}
    </>
  );
}

function CoordinateAxes() {
  return (
    <group>
      <Line points={[new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 0, 0)]} color="#ef4444" lineWidth={1.5} />
      <Line points={[new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0)]} color="#10b981" lineWidth={1.5} />
      <Line points={[new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 1)]} color="#3b82f6" lineWidth={1.5} />
    </group>
  );
}

// ============================================================
// MAIN COMPONENT
// ============================================================
export function DigitalTwinViewer() {
  const { robotState, autonomyState, history } = useRobotStore();

  const historyPoints = history.linear_velocity
    .slice(-50)
    .map((_, i) => ({ x: i * 0.05, y: 0 }));

  return (
    <div className="np-panel h-full flex flex-col">
      <div className="np-panel-header">
        <span className="np-panel-title flex items-center gap-2">
          <Box className="w-3 h-3" /> Digital Twin
        </span>
        <div className="flex items-center gap-3 text-[10px] font-mono">
          <span className="flex items-center gap-1 text-np-accent-blue">
            <span className="w-3 h-px bg-np-accent-blue inline-block" /> Path
          </span>
          <span className="flex items-center gap-1 text-np-accent-green">
            <span className="w-3 h-px bg-np-accent-green inline-block" /> Plan
          </span>
          <span className="flex items-center gap-1 text-np-accent-red">
            <span className="w-2 h-2 rounded-full bg-np-accent-red inline-block" /> Obstacle
          </span>
        </div>
      </div>

      <div className="flex-1 bg-np-bg-primary relative">
        <Canvas
          camera={{ position: [8, 6, 8], fov: 45 }}
          gl={{ antialias: true, alpha: false }}
          shadows
          style={{ background: "#050a0f" }}
        >
          <ambientLight intensity={0.3} color="#1e3a5f" />
          <directionalLight position={[5, 10, 5]} intensity={0.8} castShadow />
          <pointLight position={[0, 5, 0]} intensity={0.3} color="#3b82f6" />

          {/* Ground grid */}
          <Grid
            args={[30, 30]}
            cellSize={1}
            cellThickness={0.3}
            cellColor="#1e3a5f"
            sectionSize={5}
            sectionThickness={0.8}
            sectionColor="#2563eb"
            fadeDistance={25}
            position={[0, 0, 0]}
          />

          {/* Coordinate axes */}
          <CoordinateAxes />

          {/* Robot */}
          {robotState && <RobotMesh pose={robotState.pose} />}

          {/* History trail */}
          <PathTrail points={historyPoints} />

          {/* Planned path */}
          {autonomyState && <AutonomyPath pathPoints={autonomyState.path_points} />}

          {/* Obstacles */}
          {autonomyState && <ObstacleMarkers obstacles={autonomyState.obstacle_map} />}

          <OrbitControls
            enablePan
            enableZoom
            enableRotate
            minDistance={2}
            maxDistance={40}
            maxPolarAngle={Math.PI / 2.2}
          />
        </Canvas>

        {/* Overlay HUD */}
        {robotState && (
          <div className="absolute top-2 left-2 space-y-1 pointer-events-none">
            <HudTag label="POS" value={`${robotState.pose.x.toFixed(2)}, ${robotState.pose.y.toFixed(2)}`} unit="m" />
            <HudTag
              label="YAW"
              value={((robotState.pose.yaw * 180) / Math.PI).toFixed(1)}
              unit="°"
            />
          </div>
        )}
      </div>
    </div>
  );
}

function HudTag({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-np-bg-secondary/80 backdrop-blur-sm border border-np-border text-[10px] font-mono">
      <span className="text-np-text-muted">{label}</span>
      <span className="text-np-text-primary font-semibold">{value}</span>
      <span className="text-np-text-muted">{unit}</span>
    </div>
  );
}
