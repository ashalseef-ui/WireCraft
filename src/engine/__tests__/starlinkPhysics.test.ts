import { describe, it, expect } from 'vitest';
import { calculateLinkPhysics, MEDIUM_PROPERTIES } from '../physicsEngine';
import { createStarlinkMeshTopology, calculateOrbitalState } from '../starlinkMeshEngine';
import { createInterplanetaryTopology, calculateInterplanetaryMetrics } from '../interplanetaryEngine';
import { Link } from '../../types/network';

describe('Elon Physics & Starlink Engine', () => {
  it('calculates speed-of-light photon propagation delay accurately', () => {
    const dummyLink: Link = {
      id: 'link_space_1',
      fromDevice: 'sat-101',
      fromPort: 'Gi0/0',
      toDevice: 'sat-102',
      toPort: 'Gi0/0',
      cable: 'fiber',
    };

    // 1,000 km in space vacuum laser (c = ~299,792 km/s)
    const physics = calculateLinkPhysics(dummyLink, 1000);

    expect(physics.medium).toBe('laser');
    expect(physics.speedOfLightRatio).toBe(1.0); // 1.0c
    expect(physics.propagationDelayMs).toBeGreaterThan(3.3);
    expect(physics.propagationDelayMs).toBeLessThan(3.4);
    expect(physics.attenuationDb).toBeLessThan(2);
  });

  it('generates complete Starlink LEO Laser Mesh topology with ground stations', () => {
    const topo = createStarlinkMeshTopology();
    expect(topo.devices.length).toBe(7);
    expect(topo.links.length).toBe(7);

    const satNames = topo.devices.map((d) => d.name);
    expect(satNames).toContain('Starlink-Sat101');
    expect(satNames).toContain('Starbase-GroundStation');
    expect(satNames).toContain('Starship-Mars-Relay');
  });

  it('calculates dynamic orbital state and executes AI autopilot logs', () => {
    const topo = createStarlinkMeshTopology();
    const result = calculateOrbitalState(topo.devices, topo.links, 10, true);

    expect(result.stats.activeSpaceLasers).toBeGreaterThan(0);
    expect(result.stats.totalSpaceDistanceKm).toBeGreaterThan(1000);
    expect(result.linkPhysicsMap.size).toBe(topo.links.length);
  });

  it('calculates Earth-Mars planetary alignment and Neuralink telemetry', () => {
    const topo = createInterplanetaryTopology();
    expect(topo.devices.length).toBe(6);
    expect(topo.links.length).toBe(5);

    const metrics = calculateInterplanetaryMetrics(30);
    expect(metrics.earthMarsDistanceKm).toBeGreaterThan(50000000);
    expect(metrics.earthMarsLightTimeMin).toBeGreaterThan(3);
    expect(metrics.neuralinkSpikeRateHz).toBeGreaterThan(500);
  });
});
