import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function formatLatency(ms: number): string {
  if (ms < 1) return `${(ms * 1000).toFixed(0)}µs`;
  if (ms < 1000) return `${ms.toFixed(1)}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

export function formatHz(fps: number): string {
  return `${fps.toFixed(1)} Hz`;
}

export function formatTemperature(celsius: number): string {
  return `${celsius.toFixed(1)}°C`;
}

export function formatVoltage(v: number): string {
  return `${v.toFixed(2)}V`;
}

export function formatCurrent(a: number): string {
  return `${a.toFixed(2)}A`;
}

export function formatDistance(m: number): string {
  if (m < 1) return `${(m * 100).toFixed(0)}cm`;
  return `${m.toFixed(2)}m`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)}MB`;
}

export function elapsed(timestamp: number): string {
  const delta = Date.now() - timestamp;
  if (delta < 1000) return "now";
  if (delta < 60000) return `${Math.floor(delta / 1000)}s ago`;
  return `${Math.floor(delta / 60000)}m ago`;
}

export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}
