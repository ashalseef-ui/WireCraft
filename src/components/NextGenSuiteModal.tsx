import React, { useState } from 'react';
import { Device } from '../types/network';
import { useDraggable } from '../hooks/useDraggable';
import {
  X,
  Zap,
  Cpu,
  ShieldCheck,
  Radio,
  Activity,
  Layers,
  Send,
  Lock,
  Wifi,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { evaluateNextGenSuite } from '../engine/protocols/nextGenSuiteEngine';

interface NextGenSuiteModalProps {
  devices: Device[];
  onClose: () => void;
}

export const NextGenSuiteModal: React.FC<NextGenSuiteModalProps> = ({ devices, onClose }) => {
  const { position, handleMouseDown } = useDraggable();
  const [activeTab, setActiveTab] = useState<'srv6' | 'ebpf' | 'pqc' | 'rocev2' | 'wifi7'>('srv6');

  const suite = evaluateNextGenSuite();

  const [logs, setLogs] = useState<string[]>([
    '[INIT] Next-Gen Innovation Suite Armed (SRv6, eBPF/XDP, PQC/QKD, RoCEv2, Wi-Fi 7 MLO).',
    '[SRv6] Locator 2001:db8:1000::/64 armed with End.X & End.DT4 SIDs.',
    '[eBPF] XDP driver program attached to NIC. Sub-microsecond packet filter active.',
    '[PQC] NIST Kyber-1024 Quantum-Safe IPsec Tunnel established with QKD key exchange.',
    '[RoCEv2] AI GPU Cluster PFC Lossless Ethernet active (800 Gbps RDMA direct VRAM write).',
    '[Wi-Fi 7] Tri-Band MLO 320 MHz channel aggregation active (4096-QAM modulation, 1.2ms latency).',
  ]);

  const addLog = (msg: string) => {
    const timeStr = new Date().toLocaleTimeString();
    setLogs((prev) => [`[${timeStr}] ${msg}`, ...prev]);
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
          className="px-5 py-3.5 bg-gradient-to-r from-amber-950 via-slate-900 to-purple-950 border-b border-slate-800 flex items-center justify-between cursor-grab active:cursor-grabbing select-none"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-amber-500 to-purple-500 text-slate-950 font-black shadow-lg shadow-amber-500/20">
              <Zap className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold text-white tracking-wide">
                  Next-Gen Innovation Suite
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-bold uppercase tracking-wider">
                  2026/2027 Breakthroughs
                </span>
              </div>
              <div className="text-xs text-slate-400">
                SRv6 Segment Routing, eBPF XDP, Post-Quantum QKD, RoCEv2 AI GPU, & Wi-Fi 7 MLO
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

        {/* Navigation Tabs */}
        <div className="flex items-center bg-slate-950 border-b border-slate-800 px-3 pt-2 gap-2 overflow-x-auto text-xs font-bold">
          <button
            onClick={() => setActiveTab('srv6')}
            className={`px-3 py-2 rounded-t-xl border-t border-x transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'srv6'
                ? 'bg-slate-900 border-sky-500/50 text-sky-300'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            SRv6 Segment Routing
          </button>

          <button
            onClick={() => setActiveTab('ebpf')}
            className={`px-3 py-2 rounded-t-xl border-t border-x transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'ebpf'
                ? 'bg-slate-900 border-emerald-500/50 text-emerald-300'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            eBPF / XDP Kernel
          </button>

          <button
            onClick={() => setActiveTab('pqc')}
            className={`px-3 py-2 rounded-t-xl border-t border-x transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'pqc'
                ? 'bg-slate-900 border-purple-500/50 text-purple-300'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            Post-Quantum (PQC & QKD)
          </button>

          <button
            onClick={() => setActiveTab('rocev2')}
            className={`px-3 py-2 rounded-t-xl border-t border-x transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'rocev2'
                ? 'bg-slate-900 border-amber-500/50 text-amber-300'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            AI GPU Fabric (RoCEv2)
          </button>

          <button
            onClick={() => setActiveTab('wifi7')}
            className={`px-3 py-2 rounded-t-xl border-t border-x transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'wifi7'
                ? 'bg-slate-900 border-rose-500/50 text-rose-300'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Wifi className="w-3.5 h-3.5" />
            Wi-Fi 7 MLO
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-5 text-slate-200">
          {/* Tab Content Display */}
          {activeTab === 'srv6' && (
            <div className="p-4 rounded-xl bg-slate-950 border border-sky-500/30 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-sm font-bold text-sky-300 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-sky-400" />
                  SRv6 IPv6 Extension Header Policy Steering
                </div>
                <button
                  onClick={() =>
                    addLog(
                      '[SRv6-INJECT] SRH IPv6 Extension Header injected with SID List: [2001:db8:1000::End.X -> 2001:db8:1000::End.DT4]. Traffic steered via SLA path!'
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-300 text-xs font-bold cursor-pointer transition-all flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  Inject SRv6 Segment Policy
                </button>
              </div>
              <div className="text-xs text-slate-400">
                Replaces legacy LDP/RSVP MPLS labels with native IPv6 Segment Identifiers (SIDs).
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-400">Locator Prefix:</span> 2001:db8:1000::/64
                </div>
                <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-400">End.DT4 VPN SID:</span> 2001:db8:1000::End.DT4
                </div>
              </div>
            </div>
          )}

          {activeTab === 'ebpf' && (
            <div className="p-4 rounded-xl bg-slate-950 border border-emerald-500/30 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-sm font-bold text-emerald-300 flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-emerald-400" />
                  eBPF / XDP In-Kernel Fastpath Filter
                </div>
                <button
                  onClick={() =>
                    addLog(
                      '[eBPF-XDP] Compiled & attached eBPF C program to eth0 XDP_DRV hook. 100,000 DDoS packets dropped in kernel driver ring buffer!'
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold cursor-pointer transition-all flex items-center gap-1.5"
                >
                  <Terminal className="w-3.5 h-3.5" />
                  Attach eBPF XDP Filter
                </button>
              </div>
              <div className="text-xs text-slate-400">
                Executes bytecode inside the Linux kernel driver hook (`XDP_DRV`) before socket buffer allocation.
              </div>
              <div className="grid grid-cols-3 gap-3 text-xs font-mono">
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-400">Hook:</span> XDP_DRV
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-400">Action:</span> XDP_PASS / XDP_DROP
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-400">BPF Map Entries:</span> {suite.ebpfStatus.bpfMapEntries}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'pqc' && (
            <div className="p-4 rounded-xl bg-slate-950 border border-purple-500/30 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-sm font-bold text-purple-300 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-purple-400" />
                  Post-Quantum Cryptography & QKD Key Exchange
                </div>
                <button
                  onClick={() =>
                    addLog(
                      '[QKD-PHOTON] Entangled photon polarization key exchange complete (BB84 protocol). Key QKD_KEY_0x9A4F re-generated. Zero eavesdroppers detected!'
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 text-purple-300 text-xs font-bold cursor-pointer transition-all flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Trigger QKD Key Exchange
                </button>
              </div>
              <div className="text-xs text-slate-400">
                NIST Kyber-1024 quantum-safe asymmetric encryption paired with optical Quantum Key Distribution.
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-400">Algorithm:</span> {suite.pqcStatus.algorithm}
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-400">QKD Bitrate:</span> {suite.pqcStatus.qkdKeyBitrateKbps} Kbps
                </div>
              </div>
            </div>
          )}

          {activeTab === 'rocev2' && (
            <div className="p-4 rounded-xl bg-slate-950 border border-amber-500/30 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-sm font-bold text-amber-300 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-amber-400" />
                  AI GPU Cluster RoCEv2 Lossless Ethernet
                </div>
                <button
                  onClick={() =>
                    addLog(
                      '[ROCEv2-RDMA] 800Gbps RDMA Write burst triggered. PFC (802.1Qbb) Pause Frame sent on Priority Queue 3 to prevent GPU buffer overrun!'
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-bold cursor-pointer transition-all flex items-center gap-1.5"
                >
                  <Zap className="w-3.5 h-3.5" />
                  Trigger GPU RDMA Burst & PFC
                </button>
              </div>
              <div className="text-xs text-slate-400">
                Direct VRAM GPU-to-GPU transfers using Priority Flow Control (PFC) and ECN congestion marking.
              </div>
              <div className="grid grid-cols-3 gap-3 text-xs font-mono">
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-400">RDMA Bandwidth:</span> {suite.rocev2Status.rdmaThroughputGbps} Gbps
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-400">PFC Pauses:</span> {suite.rocev2Status.pfcPauseFramesSent}
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-400">ECN Marks:</span> {suite.rocev2Status.ecnCongestionMarkedPackets}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'wifi7' && (
            <div className="p-4 rounded-xl bg-slate-950 border border-rose-500/30 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-sm font-bold text-rose-300 flex items-center gap-2">
                  <Radio className="w-4 h-4 text-rose-400" />
                  Wi-Fi 7 (802.11be) Multi-Link Operation (MLO)
                </div>
                <button
                  onClick={() =>
                    addLog(
                      '[WIFI7-MLO] Tri-Band channels (2.4GHz + 5GHz + 6GHz) aggregated at 320 MHz. Latency dropped to 1.2ms with 4096-QAM constellation!'
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-xs font-bold cursor-pointer transition-all flex items-center gap-1.5"
                >
                  <Wifi className="w-3.5 h-3.5" />
                  Aggregate Tri-Band MLO Links
                </button>
              </div>
              <div className="text-xs text-slate-400">
                Simultaneous multi-band transmission across 2.4 GHz, 5 GHz, and 6 GHz channels with 320 MHz channel bonding.
              </div>
              <div className="grid grid-cols-3 gap-3 text-xs font-mono">
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-400">Channel Width:</span> 320 MHz
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-400">Modulation:</span> 4096-QAM
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-400">Latency:</span> {suite.wifi7Status.latencyMs} ms
                </div>
              </div>
            </div>
          )}

          {/* Telemetry Stream Log */}
          <div className="bg-slate-950 rounded-xl border border-slate-800 overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
              <div className="text-xs font-bold text-amber-300 flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" />
                Next-Gen Innovation Telemetry Stream Log
              </div>
              <div className="text-[10px] text-slate-400 font-mono">Real-time event monitor</div>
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
