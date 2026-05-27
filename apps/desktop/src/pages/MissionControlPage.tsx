import { lazy, Suspense } from "react";
import { RobotStatePanel } from "@/components/panels/RobotStatePanel";
import { SystemHealthPanel } from "@/components/panels/SystemHealthPanel";
import { MotorPanel } from "@/components/panels/MotorPanel";
import { ConnectPrompt } from "@/components/overlays/ConnectPrompt";
import { useRobotStore } from "@/store/robotStore";

// Heavy panels — lazy to avoid loading Three.js / recharts at startup
const TelemetryCharts = lazy(() =>
  import("@/components/panels/TelemetryCharts").then((m) => ({
    default: m.TelemetryCharts,
  }))
);
const DigitalTwinViewer = lazy(() =>
  import("@/components/panels/DigitalTwinViewer").then((m) => ({
    default: m.DigitalTwinViewer,
  }))
);
const AIRuntimePanel = lazy(() =>
  import("@/components/panels/AIRuntimePanel").then((m) => ({
    default: m.AIRuntimePanel,
  }))
);

function PanelPlaceholder({ label }: { label: string }) {
  return (
    <div className="h-full flex items-center justify-center bg-np-bg-secondary rounded-lg border border-np-border-dim">
      <div className="text-center space-y-2">
        <div className="w-5 h-5 border-2 border-np-accent-cyan border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-np-text-muted text-xs font-mono">{label}</p>
      </div>
    </div>
  );
}

export function MissionControlPage() {
  const { connected, simulationMode } = useRobotStore();
  const isActive = connected || simulationMode;

  if (!isActive) {
    return <ConnectPrompt />;
  }

  return (
    <div className="h-full grid grid-cols-[240px_1fr_240px] gap-2 p-2 overflow-hidden">
      {/* Left column — lightweight panels */}
      <div className="flex flex-col gap-2 overflow-hidden min-h-0">
        <div className="flex-none h-[45%] min-h-0 overflow-hidden">
          <RobotStatePanel />
        </div>
        <div className="flex-1 min-h-0 overflow-hidden">
          <MotorPanel />
        </div>
      </div>

      {/* Center column — 3D viewer + charts */}
      <div className="flex flex-col gap-2 overflow-hidden min-h-0">
        <div className="flex-1 min-h-0 overflow-hidden">
          <Suspense fallback={<PanelPlaceholder label="Digital Twin…" />}>
            <DigitalTwinViewer />
          </Suspense>
        </div>
        <div className="flex-none h-[35%] min-h-0 overflow-hidden">
          <Suspense fallback={<PanelPlaceholder label="Telemetry Charts…" />}>
            <TelemetryCharts />
          </Suspense>
        </div>
      </div>

      {/* Right column — AI runtime + system health */}
      <div className="flex flex-col gap-2 overflow-hidden min-h-0">
        <div className="flex-none h-[45%] min-h-0 overflow-hidden">
          <Suspense fallback={<PanelPlaceholder label="AI Runtime…" />}>
            <AIRuntimePanel />
          </Suspense>
        </div>
        <div className="flex-1 min-h-0 overflow-hidden">
          <SystemHealthPanel />
        </div>
      </div>
    </div>
  );
}
