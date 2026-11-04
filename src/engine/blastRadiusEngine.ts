import { Device, Link } from '../types/network';
import { CliSession } from './cli/cliTypes';

export type BlastSeverity = 'safe' | 'low' | 'moderate' | 'high' | 'critical';

export interface BlastRadiusImpact {
  epicenterDeviceId: string;
  epicenterDeviceName: string;
  command: string;
  normalizedCommand: string;
  cliMode: string;
  actionType:
    | 'interface_shutdown'
    | 'routing_protocol_removal'
    | 'ip_address_removal'
    | 'vlan_modification'
    | 'acl_block'
    | 'device_reload'
    | 'spanning_tree_change'
    | 'default_route_removal'
    | 'safe_or_noop';
  severity: BlastSeverity;
  headline: string;
  summary: string;
  severedLinkIds: string[];
  affectedDeviceIds: string[];
  isolatedDeviceIds: string[];
  disruptedNeighborIds: string[];
  impactedSubnets: string[];
  technicalDetails: string[];
  mitigationAdvice?: string;
  targetInterface?: string;
}

/**
 * Checks if a path exists between srcDevId and dstDevId in a given link topology
 */
function isReachable(
  srcDevId: string,
  dstDevId: string,
  devices: Device[],
  activeLinks: Link[]
): boolean {
  if (srcDevId === dstDevId) return true;
  const visited = new Set<string>([srcDevId]);
  const queue = [srcDevId];

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current === dstDevId) return true;

    for (const link of activeLinks) {
      const neighbor =
        link.fromDevice === current
          ? link.toDevice
          : link.toDevice === current
          ? link.fromDevice
          : null;

      if (neighbor && !visited.has(neighbor)) {
        visited.add(neighbor);
        queue.push(neighbor);
      }
    }
  }

  return false;
}

/**
 * Filters links that are operational (interfaces are administratively up)
 */
function getOperationalLinks(devices: Device[], links: Link[], excludeLinkId?: string): Link[] {
  return links.filter((l) => {
    if (excludeLinkId && l.id === excludeLinkId) return false;
    const devA = devices.find((d) => d.id === l.fromDevice);
    const devB = devices.find((d) => d.id === l.toDevice);
    if (!devA || !devB) return false;

    const ifA = devA.config.interfaces[l.fromPort];
    const ifB = devB.config.interfaces[l.toPort];
    return ifA?.status !== 'down' && ifB?.status !== 'down';
  });
}

/**
 * Normalizes interface names like "gi0/0" to "GigabitEthernet0/0"
 */
function findMatchingInterface(device: Device, rawPortName: string): string | undefined {
  const norm = rawPortName.trim().toLowerCase();
  return Object.keys(device.config.interfaces).find((name) => {
    const lName = name.toLowerCase();
    if (lName === norm) return true;
    if (norm.startsWith('gi') && lName.startsWith('gigabitethernet')) {
      return norm.replace(/^gi(gabitethernet)?/, '') === lName.replace(/^gigabitethernet/, '');
    }
    if (norm.startsWith('fa') && lName.startsWith('fastethernet')) {
      return norm.replace(/^fa(stethernet)?/, '') === lName.replace(/^fastethernet/, '');
    }
    if (norm.startsWith('e') && lName.startsWith('ethernet')) {
      return norm.replace(/^e(thernet)?/, '') === lName.replace(/^ethernet/, '');
    }
    if (norm.startsWith('se') && lName.startsWith('serial')) {
      return norm.replace(/^se(rial)?/, '') === lName.replace(/^serial/, '');
    }
    return false;
  });
}

/**
 * Analyzes the potential blast radius of a command being typed or executed
 */
export function analyzeBlastRadius(
  device: Device,
  cliSession: CliSession,
  rawCommand: string,
  allDevices: Device[],
  allLinks: Link[]
): BlastRadiusImpact | null {
  const trimmed = rawCommand.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();

  // Fast bypass for benign commands
  const safePrefixes = [
    'show ',
    'sh ',
    'ping ',
    'traceroute ',
    'trace ',
    'enable',
    'en',
    'exit',
    'end',
    'disable',
    'help',
    '?',
    'configure terminal',
    'conf t',
    'terminal length',
    'term len',
    'clear ',
    'copy run',
    'write memory',
    'wr',
  ];
  if (safePrefixes.some((p) => lower === p.trim() || lower.startsWith(p))) {
    return null;
  }

  const epicenterId = device.id;
  const epicenterName = device.config.hostname || device.name;
  const mode = cliSession.mode;

  // 1. Interface Shutdown Detection (in config-if or config-subif)
  const isShutCommand =
    (mode === 'config-if' || mode === 'config-subif') &&
    (lower === 'shut' ||
      lower === 'shutdown' ||
      lower === 'sh' ||
      lower.startsWith('shut') ||
      lower.startsWith('shutdown'));

  if (isShutCommand && cliSession.currentInterface) {
    const ifaceName = cliSession.currentInterface;
    const iface = device.config.interfaces[ifaceName];

    // Find links attached to this interface
    const attachedLinks = allLinks.filter(
      (l) =>
        (l.fromDevice === epicenterId && l.fromPort.toLowerCase() === ifaceName.toLowerCase()) ||
        (l.toDevice === epicenterId && l.toPort.toLowerCase() === ifaceName.toLowerCase())
    );

    const severedLinkIds = attachedLinks.map((l) => l.id);
    const peerDeviceIds = attachedLinks.map((l) =>
      l.fromDevice === epicenterId ? l.toDevice : l.fromDevice
    );

    // Current operational baseline links
    const baselineLinks = getOperationalLinks(allDevices, allLinks);

    // Simulated links after shutting down this interface
    const simulatedLinks = baselineLinks.filter((l) => !severedLinkIds.includes(l.id));

    // End-hosts and target servers
    const hostDevices = allDevices.filter(
      (d) =>
        d.id !== epicenterId &&
        (d.type === 'pc' ||
          d.type === 'laptop' ||
          d.type === 'server' ||
          d.type === 'ipphone' ||
          d.type === 'iot_sensor')
    );

    // Default Gateway or Core router devices
    const coreOrGateways = allDevices.filter(
      (d) =>
        d.id !== epicenterId &&
        (d.type === 'router' ||
          d.type === 'router4331' ||
          d.type === 'router1941' ||
          d.type === 'l3switch' ||
          d.type === 'firewall')
    );

    const isolatedDeviceIds: string[] = [];
    const affectedDeviceIds = new Set<string>(peerDeviceIds);

    // Evaluate reachability degradation for each host
    hostDevices.forEach((host) => {
      // Find what it could reach before
      const targetsToCheck = coreOrGateways.length > 0 ? coreOrGateways : hostDevices.filter((h) => h.id !== host.id);
      
      const couldReachBefore = targetsToCheck.some((t) => isReachable(host.id, t.id, allDevices, baselineLinks));
      const canReachAfter = targetsToCheck.some((t) => isReachable(host.id, t.id, allDevices, simulatedLinks));

      if (couldReachBefore && !canReachAfter) {
        isolatedDeviceIds.push(host.id);
        affectedDeviceIds.add(host.id);
      }
    });

    // Subnets impacted
    const impactedSubnets: string[] = [];
    if (iface?.ip && iface?.mask) {
      impactedSubnets.push(`${iface.ip}/${iface.mask}`);
    }

    // Dynamic routing peer check (OSPF / EIGRP / BGP)
    const disruptedNeighbors: string[] = [];
    if (Boolean(device.config.ospf)) {
      peerDeviceIds.forEach((pId) => {
        const peer = allDevices.find((d) => d.id === pId);
        if (Boolean(peer?.config.ospf)) {
          disruptedNeighbors.push(peer?.config.hostname || peer?.name || pId);
          affectedDeviceIds.add(pId);
        }
      });
    }

    let severity: BlastSeverity = 'low';
    if (isolatedDeviceIds.length > 0 || disruptedNeighbors.length > 0) {
      severity = isolatedDeviceIds.length >= 2 ? 'critical' : 'high';
    } else if (severedLinkIds.length > 0) {
      severity = 'moderate';
    }

    const technicalDetails: string[] = [];
    technicalDetails.push(`Interface ${ifaceName} will be transitioned to administratively down.`);
    if (severedLinkIds.length > 0) {
      technicalDetails.push(`Severing physical transmission on ${severedLinkIds.length} cable link(s).`);
    } else {
      technicalDetails.push(`Interface is currently uncabled (no direct peer link severed).`);
    }
    if (disruptedNeighbors.length > 0) {
      technicalDetails.push(`Tearing down active OSPF routing adjacency to: ${disruptedNeighbors.join(', ')}.`);
    }
    if (isolatedDeviceIds.length > 0) {
      const names = isolatedDeviceIds
        .map((id) => allDevices.find((d) => d.id === id)?.name || id)
        .slice(0, 4)
        .join(', ');
      technicalDetails.push(
        `CRITICAL OUTAGE: ${isolatedDeviceIds.length} host device(s) will be completely isolated from core network: ${names}.`
      );
    }

    const headline =
      severity === 'critical'
        ? `🚨 CRITICAL BLAST RADIUS: ${isolatedDeviceIds.length} Device(s) Isolated`
        : severity === 'high'
        ? `⚠️ HIGH IMPACT: Interface Shutdown Breaks Routing Adjacency`
        : `⚡ MODERATE: Port ${ifaceName} Shutdown Preview`;

    const summary =
      isolatedDeviceIds.length > 0
        ? `Executing 'shutdown' on ${ifaceName} cuts off the primary link and isolates ${isolatedDeviceIds.length} client(s) from gateway reachability.`
        : severedLinkIds.length > 0
        ? `Executing 'shutdown' on ${ifaceName} downs link to ${peerDeviceIds.map((id) => allDevices.find((d) => d.id === id)?.name || id).join(', ')}.`
        : `Interface ${ifaceName} will be administratively disabled.`;

    return {
      epicenterDeviceId: epicenterId,
      epicenterDeviceName: epicenterName,
      command: trimmed,
      normalizedCommand: 'shutdown',
      cliMode: mode,
      actionType: 'interface_shutdown',
      severity,
      headline,
      summary,
      severedLinkIds,
      affectedDeviceIds: Array.from(affectedDeviceIds),
      isolatedDeviceIds,
      disruptedNeighborIds: peerDeviceIds,
      impactedSubnets,
      technicalDetails,
      mitigationAdvice:
        isolatedDeviceIds.length > 0
          ? 'Verify an alternate redundant STP forwarding path or secondary default gateway before disabling this uplink.'
          : undefined,
      targetInterface: ifaceName,
    };
  }

  // 2. Remove Routing Protocol (in config mode: e.g. "no router ospf", "no router bgp", "no router eigrp")
  if (
    mode === 'config' &&
    (lower.startsWith('no router ospf') ||
      lower.startsWith('no router bgp') ||
      lower.startsWith('no router eigrp') ||
      lower.startsWith('no router rip'))
  ) {
    const proto = lower.includes('ospf')
      ? 'OSPF'
      : lower.includes('bgp')
      ? 'BGP'
      : lower.includes('eigrp')
      ? 'EIGRP'
      : 'RIP';

    const connectedNeighbors = allLinks
      .filter((l) => l.fromDevice === epicenterId || l.toDevice === epicenterId)
      .map((l) => (l.fromDevice === epicenterId ? l.toDevice : l.fromDevice));

    const uniqueNeighbors = Array.from(new Set(connectedNeighbors));
    const peerNames = uniqueNeighbors
      .map((id) => allDevices.find((d) => d.id === id)?.config.hostname || allDevices.find((d) => d.id === id)?.name || id);

    const affectedDeviceIds = [...uniqueNeighbors, epicenterId];

    return {
      epicenterDeviceId: epicenterId,
      epicenterDeviceName: epicenterName,
      command: trimmed,
      normalizedCommand: `no router ${proto.toLowerCase()}`,
      cliMode: mode,
      actionType: 'routing_protocol_removal',
      severity: uniqueNeighbors.length > 0 ? 'critical' : 'moderate',
      headline: `🚨 CORE ROUTING TEARDOWN: Deleting ${proto} Process`,
      summary: `Removing ${proto} process collapses dynamic routing table and tears down neighbor peerings across ${uniqueNeighbors.length} adjacent router(s).`,
      severedLinkIds: [],
      affectedDeviceIds,
      isolatedDeviceIds: [],
      disruptedNeighborIds: uniqueNeighbors,
      impactedSubnets: ['All dynamic prefix advertisements'],
      technicalDetails: [
        `Purging ${proto} routing database and neighbor state machines.`,
        `Neighbor peerings collapsed on: ${peerNames.join(', ') || 'none'}.`,
        `Autonomous routing path redistribution will immediately halt.`,
      ],
      mitigationAdvice: 'Drain routing traffic using administrative distance or cost metrics before purging protocol.',
    };
  }

  // 3. Remove IP Address (in config-if mode: e.g. "no ip address", "no ip addr")
  if (
    (mode === 'config-if' || mode === 'config-subif') &&
    (lower.startsWith('no ip address') || lower.startsWith('no ip addr')) &&
    cliSession.currentInterface
  ) {
    const ifaceName = cliSession.currentInterface;
    const iface = device.config.interfaces[ifaceName];
    const attachedLinks = allLinks.filter(
      (l) =>
        (l.fromDevice === epicenterId && l.fromPort.toLowerCase() === ifaceName.toLowerCase()) ||
        (l.toDevice === epicenterId && l.toPort.toLowerCase() === ifaceName.toLowerCase())
    );
    const peerDeviceIds = attachedLinks.map((l) =>
      l.fromDevice === epicenterId ? l.toDevice : l.fromDevice
    );

    return {
      epicenterDeviceId: epicenterId,
      epicenterDeviceName: epicenterName,
      command: trimmed,
      normalizedCommand: 'no ip address',
      cliMode: mode,
      actionType: 'ip_address_removal',
      severity: iface?.ip ? 'high' : 'low',
      headline: `⚠️ L3 INTERFACE DISRUPTION: Removing IP from ${ifaceName}`,
      summary: `Removing IPv4 address ${iface?.ip || ''} drops layer-3 routing and invalidates connected route.`,
      severedLinkIds: attachedLinks.map((l) => l.id),
      affectedDeviceIds: peerDeviceIds,
      isolatedDeviceIds: [],
      disruptedNeighborIds: peerDeviceIds,
      impactedSubnets: iface?.ip && iface?.mask ? [`${iface.ip}/${iface.mask}`] : [],
      technicalDetails: [
        `Interface ${ifaceName} drops IP configuration.`,
        `Directly connected route withdrawn from routing table.`,
        `L3 transit packets across this interface will be dropped as unroutable.`,
      ],
      targetInterface: ifaceName,
    };
  }

  // 4. Device Reload / Write Erase (e.g. "reload", "write erase", "erase startup-config")
  if (
    lower === 'reload' ||
    lower.startsWith('reload') ||
    lower === 'write erase' ||
    lower.startsWith('erase startup')
  ) {
    const attachedLinks = allLinks.filter(
      (l) => l.fromDevice === epicenterId || l.toDevice === epicenterId
    );
    const peerDeviceIds = Array.from(
      new Set(attachedLinks.map((l) => (l.fromDevice === epicenterId ? l.toDevice : l.fromDevice)))
    );

    return {
      epicenterDeviceId: epicenterId,
      epicenterDeviceName: epicenterName,
      command: trimmed,
      normalizedCommand: 'reload',
      cliMode: mode,
      actionType: 'device_reload',
      severity: attachedLinks.length > 0 ? 'critical' : 'moderate',
      headline: `🚨 TOTAL NODE OUTAGE: System Reload Initiated`,
      summary: `Reloading ${epicenterName} causes complete hardware carrier drop across all ${attachedLinks.length} connected link(s).`,
      severedLinkIds: attachedLinks.map((l) => l.id),
      affectedDeviceIds: peerDeviceIds,
      isolatedDeviceIds: [],
      disruptedNeighborIds: peerDeviceIds,
      impactedSubnets: ['All local subnets'],
      technicalDetails: [
        `Device hardware reboot shuts down all ASIC ports and routing daemons.`,
        `Neighbor devices will detect carrier loss and trigger STP/OSPF convergence.`,
        `Temporary downtime expected until control plane reinitializes.`,
      ],
      mitigationAdvice: 'Ensure dual-homed redundancy or redundant HSRP/VRRP cluster failover is verified.',
    };
  }

  // 5. Default Route Removal (e.g. "no ip route 0.0.0.0 0.0.0.0")
  if (mode === 'config' && (lower.startsWith('no ip route 0.0.0.0') || lower.startsWith('no ip route 0.0.0.0 0.0.0.0'))) {
    return {
      epicenterDeviceId: epicenterId,
      epicenterDeviceName: epicenterName,
      command: trimmed,
      normalizedCommand: 'no ip route 0.0.0.0',
      cliMode: mode,
      actionType: 'default_route_removal',
      severity: 'high',
      headline: `⚠️ DEFAULT GATEWAY LOSS: Removing Quad-Zero Route`,
      summary: `Removing default static route (0.0.0.0/0) cuts off transit forwarding to external networks and Internet.`,
      severedLinkIds: [],
      affectedDeviceIds: [epicenterId],
      isolatedDeviceIds: [],
      disruptedNeighborIds: [],
      impactedSubnets: ['0.0.0.0/0 (Default Gateway)'],
      technicalDetails: [
        `Gateway of last resort cleared from FIB table.`,
        `Packets destined outside local subnets will be discarded with ICMP Destination Net Unreachable.`,
      ],
    };
  }

  // 6. Passive Interface Default (in config-router)
  if (mode === 'config-router' && (lower.startsWith('passive-interface default') || lower === 'passive-interface def')) {
    const attachedLinks = allLinks.filter(
      (l) => l.fromDevice === epicenterId || l.toDevice === epicenterId
    );
    const peerDeviceIds = Array.from(
      new Set(attachedLinks.map((l) => (l.fromDevice === epicenterId ? l.toDevice : l.fromDevice)))
    );

    return {
      epicenterDeviceId: epicenterId,
      epicenterDeviceName: epicenterName,
      command: trimmed,
      normalizedCommand: 'passive-interface default',
      cliMode: mode,
      actionType: 'routing_protocol_removal',
      severity: 'high',
      headline: `⚠️ OSPF ADJACENCY FREEZE: Passive-Interface Default`,
      summary: `Suppresses OSPF Hello multicasts on all interfaces; all existing neighbor adjacencies will expire.`,
      severedLinkIds: [],
      affectedDeviceIds: peerDeviceIds,
      isolatedDeviceIds: [],
      disruptedNeighborIds: peerDeviceIds,
      impactedSubnets: ['Dynamic OSPF routes'],
      technicalDetails: [
        `OSPF Hellos halted on all interfaces simultaneously.`,
        `Dead-interval timers on peers will trigger neighbor teardown.`,
      ],
      mitigationAdvice: 'Explicitly issue "no passive-interface <port>" on inter-router links before applying default.',
    };
  }

  // 7. Delete VLAN (in config mode: "no vlan <id>")
  if (mode === 'config' && lower.startsWith('no vlan ')) {
    const vlanStr = lower.replace('no vlan ', '').trim();
    const vlanId = parseInt(vlanStr, 10);
    if (!isNaN(vlanId)) {
      // Find access ports on this VLAN
      const accessPorts = Object.entries(device.config.interfaces).filter(
        ([_, iface]) => iface.accessVlan === vlanId
      );

      return {
        epicenterDeviceId: epicenterId,
        epicenterDeviceName: epicenterName,
        command: trimmed,
        normalizedCommand: `no vlan ${vlanId}`,
        cliMode: mode,
        actionType: 'vlan_modification',
        severity: accessPorts.length > 0 ? 'high' : 'low',
        headline: `⚠️ VLAN ${vlanId} DELETION: Access Ports Blackholed`,
        summary: `Deleting VLAN ${vlanId} inactivates ${accessPorts.length} access port(s); connected hosts will lose all L2 broadcast domain connectivity.`,
        severedLinkIds: [],
        affectedDeviceIds: [epicenterId],
        isolatedDeviceIds: [],
        disruptedNeighborIds: [],
        impactedSubnets: [`VLAN ${vlanId}`],
        technicalDetails: [
          `VLAN ${vlanId} removed from VLAN database.`,
          `Ports assigned to VLAN ${vlanId} enter inactive state: ${accessPorts.map(([n]) => n).join(', ') || 'none'}.`,
        ],
      };
    }
  }

  return null;
}

/**
 * Generates a comprehensive formatted CLI report table for `blast-radius` or `halo` command
 */
export function generateBlastRadiusCliReport(
  device: Device,
  allDevices: Device[],
  allLinks: Link[]
): string {
  const lines: string[] = [
    `================================================================================`,
    `   WireCraft Predictive Blast Radius Radar™ - Device: ${device.config.hostname || device.name}`,
    `================================================================================`,
    `Port / Feature          Peer Device(s)       Status     Predicted Blast Risk`,
    `--------------------------------------------------------------------------------`,
  ];

  const interfaces = Object.entries(device.config.interfaces);

  if (interfaces.length === 0) {
    lines.push(`  (No interfaces configured on this device)`);
  } else {
    interfaces.forEach(([name, iface]) => {
      const attached = allLinks.filter(
        (l) =>
          (l.fromDevice === device.id && l.fromPort.toLowerCase() === name.toLowerCase()) ||
          (l.toDevice === device.id && l.toPort.toLowerCase() === name.toLowerCase())
      );

      const peers = attached.map((l) => {
        const peerId = l.fromDevice === device.id ? l.toDevice : l.fromDevice;
        const peerDev = allDevices.find((d) => d.id === peerId);
        return peerDev?.config.hostname || peerDev?.name || peerId;
      });

      const peerStr = peers.length > 0 ? peers.slice(0, 2).join(', ') : 'Unconnected';
      const statusStr = iface.status === 'down' ? 'Down' : 'Up';

      let riskStr = '[SAFE]';
      if (iface.status === 'up') {
        if (peers.length > 0) {
          riskStr = '[MODERATE] Link Severed';
          // Check if this peer is a router or host
          const hasHost = peers.some((pName) => {
            const dev = allDevices.find((d) => (d.config.hostname || d.name) === pName);
            return dev && (dev.type === 'pc' || dev.type === 'server' || dev.type === 'laptop');
          });
          if (hasHost) {
            riskStr = '[HIGH] Host Link Cut';
          }
        }
      }

      const pCol = name.padEnd(23);
      const peerCol = peerStr.padEnd(20);
      const sCol = statusStr.padEnd(10);
      lines.push(`${pCol} ${peerCol} ${sCol} ${riskStr}`);
    });
  }

  // Routing protocol blast radius
  lines.push(`--------------------------------------------------------------------------------`);
  lines.push(`Routing Protocol Status & Teardown Threat Analysis:`);

  if (Boolean(device.config.ospf)) {
    const ospfPeers = allLinks
      .filter((l) => l.fromDevice === device.id || l.toDevice === device.id)
      .map((l) => (l.fromDevice === device.id ? l.toDevice : l.fromDevice))
      .filter((id) => Boolean(allDevices.find((d) => d.id === id)?.config.ospf));

    lines.push(
      `  • OSPF Process ${device.config.ospf?.processId || 1}: ACTIVE with ${
        ospfPeers.length
      } candidate neighbor(s). 'no router ospf' blast radius: [CRITICAL]`
    );
  } else {
    lines.push(`  • OSPF: Disabled`);
  }

  if (device.config.bgp) {
    lines.push(
      `  • BGP ASN ${device.config.bgp.asn}: ACTIVE with ${
        device.config.bgp.neighbors.length
      } configured peer(s). Teardown risk: [CRITICAL]`
    );
  }

  lines.push(
    `--------------------------------------------------------------------------------`,
    `Real-time CLI Halo is ACTIVE. As you type commands, predictive impact appears`,
    `directly in the terminal buffer and casts holographic radar rings on canvas.`,
    `================================================================================`
  );

  return lines.join('\n');
}
