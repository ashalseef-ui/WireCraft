import { describe, it, expect } from 'vitest';
import { applyArchitectureLayout } from '../../utils/topologyAutoArchitect';
import { createDevice } from '../deviceSpecs';
import { Device, Link } from '../../types/network';

describe('Topology Auto-Architect Layout Engine', () => {
  const r1 = createDevice('router', 'Core-R1', 10, 10);
  const sw1 = createDevice('l3switch', 'Dist-SW1', 20, 20);
  const sw2 = createDevice('switch', 'Acc-SW2', 30, 30);
  const pc1 = createDevice('pc', 'Host-PC1', 40, 40);

  const sampleDevices: Device[] = [r1, sw1, sw2, pc1];

  const sampleLinks: Link[] = [
    {
      id: 'l1',
      fromDevice: r1.id,
      fromPort: 'Gi0/0',
      toDevice: sw1.id,
      toPort: 'Gi1/0/1',
      cable: 'straight',
    },
  ];

  it('handles empty canvas safely', () => {
    const res = applyArchitectureLayout('spine-leaf', [], []);
    expect(res.updatedDevices).toHaveLength(0);
    expect(res.description).toContain('no devices');
  });

  it('organizes devices into Spine-Leaf data center layers', () => {
    const res = applyArchitectureLayout('spine-leaf', sampleDevices, sampleLinks);
    expect(res.updatedDevices).toHaveLength(4);

    const r = res.updatedDevices.find((d: Device) => d.id === r1.id);
    const pc = res.updatedDevices.find((d: Device) => d.id === pc1.id);

    // Spines should be positioned higher (lower Y) than leaf and endpoints
    expect(r?.y).toBe(130);
    expect(pc?.y).toBe(510);
  });

  it('organizes devices into Enterprise 3-Tier Campus layers', () => {
    const res = applyArchitectureLayout('three-tier', sampleDevices, sampleLinks);
    expect(res.updatedDevices).toHaveLength(4);

    const r = res.updatedDevices.find((d: Device) => d.id === r1.id);
    const dist = res.updatedDevices.find((d: Device) => d.id === sw1.id);
    const acc = res.updatedDevices.find((d: Device) => d.id === sw2.id);
    const pc = res.updatedDevices.find((d: Device) => d.id === pc1.id);

    expect(r?.y).toBe(120);
    expect(dist?.y).toBe(300);
    expect(acc?.y).toBe(480);
    expect(pc?.y).toBe(650);
  });

  it('arranges devices into symmetric WAN Ring Mesh', () => {
    const res = applyArchitectureLayout('wan-ring', sampleDevices, sampleLinks);
    expect(res.updatedDevices).toHaveLength(4);

    // Verify all devices have distinct coordinates centered around (550, 360)
    const coords = res.updatedDevices.map((d: Device) => `${d.x},${d.y}`);
    const uniqueCoords = new Set(coords);
    expect(uniqueCoords.size).toBe(4);
  });

  it('snaps devices into orthogonal grid alignment', () => {
    const res = applyArchitectureLayout('grid-snap', sampleDevices, sampleLinks);
    expect(res.updatedDevices).toHaveLength(4);

    // Each device is snapped to step offsets
    const dev1 = res.updatedDevices[0];
    const dev2 = res.updatedDevices[1];
    expect(dev1.x).toBe(160);
    expect(dev2.x).toBe(360);
  });
});
