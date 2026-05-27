import { useRobotStore } from "@/store/robotStore";
import { sendRobotCommand } from "@/services/telemetryWebSocket";
import { startSimulation, stopSimulation } from "@/services/simulationEngine";
import {
  Cpu,
  Radio,
  AlertTriangle,
  StopCircle,
  Activity,
  Zap,
  Layers,
  FlaskConical,
} from "lucide-react";
import { cn } from "@/utils/cn";

export function TopBar() {
  const { connected, connectionStatus, robotState, simulationMode, setSimulationMode } =
    useRobotStore();

  const batteryPct = robotState?.battery.percentage ?? 0;
  const cpuTemp = robotState?.thermals.cpu_temp ?? 0;
  const driveMode = robotState?.driveMode ?? "idle";
  const status = robotState?.status ?? "offline";

  const handleEmergencyStop = () => {
    sendRobotCommand("emergency_stop");
  };

  const toggleSim = () => {
    if (simulationMode) {
      stopSimulation();
      setSimulationMode(false);
    } else {
      startSimulation();
      setSimulationMode(true);
    }
  };

  return (
    <header className="h-12 bg-np-bg-secondary border-b border-np-border flex items-center justify-between px-4 shrink-0">
      {/* Left — Brand */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-gradient-to-br from-np-accent-blue to-np-accent-cyan flex items-center justify-center">
            <Cpu className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="font-display font-bold text-sm tracking-wider text-np-text-primary">
            NEUROPILOT
          </span>
          <span className="text-np-text-muted text-xs font-mono">v0.1.0</span>
        </div>

        <div className="w-px h-5 bg-np-border" />

        {/* Connection status */}
        <div className="flex items-center gap-1.5">
          <div
            className={cn("np-status-dot", {
              online: connectionStatus === "connected",
              warning: connectionStatus === "connecting",
              error: connectionStatus === "error",
              idle: connectionStatus === "disconnected",
            })}
          />
          <span className="text-xs font-mono text-np-text-secondary capitalize">
            {connectionStatus}
          </span>
        </div>
      </div>

      {/* Center — Robot Status Bar */}
      <div className="flex items-center gap-4">
        {/* Mode */}
        <StatusChip
          icon={<Layers className="w-3 h-3" />}
          label="MODE"
          value={driveMode.replace("_", " ").toUpperCase()}
          color={driveMode === "autonomous" ? "cyan" : driveMode === "emergency_stop" ? "red" : "amber"}
        />

        {/* Battery */}
        <StatusChip
          icon={<Zap className="w-3 h-3" />}
          label="BATT"
          value={`${batteryPct.toFixed(1)}%`}
          color={batteryPct > 30 ? "green" : batteryPct > 15 ? "amber" : "red"}
        />

        {/* CPU Temp */}
        <StatusChip
          icon={<Activity className="w-3 h-3" />}
          label="CPU"
          value={`${cpuTemp.toFixed(0)}°C`}
          color={cpuTemp < 70 ? "green" : cpuTemp < 85 ? "amber" : "red"}
        />

        {/* Robot ID */}
        <StatusChip
          icon={<Radio className="w-3 h-3" />}
          label="UNIT"
          value={robotState?.id?.split("-").slice(-1)[0]?.toUpperCase() ?? "—"}
          color="blue"
        />
      </div>

      {/* Right — Controls */}
      <div className="flex items-center gap-2">
        {/* Simulation toggle */}
        <button
          onClick={toggleSim}
          className={cn(
            "np-btn text-xs gap-1.5 border",
            simulationMode
              ? "bg-np-accent-purple/20 border-np-accent-purple/40 text-np-accent-purple hover:bg-np-accent-purple/30"
              : "np-btn-ghost"
          )}
        >
          <FlaskConical className="w-3 h-3" />
          {simulationMode ? "SIM ACTIVE" : "SIM MODE"}
        </button>

        {/* Emergency Stop */}
        <button
          onClick={handleEmergencyStop}
          disabled={!connected}
          className="np-btn bg-np-accent-red/20 hover:bg-np-accent-red/40 text-np-accent-red border border-np-accent-red/30 disabled:opacity-30 disabled:cursor-not-allowed font-semibold gap-1.5"
        >
          <StopCircle className="w-3.5 h-3.5" />
          E-STOP
        </button>
      </div>
    </header>
  );
}

// -------------------------------------------------------
function StatusChip({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: "blue" | "cyan" | "green" | "amber" | "red" | "purple";
}) {
  const colorMap = {
    blue: "text-np-accent-blue border-np-accent-blue/30 bg-np-accent-blue/10",
    cyan: "text-np-accent-cyan border-np-accent-cyan/30 bg-np-accent-cyan/10",
    green: "text-np-accent-green border-np-accent-green/30 bg-np-accent-green/10",
    amber: "text-np-status-warning border-np-status-warning/30 bg-np-status-warning/10",
    red: "text-np-accent-red border-np-accent-red/30 bg-np-accent-red/10",
    purple: "text-np-accent-purple border-np-accent-purple/30 bg-np-accent-purple/10",
  };

  return (
    <div className={cn("flex items-center gap-1.5 px-2 py-1 rounded border text-xs font-mono", colorMap[color])}>
      {icon}
      <span className="text-np-text-muted">{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}
