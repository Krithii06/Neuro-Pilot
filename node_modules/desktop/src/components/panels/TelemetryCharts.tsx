import { useRobotStore } from "@/store/robotStore";
import {
  AreaChart,
  Area,
  LineChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  YAxis,
  XAxis,
  CartesianGrid,
} from "recharts";
import { BarChart2 } from "lucide-react";

interface ChartConfig {
  key: keyof ReturnType<typeof useRobotStore>["history"];
  label: string;
  unit: string;
  color: string;
  fill: string;
  domain?: [number, number];
}

const CHARTS: ChartConfig[] = [
  { key: "battery", label: "Battery %", unit: "%", color: "#10b981", fill: "#10b98115", domain: [0, 100] },
  { key: "cpu_temp", label: "CPU Temp", unit: "°C", color: "#f59e0b", fill: "#f59e0b15", domain: [0, 100] },
  { key: "inference_fps", label: "Inference FPS", unit: "fps", color: "#8b5cf6", fill: "#8b5cf615", domain: [0, 60] },
  { key: "inference_latency", label: "AI Latency", unit: "ms", color: "#06b6d4", fill: "#06b6d415" },
  { key: "linear_velocity", label: "Linear Vel", unit: "m/s", color: "#3b82f6", fill: "#3b82f615" },
  { key: "motor_current", label: "Motor Current", unit: "A", color: "#ef4444", fill: "#ef444415" },
];

export function TelemetryCharts() {
  const { history } = useRobotStore();

  return (
    <div className="np-panel h-full flex flex-col">
      <div className="np-panel-header">
        <span className="np-panel-title flex items-center gap-2">
          <BarChart2 className="w-3 h-3" /> Telemetry
        </span>
        <span className="text-[10px] font-mono text-np-text-muted">
          {history.battery.length} pts
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-2 grid grid-cols-2 gap-2 content-start">
        {CHARTS.map((cfg) => {
          const data = history[cfg.key].slice(-100).map((p) => ({ v: p.v }));
          return (
            <ChartCard
              key={cfg.key}
              label={cfg.label}
              unit={cfg.unit}
              data={data}
              color={cfg.color}
              fill={cfg.fill}
              domain={cfg.domain}
            />
          );
        })}
      </div>
    </div>
  );
}

function ChartCard({
  label,
  unit,
  data,
  color,
  fill,
  domain,
}: {
  label: string;
  unit: string;
  data: { v: number }[];
  color: string;
  fill: string;
  domain?: [number, number];
}) {
  const latest = data.at(-1)?.v ?? 0;

  return (
    <div className="bg-np-bg-tertiary border border-np-border rounded p-2 space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-mono text-np-text-muted">{label}</span>
        <span className="text-xs font-mono font-semibold" style={{ color }}>
          {latest.toFixed(1)}
          <span className="text-[9px] text-np-text-muted ml-0.5">{unit}</span>
        </span>
      </div>

      <div className="h-16">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id={`grad-${label}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.15} />
                <stop offset="95%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            {domain && <YAxis domain={domain} hide />}
            <Tooltip
              contentStyle={{
                background: "#0a1220",
                border: `1px solid ${color}40`,
                fontSize: 10,
                padding: "2px 6px",
              }}
              formatter={(v: number) => [`${v.toFixed(2)} ${unit}`, ""]}
              labelFormatter={() => ""}
            />
            <Area
              type="monotone"
              dataKey="v"
              stroke={color}
              strokeWidth={1.5}
              fill={`url(#grad-${label})`}
              dot={false}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
