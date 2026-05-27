import { startSimulation } from "@/services/simulationEngine";
import { connectTelemetry } from "@/services/telemetryWebSocket";
import { Cpu, FlaskConical, Radio, Zap } from "lucide-react";

export function ConnectPrompt() {
  return (
    <div className="h-full flex flex-col items-center justify-center bg-np-bg-primary relative overflow-hidden">
      {/* Background grid */}
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage: `linear-gradient(rgba(59,130,246,0.08) 1px, transparent 1px),
                            linear-gradient(90deg, rgba(59,130,246,0.08) 1px, transparent 1px)`,
          backgroundSize: "40px 40px",
        }}
      />

      {/* Radial glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: "radial-gradient(ellipse at 50% 50%, rgba(59,130,246,0.06) 0%, transparent 60%)",
        }}
      />

      <div className="relative z-10 flex flex-col items-center gap-8 max-w-md text-center px-6">
        {/* Logo */}
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-np-accent-blue to-np-accent-cyan flex items-center justify-center shadow-lg" style={{ boxShadow: "0 0 40px rgba(59,130,246,0.4)" }}>
            <Cpu className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold tracking-wider text-np-text-primary text-glow-blue">
              NEUROPILOT
            </h1>
            <p className="text-xs text-np-text-muted mt-1 font-mono">
              AI Runtime & Autonomy Platform
            </p>
          </div>
        </div>

        {/* Feature tags */}
        <div className="flex flex-wrap gap-2 justify-center">
          {["Edge AI", "Sensor Fusion", "Autonomy", "Digital Twin", "Real-time"].map((tag) => (
            <span
              key={tag}
              className="px-2.5 py-1 rounded-full text-[10px] font-mono border border-np-border text-np-text-muted bg-np-bg-tertiary"
            >
              {tag}
            </span>
          ))}
        </div>

        {/* Connection options */}
        <div className="w-full space-y-3">
          <button
            onClick={() => startSimulation()}
            className="w-full flex items-center gap-3 px-5 py-3 rounded-lg bg-np-accent-blue/20 hover:bg-np-accent-blue/30 border border-np-accent-blue/40 hover:border-np-accent-blue/60 text-np-accent-blue transition-all duration-150 group"
            style={{ boxShadow: "0 0 20px rgba(59,130,246,0.1)" }}
          >
            <FlaskConical className="w-5 h-5 shrink-0" />
            <div className="text-left">
              <div className="text-sm font-semibold">Launch Simulation</div>
              <div className="text-[10px] opacity-70">Full platform demo with simulated hardware</div>
            </div>
            <Zap className="w-4 h-4 ml-auto opacity-60 group-hover:opacity-100" />
          </button>

          <button
            onClick={() => connectTelemetry()}
            className="w-full flex items-center gap-3 px-5 py-3 rounded-lg bg-np-bg-tertiary hover:bg-np-bg-elevated border border-np-border hover:border-np-border-active text-np-text-secondary hover:text-np-text-primary transition-all duration-150"
          >
            <Radio className="w-5 h-5 shrink-0" />
            <div className="text-left">
              <div className="text-sm font-medium">Connect to Robot</div>
              <div className="text-[10px] opacity-60">WebSocket → ws://localhost:8081</div>
            </div>
          </button>
        </div>

        <p className="text-[10px] text-np-text-muted font-mono">
          NeuroPilot Platform · v0.1.0 · Edge AI Runtime
        </p>
      </div>
    </div>
  );
}
