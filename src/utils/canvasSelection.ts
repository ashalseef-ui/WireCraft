import { Device, Link } from '../types/network';
import { deepClone } from './deepClone';

export const DEVICE_CARD_WIDTH = 84;
export const DEVICE_CARD_HEIGHT = 82;

export type CanvasToolMode = 'select' | 'pan';

export interface MarqueeRect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export function normalizeMarqueeRect(
  start: { x: number; y: number },
  end: { x: number; y: number }
): MarqueeRect {
  return {
    x1: Math.min(start.x, end.x),
    y1: Math.min(start.y, end.y),
    x2: Math.max(start.x, end.x),
    y2: Math.max(start.y, end.y),
  };
}

export function doesDeviceIntersectRect(dev: Device, rect: MarqueeRect): boolean {
  const dx1 = dev.x;
  const dy1 = dev.y;
  const dx2 = dev.x + DEVICE_CARD_WIDTH;
  const dy2 = dev.y + DEVICE_CARD_HEIGHT;
  return dx1 <= rect.x2 && dx2 >= rect.x1 && dy1 <= rect.y2 && dy2 >= rect.y1;
}

/**
 * Liang-Barsky parametric segment-vs-AABB intersection test.
 * Returns true if any portion of segment (x1,y1)->(x2,y2) overlaps rect.
 */
export function doesSegmentIntersectRect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rect: MarqueeRect
): boolean {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const p = [-dx, dx, -dy, dy];
  const q = [x1 - rect.x1, rect.x2 - x1, y1 - rect.y1, rect.y2 - y1];

  let tMin = 0;
  let tMax = 1;

  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) {
      if (q[i] < 0) return false;
    } else {
      const t = q[i] / p[i];
      if (p[i] < 0) {
        if (t > tMax) return false;
        if (t > tMin) tMin = t;
      } else {
        if (t < tMin) return false;
        if (t < tMax) tMax = t;
      }
    }
  }

  return tMin <= tMax;
}

export function findItemsInMarquee(
  devices: Device[],
  links: Link[],
  rect: MarqueeRect
): { deviceIds: string[]; linkIds: string[] } {
  const deviceById = new Map(devices.map((d) => [d.id, d]));
  const matchedDeviceIds = devices
    .filter((d) => doesDeviceIntersectRect(d, rect))
    .map((d) => d.id);
  const matchedDeviceSet = new Set(matchedDeviceIds);

  const matchedLinkIds: string[] = [];
  for (const link of links) {
    if (matchedDeviceSet.has(link.fromDevice) && matchedDeviceSet.has(link.toDevice)) {
      matchedLinkIds.push(link.id);
      continue;
    }
    const devA = deviceById.get(link.fromDevice);
    const devB = deviceById.get(link.toDevice);
    if (!devA || !devB) continue;

    const ax = devA.x + DEVICE_CARD_WIDTH / 2;
    const ay = devA.y + DEVICE_CARD_HEIGHT / 2;
    const bx = devB.x + DEVICE_CARD_WIDTH / 2;
    const by = devB.y + DEVICE_CARD_HEIGHT / 2;

    if (doesSegmentIntersectRect(ax, ay, bx, by, rect)) {
      matchedLinkIds.push(link.id);
    }
  }

  return { deviceIds: matchedDeviceIds, linkIds: matchedLinkIds };
}

export function selectSimilarTypeDevices(
  devices: Device[],
  seedDeviceIds: string[]
): string[] {
  const seedSet = new Set(seedDeviceIds);
  const types = new Set(
    devices.filter((d) => seedSet.has(d.id)).map((d) => d.type)
  );
  if (types.size === 0) return [];
  return devices.filter((d) => types.has(d.type)).map((d) => d.id);
}

export type AlignMode = 'row' | 'col' | 'distribute' | 'snap-grid';

export function alignSelectedDevices(
  devices: Device[],
  selectedIds: string[],
  mode: AlignMode
): Device[] {
  if (selectedIds.length === 0) return devices;
  const selectedSet = new Set(selectedIds);
  const selectedDevs = devices.filter((d) => selectedSet.has(d.id));
  if (selectedDevs.length === 0) return devices;

  const snap10 = (v: number) => Math.round(v / 10) * 10;
  const snap20 = (v: number) => Math.round(v / 20) * 20;

  const updates = new Map<string, { x: number; y: number }>();

  if (mode === 'snap-grid') {
    for (const d of selectedDevs) {
      updates.set(d.id, { x: snap20(d.x), y: snap20(d.y) });
    }
  } else if (mode === 'row') {
    const avgY = snap10(
      selectedDevs.reduce((sum, d) => sum + d.y, 0) / selectedDevs.length
    );
    const sorted = [...selectedDevs].sort((a, b) => a.x - b.x);
    let cursorX = snap10(sorted[0].x);
    for (let i = 0; i < sorted.length; i++) {
      const dev = sorted[i];
      // Prevent overlapping cards horizontally while preserving relative order
      const desiredX = snap10(dev.x);
      const nextX = i === 0 ? desiredX : Math.max(desiredX, cursorX + 120);
      updates.set(dev.id, { x: nextX, y: avgY });
      cursorX = nextX;
    }
  } else if (mode === 'col') {
    const avgX = snap10(
      selectedDevs.reduce((sum, d) => sum + d.x, 0) / selectedDevs.length
    );
    const sorted = [...selectedDevs].sort((a, b) => a.y - b.y);
    let cursorY = snap10(sorted[0].y);
    for (let i = 0; i < sorted.length; i++) {
      const dev = sorted[i];
      const desiredY = snap10(dev.y);
      const nextY = i === 0 ? desiredY : Math.max(desiredY, cursorY + 110);
      updates.set(dev.id, { x: avgX, y: nextY });
      cursorY = nextY;
    }
  } else if (mode === 'distribute' && selectedDevs.length >= 3) {
    const minX = Math.min(...selectedDevs.map((d) => d.x));
    const maxX = Math.max(...selectedDevs.map((d) => d.x));
    const minY = Math.min(...selectedDevs.map((d) => d.y));
    const maxY = Math.max(...selectedDevs.map((d) => d.y));

    if (maxX - minX >= maxY - minY) {
      const sorted = [...selectedDevs].sort((a, b) => a.x - b.x);
      const span = Math.max(maxX - minX, (sorted.length - 1) * 140);
      const step = span / (sorted.length - 1);
      sorted.forEach((d, idx) => {
        updates.set(d.id, { x: snap10(minX + idx * step), y: d.y });
      });
    } else {
      const sorted = [...selectedDevs].sort((a, b) => a.y - b.y);
      const span = Math.max(maxY - minY, (sorted.length - 1) * 120);
      const step = span / (sorted.length - 1);
      sorted.forEach((d, idx) => {
        updates.set(d.id, { x: d.x, y: snap10(minY + idx * step) });
      });
    }
  }

  return devices.map((d) => {
    const pos = updates.get(d.id);
    return pos ? { ...d, x: pos.x, y: pos.y } : d;
  });
}

function generateUniqueCloneName(baseName: string, existingNames: Set<string>): string {
  const match = baseName.match(/^(.*?)(\d+)$/);
  if (match) {
    const prefix = match[1];
    let num = parseInt(match[2], 10) + 1;
    let candidate = `${prefix}${num}`;
    while (existingNames.has(candidate.toLowerCase())) {
      num += 1;
      candidate = `${prefix}${num}`;
    }
    return candidate;
  }

  let copyIdx = 1;
  let candidate = `${baseName}-copy`;
  while (existingNames.has(candidate.toLowerCase())) {
    copyIdx += 1;
    candidate = `${baseName}-copy${copyIdx}`;
  }
  return candidate;
}

export function duplicateSelectedTopology(
  devices: Device[],
  links: Link[],
  selectedDeviceIds: string[],
  offset: { dx: number; dy: number } = { dx: 40, dy: 40 }
): {
  newDevices: Device[];
  newLinks: Link[];
  newDeviceIds: string[];
  newLinkIds: string[];
} {
  if (selectedDeviceIds.length === 0) {
    return { newDevices: [], newLinks: [], newDeviceIds: [], newLinkIds: [] };
  }

  const selectedSet = new Set(selectedDeviceIds);
  const existingNames = new Set(devices.map((d) => d.name.toLowerCase()));
  const idMap = new Map<string, string>();
  const newDevices: Device[] = [];
  const stamp = Date.now().toString(36);

  devices.forEach((orig, idx) => {
    if (!selectedSet.has(orig.id)) return;
    const cloned = deepClone(orig);
    const newId = `dev_${stamp}_${idx}_${Math.random().toString(36).slice(2, 6)}`;
    const newName = generateUniqueCloneName(orig.name, existingNames);
    existingNames.add(newName.toLowerCase());

    idMap.set(orig.id, newId);
    cloned.id = newId;
    cloned.name = newName;
    cloned.config.hostname = newName;
    cloned.x = Math.round((orig.x + offset.dx) / 10) * 10;
    cloned.y = Math.round((orig.y + offset.dy) / 10) * 10;
    newDevices.push(cloned);
  });

  const newLinks: Link[] = [];
  links.forEach((origLink, idx) => {
    const mappedFrom = idMap.get(origLink.fromDevice);
    const mappedTo = idMap.get(origLink.toDevice);
    if (!mappedFrom || !mappedTo) return;

    const newLinkId = `link_${stamp}_${idx}_${Math.random().toString(36).slice(2, 6)}`;
    newLinks.push({
      ...deepClone(origLink),
      id: newLinkId,
      fromDevice: mappedFrom,
      toDevice: mappedTo,
    });
  });

  return {
    newDevices,
    newLinks,
    newDeviceIds: newDevices.map((d) => d.id),
    newLinkIds: newLinks.map((l) => l.id),
  };
}

export function computeFitTransform(
  targetDevices: Device[],
  viewportWidth: number,
  viewportHeight: number,
  padding = 96
): { zoom: number; pan: { x: number; y: number } } | null {
  if (targetDevices.length === 0 || viewportWidth <= 0 || viewportHeight <= 0) {
    return null;
  }

  const minX = Math.min(...targetDevices.map((d) => d.x));
  const minY = Math.min(...targetDevices.map((d) => d.y));
  const maxX = Math.max(...targetDevices.map((d) => d.x + DEVICE_CARD_WIDTH));
  const maxY = Math.max(...targetDevices.map((d) => d.y + DEVICE_CARD_HEIGHT));

  const contentW = Math.max(120, maxX - minX);
  const contentH = Math.max(120, maxY - minY);
  const availW = Math.max(160, viewportWidth - padding * 2);
  const availH = Math.max(160, viewportHeight - padding * 2);

  const rawZoom = Math.min(availW / contentW, availH / contentH);
  const zoom = Math.min(1.5, Math.max(0.25, +rawZoom.toFixed(2)));

  const centerWorldX = (minX + maxX) / 2;
  const centerWorldY = (minY + maxY) / 2;

  return {
    zoom,
    pan: {
      x: Math.round(viewportWidth / 2 - centerWorldX * zoom),
      y: Math.round(viewportHeight / 2 - centerWorldY * zoom),
    },
  };
}
