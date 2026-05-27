import { useRobotStore } from "@/store/robotStore";
import { Cog, AlertTriangle } from "lucide-react";
import { cn } from "@/utils/cn";
import type { MotorState } from "@/types/telemetry";

export function MotorPanel() {
  const { robotState } = useRobotStore();
  const motors = robotState?.motors ?? [];

  return (
    <div className="np-panel h-full flex flex-col">
      <div className="np-panel-header">
        <span className="np-panel-title flex items-center gap-2">
          <Cog className="w-3 h-3" /> Motor Controller
        </span>
        <span className="text-[10px] font-mono text-np-text-muted">
          {motors.filter((m) => m.enabled).length}/{motors.length} ACTIVE
        </span>
      </div>

      <div className="flex-1 p-2 space-y-2 overflow-y-auto">
        {motors.length === 0 ? (
          <div className="flex items-center justify-center h-full text-np-text-muted text-xs">
            No motor data
          </div>
        ) : (
          motors.map((motor) => <MotorCard key={motor.id} motor={motor} />)
        )}
      </div>
    </div>
  );
}

function MotorCard({ motor }: { motor: MotorState }) {
  const velocityError = Math.abs(motor.target_velocity - motor.actual_velocity);
  const velocityOk = velocityError < 5;
  const tempOk = motor.temperature < 65;
  const hasFault = motor.fault_code !== 0;

  return (
    <div
      className={cn(
        "p-2.5 rounded border transition-colors",
        hasFault
          ? "bg-np-accent-red/10 border-np-accent-red/30"
          : "bg-np-bg-tertiary border-np-border"
      )}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div
            className={cn("w-2 h-2 rounded-full", motor.enabled ? "bg-np-accent-green" : "bg-np-text-muted")}
            style={motor.enabled ? { boxShadow: "0 0 4px #10b981" } : {}}
          />
          <span className="text-xs font-mono text-np-text-primary font-medium uppercase">
            {motor.name.replace("_", " ")}
          </span>
        </div>
        {hasFault && (
          <div className="flex items-center gap-1 text-np-accent-red text-[10px]">
            <AlertTriangle className="w-2.5 h-2.5" />
            <span>FAULT {motor.fault_code}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[10px]">
        <MetricRow label="Target" value={`${motor.target_velocity.toFixed(0)} RPM`} />
        <MetricRow
          label="Actual"
          value={`${motor.actual_velocity.toFixed(0)} RPM`}
          warn={!velocityOk}
        />
        <MetricRow label="Current" value={`${motor.current_draw.toFixed(2)} A`} />
        <MetricRow
          label="Temp"
          value={`${motor.temperature.toFixed(0)}°C`}
          warn={!tempOk}
        />
      </div>

      {/* Velocity bar */}
      <div className="mt-2 space-y-0.5">
        <div className="flex justify-between text-[9px] text-np-text-muted">
          <span>Velocity</span>
          <span>{((motor.actual_velocity / 200) * 100).toFixed(0)}%</span>
        </div>
        <div className="h-1 bg-np-bg-primary rounded-full overflow-hidden">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-200",
              velocityOk ? "bg-np-accent-blue" : "bg-np-status-warning"
            )}
            style={{ width: `${Math.min(100, (Math.abs(motor.actual_velocity) / 200) * 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}

function MetricRow({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="flex justify-between">
      <span className="text-np-text-muted">{label}</span>
      <span className={cn("font-mono", warn ? "text-np-status-warning" : "text-np-text-secondary")}>
        {value}
      </span>
    </div>
  );
}
