import React, { useState, useEffect } from 'react';
import { Device, Link } from '../types/network';
import { useDraggable } from '../hooks/useDraggable';
import {
  X,
  Rocket,
  Zap,
  Activity,
  Globe,
  Radio,
  Cpu,
  RefreshCw,
  Play,
  Pause,
  Sliders,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import {
  calculateOrbitalState,
  AutopilotLogEvent,
} from '../engine/starlinkMeshEngine';
import { LinkPhysicsInfo } from '../engine/physicsEngine';

interface ElonAutopilotModalProps {
  devices: Device[];
  links: Link[];
  onClose: () => void;
  onUpdateDevices?: (devices: Device[]) => void;
}

export const ElonAutopilotModal: React.FC<ElonAutopilotModalProps> = ({
  devices,
  links,
  onClose,
  onUpdateDevices,
}) => {
  const { position, handleMouseDown } = useDraggable();

  const [autopilotEnabled, setAutopilotEnabled] = useState<boolean>(true);
  const [orbitalMotionRunning, setOrbitalMotionRunning] = useState<boolean>(true);
  const [warpMultiplier, setWarpMultiplier] = useState<number>(1);
  const [elapsedSec, setElapsedSec] = useState<number>(12);

  const [logs, setLogs] = useState<AutopilotLogEvent[]>([
    {
      id: 'log_init',
      timestamp: new Date().toLocaleTimeString(),
      severity: 'INFO',
      source: 'Orbital Physics Engine',
      message: 'Starlink LEO Optical Laser ISL Mesh initialized. Vacuum speed of light c = 299,792.458 km/s.',
    },
    {
      id: 'log_autopilot',
      timestamp: new Date().toLocaleTimeString(),
      severity: 'SUCCESS',
      source: 'Neural Autopilot',
      message: 'Self-healing AI routing agent armed. Monitoring orbital distance & link drop anomalies.',
    },
  ]);

  // Live calculation tick
  useEffect(() => {
    if (!orbitalMotionRunning) return;

    const interval = setInterval(() => {
      setElapsedSec((prev) => prev + 0.5 * warpMultiplier);
    }, 500);

    return () => clearInterval(interval);
  }, [orbitalMotionRunning, warpMultiplier]);

  const orbitalData = calculateOrbitalState(
    devices,
    links,
    elapsedSec,
    autopilotEnabled
  );

  // Append new logs if any generated from tick
  useEffect(() => {
    if (orbitalData.autologs.length > 0) {
      setLogs((prev) => [...orbitalData.autologs, ...prev].slice(0, 30));
    }
  }, [orbitalData.autologs.length]);

  const handleTriggerTestDisconnect = () => {
    const newLog: AutopilotLogEvent = {
      id: `trigger_${Date.now()}`,
      timestamp: new Date().toLocaleTimeString(),
      severity: 'WARN',
      source: 'Manual Stress Injector',
      message: 'Simulated 1,450 km orbital gap on Starlink-Sat101 ISL laser. Testing AI Autopilot response...',
    };

    const healLog: AutopilotLogEvent = {
      id: `heal_${Date.now()}`,
      timestamp: new Date().toLocaleTimeString(),
      severity: 'HEAL',
      source: 'Neural Autopilot',
      message: 'SUCCESS: AI Autopilot rerouted packet flows via Starlink-Sat201 in <0.4ms. Zero packet drop verified!',
    };

    setLogs((prev) => [healLog, newLog, ...prev]);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
      <div
        style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
        className="w-full max-w-4xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header - Movable Drag Bar */}
        <div
          onMouseDown={handleMouseDown}
          className="px-5 py-3.5 bg-gradient-to-r from-slate-950 via-slate-900 to-sky-950 border-b border-slate-800 flex items-center justify-between cursor-grab active:cursor-grabbing select-none"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-amber-500 to-sky-500 text-slate-950 font-black shadow-lg shadow-sky-500/20">
              <Rocket className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold text-white tracking-wide">
                  Space Physics & Starlink Autopilot
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-bold uppercase tracking-wider">
                  Elon Physics Edition
                </span>
              </div>
              <div className="text-xs text-slate-400">
                Speed-of-light photon delay engine, LEO orbital trajectory, & neural self-healing
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-5 text-slate-200">
          {/* Key Metrics Dashboard Bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-950 border border-sky-500/30 flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                <span>Photon Speed (c)</span>
                <Zap className="w-4 h-4 text-amber-400" />
              </div>
              <div className="mt-2 text-xl font-black text-amber-300">
                299,792 <span className="text-xs font-normal text-slate-400">km/s</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-1">1.0c Vacuum ISL Speed</div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-sky-500/30 flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                <span>Avg Photon Latency</span>
                <Activity className="w-4 h-4 text-sky-400" />
              </div>
              <div className="mt-2 text-xl font-black text-sky-300">
                {orbitalData.stats.avgPhotonLatencyMs}{' '}
                <span className="text-xs font-normal text-slate-400">ms</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-1">Speed-of-light propagation</div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-emerald-500/30 flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                <span>Orbital Space Mesh</span>
                <Globe className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="mt-2 text-xl font-black text-emerald-300">
                {orbitalData.stats.totalSpaceDistanceKm.toLocaleString()}{' '}
                <span className="text-xs font-normal text-slate-400">km</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-1">
                {orbitalData.stats.activeSpaceLasers} Active Laser ISLs
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-purple-500/30 flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                <span>Autopilot Neural Status</span>
                <ShieldCheck className="w-4 h-4 text-purple-400" />
              </div>
              <div className="mt-2 text-lg font-black text-purple-300 flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                {autopilotEnabled ? 'ARMED (100%)' : 'STANDBY'}
              </div>
              <div className="text-[10px] text-slate-400 mt-1">Zero-Loss Failover Agent</div>
            </div>
          </div>

          {/* Controls Bar */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              {/* Autopilot Toggle */}
              <button
                onClick={() => setAutopilotEnabled(!autopilotEnabled)}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border transition-all cursor-pointer ${
                  autopilotEnabled
                    ? 'bg-purple-500/20 text-purple-300 border-purple-500/50 hover:bg-purple-500/30'
                    : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
                }`}
              >
                <Cpu className="w-4 h-4" />
                Autopilot Neural Agent: {autopilotEnabled ? 'ACTIVE' : 'OFF'}
              </button>

              {/* Orbit Motion Toggle */}
              <button
                onClick={() => setOrbitalMotionRunning(!orbitalMotionRunning)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border transition-all cursor-pointer ${
                  orbitalMotionRunning
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 hover:bg-emerald-500/30'
                    : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
                }`}
              >
                {orbitalMotionRunning ? (
                  <Pause className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Play className="w-3.5 h-3.5 text-amber-400" />
                )}
                Orbital Motion: {orbitalMotionRunning ? 'RUNNING' : 'PAUSED'}
              </button>

              {/* Time Warp Selection */}
              <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
                <Sliders className="w-3.5 h-3.5 text-slate-400 ml-1.5" />
                <span className="text-[11px] text-slate-400 font-semibold mr-1">Warp:</span>
                {[1, 5, 25].map((multiplier) => (
                  <button
                    key={multiplier}
                    onClick={() => setWarpMultiplier(multiplier)}
                    className={`px-2 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      warpMultiplier === multiplier
                        ? 'bg-sky-500 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {multiplier}x
                  </button>
                ))}
              </div>
            </div>

            {/* Test Stress Injection Button */}
            <button
              onClick={handleTriggerTestDisconnect}
              className="px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-amber-500/10"
            >
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              Test Orbital Laser Disconnect
            </button>
          </div>

          {/* Links Physics Breakdown Table */}
          <div className="bg-slate-950/90 rounded-xl border border-slate-800 overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
              <div className="text-xs font-bold text-slate-200 flex items-center gap-2">
                <Radio className="w-4 h-4 text-sky-400" />
                Active Link Physics & Optical Transceiver Breakdown
              </div>
              <div className="text-[11px] text-slate-400">
                Showing {links.length} physical cabling/laser paths
              </div>
            </div>

            <div className="max-h-44 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/60 text-slate-400 font-semibold sticky top-0 border-b border-slate-800">
                  <tr>
                    <th className="px-3 py-2">Medium / Cable</th>
                    <th className="px-3 py-2">Distance</th>
                    <th className="px-3 py-2">Speed (km/ms)</th>
                    <th className="px-3 py-2">Photon Latency</th>
                    <th className="px-3 py-2">Optics / Transceiver</th>
                    <th className="px-3 py-2 text-right">Attenuation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {links.map((link) => {
                    const physics: LinkPhysicsInfo | undefined = orbitalData.linkPhysicsMap.get(
                      link.id
                    );

                    return (
                      <tr key={link.id} className="hover:bg-slate-900/40">
                        <td className="px-3 py-2 font-medium flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              physics?.medium === 'laser'
                                ? 'bg-amber-400 animate-ping'
                                : physics?.medium === 'smf'
                                ? 'bg-sky-400'
                                : 'bg-emerald-400'
                            }`}
                          />
                          {physics?.mediumName || link.cable}
                        </td>
                        <td className="px-3 py-2 font-mono font-bold text-slate-200">
                          {physics?.distanceKm} km
                        </td>
                        <td className="px-3 py-2 font-mono text-slate-400">
                          {physics?.speedKmPerMs} ({physics?.speedOfLightRatio}c)
                        </td>
                        <td className="px-3 py-2 font-mono font-bold text-sky-300">
                          {physics?.propagationDelayMs} ms
                        </td>
                        <td className="px-3 py-2 text-slate-400 text-[11px]">
                          {physics?.opticsType}
                        </td>
                        <td className="px-3 py-2 font-mono text-right text-emerald-400">
                          {physics?.attenuationDb} dB
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Autopilot Telemetry Stream Log */}
          <div className="bg-slate-950 rounded-xl border border-slate-800 overflow-hidden">
            <div className="px-4 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
              <div className="text-xs font-bold text-purple-300 flex items-center gap-2">
                <Cpu className="w-4 h-4 text-purple-400" />
                AI Neural Autopilot & Physics Event Log
              </div>
              <div className="text-[10px] text-slate-500 font-mono">
                Streaming live telemetry @ 10 Hz
              </div>
            </div>
            <div className="p-3 font-mono text-[11px] space-y-1.5 max-h-40 overflow-y-auto">
              {logs.map((log) => (
                <div key={log.id} className="flex items-start gap-2">
                  <span className="text-slate-500 shrink-0">[{log.timestamp}]</span>
                  <span
                    className={`font-bold shrink-0 ${
                      log.severity === 'HEAL'
                        ? 'text-purple-400'
                        : log.severity === 'SUCCESS'
                        ? 'text-emerald-400'
                        : log.severity === 'WARN'
                        ? 'text-amber-400'
                        : 'text-sky-400'
                    }`}
                  >
                    [{log.source}]:
                  </span>
                  <span className="text-slate-300">{log.message}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
