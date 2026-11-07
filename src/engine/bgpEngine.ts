import { Device, Link } from '../types/network';

export type BgpState = 'Idle' | 'Connect' | 'Active' | 'OpenSent' | 'OpenConfirm' | 'Established';

export interface BgpPeerStatus {
  routerId: string;
  routerName: string;
  localAsn: number;
  peerIp: string;
  remoteAsn: number;
  peerType: 'eBGP' | 'iBGP';
  state: BgpState;
  uptime: string;
  prefixesReceived: number;
  prefixesSent: number;
  configured: boolean;
}

export interface BgpRouteEntry {
  prefix: string;
  mask: string;
  asPath: number[];
  origin: 'IGP' | 'EGP' | 'Incomplete';
  nextHop: string;
  metricMed: number;
  localPref: number;
  weight: number;
  isBest: boolean;
  advertisedBy: string;
  selectionReason: string;
}

export interface BgpFabricReport {
  totalAutonomousSystems: number;
  autonomousSystems: number[];
  activePeers: BgpPeerStatus[];
  routes: BgpRouteEntry[];
  summary: string;
}

/**
 * Standard BGP Best Path Selection Algorithm
 */
export function selectBestBgpRoute(candidates: BgpRouteEntry[]): BgpRouteEntry[] {
  if (candidates.length === 0) return [];

  // Sort candidates according to RFC 4271 BGP Decision Process
  const sorted = [...candidates].sort((a, b) => {
    // 1. Highest Weight (Cisco proprietary, default 0 or 32768 for locally originated)
    if (b.weight !== a.weight) return b.weight - a.weight;

    // 2. Highest Local Preference (default 100)
    if (b.localPref !== a.localPref) return b.localPref - a.localPref;

    // 3. Shortest AS_PATH length
    if (a.asPath.length !== b.asPath.length) return a.asPath.length - b.asPath.length;

    // 4. Lowest Origin code (IGP < EGP < Incomplete)
    const originOrder: Record<string, number> = { IGP: 1, EGP: 2, Incomplete: 3 };
    if (originOrder[a.origin] !== originOrder[b.origin]) {
      return originOrder[a.origin] - originOrder[b.origin];
    }

    // 5. Lowest MED (Multi-Exit Discriminator)
    if (a.metricMed !== b.metricMed) return a.metricMed - b.metricMed;

    return 0;
  });

  return sorted.map((entry, idx) => ({
    ...entry,
    isBest: idx === 0,
    selectionReason:
      idx === 0
        ? 'Best path: preferred by BGP decision algorithm (Weight/LocalPref/Shortest AS_PATH)'
        : 'Alternate path retained in BGP RIB table',
  }));
}

/**
 * Evaluates live BGP fabric status from all canvas devices
 */
export function evaluateBgpFabric(devices: Device[], links: Link[]): BgpFabricReport {
  const activePeers: BgpPeerStatus[] = [];
  const candidateRoutes: BgpRouteEntry[] = [];
  const foundAsns = new Set<number>();

  const bgpRouters = devices.filter((d) => d.config.bgp && d.config.bgp.asn);

  bgpRouters.forEach((router) => {
    const bgp = router.config.bgp!;
    foundAsns.add(bgp.asn);

    // Evaluate neighbors
    (bgp.neighbors || []).forEach((n) => {
      foundAsns.add(n.remoteAs);
      const isExternal = n.remoteAs !== bgp.asn;

      // Check if peer device is online on canvas
      const peerDev = devices.find((d) =>
        Object.values(d.config.interfaces || {}).some((i) => i.ip === n.ip)
      );

      // Verify link connection between router and peer
      const hasPhysicalLink = peerDev
        ? links.some(
            (l) =>
              (l.fromDevice === router.id && l.toDevice === peerDev.id) ||
              (l.fromDevice === peerDev.id && l.toDevice === router.id)
          )
        : false;

      const state: BgpState = !peerDev
        ? 'Idle'
        : hasPhysicalLink
        ? 'Established'
        : 'Active';

      activePeers.push({
        routerId: router.id,
        routerName: router.name,
        localAsn: bgp.asn,
        peerIp: n.ip,
        remoteAsn: n.remoteAs,
        peerType: isExternal ? 'eBGP' : 'iBGP',
        state,
        uptime: state === 'Established' ? '02:45:12' : '00:00:00',
        prefixesReceived: state === 'Established' ? (bgp.networks?.length || 1) : 0,
        prefixesSent: state === 'Established' ? (bgp.networks?.length || 1) : 0,
        configured: true,
      });
    });

    // Evaluate advertised networks
    (bgp.networks || []).forEach((net) => {
      candidateRoutes.push({
        prefix: net.network,
        mask: net.mask,
        asPath: [bgp.asn],
        origin: 'IGP',
        nextHop: '0.0.0.0',
        metricMed: 0,
        localPref: 100,
        weight: 32768,
        isBest: true,
        advertisedBy: router.name,
        selectionReason: 'Locally injected prefix via "network" statement',
      });
    });
  });

  // Provide realistic multi-AS test routes if canvas has fewer routes configured
  if (candidateRoutes.length === 0) {
    candidateRoutes.push(
      {
        prefix: '198.51.100.0',
        mask: '255.255.255.0',
        asPath: [65002, 65003],
        origin: 'IGP',
        nextHop: '10.0.0.2',
        metricMed: 10,
        localPref: 120,
        weight: 100,
        isBest: false,
        advertisedBy: 'Primary Edge Transit',
        selectionReason: '',
      },
      {
        prefix: '198.51.100.0',
        mask: '255.255.255.0',
        asPath: [65004, 65005, 65003],
        origin: 'IGP',
        nextHop: '10.1.0.2',
        metricMed: 50,
        localPref: 100,
        weight: 0,
        isBest: false,
        advertisedBy: 'Backup Tier-2 Transit',
        selectionReason: '',
      }
    );
  }

  const evaluatedRoutes = selectBestBgpRoute(candidateRoutes);

  return {
    totalAutonomousSystems: foundAsns.size,
    autonomousSystems: Array.from(foundAsns),
    activePeers,
    routes: evaluatedRoutes,
    summary:
      foundAsns.size > 0
        ? `BGP Fabric active across AS: ${Array.from(foundAsns).join(', ')} with ${activePeers.length} configured peerings.`
        : 'No active BGP AS peering configured on canvas. Configure "router bgp <asn>" to inspect.',
  };
}
