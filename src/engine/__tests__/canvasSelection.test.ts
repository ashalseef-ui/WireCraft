import { describe, it, expect } from 'vitest';
import { createDevice } from '../deviceSpecs';
import { Link } from '../../types/network';
import {
  alignSelectedDevices,
  computeFitTransform,
  doesSegmentIntersectRect,
  duplicateSelectedTopology,
  findItemsInMarquee,
  normalizeMarqueeRect,
  selectSimilarTypeDevices,
} from '../../utils/canvasSelection';

describe('Canvas Marquee Selection & Bulk Topology Tools', () => {
  const r1 = createDevice('router', 'R1', 100, 100);
  const sw1 = createDevice('switch', 'SW1', 260, 100);
  const sw2 = createDevice('switch', 'SW2', 420, 250);
  const pc1 = createDevice('pc', 'PC1', 700, 500);
  const devices = [r1, sw1, sw2, pc1];

  const links: Link[] = [
    {
      id: 'l_r1_sw1',
      fromDevice: r1.id,
      fromPort: 'Gi0/0',
      toDevice: sw1.id,
      toPort: 'Fa0/1',
      cable: 'straight',
    },
    {
      id: 'l_sw1_sw2',
      fromDevice: sw1.id,
      fromPort: 'Fa0/2',
      toDevice: sw2.id,
      toPort: 'Fa0/1',
      cable: 'crossover',
    },
    {
      id: 'l_sw2_pc1',
      fromDevice: sw2.id,
      fromPort: 'Fa0/2',
      toDevice: pc1.id,
      toPort: 'eth0',
      cable: 'straight',
    },
  ];

  it('normalizes marquee drag rectangles regardless of drag direction', () => {
    const rect = normalizeMarqueeRect({ x: 350, y: 240 }, { x: 90, y: 80 });
    expect(rect).toEqual({ x1: 90, y1: 80, x2: 350, y2: 240 });
  });

  it('detects segment-vs-box intersection even when endpoints lie outside the marquee', () => {
    // Vertical/diagonal wire crossing center without endpoints inside box
    const rect = { x1: 180, y1: 120, x2: 240, y2: 160 };
    expect(doesSegmentIntersectRect(140, 140, 300, 140, rect)).toBe(true);
    expect(doesSegmentIntersectRect(0, 0, 100, 50, rect)).toBe(false);
  });

  it('finds all enclosed devices and intersecting links in a marquee drag selection', () => {
    // Drag box over R1 and SW1
    const rect = normalizeMarqueeRect({ x: 80, y: 80 }, { x: 360, y: 200 });
    const result = findItemsInMarquee(devices, links, rect);

    expect(result.deviceIds).toEqual([r1.id, sw1.id]);
    expect(result.linkIds).toContain('l_r1_sw1');
    expect(result.linkIds).not.toContain('l_sw2_pc1');
  });

  it('selects all devices matching selected hardware type(s)', () => {
    const selected = selectSimilarTypeDevices(devices, [sw1.id]);
    expect(selected).toEqual([sw1.id, sw2.id]);
  });

  it('duplicates selected devices and internal links while isolating external links', () => {
    const dup = duplicateSelectedTopology(devices, links, [r1.id, sw1.id], { dx: 40, dy: 40 });
    expect(dup.newDevices).toHaveLength(2);
    expect(dup.newDevices[0].name).toBe('R2');
    expect(dup.newDevices[1].name).toBe('SW3');
    expect(dup.newDevices[0].x).toBe(140);
    expect(dup.newDevices[0].y).toBe(140);

    // Only the internal R1<->SW1 link should be duplicated (not SW1<->SW2)
    expect(dup.newLinks).toHaveLength(1);
    expect(dup.newLinks[0].fromDevice).toBe(dup.newDevices[0].id);
    expect(dup.newLinks[0].toDevice).toBe(dup.newDevices[1].id);
  });

  it('aligns and evenly distributes multi-selected devices cleanly', () => {
    const misaligned = [
      { ...r1, x: 103, y: 97 },
      { ...sw1, x: 185, y: 141 },
      { ...sw2, x: 460, y: 118 },
    ];

    const rowAligned = alignSelectedDevices(misaligned, [r1.id, sw1.id, sw2.id], 'row');
    expect(rowAligned[0].y).toBe(rowAligned[1].y);
    expect(rowAligned[1].y).toBe(rowAligned[2].y);
    // Avoid card overlap horizontally
    expect(rowAligned[1].x - rowAligned[0].x).toBeGreaterThanOrEqual(120);

    const distributed = alignSelectedDevices(misaligned, [r1.id, sw1.id, sw2.id], 'distribute');
    const gap1 = distributed[1].x - distributed[0].x;
    const gap2 = distributed[2].x - distributed[1].x;
    expect(Math.abs(gap1 - gap2)).toBeLessThanOrEqual(10);

    const snapped = alignSelectedDevices(misaligned, [r1.id], 'snap-grid');
    expect(snapped[0].x % 20).toBe(0);
    expect(snapped[0].y % 20).toBe(0);
  });

  it('computes viewport fit zoom & pan framing all target devices cleanly', () => {
    const fit = computeFitTransform(devices, 1200, 800);
    expect(fit).not.toBeNull();
    expect(fit!.zoom).toBeGreaterThanOrEqual(0.25);
    expect(fit!.zoom).toBeLessThanOrEqual(1.5);
  });
});
