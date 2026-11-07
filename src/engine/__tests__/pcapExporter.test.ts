import { describe, it, expect } from 'vitest';
import { generatePcapBinary, generatePcapBlob } from '../pcapExporter';
import { SimulationStep } from '../../types/network';

describe('Wireshark Libpcap Packet Exporter', () => {
  const dummySteps: SimulationStep[] = [
    {
      id: 'step_1',
      stepIndex: 0,
      totalSteps: 2,
      type: 'ARP',
      stage: 'ARP Request',
      fromDeviceId: 'pc1',
      toDeviceId: 'r1',
      fromPort: 'Fa0/0',
      toPort: 'Gi0/0',
      status: 'broadcast',
      message: 'Who has 192.168.1.1? Tell 192.168.1.10',
      l2Frame: {
        preamble: '',
        srcMac: '00:50:79:66:68:01',
        dstMac: 'ff:ff:ff:ff:ff:ff',
        type: '0x0806 (ARP)',
      },
      l3Packet: {
        version: 4,
        ihl: 5,
        tos: 0,
        totalLength: 28,
        ttl: 64,
        protocol: 'ARP',
        srcIp: '192.168.1.10',
        dstIp: '192.168.1.1',
      },
      l4Payload: { protocol: 'ARP', summary: 'ARP Request', details: {} },
    },
    {
      id: 'step_2',
      stepIndex: 1,
      totalSteps: 2,
      type: 'ICMP',
      stage: 'Echo Request',
      fromDeviceId: 'pc1',
      toDeviceId: 'r1',
      fromPort: 'Fa0/0',
      toPort: 'Gi0/0',
      status: 'forward',
      message: 'ICMP Echo Request',
      l2Frame: {
        preamble: '',
        srcMac: '00:50:79:66:68:01',
        dstMac: '00:50:79:66:68:02',
        type: '0x0800 (IPv4)',
      },
      l3Packet: {
        version: 4,
        ihl: 5,
        tos: 0,
        totalLength: 84,
        ttl: 64,
        protocol: 'ICMP',
        srcIp: '192.168.1.10',
        dstIp: '192.168.1.1',
      },
      l4Payload: { protocol: 'ICMP', summary: 'Echo Request', details: {} },
    },
  ];

  it('generates a valid Libpcap file with the standard 24-byte global header', () => {
    const binary = generatePcapBinary(dummySteps);
    expect(binary.length).toBeGreaterThan(24);

    const view = new DataView(binary.buffer);
    // Libpcap magic number: 0xa1b2c3d4 (little endian)
    expect(view.getUint32(0, true)).toBe(0xa1b2c3d4);
    // Version 2.4
    expect(view.getUint16(4, true)).toBe(2);
    expect(view.getUint16(6, true)).toBe(4);
    // Linktype: 1 (Ethernet)
    expect(view.getUint32(20, true)).toBe(1);
  });

  it('generates a valid binary Blob with MIME application/vnd.tcpdump.pcap', () => {
    const blob = generatePcapBlob(dummySteps);
    expect(blob).toBeDefined();
    expect(blob.type).toBe('application/vnd.tcpdump.pcap');
    expect(blob.size).toBeGreaterThan(100);
  });
});
