import { useRobotStore } from "@/store/robotStore";
import {
  LayoutDashboard,
  Brain,
  BarChart2,
  Box,
  AlertCircle,
  Cpu,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/utils/cn";

type View = "mission" | "ai" | "telemetry" | "digital-twin" | "diagnostics" | "simulation";

const NAV_ITEMS: { view: View; icon: React.ReactNode; label: string; shortLabel: string }[] = [
  {
    view: "mission",
    icon: <LayoutDashboard className="w-4 h-4" />,
    label: "Mission Control",
    shortLabel: "MCS",
  },
  {
    view: "ai",
    icon: <Brain className="w-4 h-4" />,
    label: "AI Runtime",
    shortLabel: "AI",
  },
  {
    view: "telemetry",
    icon: <BarChart2 className="w-4 h-4" />,
    label: "Telemetry",
    shortLabel: "TEL",
  },
  {
    view: "digital-twin",
    icon: <Box className="w-4 h-4" />,
    label: "Digital Twin",
    shortLabel: "DT",
  },
  {
    view: "diagnostics",
    icon: <AlertCircle className="w-4 h-4" />,
    label: "Diagnostics",
    shortLabel: "DX",
  },
  {
    view: "simulation",
    icon: <Cpu className="w-4 h-4" />,
    label: "Simulation",
    shortLabel: "SIM",
  },
];

export function Sidebar() {
  const { selectedView, setSelectedView, sidebarOpen, setSidebarOpen, diagnosticsLog } =
    useRobotStore();

  const criticalCount = diagnosticsLog.filter(
    (e) => e.severity === "error" || e.severity === "critical"
  ).length;

  return (
    <aside
      className={cn(
        "bg-np-bg-secondary border-r border-np-border flex flex-col transition-all duration-200 shrink-0",
        sidebarOpen ? "w-48" : "w-12"
      )}
    >
      {/* Nav items */}
      <nav className="flex-1 py-2">
        {NAV_ITEMS.map((item) => {
          const isActive = selectedView === item.view;
          const showBadge = item.view === "diagnostics" && criticalCount > 0;

          return (
            <button
              key={item.view}
              onClick={() => setSelectedView(item.view)}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 text-left transition-all duration-100 relative",
                "hover:bg-np-bg-tertiary",
                isActive
                  ? "bg-np-bg-tertiary text-np-accent-blue border-r-2 border-np-accent-blue"
                  : "text-np-text-secondary hover:text-np-text-primary"
              )}
            >
              <span className={cn("shrink-0", isActive && "text-np-accent-blue")}>
                {item.icon}
              </span>

              {sidebarOpen && (
                <span className="text-xs font-medium truncate">{item.label}</span>
              )}

              {showBadge && (
                <span
                  className={cn(
                    "absolute top-1.5 bg-np-accent-red text-white text-[10px] font-bold rounded-full flex items-center justify-center min-w-4 h-4 px-1",
                    sidebarOpen ? "right-2" : "right-1 top-1"
                  )}
                >
                  {criticalCount > 9 ? "9+" : criticalCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Collapse toggle */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="flex items-center justify-center py-3 border-t border-np-border text-np-text-muted hover:text-np-text-secondary transition-colors"
      >
        {sidebarOpen ? (
          <ChevronLeft className="w-3.5 h-3.5" />
        ) : (
          <ChevronRight className="w-3.5 h-3.5" />
        )}
      </button>
    </aside>
  );
}
