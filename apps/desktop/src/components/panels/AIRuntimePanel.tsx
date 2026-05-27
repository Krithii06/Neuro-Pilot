import { useRobotStore } from "@/store/robotStore";
import { Brain, Zap, Cpu, MemoryStick, Timer } from "lucide-react";
import { LineChart, Line, ResponsiveContainer, Tooltip, YAxis } from "recharts";
import { cn } from "@/utils/cn";

export function AIRuntimePanel() {
  const { aiMetrics, loadedModels, history } = useRobotStore();

  return (
    <div className="np-panel h-full flex flex-col">
      <div className="np-panel-header">
        <span className="np-panel-title flex items-center gap-2">
          <Brain className="w-3 h-3" /> AI Runtime
        </span>
        {aiMetrics && (
          <span className="text-xs font-mono text-np-accent-purple">
            {aiMetrics.device.toUpperCase()}
          </span>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {!aiMetrics ? (
          <div className="flex items-center justify-center h-full text-np-text-muted text-xs">
            AI Runtime offline
          </div>
        ) : (
          <>
            {/* Model info */}
            <div className="p-2 rounded bg-np-bg-tertiary border border-np-border">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-mono text-np-text-secondary">{aiMetrics.model_name}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-np-accent-purple/20 text-np-accent-purple font-mono">
                  LOADED
                </span>
              </div>
              <div className="text-[10px] text-np-text-muted">
                Device: {aiMetrics.device} · Threshold: {(aiMetrics.confidence_threshold * 100).toFixed(0)}%
              </div>
            </div>

            {/* Key metrics grid */}
            <div className="grid grid-cols-2 gap-2">
              <AIMetricCard
                icon={<Zap className="w-3 h-3" />}
                label="Inference FPS"
                value={aiMetrics.inference_fps.toFixed(1)}
                unit="fps"
                color="purple"
                trend={history.inference_fps}
              />
              <AIMetricCard
                icon={<Timer className="w-3 h-3" />}
                label="Latency"
                value={aiMetrics.inference_latency_ms.toFixed(1)}
                unit="ms"
                color={aiMetrics.inference_latency_ms < 50 ? "green" : aiMetrics.inference_latency_ms < 100 ? "amber" : "red"}
                trend={history.inference_latency}
              />
            </div>

            {/* GPU / Memory */}
            <div className="space-y-2">
              <MetricBar
                label="GPU Utilization"
                value={aiMetrics.gpu_utilization}
                max={100}
                unit="%"
                color={aiMetrics.gpu_utilization < 80 ? "cyan" : "amber"}
              />
              <MetricBar
                label="VRAM Used"
                value={aiMetrics.memory_used_mb}
                max={aiMetrics.memory_total_mb}
                unit={`${aiMetrics.memory_used_mb.toFixed(0)}/${aiMetrics.memory_total_mb}MB`}
                color="blue"
              />
            </div>

            {/* Detections */}
            <div className="p-2 rounded bg-np-bg-tertiary border border-np-border">
              <div className="flex items-center justify-between">
                <span className="text-xs text-np-text-muted">Detections/Frame</span>
                <span className="text-sm font-mono font-bold text-np-accent-cyan">
                  {aiMetrics.detections_per_frame}
                </span>
              </div>
            </div>

            {/* Inference FPS chart */}
            <div>
              <div className="text-[10px] font-mono text-np-text-muted mb-1.5">INFERENCE FPS (HISTORY)</div>
              <div className="h-16 bg-np-bg-tertiary rounded p-1">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={history.inference_fps.map((p) => ({ v: p.v }))}>
                    <YAxis domain={[0, 60]} hide />
                    <Tooltip
                      contentStyle={{ background: "#0a1220", border: "1px solid #1e3a5f", fontSize: 10 }}
                      formatter={(v: number) => [`${v.toFixed(1)} fps`, ""]}
                    />
                    <Line
                      type="monotone"
                      dataKey="v"
                      stroke="#8b5cf6"
                      strokeWidth={1.5}
                      dot={false}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Loaded models list */}
            {loadedModels.length > 0 && (
              <div>
                <div className="text-[10px] font-mono text-np-text-muted mb-1.5">LOADED MODELS</div>
                <div className="space-y-1">
                  {loadedModels.map((m) => (
                    <div key={m.id} className="flex items-center justify-between px-2 py-1 rounded bg-np-bg-tertiary text-xs">
                      <span className="text-np-text-secondary font-mono">{m.name}</span>
                      <span className="text-np-text-muted">{m.fps.toFixed(0)} fps</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// -------------------------------------------------------
function AIMetricCard({
  icon,
  label,
  value,
  unit,
  color,
  trend,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  unit: string;
  color: string;
  trend: { t: number; v: number }[];
}) {
  const colorClass: Record<string, string> = {
    purple: "text-np-accent-purple",
    green: "text-np-accent-green",
    amber: "text-np-status-warning",
    red: "text-np-accent-red",
    cyan: "text-np-accent-cyan",
  };
  const strokeColor: Record<string, string> = {
    purple: "#8b5cf6",
    green: "#10b981",
    amber: "#f59e0b",
    red: "#ef4444",
    cyan: "#06b6d4",
  };

  return (
    <div className="bg-np-bg-tertiary border border-np-border rounded p-2 space-y-1">
      <div className="flex items-center gap-1.5 text-np-text-muted">
        {icon}
        <span className="text-[10px]">{label}</span>
      </div>
      <div className={cn("text-xl font-mono font-bold tabular-nums", colorClass[color] ?? "text-np-text-primary")}>
        {value}
        <span className="text-xs font-normal text-np-text-muted ml-1">{unit}</span>
      </div>
      <div className="h-8">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={trend.slice(-60).map((p) => ({ v: p.v }))}>
            <Line
              type="monotone"
              dataKey="v"
              stroke={strokeColor[color] ?? "#3b82f6"}
              strokeWidth={1}
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function MetricBar({
  label,
  value,
  max,
  unit,
  color,
}: {
  label: string;
  value: number;
  max: number;
  unit: string;
  color: "blue" | "cyan" | "green" | "amber" | "red";
}) {
  const pct = (value / max) * 100;
  const barColor = {
    blue: "bg-np-accent-blue",
    cyan: "bg-np-accent-cyan",
    green: "bg-np-accent-green",
    amber: "bg-np-status-warning",
    red: "bg-np-accent-red",
  }[color];

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-np-text-muted">{label}</span>
        <span className="font-mono text-np-text-secondary">{unit}</span>
      </div>
      <div className="h-1.5 bg-np-bg-primary rounded-full overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all duration-300", barColor)}
          style={{ width: `${Math.min(100, pct)}%` }}
        />
      </div>
    </div>
  );
}
