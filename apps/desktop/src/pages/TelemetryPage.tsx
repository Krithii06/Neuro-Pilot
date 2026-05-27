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
  Legend,
} from "recharts";
import { BarChart2, Activity, Thermometer, Zap, Battery } from "lucide-react";

const CHART_STYLE = {
  contentStyle: { background: "#0a1220", border: "1px solid #1e3a5f", fontSize: 10 },
  labelStyle: { color: "#94a3b8" },
};

export function TelemetryPage() {
  const { history, robotState } = useRobotStore();

  const combinedVelocity = history.linear_velocity.map((p, i) => ({
    t: i,
    linear: p.v,
    angular: history.angular_velocity[i]?.v ?? 0,
  }));

  const thermalData = history.cpu_temp.map((p, i) => ({
    t: i,
    cpu: p.v,
    gpu: (robotState?.thermals.gpu_temp ?? 0) + Math.random() * 2 - 1,
  }));

  return (
    <div className="h-full overflow-y-auto p-3 space-y-3">
      <div className="flex items-center gap-2 mb-1">
        <BarChart2 className="w-4 h-4 text-np-accent-blue" />
        <h1 className="text-sm font-semibold text-np-text-primary">Telemetry Stream</h1>
        <span className="text-[10px] font-mono text-np-text-muted ml-auto">
          {history.battery.length} samples
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {/* Battery */}
        <ChartCard
          title="Battery"
          icon={<Battery className="w-3 h-3" />}
          accentColor="#10b981"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={history.battery.map((p, i) => ({ t: i, v: p.v }))}>
              <defs>
                <linearGradient id="battGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" strokeOpacity={0.5} />
              <XAxis dataKey="t" hide />
              <YAxis domain={[0, 100]} tick={{ fill: "#475569", fontSize: 9 }} tickLine={false} axisLine={false} />
              <Tooltip {...CHART_STYLE} formatter={(v: number) => [`${v.toFixed(1)}%`, "Battery"]} />
              <Area type="monotone" dataKey="v" stroke="#10b981" fill="url(#battGrad)" strokeWidth={1.5} dot={false} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Temperature */}
        <ChartCard
          title="Thermals"
          icon={<Thermometer className="w-3 h-3" />}
          accentColor="#f59e0b"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={thermalData.slice(-100)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" strokeOpacity={0.5} />
              <XAxis dataKey="t" hide />
              <YAxis domain={[0, 100]} tick={{ fill: "#475569", fontSize: 9 }} tickLine={false} axisLine={false} />
              <Tooltip {...CHART_STYLE} />
              <Legend wrapperStyle={{ fontSize: 9, color: "#94a3b8" }} />
              <Line type="monotone" dataKey="cpu" stroke="#f59e0b" strokeWidth={1.5} dot={false} isAnimationActive={false} name="CPU" />
              <Line type="monotone" dataKey="gpu" stroke="#ef4444" strokeWidth={1.5} dot={false} isAnimationActive={false} name="GPU" />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* AI Inference */}
        <ChartCard
          title="AI Inference"
          icon={<Zap className="w-3 h-3" />}
          accentColor="#8b5cf6"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={history.inference_fps.map((p, i) => ({
              t: i,
              fps: p.v,
              latency: history.inference_latency[i]?.v ?? 0,
            }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" strokeOpacity={0.5} />
              <XAxis dataKey="t" hide />
              <YAxis yAxisId="fps" domain={[0, 60]} tick={{ fill: "#475569", fontSize: 9 }} tickLine={false} axisLine={false} />
              <YAxis yAxisId="lat" orientation="right" domain={[0, 200]} tick={{ fill: "#475569", fontSize: 9 }} tickLine={false} axisLine={false} />
              <Tooltip {...CHART_STYLE} />
              <Legend wrapperStyle={{ fontSize: 9, color: "#94a3b8" }} />
              <Line yAxisId="fps" type="monotone" dataKey="fps" stroke="#8b5cf6" strokeWidth={1.5} dot={false} isAnimationActive={false} name="FPS" />
              <Line yAxisId="lat" type="monotone" dataKey="latency" stroke="#06b6d4" strokeWidth={1} dot={false} isAnimationActive={false} name="Latency (ms)" />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Velocity */}
        <ChartCard
          title="Velocity"
          icon={<Activity className="w-3 h-3" />}
          accentColor="#3b82f6"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={combinedVelocity.slice(-100)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" strokeOpacity={0.5} />
              <XAxis dataKey="t" hide />
              <YAxis tick={{ fill: "#475569", fontSize: 9 }} tickLine={false} axisLine={false} />
              <Tooltip {...CHART_STYLE} />
              <Legend wrapperStyle={{ fontSize: 9, color: "#94a3b8" }} />
              <Line type="monotone" dataKey="linear" stroke="#3b82f6" strokeWidth={1.5} dot={false} isAnimationActive={false} name="Linear (m/s)" />
              <Line type="monotone" dataKey="angular" stroke="#06b6d4" strokeWidth={1} dot={false} isAnimationActive={false} name="Angular (r/s)" />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
}

function ChartCard({
  title,
  icon,
  accentColor,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  accentColor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="np-panel" style={{ borderColor: `${accentColor}30` }}>
      <div className="np-panel-header" style={{ borderColor: `${accentColor}20` }}>
        <span className="np-panel-title flex items-center gap-2" style={{ color: accentColor }}>
          {icon} {title}
        </span>
      </div>
      <div className="h-48 p-2">{children}</div>
    </div>
  );
}
