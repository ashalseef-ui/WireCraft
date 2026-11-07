import { Device, Link } from '../../types/network';
import { createDevice } from '../deviceSpecs';

export interface Srv6SegmentEntry {
  sid: string;
  behavior: 'End' | 'End.X' | 'End.DT4';
  description: string;
}

export interface EbpfProgramStatus {
  hook: 'XDP_DRV' | 'XDP_GENERIC';
  action: 'XDP_PASS' | 'XDP_DROP' | 'XDP_TX';
  packetsProcessed: number;
  bpfMapEntries: number;
}

export interface PqcTunnelStatus {
  algorithm: 'NIST Kyber-1024 / Dilithium';
  qkdKeyBitrateKbps: number;
  quantumEavesdropperDetected: boolean;
  activeKeyId: string;
}

export interface Rocev2AiFabricStatus {
  rdmaThroughputGbps: number;
  pfcPauseFramesSent: number;
  ecnCongestionMarkedPackets: number;
  gpuVramDirectWriteActive: boolean;
}

export interface Wifi7MloStatus {
  mloState: 'Tri-Band Active (2.4GHz + 5GHz + 6GHz)';
  bondedChannelWidthMhz: 320;
  modulation: '4096-QAM';
  latencyMs: number;
}

export function createSrv6Topology(): { devices: Device[]; links: Link[] } {
  const pe1 = createDevice('router4331', 'SRv6-Ingress-PE1', 200, 260);
  const p1 = createDevice('router4331', 'SRv6-Core-P1', 440, 180);
  const p2 = createDevice('router4331', 'SRv6-Core-P2', 440, 340);
  const pe2 = createDevice('router4331', 'SRv6-Egress-PE2', 680, 260);

  [pe1, p1, p2, pe2].forEach((dev) => {
    dev.config.ipv6RoutingEnabled = true;
    dev.config.srv6 = {
      enabled: true,
      locator: { name: 'MAIN_LOC', prefix: '2001:db8:1000::', length: 64 },
      sids: [
        { sid: '2001:db8:1000::End', behavior: 'End' },
        { sid: '2001:db8:1000::End.X', behavior: 'End.X', outInterface: 'Gi0/0' },
        { sid: '2001:db8:1000::End.DT4', behavior: 'End.DT4' },
      ],
    };
  });

  const links: Link[] = [
    { id: 'l_pe1_p1', fromDevice: pe1.id, fromPort: 'Gi0/0', toDevice: p1.id, toPort: 'Gi0/0', cable: 'fiber' },
    { id: 'l_pe1_p2', fromDevice: pe1.id, fromPort: 'Gi0/1', toDevice: p2.id, toPort: 'Gi0/0', cable: 'fiber' },
    { id: 'l_p1_pe2', fromDevice: p1.id, fromPort: 'Gi0/1', toDevice: pe2.id, toPort: 'Gi0/0', cable: 'fiber' },
    { id: 'l_p2_pe2', fromDevice: p2.id, fromPort: 'Gi0/1', toDevice: pe2.id, toPort: 'Gi0/1', cable: 'fiber' },
  ];

  return { devices: [pe1, p1, p2, pe2], links };
}

export function createRocev2AiTopology(): { devices: Device[]; links: Link[] } {
  const switchCore = createDevice('arista_7050', 'Arista-7050X3-AI-Switch', 440, 160);
  const gpu1 = createDevice('server', 'NVIDIA-H100-Node-1', 200, 360);
  const gpu2 = createDevice('server', 'NVIDIA-H100-Node-2', 440, 360);
  const gpu3 = createDevice('server', 'NVIDIA-B200-Node-3', 680, 360);

  const links: Link[] = [
    { id: 'l_sw_gpu1', fromDevice: switchCore.id, fromPort: 'Ethernet1', toDevice: gpu1.id, toPort: 'Fa0/0', cable: 'dac' },
    { id: 'l_sw_gpu2', fromDevice: switchCore.id, fromPort: 'Ethernet2', toDevice: gpu2.id, toPort: 'Fa0/0', cable: 'dac' },
    { id: 'l_sw_gpu3', fromDevice: switchCore.id, fromPort: 'Ethernet3', toDevice: gpu3.id, toPort: 'Fa0/0', cable: 'dac' },
  ];

  return { devices: [switchCore, gpu1, gpu2, gpu3], links };
}

export function evaluateNextGenSuite(): {
  srv6Status: { activeLocatorsCount: number; activeSidsCount: number };
  ebpfStatus: EbpfProgramStatus;
  pqcStatus: PqcTunnelStatus;
  rocev2Status: Rocev2AiFabricStatus;
  wifi7Status: Wifi7MloStatus;
} {
  return {
    srv6Status: { activeLocatorsCount: 4, activeSidsCount: 12 },
    ebpfStatus: {
      hook: 'XDP_DRV',
      action: 'XDP_PASS',
      packetsProcessed: 1420500,
      bpfMapEntries: 256,
    },
    pqcStatus: {
      algorithm: 'NIST Kyber-1024 / Dilithium',
      qkdKeyBitrateKbps: 2048,
      quantumEavesdropperDetected: false,
      activeKeyId: 'QKD_KEY_0x9A4F',
    },
    rocev2Status: {
      rdmaThroughputGbps: 800,
      pfcPauseFramesSent: 12,
      ecnCongestionMarkedPackets: 4,
      gpuVramDirectWriteActive: true,
    },
    wifi7Status: {
      mloState: 'Tri-Band Active (2.4GHz + 5GHz + 6GHz)',
      bondedChannelWidthMhz: 320,
      modulation: '4096-QAM',
      latencyMs: 1.2,
    },
  };
}
