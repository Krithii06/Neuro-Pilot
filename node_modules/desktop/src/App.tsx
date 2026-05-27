import { lazy, Suspense, useEffect } from "react";
import { useRobotStore } from "@/store/robotStore";
import { TopBar } from "@/components/layout/TopBar";
import { Sidebar } from "@/components/layout/Sidebar";

// ALL pages are lazy — prevents Three.js / recharts from loading at startup
const MissionControlPage = lazy(() =>
  import("@/pages/MissionControlPage").then((m) => ({
    default: m.MissionControlPage,
  }))
);
const TelemetryPage = lazy(() =>
  import("@/pages/TelemetryPage").then((m) => ({ default: m.TelemetryPage }))
);
const DiagnosticsPanel = lazy(() =>
  import("@/components/panels/DiagnosticsPanel").then((m) => ({
    default: m.DiagnosticsPanel,
  }))
);
const AIRuntimePanel = lazy(() =>
  import("@/components/panels/AIRuntimePanel").then((m) => ({
    default: m.AIRuntimePanel,
  }))
);
const DigitalTwinViewer = lazy(() =>
  import("@/components/panels/DigitalTwinViewer").then((m) => ({
    default: m.DigitalTwinViewer,
  }))
);
const SimulationPage = lazy(() =>
  import("@/pages/SimulationPage").then((m) => ({ default: m.SimulationPage }))
);

function PanelFallback({ label }: { label: string }) {
  return (
    <div className="h-full flex items-center justify-center">
      <div className="text-center space-y-3">
        <div className="w-8 h-8 border-2 border-np-accent-cyan border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-np-text-muted text-sm font-mono">
          Loading {label}…
        </p>
      </div>
    </div>
  );
}

function PageContent() {
  const { selectedView } = useRobotStore();

  return (
    <Suspense fallback={<PanelFallback label={selectedView} />}>
      {selectedView === "mission" && <MissionControlPage />}

      {selectedView === "ai" && (
        <div className="h-full p-2">
          <AIRuntimePanel />
        </div>
      )}

      {selectedView === "telemetry" && <TelemetryPage />}

      {selectedView === "digital-twin" && (
        <div className="h-full p-2">
          <DigitalTwinViewer />
        </div>
      )}

      {selectedView === "diagnostics" && (
        <div className="h-full p-2">
          <DiagnosticsPanel />
        </div>
      )}

      {selectedView === "simulation" && <SimulationPage />}
    </Suspense>
  );
}

export default function App() {
  const { simulationMode } = useRobotStore();

  // Auto-inject diagnostics events every 30s in sim mode (demo purposes)
  useEffect(() => {
    if (!simulationMode) return;
    const EVENTS = [
      {
        severity: "info" as const,
        source: "AI Runtime",
        message: "Model inference FPS within target range.",
        ai_explanation: "Camera pipeline operating normally at 28 fps.",
      },
      {
        severity: "warning" as const,
        source: "Motor Controller",
        message: "Motor rear_left velocity deviation detected.",
        ai_explanation:
          "Possible encoder slip. Motor tracking error exceeded 5 RPM threshold.",
        suggested_action: "Run motor self-test diagnostic.",
      },
      {
        severity: "info" as const,
        source: "Sensor Fusion",
        message: "IMU-Encoder fusion quality stable.",
        ai_explanation:
          "Kalman filter covariance within bounds. Fusion quality: 0.94",
      },
    ];

    let idx = 0;
    const timer = setInterval(() => {
      const store = useRobotStore.getState();
      store.addDiagnosticsEvent({
        id: `sim-event-${Date.now()}`,
        timestamp: Date.now(),
        ...EVENTS[idx % EVENTS.length],
        metadata: {},
      });
      idx++;
    }, 30000);

    return () => clearInterval(timer);
  }, [simulationMode]);

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-np-bg-primary">
      <TopBar />
      <div className="flex-1 flex overflow-hidden min-h-0">
        <Sidebar />
        <main className="flex-1 overflow-hidden min-w-0">
          <PageContent />
        </main>
      </div>
    </div>
  );
}
