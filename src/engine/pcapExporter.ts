import { SimulationStep } from '../types/network';

/**
  * RFC 1071 Internet Checksum calculation for IPv4 and ICMP headers
  */
function calculateChecksum(bytes: Uint8Array, offset: number, length: number): number {
  let sum = 0;
  for (let i = 0; i < length; i += 2) {
    if (i + 1 < length) {
      sum += (bytes[offset + i] << 8) | bytes[offset + i + 1];
    } else {
      sum += bytes[offset + i] << 8;
    }
  }
  while (sum >> 16) {
    sum = (sum & 0xffff) + (sum >> 16);
  }
  return ~sum & 0xffff;
}

/**
  * Parse MAC address string (e.g. "00:50:56:A1:B2:C3" or "52:54:00:12:34:56") into 6 bytes
  */
function parseMac(macStr?: string, defaultMac = '00:00:00:00:00:00'): Uint8Array {
  const result = new Uint8Array(6);
  const parts = (macStr || defaultMac).split(/[:.-]/);
  for (let i = 0; i < 6; i++) {
    result[i] = parts[i] ? parseInt(parts[i], 16) || 0 : 0;
  }
  return result;
}

/**
  * Parse IPv4 address string (e.g. "192.168.1.1") into 4 bytes
  */
function parseIpv4(ipStr?: string, defaultIp = '0.0.0.0'): Uint8Array {
  const result = new Uint8Array(4);
  const parts = (ipStr || defaultIp).split('.');
  for (let i = 0; i < 4; i++) {
    result[i] = parts[i] ? parseInt(parts[i], 10) || 0 : 0;
  }
  return result;
}

/**
  * Synthesizes a true binary Libpcap (Wireshark-compatible) file from simulation packet steps
  */
export function generatePcapBinary(steps: SimulationStep[]): Uint8Array {
  // 1. Libpcap Global Header (24 bytes)
  // Magic: 0xa1b2c3d4 (Microsecond timestamp resolution)
  // Version: 2.4, thiszone: 0, sigfigs: 0, snaplen: 65535, network: 1 (LINKTYPE_ETHERNET)
  const globalHeader = new Uint8Array(24);
  const ghView = new DataView(globalHeader.buffer);
  ghView.setUint32(0, 0xa1b2c3d4, true); // Little endian magic
  ghView.setUint16(4, 2, true); // Major version 2
  ghView.setUint16(6, 4, true); // Minor version 4
  ghView.setInt32(8, 0, true); // thiszone (GMT)
  ghView.setUint32(12, 0, true); // sigfigs
  ghView.setUint32(16, 65535, true); // snaplen
  ghView.setUint32(20, 1, true); // LINKTYPE_ETHERNET = 1

  const packetBuffers: Uint8Array[] = [];
  const baseTimeSec = Math.floor(Date.now() / 1000) - Math.max(1, steps.length);

  steps.forEach((step, index) => {
    const isArp = step.type === 'ARP';
    const isIcmp = step.type === 'ICMP';
    const isUdp = step.type === 'DHCP' || step.type === 'DNS';

    const srcMac = parseMac(step.l2Frame?.srcMac, '02:00:00:00:00:01');
    const dstMac = parseMac(
      step.status === 'broadcast' ? 'ff:ff:ff:ff:ff:ff' : step.l2Frame?.dstMac,
      'ff:ff:ff:ff:ff:ff'
    );
    const srcIp = parseIpv4(step.l3Packet?.srcIp, '10.0.0.1');
    const dstIp = parseIpv4(
      step.status === 'broadcast' ? '255.255.255.255' : step.l3Packet?.dstIp,
      '255.255.255.255'
    );

    let payload: Uint8Array;

    if (isArp) {
      // ARP Packet (28 bytes)
      payload = new Uint8Array(28);
      const arpView = new DataView(payload.buffer);
      arpView.setUint16(0, 0x0001); // Hardware type: Ethernet
      arpView.setUint16(2, 0x0800); // Protocol type: IPv4
      arpView.setUint8(4, 6); // HW size: 6
      arpView.setUint8(5, 4); // Proto size: 4
      arpView.setUint16(6, step.status === 'reply' ? 0x0002 : 0x0001); // Opcode: Request (1) or Reply (2)
      payload.set(srcMac, 8); // Sender MAC
      payload.set(srcIp, 14); // Sender IP
      payload.set(dstMac, 18); // Target MAC
      payload.set(dstIp, 24); // Target IP
    } else if (isIcmp) {
      // ICMP Echo (8 bytes header + 32 bytes payload = 40 bytes)
      payload = new Uint8Array(40);
      const icmpView = new DataView(payload.buffer);
      const isReply = step.status === 'reply';
      icmpView.setUint8(0, isReply ? 0 : 8); // Type: Echo Reply (0) or Request (8)
      icmpView.setUint8(1, 0); // Code: 0
      icmpView.setUint16(2, 0); // Checksum placeholder
      icmpView.setUint16(4, 0x0001); // Identifier
      icmpView.setUint16(6, index + 1); // Sequence number

      // Fill payload data ("WireCraft ICMP Packet Capture...")
      const icmpPayloadText = `WireCraft-ICMP-Sim-Step-${step.stepIndex || index}`;
      for (let i = 0; i < Math.min(32, icmpPayloadText.length); i++) {
        payload[8 + i] = icmpPayloadText.charCodeAt(i);
      }

      // Calculate ICMP checksum
      const icmpCksum = calculateChecksum(payload, 0, payload.length);
      icmpView.setUint16(2, icmpCksum);
    } else {
      // Standard UDP/Generic Packet (UDP Header 8 bytes + 24 bytes payload = 32 bytes)
      payload = new Uint8Array(32);
      const udpView = new DataView(payload.buffer);
      const srcPort = step.type === 'DHCP' ? 68 : 53;
      const dstPort = step.type === 'DHCP' ? 67 : 53;
      udpView.setUint16(0, srcPort);
      udpView.setUint16(2, dstPort);
      udpView.setUint16(4, 32); // Length
      udpView.setUint16(6, 0); // Checksum optional
      const udpText = `WireCraft-${step.type || 'DATA'}`;
      for (let i = 0; i < Math.min(24, udpText.length); i++) {
        payload[8 + i] = udpText.charCodeAt(i);
      }
    }

    // Build IPv4 Header (20 bytes) if not raw ARP
    let ipHeader: Uint8Array | null = null;
    if (!isArp) {
      ipHeader = new Uint8Array(20);
      const ipView = new DataView(ipHeader.buffer);
      ipView.setUint8(0, 0x45); // IPv4, Header length: 20 bytes (5x4)
      ipView.setUint8(1, 0x00); // DSCP/ECN
      ipView.setUint16(2, 20 + payload.length); // Total Length
      ipView.setUint16(4, 0x1000 + index); // Identification
      ipView.setUint16(6, 0x4000); // Don't Fragment flag
      ipView.setUint8(8, 64); // TTL
      ipView.setUint8(9, isIcmp ? 0x01 : 0x11); // Protocol: ICMP (1) or UDP (17)
      ipView.setUint16(10, 0); // Checksum placeholder
      ipHeader.set(srcIp, 12);
      ipHeader.set(dstIp, 16);

      // Compute IPv4 Header Checksum
      const ipCksum = calculateChecksum(ipHeader, 0, 20);
      ipView.setUint16(10, ipCksum);
    }

    // Ethernet II Header (14 bytes)
    const ethHeader = new Uint8Array(14);
    ethHeader.set(dstMac, 0);
    ethHeader.set(srcMac, 6);
    const ethView = new DataView(ethHeader.buffer);
    ethView.setUint16(12, isArp ? 0x0806 : 0x0800); // EtherType: ARP (0x0806) or IPv4 (0x0800)

    // Assemble complete Ethernet Frame
    const frameLength = 14 + (ipHeader ? ipHeader.length : 0) + payload.length;
    // Pad to minimum Ethernet frame size of 60 bytes (excluding 4-byte FCS)
    const totalFrameLen = Math.max(60, frameLength);
    const frameData = new Uint8Array(totalFrameLen);
    frameData.set(ethHeader, 0);
    if (ipHeader) {
      frameData.set(ipHeader, 14);
      frameData.set(payload, 14 + ipHeader.length);
    } else {
      frameData.set(payload, 14);
    }

    // Libpcap Packet Record Header (16 bytes)
    // ts_sec (4), ts_usec (4), incl_len (4), orig_len (4)
    const pcapPktHeader = new Uint8Array(16);
    const pktHdrView = new DataView(pcapPktHeader.buffer);
    const pktSec = baseTimeSec + Math.floor(index * 0.1);
    const pktUsec = ((index * 100000) % 1000000);

    pktHdrView.setUint32(0, pktSec, true);
    pktHdrView.setUint32(4, pktUsec, true);
    pktHdrView.setUint32(8, totalFrameLen, true); // Included length
    pktHdrView.setUint32(12, totalFrameLen, true); // Original length

    packetBuffers.push(pcapPktHeader);
    packetBuffers.push(frameData);
  });

  // Calculate total byte size
  let totalBytes = globalHeader.length;
  packetBuffers.forEach((buf) => {
    totalBytes += buf.length;
  });

  const fullPcap = new Uint8Array(totalBytes);
  let offset = 0;
  fullPcap.set(globalHeader, offset);
  offset += globalHeader.length;

  packetBuffers.forEach((buf) => {
    fullPcap.set(buf, offset);
    offset += buf.length;
  });

  return fullPcap;
}

/**
  * Generates a downloadable Blob for standard .pcap files
  */
export function generatePcapBlob(steps: SimulationStep[]): Blob {
  const binary = generatePcapBinary(steps);
  return new Blob([binary.buffer as ArrayBuffer], { type: 'application/vnd.tcpdump.pcap' });
}

/**
  * Triggers native browser file download for Wireshark .pcap
  */
export function downloadPcap(steps: SimulationStep[], filename?: string): void {
  if (steps.length === 0) return;
  const blob = generatePcapBlob(steps);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || `wirecraft_capture_${Date.now()}.pcap`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
