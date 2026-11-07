import { Link, Device } from '../types/network';

export type PhysicalMedium = 'laser' | 'smf' | 'mmf' | 'copper';

export interface LinkPhysicsInfo {
  medium: PhysicalMedium;
  mediumName: string;
  distanceKm: number;
  speedKmPerMs: number;
  propagationDelayMs: number;
  transmissionDelayMs: number; // For standard 1500 byte packet
  totalPhysicsLatencyMs: number;
  attenuationDb: number;
  opticsType: string;
  speedOfLightRatio: number;
}

export const SPEED_OF_LIGHT_VACUUM = 299792.458; // km/s in vacuum (1.0c)

export const MEDIUM_PROPERTIES: Record<
  PhysicalMedium,
  {
    name: string;
    refractiveIndex: number; // Speed = c / n
    speedKmPerMs: number;
    attenuationDbPerKm: number;
    opticsType: string;
  }
> = {
  laser: {
    name: 'Space Vacuum Optical Laser (ISL)',
    refractiveIndex: 1.0,
    speedKmPerMs: 299.79, // ~1.0c
    attenuationDbPerKm: 0.001, // Minimal in space vacuum
    opticsType: 'Space-Laser-X100 (Coherent Optical)',
  },
  smf: {
    name: 'Single-Mode Optical Fiber (SMF)',
    refractiveIndex: 1.468,
    speedKmPerMs: 204.19, // ~0.68c
    attenuationDbPerKm: 0.2, // 0.2 dB/km at 1550nm
    opticsType: '100GBASE-ER4 / 10G-LR SFP+',
  },
  mmf: {
    name: 'Multi-Mode Optical Fiber (MMF)',
    refractiveIndex: 1.49,
    speedKmPerMs: 201.2, // ~0.67c
    attenuationDbPerKm: 3.0, // 3 dB/km at 850nm
    opticsType: '10GBASE-SR SFP+',
  },
  copper: {
    name: 'Copper Ethernet (Cat6 UTP)',
    refractiveIndex: 1.54,
    speedKmPerMs: 194.67, // ~0.65c
    attenuationDbPerKm: 20.0, // Significant over 100m
    opticsType: '1000BASE-T RJ45 / Direct Attach Copper',
  },
};

/**
  * Infer physical medium based on cable type and device characteristics
  */
export function inferLinkMedium(link: Link, devicesMap?: Map<string, Device>): PhysicalMedium {
  const fromDev = devicesMap?.get(link.fromDevice);
  const toDev = devicesMap?.get(link.toDevice);

  const fromName = fromDev?.name || link.fromDevice;
  const toName = toDev?.name || link.toDevice;

  const isSat =
    fromName.toLowerCase().includes('starlink') ||
    fromName.toLowerCase().includes('sat') ||
    toName.toLowerCase().includes('starlink') ||
    toName.toLowerCase().includes('sat');

  if (isSat) return 'laser';

  if (link.cable === 'fiber') return 'smf';
  if (link.cable === 'dac') return 'mmf';
  return 'copper';
}

/**
  * Calculate speed-of-light photon propagation delay and physics specs for any link
  */
export function calculateLinkPhysics(
  link: Link,
  distanceKmInput?: number,
  devicesMap?: Map<string, Device>
): LinkPhysicsInfo {
  const medium = inferLinkMedium(link, devicesMap);
  const props = MEDIUM_PROPERTIES[medium];

  // Default distance estimation if not explicitly passed
  let distanceKm = distanceKmInput ?? 0.05; // 50 meters default
  if (!distanceKmInput) {
    if (medium === 'laser') distanceKm = 1100; // 1,100 km default Starlink laser ISL
    else if (medium === 'smf') distanceKm = 85; // 85 km regional fiber backbone
    else if (medium === 'mmf') distanceKm = 0.3; // 300 meters data center
    else distanceKm = 0.03; // 30 meters copper
  }

  // Propagation Delay t_prop = Distance / Speed
  const propagationDelayMs = distanceKm / props.speedKmPerMs;

  // Serialization Transmission Delay t_trans for 1500 byte (12,000 bit) frame at 10 Gbps
  const frameBits = 12000;
  const bps = medium === 'laser' ? 100000000000 : 10000000000; // 100 Gbps laser vs 10 Gbps fiber
  const transmissionDelayMs = (frameBits / bps) * 1000;

  const totalPhysicsLatencyMs = propagationDelayMs + transmissionDelayMs;
  const attenuationDb = Math.round(distanceKm * props.attenuationDbPerKm * 100) / 100;

  return {
    medium,
    mediumName: props.name,
    distanceKm: Math.round(distanceKm * 100) / 100,
    speedKmPerMs: Math.round(props.speedKmPerMs * 100) / 100,
    propagationDelayMs: Math.round(propagationDelayMs * 1000) / 1000, // microsecond precision
    transmissionDelayMs: Math.round(transmissionDelayMs * 1000) / 1000,
    totalPhysicsLatencyMs: Math.round(totalPhysicsLatencyMs * 1000) / 1000,
    attenuationDb,
    opticsType: props.opticsType,
    speedOfLightRatio: Math.round((1 / props.refractiveIndex) * 100) / 100,
  };
}
