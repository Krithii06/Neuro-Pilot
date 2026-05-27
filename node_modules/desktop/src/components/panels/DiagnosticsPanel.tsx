import { useRobotStore } from "@/store/robotStore";
import { AlertCircle, AlertTriangle, Info, XCircle, Trash2 } from "lucide-react";
import { cn } from "@/utils/cn";
import type { DiagnosticsEvent } from "@/types/telemetry";

export function DiagnosticsPanel() {
  const { diagnosticsLog, clearDiagnosticsLog } = useRobotStore();

  const counts = diagnosticsLog.reduce(
    (acc, e) => ({ ...acc, [e.severity]: (acc[e.severity as keyof typeof acc] ?? 0) + 1 }),
    { info: 0, warning: 0, error: 0, critical: 0 }
  );

  return (
    <div className="np-panel h-full flex flex-col">
      <div className="np-panel-header">
        <span className="np-panel-title flex items-center gap-2">
          <AlertCircle className="w-3 h-3" /> Diagnostics Engine
        </span>
        <div className="flex items-center gap-2">
          <SeverityBadge count={counts.critical} color="red" label="CRIT" />
          <SeverityBadge count={counts.error} color="red" label="ERR" />
          <SeverityBadge count={counts.warning} color="amber" label="WARN" />
          <button
            onClick={clearDiagnosticsLog}
            className="text-np-text-muted hover:text-np-text-secondary transition-colors"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1.5 font-mono">
        {diagnosticsLog.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-2 text-np-text-muted">
            <AlertCircle className="w-8 h-8 opacity-20" />
            <span className="text-xs">No diagnostics events</span>
          </div>
        ) : (
          diagnosticsLog.map((event) => <EventRow key={event.id} event={event} />)
        )}
      </div>
    </div>
  );
}

function SeverityBadge({ count, color, label }: { count: number; color: "red" | "amber"; label: string }) {
  if (count === 0) return null;
  return (
    <span
      className={cn(
        "text-[10px] px-1.5 py-0.5 rounded font-semibold",
        color === "red"
          ? "bg-np-accent-red/20 text-np-accent-red"
          : "bg-np-status-warning/20 text-np-status-warning"
      )}
    >
      {count} {label}
    </span>
  );
}

function EventRow({ event }: { event: DiagnosticsEvent }) {
  const { icon, bg, border, text } = severityStyle(event.severity);
  const time = new Date(event.timestamp).toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  return (
    <div className={cn("rounded border p-2 text-xs", bg, border)}>
      <div className="flex items-start gap-2">
        <span className={cn("mt-0.5 shrink-0", text)}>{icon}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className={cn("font-semibold uppercase text-[10px] tracking-wide", text)}>
              [{event.severity}]
            </span>
            <span className="text-np-text-muted text-[10px] shrink-0">{time}</span>
          </div>
          <div className="text-np-text-muted text-[10px] mb-0.5">{event.source}</div>
          <div className="text-np-text-secondary">{event.message}</div>

          {event.ai_explanation && (
            <div className="mt-1.5 p-1.5 rounded bg-np-bg-secondary border border-np-accent-purple/20 text-[10px] text-np-accent-purple/90">
              <span className="text-np-accent-purple font-semibold">AI: </span>
              {event.ai_explanation}
            </div>
          )}

          {event.suggested_action && (
            <div className="mt-1 text-[10px] text-np-accent-cyan/80">
              → {event.suggested_action}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function severityStyle(severity: DiagnosticsEvent["severity"]) {
  switch (severity) {
    case "critical":
      return {
        icon: <XCircle className="w-3 h-3" />,
        bg: "bg-np-accent-red/10",
        border: "border-np-accent-red/30",
        text: "text-np-accent-red",
      };
    case "error":
      return {
        icon: <XCircle className="w-3 h-3" />,
        bg: "bg-np-accent-red/5",
        border: "border-np-accent-red/20",
        text: "text-np-accent-red",
      };
    case "warning":
      return {
        icon: <AlertTriangle className="w-3 h-3" />,
        bg: "bg-np-status-warning/5",
        border: "border-np-status-warning/20",
        text: "text-np-status-warning",
      };
    default:
      return {
        icon: <Info className="w-3 h-3" />,
        bg: "bg-np-bg-tertiary",
        border: "border-np-border",
        text: "text-np-text-muted",
      };
  }
}
