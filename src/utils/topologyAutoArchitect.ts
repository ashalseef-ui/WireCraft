import { Device, Link } from '../types/network';

export type ArchitecturePattern = 'spine-leaf' | 'three-tier' | 'wan-ring' | 'grid-snap';

export interface LayoutResult {
  updatedDevices: Device[];
  description: string;
}

/**
 * Automatically calculates aesthetically optimal, standard network engineering
 * coordinates for topology devices based on architectural patterns.
 */
export function applyArchitectureLayout(
  pattern: ArchitecturePattern,
  devices: Device[],
  links: Link[]
): LayoutResult {
  if (devices.length === 0) {
    return { updatedDevices: [], description: 'Canvas has no devices to arrange.' };
  }

  const updatedDevices: Device[] = devices.map((d) => ({ ...d }));

  switch (pattern) {
    case 'spine-leaf': {
      // Clos Architecture:
      // Spines at Y=120, Leaves at Y=280, Endpoints/Servers at Y=460
      const spines = updatedDevices.filter(
        (d) =>
          d.type === 'router' ||
          d.type === 'l3switch' ||
          d.name.toLowerCase().includes('spine')
      );
      const leaves = updatedDevices.filter(
        (d) =>
          (d.type === 'switch' && !spines.includes(d)) ||
          d.name.toLowerCase().includes('leaf')
      );
      const endpoints = updatedDevices.filter(
        (d) => !spines.includes(d) && !leaves.includes(d)
      );

      const arrangeRow = (items: Device[], yPos: number, startX = 180, spacing = 220) => {
        items.forEach((item, idx) => {
          item.x = startX + idx * spacing;
          item.y = yPos;
        });
      };

      const spineSpacing = Math.max(260, Math.floor(1000 / Math.max(1, spines.length)));
      const leafSpacing = Math.max(180, Math.floor(1100 / Math.max(1, leaves.length)));
      const endpointSpacing = Math.max(140, Math.floor(1200 / Math.max(1, endpoints.length)));

      arrangeRow(spines, 130, 240, spineSpacing);
      arrangeRow(leaves, 310, 180, leafSpacing);
      arrangeRow(endpoints, 510, 140, endpointSpacing);

      return {
        updatedDevices,
        description: `Applied Clos Spine-Leaf Data Center layout (${spines.length} spines, ${leaves.length} leaves, ${endpoints.length} endpoints).`,
      };
    }

    case 'three-tier': {
      // Classical Enterprise Hierarchical Campus:
      // Core (Y=110) -> Distribution (Y=290) -> Access (Y=470) -> Endpoints (Y=630)
      const coreRouters = updatedDevices.filter(
        (d) => d.type === 'router' || d.name.toLowerCase().includes('core')
      );
      const distSwitches = updatedDevices.filter(
        (d) =>
          (d.type === 'l3switch' && !coreRouters.includes(d)) ||
          d.name.toLowerCase().includes('dist')
      );
      const accessSwitches = updatedDevices.filter(
        (d) =>
          (d.type === 'switch' && !coreRouters.includes(d) && !distSwitches.includes(d)) ||
          d.name.toLowerCase().includes('acc')
      );
      const endpoints = updatedDevices.filter(
        (d) =>
          !coreRouters.includes(d) &&
          !distSwitches.includes(d) &&
          !accessSwitches.includes(d)
      );

      const arrangeRow = (items: Device[], yPos: number, startX = 200, spacing = 240) => {
        items.forEach((item, idx) => {
          item.x = startX + idx * spacing;
          item.y = yPos;
        });
      };

      arrangeRow(coreRouters, 120, 320, 280);
      arrangeRow(distSwitches, 300, 240, 240);
      arrangeRow(accessSwitches, 480, 180, 200);
      arrangeRow(endpoints, 650, 140, 160);

      return {
        updatedDevices,
        description: `Organized into Enterprise 3-Tier Campus (Core, Distribution, Access, Endpoints).`,
      };
    }

    case 'wan-ring': {
      // Circular / WAN Ring Mesh layout
      const centerX = 550;
      const centerY = 360;
      const radius = Math.min(280, Math.max(160, updatedDevices.length * 28));

      updatedDevices.forEach((device, index) => {
        const angle = (2 * Math.PI * index) / updatedDevices.length - Math.PI / 2;
        device.x = Math.round(centerX + radius * Math.cos(angle));
        device.y = Math.round(centerY + radius * Math.sin(angle));
      });

      return {
        updatedDevices,
        description: `Arranged ${updatedDevices.length} nodes into symmetric WAN Ring Mesh layout.`,
      };
    }

    case 'grid-snap':
    default: {
      // Orthogonal Clean Grid Snap (120px step)
      const cols = Math.ceil(Math.sqrt(updatedDevices.length * 1.5));
      const startX = 160;
      const startY = 140;
      const stepX = 200;
      const stepY = 170;

      updatedDevices.forEach((device, index) => {
        const col = index % cols;
        const row = Math.floor(index / cols);
        device.x = startX + col * stepX;
        device.y = startY + row * stepY;
      });

      return {
        updatedDevices,
        description: `Snapped all nodes to clean orthogonal 200x170px engineering grid.`,
      };
    }
  }
}
