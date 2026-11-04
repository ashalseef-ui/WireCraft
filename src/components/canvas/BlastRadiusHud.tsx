import React, { useState } from 'react';
import { BlastRadiusImpact } from '../../engine/blastRadiusEngine';
import { Device } from '../../types/network';
import { useDraggable } from '../../hooks/useDraggable';
import {
  Zap,
  AlertTriangle,
  Flame,
  ChevronDown,
  ChevronUp,
  X,
  ShieldAlert,
  Unplug,
  ServerOff,
  Radio,
} from 'lucide-react';

interface BlastRadiusHudProps {
  impact: BlastRadiusImpact;
  devices: Device[];
  onDismiss: () => void;
  onFocusDevice?: (deviceId: string) => void;
}

export const BlastRadiusHud: React.FC<BlastRadiusHudProps> = ({
  impact,
  devices,
  onDismiss,
  onFocusDevice,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const { position, handleMouseDown } = useDraggable({ initialX: 0, initialY: 0 });

  const isCritical = impact.severity === 'critical';
  const isHigh = impact.severity === 'high';

  const badgeColor = isCritical
    ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
    : isHigh
    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
    : 'bg-sky-500/20 text-sky-300 border-sky-500/40';

  const borderGlow = isCritical
    ? 'border-rose-500/60 shadow-[0_0_25px_rgba(244,63,94,0.3)]'
    : isHigh
    ? 'border-amber-500/60 shadow-[0_0_20px_rgba(245,158,11,0.25)]'
    : 'border-sky-500/50 shadow-[0_0_15px_rgba(56,189,248,0.2)]';

  return (
    <div
      style={{
        transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
      }}
      className={`fixed top-16 right-6 z-40 w-96 rounded-2xl bg-slate-950/95 backdrop-blur-xl border ${borderGlow} text-slate-100 transition-all select-none animate-in fade-in slide-in-from-right-4`}
    >
      {/* Draggable Header */}
      <div
        onMouseDown={handleMouseDown}
        className="flex items-center justify-between px-3.5 py-2.5 border-b border-slate-800 cursor-grab active:cursor-grabbing bg-slate-900/60 rounded-t-2xl"
      >
        <div className="flex items-center gap-2">
          <div className="relative">
            <Flame
              className={`w-4 h-4 ${
                isCritical ? 'text-rose-400 animate-pulse' : 'text-amber-400'
              }`}
            />
            <span
              className={`absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full ${
                isCritical ? 'bg-rose-400 animate-ping' : 'bg-amber-400'
              }`}
            />
          </div>
          <span className="text-xs font-bold tracking-wide font-mono uppercase">
            Blast Radius Radar™
          </span>
          <span
            className={`px-1.5 py-0.5 text-[9px] font-extrabold uppercase rounded border ${badgeColor}`}
          >
            {impact.severity}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 cursor-pointer transition-colors"
            title={collapsed ? 'Expand Radar HUD' : 'Collapse Radar HUD'}
          >
            {collapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={onDismiss}
            className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 cursor-pointer transition-colors"
            title="Dismiss Halo Preview"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="p-3 space-y-3 font-sans text-xs">
          {/* Target Command Buffer & Epicenter */}
          <div className="bg-slate-900/80 rounded-xl p-2.5 border border-slate-800 font-mono text-[11px] space-y-1">
            <div className="flex items-center justify-between text-slate-400 text-[10px]">
              <span>EPICENTER:</span>
              <span className="text-sky-400 font-bold">{impact.epicenterDeviceName}</span>
            </div>
            <div className="text-slate-300 break-all bg-black/40 px-2 py-1.5 rounded border border-slate-800 flex items-center gap-1.5">
              <span className="text-emerald-400 font-bold">$</span>
              <span className="text-amber-300 font-bold">{impact.command}</span>
            </div>
          </div>

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-3 gap-2 text-center font-mono">
            <div
              className={`p-2 rounded-xl border ${
                impact.isolatedDeviceIds.length > 0
                  ? 'bg-rose-950/40 border-rose-500/50 text-rose-300'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400'
              }`}
            >
              <div className="flex items-center justify-center gap-1 mb-0.5">
                <ServerOff className="w-3 h-3" />
                <span className="text-[10px]">ISOLATED</span>
              </div>
              <div className="text-base font-extrabold">{impact.isolatedDeviceIds.length}</div>
            </div>

            <div
              className={`p-2 rounded-xl border ${
                impact.severedLinkIds.length > 0
                  ? 'bg-amber-950/40 border-amber-500/50 text-amber-300'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400'
              }`}
            >
              <div className="flex items-center justify-center gap-1 mb-0.5">
                <Unplug className="w-3 h-3" />
                <span className="text-[10px]">SEVERED</span>
              </div>
              <div className="text-base font-extrabold">{impact.severedLinkIds.length}</div>
            </div>

            <div
              className={`p-2 rounded-xl border ${
                impact.disruptedNeighborIds.length > 0
                  ? 'bg-sky-950/40 border-sky-500/50 text-sky-300'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400'
              }`}
            >
              <div className="flex items-center justify-center gap-1 mb-0.5">
                <Radio className="w-3 h-3" />
                <span className="text-[10px]">PEERS</span>
              </div>
              <div className="text-base font-extrabold">{impact.disruptedNeighborIds.length}</div>
            </div>
          </div>

          {/* Summary */}
          <div className="text-[11px] leading-relaxed text-slate-300 bg-slate-900/40 p-2.5 rounded-xl border border-slate-800/80">
            <div className="font-semibold text-slate-200 mb-1 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
              <span>Predictive Impact Assessment</span>
            </div>
            {impact.summary}
          </div>

          {/* Affected Nodes Pills */}
          {impact.affectedDeviceIds.length > 0 && (
            <div>
              <div className="text-[10px] uppercase font-mono text-slate-400 mb-1.5">
                Impacted Nodes ({impact.affectedDeviceIds.length}):
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto custom-scrollbar">
                {impact.affectedDeviceIds.map((devId) => {
                  const d = devices.find((x) => x.id === devId);
                  const isIso = impact.isolatedDeviceIds.includes(devId);
                  return (
                    <button
                      key={devId}
                      onClick={() => onFocusDevice && onFocusDevice(devId)}
                      className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-colors cursor-pointer ${
                        isIso
                          ? 'bg-rose-950/60 border-rose-500/60 text-rose-300 hover:bg-rose-900'
                          : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                      }`}
                      title="Click to locate on canvas"
                    >
                      {d?.config.hostname || d?.name || devId} {isIso ? '• CUT' : ''}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Mitigation / Pro-tip */}
          {impact.mitigationAdvice && (
            <div className="p-2 rounded-lg bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-[10px] leading-normal flex items-start gap-1.5">
              <Zap className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                <strong className="text-emerald-200">Mitigation: </strong>
                {impact.mitigationAdvice}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
