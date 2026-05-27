import { useRobotStore } from "@/store/robotStore";
import { startSimulation, stopSimulation } from "@/services/simulationEngine";
import { Play, Square, Cpu, FlaskConical, Activity, Settings } from "lucide-react";
import { DigitalTwinViewer } from "@/components/panels/DigitalTwinViewer";
import { TelemetryCharts } from "@/components/panels/TelemetryCharts";

export function SimulationPage() {
  const { simulationMode, robotState } = useRobotStore();

  return (
    <div className="h-full flex flex-col gap-2 p-2 overflow-hidden">
      {/* Sim control bar */}
      <div className="np-panel flex-none">
        <div className="flex items-center gap-4 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-np-accent-purple" />
            <span className="text-sm font-semibold text-np-text-primary">Simulation Control</span>
          </div>

          <div className="flex items-center gap-2 ml-4">
            <button
              onClick={() => startSimulation()}
              disabled={simulationMode}
              className="np-btn-primary disabled:opacity-40 disabled:cursor-not-allowed gap-1.5"
            >
              <Play className="w-3 h-3" />
              Start
            </button>
            <button
              onClick={() => stopSimulation()}
              disabled={!simulationMode}
              className="np-btn-danger disabled:opacity-40 disabled:cursor-not-allowed gap-1.5"
            >
              <Square className="w-3 h-3" />
              Stop
            </button>
          </div>

          <div className="flex items-center gap-4 ml-auto text-xs font-mono">
            <SimStat label="MODE" value={robotState?.driveMode ?? "—"} color="cyan" />
            <SimStat label="STATUS" value={robotState?.status ?? "offline"} color={robotState?.status === "online" ? "green" : "muted"} />
            <SimStat label="UPTIME" value={robotState ? `${robotState.uptime_seconds}s` : "—"} color="blue" />
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 grid grid-cols-2 gap-2 overflow-hidden min-h-0">
        <div className="min-h-0 overflow-hidden">
          <DigitalTwinViewer />
        </div>
        <div className="min-h-0 overflow-hidden">
          <TelemetryCharts />
        </div>
      </div>

      {/* Sim info panel */}
      <div className="np-panel flex-none p-3">
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: "Physics Engine", value: "Euler Integration", icon: <Settings className="w-3 h-3" /> },
            { label: "Sensor Noise", value: "Gaussian (σ=0.05)", icon: <Activity className="w-3 h-3" /> },
            { label: "Update Rate", value: "10 Hz", icon: <Cpu className="w-3 h-3" /> },
            { label: "Robot Model", value: "Differential Drive", icon: <FlaskConical className="w-3 h-3" /> },
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-2 text-xs">
              <span className="text-np-text-muted">{item.icon}</span>
              <div>
                <div className="text-[10px] text-np-text-muted">{item.label}</div>
                <div className="font-mono text-np-text-secondary">{item.value}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SimStat({ label, value, color }: { label: string; value: string; color: string }) {
  const colorClass: Record<string, string> = {
    cyan: "text-np-accent-cyan",
    green: "text-np-accent-green",
    blue: "text-np-accent-blue",
    muted: "text-np-text-muted",
  };
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-np-text-muted">{label}:</span>
      <span className={colorClass[color] ?? "text-np-text-primary"}>{value.toUpperCase()}</span>
    </div>
  );
}
