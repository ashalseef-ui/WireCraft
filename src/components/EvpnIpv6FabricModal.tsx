import React, { useState } from 'react';
import { Device } from '../types/network';
import { useDraggable } from '../hooks/useDraggable';
import {
  X,
  Server,
  Layers,
  Network,
  Cpu,
  Globe,
  Radio,
  Send,
  CheckCircle2,
  Share2,
} from 'lucide-react';
import { evaluateEvpnIpv6Fabric } from '../engine/protocols/evpnIpv6Engine';

interface EvpnIpv6FabricModalProps {
  devices: Device[];
  onClose: () => void;
}

export const EvpnIpv6FabricModal: React.FC<EvpnIpv6FabricModalProps> = ({ devices, onClose }) => {
  const { position, handleMouseDown } = useDraggable();

  const fabricStats = evaluateEvpnIpv6Fabric(devices);

  const [logs, setLogs] = useState<string[]>([
    '[INIT] MP-BGP EVPN L2VPN Address Family initialized across Spine Route Reflectors.',
    '[VXLAN] NVE1 interfaces armed. VNI 10010 (VLAN 10) & VNI 10020 mapped.',
    '[DAG] Distributed Anycast Gateway active on Leaf1 & Leaf2 (VIP: 10.10.10.1 / 2001:db8:10::1).',
  ]);

  const handleSimulateType2Flood = () => {
    const timeStr = new Date().toLocaleTimeString();
    const newMsg = `[${timeStr}] [EVPN-TYPE2] BGP Update: Advertised MAC 00:50:56:A1:B1:01 & IP 10.10.10.10 via RD 192.168.255.1:10 RT 65001:10010 (VNI 10010). Sync complete across Spines!`;

    setLogs((prev) => [newMsg, ...prev]);
  };

  const handleSimulateIpv6Ra = () => {
    const timeStr = new Date().toLocaleTimeString();
    const newMsg = `[${timeStr}] [ICMPv6-RA] Router Advertisement (Type 134) sent from FE80::1. Assigned prefix 2001:db8:10::/64 via SLAAC to end-hosts!`;

    setLogs((prev) => [newMsg, ...prev]);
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
          className="px-5 py-3.5 bg-gradient-to-r from-sky-950 via-slate-900 to-indigo-950 border-b border-slate-800 flex items-center justify-between cursor-grab active:cursor-grabbing select-none"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-500 text-slate-950 font-black shadow-lg shadow-sky-500/20">
              <Server className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold text-white tracking-wide">
                  EVPN-VXLAN Spine-Leaf & Dual-Stack IPv6 Fabric
                </span>
                <span className="px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-500/40 text-sky-300 text-[10px] font-bold uppercase tracking-wider">
                  Enterprise Data Center
                </span>
              </div>
              <div className="text-xs text-slate-400">
                MP-BGP EVPN (Type-2/5), Distributed Anycast Gateway (DAG), & OSPFv3 / ICMPv6 SLAAC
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
            <div className="p-3.5 rounded-xl bg-slate-950 border border-sky-500/30 flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                <span>VTEP Tunnels</span>
                <Layers className="w-4 h-4 text-sky-400" />
              </div>
              <div className="mt-2 text-xl font-black text-sky-300">
                {fabricStats.vtepPeersCount}{' '}
                <span className="text-xs font-normal text-slate-400">Active</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-1">VXLAN NVE Endpoints</div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-indigo-500/30 flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                <span>EVPN Type-2 Routes</span>
                <Share2 className="w-4 h-4 text-indigo-400" />
              </div>
              <div className="mt-2 text-xl font-black text-indigo-300">
                {fabricStats.evpnType2RoutesCount}{' '}
                <span className="text-xs font-normal text-slate-400">MAC/IP</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-1">MP-BGP Advertisements</div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-emerald-500/30 flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                <span>Distributed Anycast GW</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="mt-2 text-sm font-black text-emerald-300 truncate">
                {fabricStats.distributedAnycastGwIp}
              </div>
              <div className="text-[10px] text-slate-400 mt-1">Virtual MAC: {fabricStats.distributedAnycastGwMac}</div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-purple-500/30 flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                <span>IPv6 SLAAC Interfaces</span>
                <Globe className="w-4 h-4 text-purple-400" />
              </div>
              <div className="mt-2 text-xl font-black text-purple-300">
                {fabricStats.ipv6SlaacActiveDevices}{' '}
                <span className="text-xs font-normal text-slate-400">Nodes</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-1">Dual-Stack SLAAC & Link-Local</div>
            </div>
          </div>

          {/* Interactive Controls */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                onClick={handleSimulateType2Flood}
                className="px-4 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-300 text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-sky-500/10"
              >
                <Send className="w-3.5 h-3.5 text-sky-400" />
                Trigger EVPN Type-2 MAC/IP Route Update
              </button>

              <button
                onClick={handleSimulateIpv6Ra}
                className="px-4 py-2 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 text-purple-300 text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-purple-500/10"
              >
                <Radio className="w-3.5 h-3.5 text-purple-400" />
                Trigger IPv6 ICMPv6 SLAAC Router Advertisement
              </button>
            </div>
          </div>

          {/* Telemetry Stream Log */}
          <div className="bg-slate-950 rounded-xl border border-slate-800 overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
              <div className="text-xs font-bold text-sky-300 flex items-center gap-2">
                <Cpu className="w-4 h-4 text-sky-400" />
                Data Center Fabric Telemetry Log Stream
              </div>
              <div className="text-[10px] text-slate-400 font-mono">BGP EVPN & IPv6 SLAAC live feed</div>
            </div>
            <div className="p-3 font-mono text-[11px] space-y-1.5 max-h-48 overflow-y-auto">
              {logs.map((logItem, idx) => (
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
