import { useRobotStore } from "@/store/robotStore";
import { Navigation, Thermometer, Zap, Gauge } from "lucide-react";
import { cn, formatTemperature, formatVoltage, radToDeg } from "@/utils/cn";

export function RobotStatePanel() {
  const { robotState } = useRobotStore();

  if (!robotState) {
    return (
      <div className="np-panel h-full flex items-center justify-center text-np-text-muted text-xs">
        Awaiting robot state...
      </div>
    );
  }

  const { pose, velocity, battery, thermals, imu } = robotState;

  return (
    <div className="np-panel h-full flex flex-col">
      <div className="np-panel-header">
        <span className="np-panel-title flex items-center gap-2">
          <Navigation className="w-3 h-3" /> Robot State
        </span>
        <span className="text-xs font-mono text-np-accent-green">LIVE</span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* Pose */}
        <Section title="POSE">
          <div className="grid grid-cols-3 gap-2">
            <MetricCell label="X" value={pose.x.toFixed(3)} unit="m" />
            <MetricCell label="Y" value={pose.y.toFixed(3)} unit="m" />
            <MetricCell label="Z" value={pose.z.toFixed(3)} unit="m" />
            <MetricCell label="ROLL" value={radToDeg(pose.roll).toFixed(1)} unit="°" />
            <MetricCell label="PITCH" value={radToDeg(pose.pitch).toFixed(1)} unit="°" />
            <MetricCell label="YAW" value={radToDeg(pose.yaw).toFixed(1)} unit="°" />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-xs">
            <span className="text-np-text-muted">Confidence</span>
            <ProgressBar value={pose.confidence * 100} color="blue" />
          </div>
        </Section>

        {/* Velocity */}
        <Section title="VELOCITY">
          <div className="grid grid-cols-3 gap-2">
            <MetricCell label="VX" value={velocity.linear_x.toFixed(3)} unit="m/s" color="cyan" />
            <MetricCell label="VY" value={velocity.linear_y.toFixed(3)} unit="m/s" color="cyan" />
            <MetricCell label="ωZ" value={velocity.angular_z.toFixed(3)} unit="r/s" color="cyan" />
          </div>
        </Section>

        {/* IMU */}
        <Section title="IMU">
          <div className="grid grid-cols-3 gap-1 text-[10px]">
            {[
              ["AX", imu.accel_x.toFixed(2), "m/s²"],
              ["AY", imu.accel_y.toFixed(2), "m/s²"],
              ["AZ", imu.accel_z.toFixed(2), "m/s²"],
              ["GX", imu.gyro_x.toFixed(3), "r/s"],
              ["GY", imu.gyro_y.toFixed(3), "r/s"],
              ["GZ", imu.gyro_z.toFixed(3), "r/s"],
            ].map(([l, v, u]) => (
              <div key={l} className="flex flex-col bg-np-bg-tertiary rounded px-1.5 py-1">
                <span className="text-np-text-muted">{l}</span>
                <span className="font-mono text-np-text-primary font-semibold">{v}</span>
                <span className="text-np-text-muted">{u}</span>
              </div>
            ))}
          </div>
        </Section>

        {/* Battery */}
        <Section title="BATTERY">
          <div className="grid grid-cols-2 gap-2">
            <MetricCell label="VOLTAGE" value={formatVoltage(battery.voltage)} color="amber" />
            <MetricCell label="CURRENT" value={`${battery.current.toFixed(2)}A`} color="amber" />
            <MetricCell label="TEMP" value={formatTemperature(battery.temperature)} color="amber" />
            <MetricCell label="RUNTIME" value={`${Math.floor(battery.estimated_runtime_minutes)}m`} color="amber" />
          </div>
          <div className="mt-1.5">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-np-text-muted">Charge</span>
              <span className={cn("font-mono font-semibold", battery.percentage > 30 ? "text-np-accent-green" : "text-np-accent-red")}>
                {battery.percentage.toFixed(1)}%
              </span>
            </div>
            <ProgressBar
              value={battery.percentage}
              color={battery.percentage > 30 ? "green" : battery.percentage > 15 ? "amber" : "red"}
            />
          </div>
        </Section>

        {/* Thermals */}
        <Section title="THERMALS">
          <div className="space-y-1">
            {[
              ["CPU", thermals.cpu_temp, 95],
              ["GPU", thermals.gpu_temp, 95],
              ["MCU", thermals.motor_controller_temp, 75],
              ["AMB", thermals.ambient_temp, 40],
            ].map(([label, temp, max]) => (
              <ThermalRow key={label as string} label={label as string} temp={temp as number} max={max as number} />
            ))}
          </div>
        </Section>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[10px] font-mono text-np-text-muted tracking-widest mb-1.5">{title}</div>
      {children}
    </div>
  );
}

function MetricCell({
  label,
  value,
  unit,
  color = "primary",
}: {
  label: string;
  value: string;
  unit?: string;
  color?: "primary" | "cyan" | "amber" | "green" | "red";
}) {
  const colorClass = {
    primary: "text-np-text-primary",
    cyan: "text-np-accent-cyan",
    amber: "text-np-status-warning",
    green: "text-np-accent-green",
    red: "text-np-accent-red",
  }[color];

  return (
    <div className="flex flex-col bg-np-bg-tertiary rounded px-2 py-1.5">
      <span className="text-[10px] text-np-text-muted">{label}</span>
      <span className={cn("text-xs font-mono font-semibold tabular-nums", colorClass)}>
        {value}
        {unit && <span className="text-np-text-muted ml-0.5 text-[9px] font-normal">{unit}</span>}
      </span>
    </div>
  );
}

function ProgressBar({ value, color }: { value: number; color: "blue" | "green" | "amber" | "red" | "cyan" }) {
  const colorClass = {
    blue: "bg-np-accent-blue",
    green: "bg-np-accent-green",
    amber: "bg-np-status-warning",
    red: "bg-np-accent-red",
    cyan: "bg-np-accent-cyan",
  }[color];

  return (
    <div className="h-1 bg-np-bg-primary rounded-full overflow-hidden">
      <div
        className={cn("h-full rounded-full transition-all duration-300", colorClass)}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

function ThermalRow({ label, temp, max }: { label: string; temp: number; max: number }) {
  const pct = (temp / max) * 100;
  const color = pct < 60 ? "green" : pct < 80 ? "amber" : "red";

  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] font-mono text-np-text-muted w-7">{label}</span>
      <div className="flex-1 h-1 bg-np-bg-primary rounded-full overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all duration-500", {
            "bg-np-accent-green": color === "green",
            "bg-np-status-warning": color === "amber",
            "bg-np-accent-red": color === "red",
          })}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className={cn("text-[10px] font-mono w-12 text-right", {
        "text-np-accent-green": color === "green",
        "text-np-status-warning": color === "amber",
        "text-np-accent-red": color === "red",
      })}>
        {temp.toFixed(0)}°C
      </span>
    </div>
  );
}
