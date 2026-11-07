import { describe, it, expect } from 'vitest';
import { createSrv6Topology, createRocev2AiTopology, evaluateNextGenSuite } from '../protocols/nextGenSuiteEngine';

describe('Next-Gen Innovation Suite Engine', () => {
  it('creates SRv6 5G Telco Core topology with IPv6 locator & SID behaviors', () => {
    const topo = createSrv6Topology();
    expect(topo.devices.length).toBe(4);
    expect(topo.links.length).toBe(4);

    const pe1 = topo.devices.find((d) => d.name === 'SRv6-Ingress-PE1');
    expect(pe1).toBeDefined();
    expect(pe1?.config.srv6?.enabled).toBe(true);
    expect(pe1?.config.srv6?.sids?.length).toBeGreaterThan(0);
  });

  it('creates NVIDIA AI GPU Cluster RoCEv2 Lossless Ethernet topology', () => {
    const topo = createRocev2AiTopology();
    expect(topo.devices.length).toBe(4); // 1 Arista Switch + 3 GPU Nodes
    expect(topo.links.length).toBe(3);
  });

  it('evaluates Next-Gen Suite telemetry metrics', () => {
    const suite = evaluateNextGenSuite();
    expect(suite.srv6Status.activeLocatorsCount).toBeGreaterThan(0);
    expect(suite.ebpfStatus.hook).toBe('XDP_DRV');
    expect(suite.pqcStatus.algorithm).toContain('Kyber-1024');
    expect(suite.rocev2Status.rdmaThroughputGbps).toBe(800);
    expect(suite.wifi7Status.bondedChannelWidthMhz).toBe(320);
  });
});
