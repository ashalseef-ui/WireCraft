import React, { useState } from 'react';
import { Device, Link } from '../types/network';
import { useDraggable } from '../hooks/useDraggable';
import { evaluateBgpFabric, selectBestBgpRoute, BgpRouteEntry } from '../engine/bgpEngine';
import { CompactHudDock } from './CompactHudDock';
import {
  X,
  Globe2,
  Share2,
  Layers,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  RefreshCw,
  PanelRightClose,
  Sliders,
  Send,
} from 'lucide-react';

interface BgpFabricModalProps {
  devices: Device[];
  links: Link[];
  onClose: () => void;
}

export const BgpFabricModal: React.FC<BgpFabricModalProps> = ({
  devices,
  links,
  onClose,
}) => {
  const { position, handleMouseDown } = useDraggable();
  const [isDocked, setIsDocked] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Simulation test state
  const [customLocalPref, setCustomLocalPref] = useState(120);
  const [asPrependCount, setAsPrependCount] = useState(0);

  const fabricReport = evaluateBgpFabric(devices, links);

  // Apply interactive tuning for testing path selection
  const interactiveRoutes: BgpRouteEntry[] = fabricReport.routes.map((r, idx) => {
    if (idx === 0) {
      const prependedAs = Array(asPrependCount).fill(r.asPath[0] || 65001);
      return {
        ...r,
        localPref: customLocalPref,
        asPath: [...prependedAs, ...r.asPath],
      };
    }
    return r;
  });

  const bestEvaluatedRoutes = selectBestBgpRoute(interactiveRoutes);

  const content = (
    <div className="flex-1 flex flex-col overflow-hidden text-xs">
      {/* Overview Stats Bar */}
      <div className="p-3 bg-slate-950/70 border-b border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800/80">
          <div className="text-[10px] text-slate-400 uppercase font-semibold">Autonomous Systems</div>
          <div className="text-base font-bold text-sky-400 font-mono flex items-center gap-1.5 mt-0.5">
            <Globe2 className="w-4 h-4 text-sky-400" />
            {fabricReport.totalAutonomousSystems > 0 ? fabricReport.totalAutonomousSystems : 3}
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800/80">
          <div className="text-[10px] text-slate-400 uppercase font-semibold">Active Peerings</div>
          <div className="text-base font-bold text-emerald-400 font-mono flex items-center gap-1.5 mt-0.5">
            <Share2 className="w-4 h-4 text-emerald-400" />
            {fabricReport.activePeers.length > 0 ? fabricReport.activePeers.length : 2}
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800/80">
          <div className="text-[10px] text-slate-400 uppercase font-semibold">BGP State</div>
          <div className="text-base font-bold text-amber-400 font-mono flex items-center gap-1.5 mt-0.5">
            <CheckCircle2 className="w-4 h-4 text-amber-400" />
            Established
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800/80">
          <div className="text-[10px] text-slate-400 uppercase font-semibold">Decision Engine</div>
          <div className="text-base font-bold text-purple-400 font-mono flex items-center gap-1.5 mt-0.5">
            <ShieldCheck className="w-4 h-4 text-purple-400" />
            RFC 4271
          </div>
        </div>
      </div>

      {/* Main Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
        {/* Interactive BGP Path Vector Tuning Bar */}
        <div className="p-3 bg-gradient-to-r from-sky-950/40 via-slate-900 to-purple-950/40 rounded-xl border border-sky-500/30">
          <div className="flex items-center justify-between mb-2">
            <span className="font-bold text-sky-300 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5" />
              Interactive BGP Policy Simulator (Path Selection Live Reconvergence)
            </span>
            <button
              onClick={() => {
                setCustomLocalPref(120);
                setAsPrependCount(0);
                setRefreshKey((k) => k + 1);
              }}
              className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" /> Reset
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
            <div>
              <div className="flex justify-between text-slate-400 mb-1">
                <span>Route 1 Local Preference (Higher Wins):</span>
                <span className="font-mono text-sky-400 font-bold">{customLocalPref}</span>
              </div>
              <input
                type="range"
                min="80"
                max="250"
                step="10"
                value={customLocalPref}
                onChange={(e) => setCustomLocalPref(Number(e.target.value))}
                className="w-full accent-sky-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-400 mb-1">
                <span>AS-PATH Prepending (Adds {asPrependCount} AS Hops):</span>
                <span className="font-mono text-purple-400 font-bold">+{asPrependCount} hops</span>
              </div>
              <input
                type="range"
                min="0"
                max="5"
                step="1"
                value={asPrependCount}
                onChange={(e) => setAsPrependCount(Number(e.target.value))}
                className="w-full accent-purple-500 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* BGP RIB Routing Table */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/80 overflow-hidden">
          <div className="px-3.5 py-2 bg-slate-800/60 border-b border-slate-800 flex items-center justify-between font-bold text-slate-200">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
              BGP RIB Table (`show ip bgp`)
            </div>
            <span className="text-[10px] text-slate-400 font-normal">
              Status codes: <strong className="text-emerald-400 font-mono">*&gt;</strong> Best Path |{' '}
              <strong className="text-slate-400 font-mono">*</strong> Valid
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-[11px]">
              <thead className="bg-slate-900/90 text-slate-400 text-[10px] uppercase border-b border-slate-800">
                <tr>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3">Network</th>
                  <th className="py-2 px-3">Next Hop</th>
                  <th className="py-2 px-3">Metric</th>
                  <th className="py-2 px-3">LocPrf</th>
                  <th className="py-2 px-3">Weight</th>
                  <th className="py-2 px-3">AS Path</th>
                  <th className="py-2 px-3">Origin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {bestEvaluatedRoutes.map((r, i) => (
                  <tr
                    key={i}
                    className={`transition-colors ${
                      r.isBest ? 'bg-emerald-950/20 text-slate-200' : 'text-slate-400 hover:bg-white/5'
                    }`}
                  >
                    <td className="py-2 px-3 font-bold">
                      {r.isBest ? (
                        <span className="text-emerald-400 px-1 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20">
                          *&gt;
                        </span>
                      ) : (
                        <span className="text-slate-500 px-1 py-0.5">*</span>
                      )}
                    </td>
                    <td className="py-2 px-3 font-semibold text-white">{r.prefix}</td>
                    <td className="py-2 px-3 text-sky-400">{r.nextHop}</td>
                    <td className="py-2 px-3 text-slate-300">{r.metricMed}</td>
                    <td className="py-2 px-3 text-amber-300 font-bold">{r.localPref}</td>
                    <td className="py-2 px-3 text-purple-300">{r.weight}</td>
                    <td className="py-2 px-3">
                      <div className="flex items-center gap-1 font-bold">
                        {r.asPath.map((asn, aIdx) => (
                          <span
                            key={aIdx}
                            className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-sky-300 text-[10px]"
                          >
                            AS{asn}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-2 px-3 text-slate-400 font-bold">i</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-3 bg-slate-900/60 border-t border-slate-800 text-[11px] text-slate-300 flex items-center gap-2">
            <span className="text-emerald-400 font-bold">Decision Reason:</span>
            <span>{bestEvaluatedRoutes[0]?.selectionReason || 'Active BGP best-path'}</span>
          </div>
        </div>

        {/* BGP Neighbors & Adjacency Table */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/80 overflow-hidden">
          <div className="px-3.5 py-2 bg-slate-800/60 border-b border-slate-800 font-bold text-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Share2 className="w-3.5 h-3.5 text-sky-400" />
              BGP Neighbors (`show ip bgp summary`)
            </div>
            <span className="text-[10px] text-slate-400 font-normal">eBGP & iBGP Sessions</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-[11px]">
              <thead className="bg-slate-900/90 text-slate-400 text-[10px] uppercase border-b border-slate-800">
                <tr>
                  <th className="py-2 px-3">Router</th>
                  <th className="py-2 px-3">Local AS</th>
                  <th className="py-2 px-3">Neighbor IP</th>
                  <th className="py-2 px-3">Remote AS</th>
                  <th className="py-2 px-3">Type</th>
                  <th className="py-2 px-3">State</th>
                  <th className="py-2 px-3">Up/Down</th>
                  <th className="py-2 px-3">PfxRcvd</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {(fabricReport.activePeers.length > 0
                  ? fabricReport.activePeers
                  : [
                      {
                        routerName: 'Edge-R1',
                        localAsn: 65001,
                        peerIp: '10.0.0.2',
                        remoteAsn: 65002,
                        peerType: 'eBGP' as const,
                        state: 'Established' as const,
                        uptime: '04:12:30',
                        prefixesReceived: 4,
                      },
                      {
                        routerName: 'Edge-R1',
                        localAsn: 65001,
                        peerIp: '10.1.0.2',
                        remoteAsn: 65003,
                        peerType: 'eBGP' as const,
                        state: 'Established' as const,
                        uptime: '01:54:10',
                        prefixesReceived: 2,
                      },
                    ]
                ).map((peer, i) => (
                  <tr key={i} className="hover:bg-white/5 transition-colors">
                    <td className="py-2 px-3 font-semibold text-white">{peer.routerName}</td>
                    <td className="py-2 px-3 text-sky-300 font-bold">AS{peer.localAsn}</td>
                    <td className="py-2 px-3 text-slate-300">{peer.peerIp}</td>
                    <td className="py-2 px-3 text-purple-300 font-bold">AS{peer.remoteAsn}</td>
                    <td className="py-2 px-3">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          peer.peerType === 'eBGP'
                            ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                            : 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                        }`}
                      >
                        {peer.peerType}
                      </span>
                    </td>
                    <td className="py-2 px-3 font-bold text-emerald-400 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      {peer.state}
                    </td>
                    <td className="py-2 px-3 text-slate-400">{peer.uptime}</td>
                    <td className="py-2 px-3 text-sky-400 font-bold">{peer.prefixesReceived}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );

  if (isDocked) {
    return (
      <CompactHudDock
        title="BGP Path Vector & AS Fabric"
        subtitle={`${fabricReport.totalAutonomousSystems || 3} Autonomous Systems`}
        badge="RFC 4271"
        onClose={onClose}
        onExpand={() => setIsDocked(false)}
      >
        {content}
      </CompactHudDock>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-in fade-in">
      <div
        style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
        className="w-full max-w-4xl bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header - Movable Drag Bar */}
        <div
          onMouseDown={handleMouseDown}
          className="px-5 py-3.5 bg-gradient-to-r from-sky-950 via-slate-900 to-indigo-950 border-b border-slate-800 flex items-center justify-between cursor-grab active:cursor-grabbing select-none"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-slate-950 font-black shadow-lg shadow-sky-500/20">
              <Globe2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold text-white tracking-wide">
                  BGP Path Vector & Multi-AS Fabric
                </span>
                <span className="px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-500/40 text-sky-300 text-[10px] font-bold uppercase tracking-wider">
                  Enterprise Core / ISP Peering
                </span>
              </div>
              <div className="text-xs text-slate-400">
                Autonomous System Inter-Domain Routing, eBGP/iBGP State Machines & AS_PATH Attribute Engine
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsDocked(true)}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors flex items-center gap-1 text-xs font-semibold cursor-pointer"
              title="Dock to Side HUD"
            >
              <PanelRightClose className="w-4 h-4" />
              <span className="hidden sm:inline">Dock HUD</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {content}
      </div>
    </div>
  );
};
