import React, { useState, useEffect } from 'react';
import { Device, Link } from '../types/network';
import { useDraggable } from '../hooks/useDraggable';
import {
  X,
  Globe,
  Radio,
  Zap,
  Activity,
  Cpu,
  Layers,
  Send,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react';
import { calculateInterplanetaryMetrics } from '../engine/interplanetaryEngine';

interface InterplanetaryModalProps {
  onClose: () => void;
}

export const InterplanetaryModal: React.FC<InterplanetaryModalProps> = ({ onClose }) => {
  const { position, handleMouseDown } = useDraggable();

  const [timeSec, setTimeSec] = useState<number>(10);
  const [dtnLog, setDtnLog] = useState<string[]>([
    '[INIT] Delay-Tolerant Networking (DTN RFC 4838) Bundle Agent initialized.',
    '[MOON-GW] Earth-Moon laser link locked at 1.28s propagation delay.',
    '[MARS-BASE] Orbital alignment perigee window active. 100Gbps Coherent Optical ISL armed.',
  ]);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const metrics = calculateInterplanetaryMetrics(timeSec);

  const handleDispatchDtnBundle = () => {
    const timeStr = new Date().toLocaleTimeString();
    const newMsg = `[${timeStr}] [DTN-DISPATCH] Bundle #0x${Math.floor(
      Math.random() * 0xffff
    ).toString(16)} dispatched to Mars-Base-Alpha. Estimated photon transit: ${
      metrics.earthMarsLightTimeMin
    } min (${metrics.earthMarsDistanceKm.toLocaleString()} km).`;

    setDtnLog((prev) => [newMsg, ...prev.slice(0, 15)]);
  };

  const handleInjectNeuralinkBurst = () => {
    const timeStr = new Date().toLocaleTimeString();
    const newMsg = `[${timeStr}] [NEURALINK-BCI] Motor cortex spike burst (10,240 spikes/sec) serialized via 10Gbps local hub. Zero latency jitter!`;

    setDtnLog((prev) => [newMsg, ...prev.slice(0, 15)]);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div
        style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
        className="w-full max-w-4xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header - Movable Drag Bar */}
        <div
          onMouseDown={handleMouseDown}
          className="px-5 py-3.5 bg-gradient-to-r from-rose-950 via-slate-900 to-amber-950 border-b border-slate-800 flex items-center justify-between cursor-grab active:cursor-grabbing select-none"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-rose-500 to-amber-500 text-slate-950 font-black shadow-lg shadow-rose-500/20">
              <Globe className="w-5 h-5 animate-spin-slow" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold text-white tracking-wide">
                  Interplanetary Laser Net & Neuralink Matrix
                </span>
                <span className="px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] font-bold uppercase tracking-wider">
                  Elon Vision Phase II
                </span>
              </div>
              <div className="text-xs text-slate-400">
                Earth-Mars DTN Store & Forward Bundle Routing, Moon Gateway, & BCI Telemetry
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
          {/* Key Metrics Dashboard */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-950 border border-rose-500/30 flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                <span>Earth-Mars Light Lag</span>
                <Clock className="w-4 h-4 text-rose-400" />
              </div>
              <div className="mt-2 text-xl font-black text-rose-300">
                {metrics.earthMarsLightTimeMin}{' '}
                <span className="text-xs font-normal text-slate-400">min</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-1">
                {metrics.earthMarsDistanceKm.toLocaleString()} km distance
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-amber-500/30 flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                <span>Moon Gateway Delay</span>
                <Radio className="w-4 h-4 text-amber-400" />
              </div>
              <div className="mt-2 text-xl font-black text-amber-300">
                {metrics.moonLightTimeSec}{' '}
                <span className="text-xs font-normal text-slate-400">sec</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-1">384,400 km Lunar Link</div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-emerald-500/30 flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                <span>DTN Bundles Delivered</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="mt-2 text-xl font-black text-emerald-300">
                {metrics.dtnBundlesDelivered.toLocaleString()}
              </div>
              <div className="text-[10px] text-slate-400 mt-1">RFC 4838 Bundle Protocol</div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-purple-500/30 flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                <span>Neuralink BCI Spike Rate</span>
                <Activity className="w-4 h-4 text-purple-400" />
              </div>
              <div className="mt-2 text-xl font-black text-purple-300">
                {metrics.neuralinkSpikeRateHz}{' '}
                <span className="text-xs font-normal text-slate-400">Hz</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-1">1024-Channel Bio Telemetry</div>
            </div>
          </div>

          {/* Interactive Controls */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                onClick={handleDispatchDtnBundle}
                className="px-4 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-rose-500/10"
              >
                <Send className="w-3.5 h-3.5 text-rose-400" />
                Dispatch DTN Bundle to Mars
              </button>

              <button
                onClick={handleInjectNeuralinkBurst}
                className="px-4 py-2 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 text-purple-300 text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-purple-500/10"
              >
                <Zap className="w-3.5 h-3.5 text-purple-400" />
                Inject Neuralink Spike Stream
              </button>
            </div>
          </div>

          {/* Telemetry Stream Log */}
          <div className="bg-slate-950 rounded-xl border border-slate-800 overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
              <div className="text-xs font-bold text-rose-300 flex items-center gap-2">
                <Cpu className="w-4 h-4 text-rose-400" />
                Deep Space DTN & Neuralink Packet Log Stream
              </div>
              <div className="text-[10px] text-slate-400 font-mono">Real-time planetary sync</div>
            </div>
            <div className="p-3 font-mono text-[11px] space-y-1.5 max-h-48 overflow-y-auto">
              {dtnLog.map((logItem, idx) => (
                <div key={idx} className="text-slate-300">
                  {logItem}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
