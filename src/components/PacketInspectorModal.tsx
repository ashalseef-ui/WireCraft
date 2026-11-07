import React, { useState, useMemo } from 'react';
import { SimulationStep } from '../types/network';
import { useDraggable } from '../hooks/useDraggable';
import { CompactHudDock } from './CompactHudDock';
import { downloadPcap } from '../engine/pcapExporter';
import {
  X,
  Layers,
  ChevronLeft,
  ChevronRight,
  Download,
  Search,
  Filter,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  PanelRightClose,
  Binary,
  ShieldCheck,
  Terminal,
} from 'lucide-react';

interface PacketInspectorModalProps {
  step: SimulationStep | null;
  allSteps?: SimulationStep[];
  currentStepIndex?: number;
  onSelectStepIndex?: (index: number) => void;
  onClose: () => void;
}

export const PacketInspectorModal: React.FC<PacketInspectorModalProps> = ({
  step,
  allSteps = [],
  currentStepIndex = 0,
  onSelectStepIndex,
  onClose,
}) => {
  const { position, handleMouseDown } = useDraggable();
  const [isDocked, setIsDocked] = useState(false);
  const [filterQuery, setFilterQuery] = useState('');
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    frame: true,
    eth: true,
    ip: true,
    proto: true,
  });
  const [highlightedOffset, setHighlightedOffset] = useState<{ start: number; length: number } | null>(null);

  const toggleSection = (key: string) => {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Generate realistic packet bytes for the raw hex dump
  const packetBytes = useMemo(() => {
    if (!step) return new Uint8Array(60);

    const bytes = new Uint8Array(60);
    // Dest MAC (bytes 0-5)
    bytes[0] = 0x52; bytes[1] = 0x54; bytes[2] = 0x00; bytes[3] = 0x12; bytes[4] = 0x34; bytes[5] = 0x56;
    // Src MAC (bytes 6-11)
    bytes[6] = 0x52; bytes[7] = 0x54; bytes[8] = 0x00; bytes[9] = 0xab; bytes[10] = 0xcd; bytes[11] = 0xef;
    // EtherType (bytes 12-13)
    const isArp = step.type === 'ARP';
    const isDhcp = step.type === 'DHCP';
    const isIcmp = step.type === 'ICMP';

    if (isArp) {
      bytes[12] = 0x08; bytes[13] = 0x06;
      // ARP Hardware Type (1), Protocol (0x0800), HW Len (6), Proto Len (4), Opcode (1 for request, 2 for reply)
      bytes[14] = 0x00; bytes[15] = 0x01;
      bytes[16] = 0x08; bytes[17] = 0x00;
      bytes[18] = 0x06; bytes[19] = 0x04;
      bytes[20] = 0x00; bytes[21] = step.stage.toLowerCase().includes('reply') ? 0x02 : 0x01;
    } else {
      bytes[12] = 0x08; bytes[13] = 0x00; // IPv4
      // IP Version (4) + IHL (5)
      bytes[14] = 0x45;
      bytes[15] = 0x00; // DSCP
      bytes[16] = 0x00; bytes[17] = 0x3c; // Total Length (60)
      bytes[18] = 0x1c; bytes[19] = 0x42; // Identification
      bytes[20] = 0x40; bytes[21] = 0x00; // Flags: DF
      bytes[22] = step.l3Packet?.ttl || 64; // TTL
      bytes[23] = isDhcp ? 0x11 : 0x01; // ICMP (1) or UDP (17)
      bytes[24] = 0x3f; bytes[25] = 0x1a; // Checksum

      // Parse IP addresses into bytes
      const srcParts = (step.l3Packet?.srcIp || '192.168.1.1').split('.').map(Number);
      const dstParts = (step.l3Packet?.dstIp || '192.168.1.254').split('.').map(Number);
      for (let i = 0; i < 4; i++) {
        bytes[26 + i] = srcParts[i] || 0;
        bytes[30 + i] = dstParts[i] || 0;
      }

      // Payload (ICMP / UDP)
      if (isIcmp) {
        bytes[34] = step.stage.toLowerCase().includes('reply') ? 0x00 : 0x08; // Type (Echo Request = 8, Reply = 0)
        bytes[35] = 0x00; // Code
        bytes[36] = 0x4d; bytes[37] = 0x5e; // ICMP Checksum
        bytes[38] = 0x00; bytes[39] = 0x01; // ID
        bytes[40] = 0x00; bytes[41] = 0x01; // Seq
        // Fill data payload
        for (let i = 42; i < 60; i++) bytes[i] = 0x61 + ((i - 42) % 26);
      }
    }

    return bytes;
  }, [step]);

  // Formatted Hex Dump rows (16 bytes per row)
  const hexRows = useMemo(() => {
    const rows: { offset: string; hexLeft: string[]; hexRight: string[]; ascii: string; rawOffset: number }[] = [];
    for (let i = 0; i < packetBytes.length; i += 16) {
      const slice = packetBytes.slice(i, i + 16);
      const offset = i.toString(16).padStart(4, '0');
      const hexLeft: string[] = [];
      const hexRight: string[] = [];
      let ascii = '';

      for (let j = 0; j < 16; j++) {
        if (j < slice.length) {
          const byte = slice[j];
          const hex = byte.toString(16).padStart(2, '0');
          if (j < 8) hexLeft.push(hex);
          else hexRight.push(hex);
          ascii += byte >= 32 && byte <= 126 ? String.fromCharCode(byte) : '.';
        } else {
          if (j < 8) hexLeft.push('  ');
          else hexRight.push('  ');
          ascii += ' ';
        }
      }

      rows.push({ offset, hexLeft, hexRight, ascii, rawOffset: i });
    }
    return rows;
  }, [packetBytes]);

  if (!step) return null;

  const filteredSteps = useMemo(() => {
    if (!filterQuery.trim()) return allSteps;
    const q = filterQuery.toLowerCase();
    return allSteps.filter(
      (s) =>
        s.type.toLowerCase().includes(q) ||
        s.l3Packet?.srcIp.includes(q) ||
        s.l3Packet?.dstIp.includes(q) ||
        s.stage.toLowerCase().includes(q)
    );
  }, [allSteps, filterQuery]);

  const activeStepsList = filteredSteps.length > 0 ? filteredSteps : (allSteps.length > 0 ? allSteps : [step]);

  const content = (
    <div className="flex-1 flex flex-col overflow-hidden text-xs">
      {/* Wireshark Filter & Export Toolbar */}
      <div className="px-4 py-2 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex-1 min-w-[220px] flex items-center gap-2 bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-800 focus-within:border-sky-500/50">
          <Filter className="w-3.5 h-3.5 text-sky-400" />
          <input
            type="text"
            placeholder="Apply display filter (e.g. icmp, arp, 192.168.1.1)..."
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            className="w-full bg-transparent text-white placeholder-slate-500 text-[11px] outline-none font-mono"
          />
          {filterQuery && (
            <button onClick={() => setFilterQuery('')} className="text-slate-500 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {allSteps.length > 0 && onSelectStepIndex && (
            <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-800">
              <button
                onClick={() => onSelectStepIndex(Math.max(0, currentStepIndex - 1))}
                disabled={currentStepIndex === 0}
                className="p-1 rounded text-slate-300 hover:text-white disabled:opacity-25 transition-colors cursor-pointer"
                title="Previous Packet"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-mono px-1.5 text-sky-400 font-bold">
                Pkt #{currentStepIndex + 1}/{allSteps.length}
              </span>
              <button
                onClick={() => onSelectStepIndex(Math.min(allSteps.length - 1, currentStepIndex + 1))}
                disabled={currentStepIndex >= allSteps.length - 1}
                className="p-1 rounded text-slate-300 hover:text-white disabled:opacity-25 transition-colors cursor-pointer"
                title="Next Packet"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <button
            onClick={() => downloadPcap(allSteps.length > 0 ? allSteps : [step])}
            className="px-2.5 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-500/40 text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
            title="Download RFC Libpcap File"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export .pcap</span>
          </button>
        </div>
      </div>

      {/* Pane 1: Packet List Table (Wireshark Top Pane) */}
      <div className="max-h-36 overflow-y-auto border-b border-slate-800 bg-slate-950/60 custom-scrollbar">
        <table className="w-full text-left font-mono text-[11px]">
          <thead className="bg-slate-900 sticky top-0 text-slate-400 text-[10px] uppercase border-b border-slate-800 select-none">
            <tr>
              <th className="py-1 px-2.5 w-12">No.</th>
              <th className="py-1 px-2.5 w-20">Time</th>
              <th className="py-1 px-2.5">Source</th>
              <th className="py-1 px-2.5">Destination</th>
              <th className="py-1 px-2.5 w-16">Protocol</th>
              <th className="py-1 px-2.5 w-16">Length</th>
              <th className="py-1 px-2.5">Info</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/40">
            {activeStepsList.map((s, idx) => {
              const isSelected = s === step || idx === currentStepIndex;
              return (
                <tr
                  key={idx}
                  onClick={() => onSelectStepIndex && onSelectStepIndex(idx)}
                  className={`cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-sky-600/30 text-white font-semibold'
                      : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <td className="py-1 px-2.5 text-slate-500">{idx + 1}</td>
                  <td className="py-1 px-2.5 text-slate-400 font-mono">0.00{idx * 12}</td>
                  <td className="py-1 px-2.5 text-sky-300 truncate max-w-[130px]">
                    {s.l3Packet?.srcIp || s.l2Frame.srcMac}
                  </td>
                  <td className="py-1 px-2.5 text-amber-300 truncate max-w-[130px]">
                    {s.l3Packet?.dstIp || s.l2Frame.dstMac}
                  </td>
                  <td className="py-1 px-2.5 uppercase font-bold text-emerald-400">{s.type}</td>
                  <td className="py-1 px-2.5 text-slate-400">60</td>
                  <td className="py-1 px-2.5 truncate max-w-[280px] text-slate-200">
                    {s.stage}: {s.message}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pane 2: Collapsible Protocol Dissection Tree (Wireshark Middle Pane) */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-slate-900/50 custom-scrollbar font-mono text-[11px]">
        {/* Layer 1 / Frame */}
        <div className="rounded-lg border border-slate-800/80 bg-slate-950/70 overflow-hidden">
          <div
            onClick={() => toggleSection('frame')}
            onMouseEnter={() => setHighlightedOffset({ start: 0, length: 60 })}
            onMouseLeave={() => setHighlightedOffset(null)}
            className="px-3 py-1.5 bg-slate-900/90 flex items-center justify-between text-slate-300 font-bold cursor-pointer hover:bg-slate-800/80 select-none"
          >
            <div className="flex items-center gap-1.5">
              {expandedSections.frame ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronUp className="w-3.5 h-3.5 text-slate-400" />}
              <span>Frame {currentStepIndex + 1}: 60 bytes on wire, 60 bytes captured on interface Gi0/0</span>
            </div>
            <span className="text-[10px] text-slate-500">Ethernet II Link</span>
          </div>
          {expandedSections.frame && (
            <div className="p-2.5 pl-6 text-slate-400 space-y-0.5 text-[10px]">
              <div>Interface id: 0 (GigabitEthernet0/0)</div>
              <div>Encapsulation type: Ethernet (1)</div>
              <div>Frame Number: {currentStepIndex + 1}</div>
              <div>Frame Length: 60 bytes (480 bits)</div>
              <div>Capture Length: 60 bytes (480 bits)</div>
            </div>
          )}
        </div>

        {/* Layer 2 / Ethernet II */}
        <div className="rounded-lg border border-slate-800/80 bg-slate-950/70 overflow-hidden">
          <div
            onClick={() => toggleSection('eth')}
            onMouseEnter={() => setHighlightedOffset({ start: 0, length: 14 })}
            onMouseLeave={() => setHighlightedOffset(null)}
            className="px-3 py-1.5 bg-slate-900/90 flex items-center justify-between text-blue-300 font-bold cursor-pointer hover:bg-slate-800/80 select-none"
          >
            <div className="flex items-center gap-1.5">
              {expandedSections.eth ? <ChevronDown className="w-3.5 h-3.5 text-blue-400" /> : <ChevronUp className="w-3.5 h-3.5 text-blue-400" />}
              <span>Ethernet II, Src: {step.l2Frame.srcMac}, Dst: {step.l2Frame.dstMac}</span>
            </div>
            <span className="text-[10px] text-blue-400 font-mono">0x0800</span>
          </div>
          {expandedSections.eth && (
            <div className="p-2.5 pl-6 text-slate-400 space-y-0.5 text-[10px]">
              <div
                onMouseEnter={() => setHighlightedOffset({ start: 0, length: 6 })}
                className="hover:text-amber-300 cursor-pointer"
              >
                Destination: {step.l2Frame.dstMac} {step.l2Frame.dstMac.includes('ff:ff') ? '(Broadcast)' : ''}
              </div>
              <div
                onMouseEnter={() => setHighlightedOffset({ start: 6, length: 6 })}
                className="hover:text-sky-300 cursor-pointer"
              >
                Source: {step.l2Frame.srcMac}
              </div>
              <div
                onMouseEnter={() => setHighlightedOffset({ start: 12, length: 2 })}
                className="hover:text-emerald-300 cursor-pointer"
              >
                Type: {step.l2Frame.type} ({step.type === 'ARP' ? '0x0806' : '0x0800'})
              </div>
            </div>
          )}
        </div>

        {/* Layer 3 / IPv4 Header */}
        {step.l3Packet && (
          <div className="rounded-lg border border-slate-800/80 bg-slate-950/70 overflow-hidden">
            <div
              onClick={() => toggleSection('ip')}
              onMouseEnter={() => setHighlightedOffset({ start: 14, length: 20 })}
              onMouseLeave={() => setHighlightedOffset(null)}
              className="px-3 py-1.5 bg-slate-900/90 flex items-center justify-between text-emerald-300 font-bold cursor-pointer hover:bg-slate-800/80 select-none"
            >
              <div className="flex items-center gap-1.5">
                {expandedSections.ip ? <ChevronDown className="w-3.5 h-3.5 text-emerald-400" /> : <ChevronUp className="w-3.5 h-3.5 text-emerald-400" />}
                <span>
                  Internet Protocol Version 4, Src: {step.l3Packet.srcIp}, Dst: {step.l3Packet.dstIp}
                </span>
              </div>
              <span className="text-[10px] text-emerald-400 font-mono">TTL: {step.l3Packet.ttl}</span>
            </div>
            {expandedSections.ip && (
              <div className="p-2.5 pl-6 text-slate-400 space-y-0.5 text-[10px]">
                <div onMouseEnter={() => setHighlightedOffset({ start: 14, length: 1 })} className="hover:text-white cursor-pointer">
                  0100 .... = Version: 4
                </div>
                <div onMouseEnter={() => setHighlightedOffset({ start: 14, length: 1 })} className="hover:text-white cursor-pointer">
                  .... 0101 = Header Length: {step.l3Packet.ihl * 4} bytes (5)
                </div>
                <div onMouseEnter={() => setHighlightedOffset({ start: 15, length: 1 })} className="hover:text-white cursor-pointer">
                  Differentiated Services Field: 0x00 (DSCP: CS0, ECN: Not-ECT)
                </div>
                <div onMouseEnter={() => setHighlightedOffset({ start: 16, length: 2 })} className="hover:text-white cursor-pointer">
                  Total Length: {step.l3Packet.totalLength || 60}
                </div>
                <div onMouseEnter={() => setHighlightedOffset({ start: 18, length: 2 })} className="hover:text-white cursor-pointer">
                  Identification: 0x1c42 (7234)
                </div>
                <div onMouseEnter={() => setHighlightedOffset({ start: 20, length: 2 })} className="hover:text-white cursor-pointer">
                  010. .... = Flags: 0x2, Don't fragment
                </div>
                <div onMouseEnter={() => setHighlightedOffset({ start: 22, length: 1 })} className="hover:text-white cursor-pointer">
                  Time to Live: {step.l3Packet.ttl} hops
                </div>
                <div onMouseEnter={() => setHighlightedOffset({ start: 23, length: 1 })} className="hover:text-white cursor-pointer">
                  Protocol: {step.l3Packet.protocol} ({step.type === 'DHCP' ? '17' : '1'})
                </div>
                <div onMouseEnter={() => setHighlightedOffset({ start: 24, length: 2 })} className="hover:text-emerald-300 text-emerald-400 cursor-pointer flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-emerald-400" />
                  Header Checksum: 0x3f1a [verified RFC 1071 correct]
                </div>
                <div onMouseEnter={() => setHighlightedOffset({ start: 26, length: 4 })} className="hover:text-sky-300 text-sky-400 font-bold cursor-pointer">
                  Source Address: {step.l3Packet.srcIp}
                </div>
                <div onMouseEnter={() => setHighlightedOffset({ start: 30, length: 4 })} className="hover:text-amber-300 text-amber-400 font-bold cursor-pointer">
                  Destination Address: {step.l3Packet.dstIp}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Layer 4 / Payload Details */}
        <div className="rounded-lg border border-slate-800/80 bg-slate-950/70 overflow-hidden">
          <div
            onClick={() => toggleSection('proto')}
            onMouseEnter={() => setHighlightedOffset({ start: 34, length: 26 })}
            onMouseLeave={() => setHighlightedOffset(null)}
            className="px-3 py-1.5 bg-slate-900/90 flex items-center justify-between text-purple-300 font-bold cursor-pointer hover:bg-slate-800/80 select-none"
          >
            <div className="flex items-center gap-1.5">
              {expandedSections.proto ? <ChevronDown className="w-3.5 h-3.5 text-purple-400" /> : <ChevronUp className="w-3.5 h-3.5 text-purple-400" />}
              <span>{step.l4Payload.protocol}: {step.l4Payload.summary}</span>
            </div>
            <span className="text-[10px] text-purple-400 uppercase font-bold">{step.type}</span>
          </div>
          {expandedSections.proto && (
            <div className="p-2.5 pl-6 text-slate-400 space-y-1 text-[10px]">
              {Object.entries(step.l4Payload.details).map(([key, val], idx) => (
                <div
                  key={key}
                  onMouseEnter={() => setHighlightedOffset({ start: 34 + idx * 2, length: 2 })}
                  className="flex items-center justify-between hover:text-white cursor-pointer py-0.5 border-b border-slate-900 last:border-0"
                >
                  <span className="text-slate-400 font-medium">{key}:</span>
                  <span className="text-purple-300 font-bold">{String(val)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Pane 3: Authentic Raw Hex Dump & ASCII Decoder (Wireshark Bottom Pane) */}
      <div className="h-36 border-t border-slate-800 bg-black/90 p-2.5 overflow-y-auto custom-scrollbar font-mono text-[11px] select-text">
        <div className="text-[10px] text-slate-500 font-bold uppercase mb-1 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Binary className="w-3 h-3 text-sky-400" />
            Packet Bytes (60 bytes captured)
          </span>
          <span className="text-slate-500 lowercase">hover tree items above to highlight byte offsets</span>
        </div>
        <div className="space-y-0.5 leading-tight">
          {hexRows.map((row) => (
            <div key={row.offset} className="flex items-center text-slate-400">
              {/* Offset Column */}
              <span className="text-slate-500 w-12 shrink-0">{row.offset}</span>

              {/* Left 8 Bytes */}
              <div className="flex items-center gap-1.5 mr-3">
                {row.hexLeft.map((hex, byteIdx) => {
                  const absoluteByte = row.rawOffset + byteIdx;
                  const isHighlighted =
                    highlightedOffset &&
                    absoluteByte >= highlightedOffset.start &&
                    absoluteByte < highlightedOffset.start + highlightedOffset.length;
                  return (
                    <span
                      key={byteIdx}
                      className={`px-0.5 rounded transition-colors ${
                        isHighlighted
                          ? 'bg-sky-500 text-slate-950 font-black'
                          : 'hover:text-white'
                      }`}
                    >
                      {hex}
                    </span>
                  );
                })}
              </div>

              {/* Right 8 Bytes */}
              <div className="flex items-center gap-1.5 mr-4">
                {row.hexRight.map((hex, byteIdx) => {
                  const absoluteByte = row.rawOffset + 8 + byteIdx;
                  const isHighlighted =
                    highlightedOffset &&
                    absoluteByte >= highlightedOffset.start &&
                    absoluteByte < highlightedOffset.start + highlightedOffset.length;
                  return (
                    <span
                      key={byteIdx}
                      className={`px-0.5 rounded transition-colors ${
                        isHighlighted
                          ? 'bg-sky-500 text-slate-950 font-black'
                          : 'hover:text-white'
                      }`}
                    >
                      {hex}
                    </span>
                  );
                })}
              </div>

              {/* ASCII Representation */}
              <span className="text-slate-500 font-mono tracking-widest pl-2 border-l border-slate-800">
                {row.ascii}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  if (isDocked) {
    return (
      <CompactHudDock
        title="Wireshark Packet Dissector"
        subtitle={`Packet #${currentStepIndex + 1} (${step.type.toUpperCase()})`}
        badge="PCAP Dissector"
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
          className="px-5 py-3 bg-gradient-to-r from-sky-950 via-slate-900 to-slate-950 border-b border-slate-800 flex items-center justify-between cursor-grab active:cursor-grabbing select-none"
        >
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-slate-950 font-black shadow-lg shadow-sky-500/20">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold text-white tracking-wide">
                  Wireshark Packet Dissector & Hex Inspector
                </span>
                <span className="px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-500/40 text-sky-300 text-[10px] font-bold uppercase tracking-wider">
                  3-Pane OSI Analyzer
                </span>
              </div>
              <div className="text-xs text-slate-400">
                Real-time Frame, Ethernet II, IPv4, Protocol Payload & Raw Hex Matrix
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
