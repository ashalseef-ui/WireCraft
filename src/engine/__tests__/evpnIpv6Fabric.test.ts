import { describe, it, expect } from 'vitest';
import { createEvpnIpv6FabricTopology, evaluateEvpnIpv6Fabric } from '../protocols/evpnIpv6Engine';

describe('Data Center EVPN-VXLAN & Dual-Stack IPv6 Fabric Engine', () => {
  it('builds full Nexus 9000 Spine-Leaf fabric with VTEPs and Distributed Anycast Gateway', () => {
    const fabric = createEvpnIpv6FabricTopology();

    expect(fabric.devices.length).toBe(8); // 2 Spines + 2 Leaves + 4 Hosts
    expect(fabric.links.length).toBe(8); // 4 Spine-Leaf links + 4 Access links

    const leaf1 = fabric.devices.find((d) => d.name === 'Leaf1-VTEP101');
    expect(leaf1).toBeDefined();
    expect(leaf1?.config.vxlan).toBeDefined();
    expect(leaf1?.config.vxlan?.nveInterface).toBe('nve1');
    expect(leaf1?.config.bgp?.evpnRoutes?.length).toBeGreaterThan(0);
  });

  it('evaluates EVPN MP-BGP Type-2/Type-5 routes and IPv6 SLAAC status', () => {
    const fabric = createEvpnIpv6FabricTopology();
    const stats = evaluateEvpnIpv6Fabric(fabric.devices);

    expect(stats.vtepPeersCount).toBeGreaterThan(0);
    expect(stats.evpnType2RoutesCount).toBeGreaterThan(0);
    expect(stats.evpnType5RoutesCount).toBeGreaterThan(0);
    expect(stats.ipv6SlaacActiveDevices).toBeGreaterThan(0);
    expect(stats.distributedAnycastGwIp).toContain('10.10.10.1');
  });
});
