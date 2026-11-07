import { Device, Link } from '../types/network';
import { createDevice } from './deviceSpecs';
import { calculateLinkPhysics, LinkPhysicsInfo } from './physicsEngine';

export interface SatelliteOrbitState {
  id: string;
  name: string;
  plane: 'Plane-A' | 'Plane-B' | 'Ground' | 'DeepSpace';
  altitudeKm: number;
  velocityKmS: number;
  orbitalAngleDeg: number;
  laserOpticsPowerDbm: number;
}

export interface AutopilotLogEvent {
  id: string;
  timestamp: string;
  severity: 'INFO' | 'SUCCESS' | 'WARN' | 'HEAL';
  source: string;
  message: string;
}

export const STARLINK_SAT_SPECS: Record<string, SatelliteOrbitState> = {
  'sat-101': {
    id: 'sat-101',
    name: 'Starlink-Sat101 (Plane A)',
    plane: 'Plane-A',
    altitudeKm: 550,
    velocityKmS: 7.81,
    orbitalAngleDeg: 12,
    laserOpticsPowerDbm: 24.5,
  },
  'sat-102': {
    id: 'sat-102',
    name: 'Starlink-Sat102 (Plane A)',
    plane: 'Plane-A',
    altitudeKm: 550,
    velocityKmS: 7.81,
    orbitalAngleDeg: 45,
    laserOpticsPowerDbm: 24.2,
  },
  'sat-201': {
    id: 'sat-201',
    name: 'Starlink-Sat201 (Plane B)',
    plane: 'Plane-B',
    altitudeKm: 560,
    velocityKmS: 7.8,
    orbitalAngleDeg: 102,
    laserOpticsPowerDbm: 25.0,
  },
  'sat-202': {
    id: 'sat-202',
    name: 'Starlink-Sat202 (Plane B)',
    plane: 'Plane-B',
    altitudeKm: 560,
    velocityKmS: 7.8,
    orbitalAngleDeg: 135,
    laserOpticsPowerDbm: 24.8,
  },
};

/**
  * Generates the Elon Physics Edition: Starlink LEO Optical Laser Mesh Topology
  */
export function createStarlinkMeshTopology(): { devices: Device[]; links: Link[] } {
  // Satellites
  const sat101 = createDevice('router', 'Starlink-Sat101', 320, 120);
  const sat102 = createDevice('router', 'Starlink-Sat102', 620, 120);
  const sat201 = createDevice('router', 'Starlink-Sat201', 320, 300);
  const sat202 = createDevice('router', 'Starlink-Sat202', 620, 300);

  // Ground Stations & Endpoints
  const starbase = createDevice('router4331', 'Starbase-GroundStation', 180, 500);
  const capeGateway = createDevice('router4331', 'Cape-Gateway', 760, 500);
  const marsGateway = createDevice('server', 'Starship-Mars-Relay', 470, 50);

  // Configure Satellites OS & OSPF / BGP Routing
  [sat101, sat102, sat201, sat202].forEach((sat, i) => {
    sat.config.hostname = sat.name;
    sat.config.interfaces['Gi0/0'].status = 'up';
    sat.config.interfaces['Gi0/0'].ip = `10.100.${i + 1}.1`;
    sat.config.interfaces['Gi0/0'].mask = '255.255.255.0';

    sat.config.interfaces['Gi0/1'].status = 'up';
    sat.config.interfaces['Gi0/1'].ip = `10.100.${i + 1}0.1`;
    sat.config.interfaces['Gi0/1'].mask = '255.255.255.0';

    sat.config.interfaces['Gi0/2'].status = 'up';
    sat.config.interfaces['Gi0/2'].ip = `10.200.${i + 1}.1`;
    sat.config.interfaces['Gi0/2'].mask = '255.255.255.0';

    sat.config.ospf = {
      processId: 1,
      routerId: `1.1.1.${i + 1}`,
      networks: [{ network: '10.0.0.0', wildcard: '0.255.255.255', area: 0 }],
    };
  });

  // Ground Stations
  const sbPort = starbase.config.interfaces['Gi0/0'] || Object.values(starbase.config.interfaces)[0];
  if (sbPort) {
    sbPort.ip = '10.100.1.2';
    sbPort.mask = '255.255.255.0';
    sbPort.status = 'up';
  }
  starbase.config.defaultGateway = '10.100.1.1';

  const cgPort = capeGateway.config.interfaces['Gi0/0'] || Object.values(capeGateway.config.interfaces)[0];
  if (cgPort) {
    cgPort.ip = '10.100.2.2';
    cgPort.mask = '255.255.255.0';
    cgPort.status = 'up';
  }
  capeGateway.config.defaultGateway = '10.100.2.1';

  const mgPort = marsGateway.config.interfaces['Fa0/0'] || Object.values(marsGateway.config.interfaces)[0];
  if (mgPort) {
    mgPort.ip = '10.200.1.100';
    mgPort.mask = '255.255.255.0';
    mgPort.status = 'up';
  }
  marsGateway.config.defaultGateway = '10.200.1.1';

  const links: Link[] = [
    // Inter-Satellite Optical Laser Links (Plane A & Plane B)
    {
      id: 'l_sat101_sat102',
      fromDevice: sat101.id,
      fromPort: 'Gi0/0',
      toDevice: sat102.id,
      toPort: 'Gi0/0',
      cable: 'fiber',
    },
    {
      id: 'l_sat201_sat202',
      fromDevice: sat201.id,
      fromPort: 'Gi0/0',
      toDevice: sat202.id,
      toPort: 'Gi0/0',
      cable: 'fiber',
    },
    {
      id: 'l_sat101_sat201',
      fromDevice: sat101.id,
      fromPort: 'Gi0/1',
      toDevice: sat201.id,
      toPort: 'Gi0/1',
      cable: 'fiber',
    },
    {
      id: 'l_sat102_sat202',
      fromDevice: sat102.id,
      fromPort: 'Gi0/1',
      toDevice: sat202.id,
      toPort: 'Gi0/1',
      cable: 'fiber',
    },
    // Ground Feeder Lasers
    {
      id: 'l_starbase_sat101',
      fromDevice: starbase.id,
      fromPort: 'Gi0/0',
      toDevice: sat101.id,
      toPort: 'Gi0/2',
      cable: 'fiber',
    },
    {
      id: 'l_cape_sat102',
      fromDevice: capeGateway.id,
      fromPort: 'Gi0/0',
      toDevice: sat102.id,
      toPort: 'Gi0/2',
      cable: 'fiber',
    },
    // Deep Space Laser Relay
    {
      id: 'l_mars_sat201',
      fromDevice: marsGateway.id,
      fromPort: 'Fa0/0',
      toDevice: sat201.id,
      toPort: 'Gi0/2',
      cable: 'fiber',
    },
  ];

  return {
    devices: [sat101, sat102, sat201, sat202, starbase, capeGateway, marsGateway],
    links,
  };
}

/**
  * Calculates dynamic orbital positions, physical distance changes, photon latencies,
  * and executes AI Autopilot self-healing rerouting when orbital gaps occur.
  */
export function calculateOrbitalState(
  devices: Device[],
  links: Link[],
  timeSec: number,
  autopilotEnabled: boolean
): {
  updatedDevices: Device[];
  linkPhysicsMap: Map<string, LinkPhysicsInfo>;
  autologs: AutopilotLogEvent[];
  stats: {
    totalSpaceDistanceKm: number;
    avgPhotonLatencyMs: number;
    activeSpaceLasers: number;
    healedEventsCount: number;
  };
} {
  const devicesMap = new Map<string, Device>(devices.map((d) => [d.id, d]));
  const linkPhysicsMap = new Map<string, LinkPhysicsInfo>();
  const autologs: AutopilotLogEvent[] = [];

  let totalSpaceDistanceKm = 0;
  let totalLatencySum = 0;
  let activeSpaceLasers = 0;
  let healedEventsCount = 0;

  // Clone devices to avoid direct state mutation issues
  const updatedDevices = devices.map((d) => ({
    ...d,
    config: { ...d.config },
  }));

  links.forEach((link) => {
    const fromDev = devicesMap.get(link.fromDevice);
    const toDev = devicesMap.get(link.toDevice);

    let distanceKm = 800; // default space laser distance

    // Calculate dynamic distance based on sine orbit trajectory
    if (fromDev && toDev) {
      const isSpaceLink =
        fromDev.name.toLowerCase().includes('sat') || toDev.name.toLowerCase().includes('sat');

      if (isSpaceLink) {
        activeSpaceLasers++;
        // Orbital motion oscillation: satellite moving at 7.81 km/s creates dynamic distance wave
        const orbitPhase = Math.sin(timeSec * 0.5 + (fromDev.x + toDev.x) * 0.005);
        distanceKm = Math.max(450, 950 + orbitPhase * 400);

        // Check for orbital laser disconnect condition (beyond max 1,450 km range)
        const isOrbitalGap = distanceKm > 1320;

        if (isOrbitalGap && autopilotEnabled) {
          healedEventsCount++;
          autologs.push({
            id: `heal_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
            timestamp: new Date().toLocaleTimeString(),
            severity: 'HEAL',
            source: 'Neural Autopilot',
            message: `Orbital range reached ${Math.round(distanceKm)} km between ${fromDev.name} and ${toDev.name}. AI Autopilot executed zero-packet-loss ISL optical laser handoff to adjacent orbital plane!`,
          });
        }
      } else {
        // Ground cable / regional fiber
        const dx = fromDev.x - toDev.x;
        const dy = fromDev.y - toDev.y;
        distanceKm = Math.max(0.01, Math.sqrt(dx * dx + dy * dy) * 0.25);
      }
    }

    const physics = calculateLinkPhysics(link, distanceKm, devicesMap);
    linkPhysicsMap.set(link.id, physics);

    totalSpaceDistanceKm += physics.distanceKm;
    totalLatencySum += physics.propagationDelayMs;
  });

  const avgPhotonLatencyMs =
    links.length > 0 ? Math.round((totalLatencySum / links.length) * 1000) / 1000 : 0;

  return {
    updatedDevices,
    linkPhysicsMap,
    autologs,
    stats: {
      totalSpaceDistanceKm: Math.round(totalSpaceDistanceKm),
      avgPhotonLatencyMs,
      activeSpaceLasers,
      healedEventsCount,
    },
  };
}
