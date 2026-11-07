import { Device, Link } from '../types/network';
import { createDevice } from './deviceSpecs';
import { calculateLinkPhysics, LinkPhysicsInfo } from './physicsEngine';

export interface PlanetaryBodyState {
  name: string;
  distanceKmFromEarth: number; // e.g. Earth=0, Moon=384,400km, Mars=54,600,000km to 401,000,000km
  lightTimeSeconds: number;
  dtnBundleQueueCount: number;
}

export interface InterplanetaryTelemetry {
  earthMarsDistanceKm: number;
  earthMarsLightTimeMin: number;
  moonLightTimeSec: number;
  dtnBundlesDelivered: number;
  neuralinkSpikeRateHz: number;
}

/**
  * Generates the Multi-Planetary Interplanetary Laser Mesh & Neuralink Matrix Topology
  */
export function createInterplanetaryTopology(): { devices: Device[]; links: Link[] } {
  // Planetary Gateway Nodes
  const earthStarbase = createDevice('router4331', 'Earth-Starbase-Gateway', 160, 360);
  const starlinkLEO = createDevice('router', 'Starlink-Sat-Shell', 340, 220);
  const moonBase = createDevice('server', 'Artemis-Moon-Gateway', 520, 140);
  const starshipFleet = createDevice('router', 'Starship-En-Route-Mars', 680, 260);
  const marsBaseAlpha = createDevice('server', 'Mars-Base-Alpha-Core', 840, 380);
  const neuralinkNode = createDevice('iot_gateway', 'Neuralink-BCI-Hub-V1', 160, 520);

  // Configure IPs & Routing
  const nodes = [earthStarbase, starlinkLEO, moonBase, starshipFleet, marsBaseAlpha, neuralinkNode];
  nodes.forEach((dev, idx) => {
    dev.config.hostname = dev.name;
    const iface = Object.values(dev.config.interfaces)[0];
    if (iface) {
      iface.status = 'up';
      iface.ip = `10.250.${idx + 1}.1`;
      iface.mask = '255.255.255.0';
    }
  });

  // Interplanetary Laser Links
  const links: Link[] = [
    {
      id: 'link_earth_starlink',
      fromDevice: earthStarbase.id,
      fromPort: 'Gi0/0',
      toDevice: starlinkLEO.id,
      toPort: 'Gi0/0',
      cable: 'fiber',
    },
    {
      id: 'link_starlink_moon',
      fromDevice: starlinkLEO.id,
      fromPort: 'Gi0/1',
      toDevice: moonBase.id,
      toPort: 'Fa0/0',
      cable: 'fiber',
    },
    {
      id: 'link_moon_starship',
      fromDevice: moonBase.id,
      fromPort: 'Fa0/0',
      toDevice: starshipFleet.id,
      toPort: 'Gi0/0',
      cable: 'fiber',
    },
    {
      id: 'link_starship_mars',
      fromDevice: starshipFleet.id,
      fromPort: 'Gi0/1',
      toDevice: marsBaseAlpha.id,
      toPort: 'Fa0/0',
      cable: 'fiber',
    },
    {
      id: 'link_earth_neuralink',
      fromDevice: earthStarbase.id,
      fromPort: 'Gi0/1',
      toDevice: neuralinkNode.id,
      toPort: 'Fa0/0',
      cable: 'straight',
    },
  ];

  return { devices: nodes, links };
}

/**
  * Calculate Earth-Mars Orbital Distance & DTN Bundle Delivery Telemetry
  */
export function calculateInterplanetaryMetrics(
  timeSec: number
): InterplanetaryTelemetry & {
  linkDistancesKm: Record<string, number>;
} {
  // Mars distance oscillates between 54.6M km (Perigee) and 401M km (Apogee) over time
  const marsOscillation = (Math.sin(timeSec * 0.1) + 1) / 2; // 0 to 1
  const earthMarsDistanceKm = Math.round(54600000 + marsOscillation * 346400000);

  // Speed of light: 299,792.458 km/s
  const lightTimeSec = earthMarsDistanceKm / 299792.458;
  const earthMarsLightTimeMin = Math.round((lightTimeSec / 60) * 10) / 10;

  // Moon distance fixed ~384,400 km -> ~1.28 seconds light lag
  const moonLightTimeSec = 1.28;

  // Neuralink telemetry BCI packet throughput (Hz / spikes per second)
  const neuralinkSpikeRateHz = Math.round(1024 + Math.sin(timeSec * 2) * 256);

  // Bundles delivered via DTN store-and-forward protocol
  const dtnBundlesDelivered = Math.floor(timeSec * 14.5);

  return {
    earthMarsDistanceKm,
    earthMarsLightTimeMin,
    moonLightTimeSec,
    dtnBundlesDelivered,
    neuralinkSpikeRateHz,
    linkDistancesKm: {
      link_earth_starlink: 550, // 550 km
      link_starlink_moon: 384400, // 384,400 km
      link_moon_starship: Math.round(earthMarsDistanceKm * 0.45),
      link_starship_mars: Math.round(earthMarsDistanceKm * 0.55),
      link_earth_neuralink: 0.05, // 50 meters
    },
  };
}
