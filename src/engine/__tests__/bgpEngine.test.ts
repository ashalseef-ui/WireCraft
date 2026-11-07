import { describe, it, expect } from 'vitest';
import { selectBestBgpRoute, evaluateBgpFabric, BgpRouteEntry } from '../bgpEngine';
import { createDevice } from '../deviceSpecs';
import { Device, Link } from '../../types/network';

describe('BGP Path Vector Engine', () => {
  it('prefers route with higher Weight regardless of AS-Path length', () => {
    const candidates: BgpRouteEntry[] = [
      {
        prefix: '10.0.0.0',
        mask: '255.0.0.0',
        asPath: [65001, 65002, 65003],
        origin: 'IGP',
        nextHop: '1.1.1.1',
        metricMed: 0,
        localPref: 100,
        weight: 32768, // Higher weight
        isBest: false,
        advertisedBy: 'R1',
        selectionReason: '',
      },
      {
        prefix: '10.0.0.0',
        mask: '255.0.0.0',
        asPath: [65003], // Shorter AS-Path, but lower weight
        origin: 'IGP',
        nextHop: '2.2.2.2',
        metricMed: 0,
        localPref: 100,
        weight: 0,
        isBest: false,
        advertisedBy: 'R2',
        selectionReason: '',
      },
    ];

    const result = selectBestBgpRoute(candidates);
    expect(result[0].weight).toBe(32768);
    expect(result[0].isBest).toBe(true);
    expect(result[1].isBest).toBe(false);
  });

  it('prefers route with higher Local Preference when Weights are equal', () => {
    const candidates: BgpRouteEntry[] = [
      {
        prefix: '172.16.0.0',
        mask: '255.255.0.0',
        asPath: [65010],
        origin: 'IGP',
        nextHop: '1.1.1.1',
        metricMed: 0,
        localPref: 200, // Higher local-pref
        weight: 0,
        isBest: false,
        advertisedBy: 'Primary-ISP',
        selectionReason: '',
      },
      {
        prefix: '172.16.0.0',
        mask: '255.255.0.0',
        asPath: [65010],
        origin: 'IGP',
        nextHop: '2.2.2.2',
        metricMed: 0,
        localPref: 100,
        weight: 0,
        isBest: false,
        advertisedBy: 'Backup-ISP',
        selectionReason: '',
      },
    ];

    const result = selectBestBgpRoute(candidates);
    expect(result[0].advertisedBy).toBe('Primary-ISP');
    expect(result[0].isBest).toBe(true);
  });

  it('prefers route with shorter AS_PATH when weights and local-pref are equal', () => {
    const candidates: BgpRouteEntry[] = [
      {
        prefix: '192.168.1.0',
        mask: '255.255.255.0',
        asPath: [65001, 65002, 65003],
        origin: 'IGP',
        nextHop: '1.1.1.1',
        metricMed: 0,
        localPref: 100,
        weight: 0,
        isBest: false,
        advertisedBy: 'Transit-A',
        selectionReason: '',
      },
      {
        prefix: '192.168.1.0',
        mask: '255.255.255.0',
        asPath: [65005], // Shorter AS-Path length (1 hop vs 3 hops)
        origin: 'IGP',
        nextHop: '2.2.2.2',
        metricMed: 0,
        localPref: 100,
        weight: 0,
        isBest: false,
        advertisedBy: 'Direct-Peer',
        selectionReason: '',
      },
    ];

    const result = selectBestBgpRoute(candidates);
    expect(result[0].advertisedBy).toBe('Direct-Peer');
    expect(result[0].asPath).toEqual([65005]);
    expect(result[0].isBest).toBe(true);
  });

  it('evaluates BGP fabric peering states across canvas topology', () => {
    const r1 = createDevice('router', 'R1-Edge', 100, 100);
    r1.config.interfaces['Gi0/0'] = {
      name: 'Gi0/0',
      ip: '10.0.0.1',
      mask: '255.255.255.0',
      status: 'up',
      mac: '52:54:00:11:11:11',
      speed: 1000,
    };
    r1.config.bgp = {
      asn: 65001,
      neighbors: [{ ip: '10.0.0.2', remoteAs: 65002 }],
      networks: [{ network: '10.0.0.0', mask: '255.255.255.0' }],
    };

    const r2 = createDevice('router', 'R2-ISP', 300, 100);
    r2.config.interfaces['Gi0/0'] = {
      name: 'Gi0/0',
      ip: '10.0.0.2',
      mask: '255.255.255.0',
      status: 'up',
      mac: '52:54:00:22:22:22',
      speed: 1000,
    };
    r2.config.bgp = {
      asn: 65002,
      neighbors: [{ ip: '10.0.0.1', remoteAs: 65001 }],
      networks: [{ network: '10.0.0.0', mask: '255.255.255.0' }],
    };

    const link: Link = {
      id: 'l1',
      fromDevice: r1.id,
      fromPort: 'Gi0/0',
      toDevice: r2.id,
      toPort: 'Gi0/0',
      cable: 'straight',
    };

    const report = evaluateBgpFabric([r1, r2], [link]);
    expect(report.totalAutonomousSystems).toBe(2);
    expect(report.autonomousSystems).toContain(65001);
    expect(report.autonomousSystems).toContain(65002);
    expect(report.activePeers.some((p) => p.state === 'Established')).toBe(true);
  });
});
