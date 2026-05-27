import { useRobotStore } from "@/store/robotStore";
import { Activity, CheckCircle, XCircle, AlertTriangle, HelpCircle } from "lucide-react";
import { cn } from "@/utils/cn";
import { elapsed } from "@/utils/cn";

export function SystemHealthPanel() {
  const { systemHealth } = useRobotStore();

  if (!systemHealth) {
    return (
      <div className="np-panel h-full flex flex-col">
        <div className="np-panel-header">
          <span className="np-panel-title flex items-center gap-2">
            <Activity className="w-3 h-3" /> System Health
          </span>
        </div>
        <div className="flex-1 flex items-center justify-center text-np-text-muted text-xs">
          No data
        </div>
      </div>
    );
  }

  const overallColor = {
    healthy: "text-np-accent-green",
    degraded: "text-np-status-warning",
    critical: "text-np-accent-red",
  }[systemHealth.overall];

  return (
    <div className="np-panel h-full flex flex-col">
      <div className="np-panel-header">
        <span className="np-panel-title flex items-center gap-2">
          <Activity className="w-3 h-3" /> System Health
        </span>
        <span className={cn("text-xs font-mono font-semibold uppercase", overallColor)}>
          {systemHealth.overall}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {systemHealth.components.map((comp) => (
          <ComponentRow key={comp.name} component={comp} />
        ))}
      </div>

      {systemHealth.active_faults.length > 0 && (
        <div className="p-2 border-t border-np-border">
          <div className="text-xs text-np-accent-red font-mono">
            {systemHealth.active_faults.length} active fault(s)
          </div>
        </div>
      )}
    </div>
  );
}

function ComponentRow({
  component,
}: {
  component: { name: string; status: string; latency_ms?: number; last_heartbeat: number };
}) {
  const statusIcon = {
    healthy: <CheckCircle className="w-3 h-3 text-np-accent-green" />,
    degraded: <AlertTriangle className="w-3 h-3 text-np-status-warning" />,
    fault: <XCircle className="w-3 h-3 text-np-accent-red" />,
    unknown: <HelpCircle className="w-3 h-3 text-np-text-muted" />,
  }[component.status] ?? <HelpCircle className="w-3 h-3 text-np-text-muted" />;

  return (
    <div className="flex items-center justify-between px-2 py-1.5 rounded bg-np-bg-tertiary hover:bg-np-bg-elevated transition-colors">
      <div className="flex items-center gap-2">
        {statusIcon}
        <span className="text-xs text-np-text-secondary">{component.name}</span>
      </div>
      <div className="flex items-center gap-3 text-right">
        {component.latency_ms !== undefined && (
          <span className="text-xs font-mono text-np-text-muted">
            {component.latency_ms}ms
          </span>
        )}
        <span className="text-[10px] text-np-text-muted">{elapsed(component.last_heartbeat)}</span>
      </div>
    </div>
  );
}
