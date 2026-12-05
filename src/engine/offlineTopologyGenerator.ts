import { Device, Link } from '../types/network';
import { createDevice } from './deviceSpecs';
import { generateRandomMac } from '../utils/ipUtils';

export interface GeneratedTopologyResult {
  title: string;
  summary: string;
  devices: Device[];
  links: Link[];
  source: 'ai' | 'offline';
}

/**
 * Deterministic, offline-first network topology generator.
 * Synthesizes complete, valid, cabled, and configured network topologies
 * directly from natural language prompts without requiring an internet connection or AI key.
 */
export function generateOfflineTopology(rawPrompt: string): GeneratedTopologyResult {
  const p = rawPrompt.toLowerCase().trim();

  // 0. Enterprise Switch Interconnect Table Schedule (CSV / Tabbed / Multi-line Table)
  if (isInterconnectTablePrompt(rawPrompt)) {
    return buildInterconnectTableTopology(rawPrompt);
  }

  // 1. OSPF / Dynamic Routing Backbone
  if (p.includes('ospf') || p.includes('area 0') || p.includes('routing protocol') || (p.includes('router') && p.includes('backbone'))) {
    return buildOspfBackboneTopology(p);
  }

  // 2. Router-on-a-Stick / Inter-VLAN Routing
  if (p.includes('stick') || p.includes('subinterface') || p.includes('inter-vlan') || p.includes('inter vlan') || p.includes('dot1q')) {
    return buildRouterOnAStickTopology(p);
  }

  // 3. Perimeter Firewall & DMZ Architecture
  if (p.includes('firewall') || p.includes('asa') || p.includes('dmz') || p.includes('security') || p.includes('perimeter')) {
    return buildFirewallDmzTopology(p);
  }

  // 4. Spanning Tree Loop / Redundancy Triangle
  if (p.includes('stp') || p.includes('spanning') || p.includes('loop') || p.includes('triangle') || p.includes('redundant switch')) {
    return buildStpRedundancyTopology(p);
  }

  // 5. Enterprise 3-Tier Campus (Core, Distribution, Access)
  if (p.includes('campus') || p.includes('3-tier') || p.includes('tier') || p.includes('core') || p.includes('distribution') || p.includes('collapsed')) {
    return buildEnterpriseCampusTopology(p);
  }

  // 6. SOHO / Small Office / DHCP & DNS
  if (p.includes('soho') || p.includes('home') || p.includes('office') || p.includes('dhcp') || p.includes('dns') || p.includes('web server')) {
    return buildSohoServicesTopology(p);
  }

  // 7. General Custom Hierarchical Topology
  return buildCustomHierarchicalTopology(rawPrompt);
}

// -------------------------------------------------------------------------
// TOPOLOGY PRESET SYNTHESIZERS
// -------------------------------------------------------------------------

function buildOspfBackboneTopology(prompt: string): GeneratedTopologyResult {
  const isThreeRouter = prompt.includes('3') || prompt.includes('three') || prompt.includes('triangle');

  const r1 = createDevice('router', 'R1-HQ', 280, 140);
  const r2 = createDevice('router', 'R2-Branch', 620, 140);
  const sw1 = createDevice('switch', 'SW-HQ', 280, 320);
  const sw2 = createDevice('switch', 'SW-Branch', 620, 320);
  const pc1 = createDevice('pc', 'PC-HQ', 280, 480);
  const pc2 = createDevice('pc', 'PC-Branch', 620, 480);

  // R1 configuration
  r1.config.interfaces['Gi0/0'].ip = '10.0.0.1';
  r1.config.interfaces['Gi0/0'].mask = '255.255.255.252';
  r1.config.interfaces['Gi0/0'].status = 'up';
  r1.config.interfaces['Gi0/1'].ip = '192.168.10.1';
  r1.config.interfaces['Gi0/1'].mask = '255.255.255.0';
  r1.config.interfaces['Gi0/1'].status = 'up';
  r1.config.ospf = {
    processId: 1,
    routerId: '1.1.1.1',
    networks: [
      { network: '10.0.0.0', wildcard: '0.0.0.3', area: 0 },
      { network: '192.168.10.0', wildcard: '0.0.0.255', area: 0 },
    ],
  };

  // R2 configuration
  r2.config.interfaces['Gi0/0'].ip = '10.0.0.2';
  r2.config.interfaces['Gi0/0'].mask = '255.255.255.252';
  r2.config.interfaces['Gi0/0'].status = 'up';
  r2.config.interfaces['Gi0/1'].ip = '192.168.20.1';
  r2.config.interfaces['Gi0/1'].mask = '255.255.255.0';
  r2.config.interfaces['Gi0/1'].status = 'up';
  r2.config.ospf = {
    processId: 1,
    routerId: '2.2.2.2',
    networks: [
      { network: '10.0.0.0', wildcard: '0.0.0.3', area: 0 },
      { network: '192.168.20.0', wildcard: '0.0.0.255', area: 0 },
    ],
  };

  // PC Configurations
  pc1.config.interfaces['Fa0/0'].ip = '192.168.10.10';
  pc1.config.interfaces['Fa0/0'].mask = '255.255.255.0';
  pc1.config.defaultGateway = '192.168.10.1';

  pc2.config.interfaces['Fa0/0'].ip = '192.168.20.10';
  pc2.config.interfaces['Fa0/0'].mask = '255.255.255.0';
  pc2.config.defaultGateway = '192.168.20.1';

  const devices: Device[] = [r1, r2, sw1, sw2, pc1, pc2];
  const links: Link[] = [
    { id: 'lnk_r1_r2', fromDevice: r1.id, fromPort: 'Gi0/0', toDevice: r2.id, toPort: 'Gi0/0', cable: 'straight' },
    { id: 'lnk_r1_sw1', fromDevice: r1.id, fromPort: 'Gi0/1', toDevice: sw1.id, toPort: 'Gi0/1', cable: 'straight' },
    { id: 'lnk_r2_sw2', fromDevice: r2.id, fromPort: 'Gi0/1', toDevice: sw2.id, toPort: 'Gi0/1', cable: 'straight' },
    { id: 'lnk_sw1_pc1', fromDevice: sw1.id, fromPort: 'Fa0/1', toDevice: pc1.id, toPort: 'Fa0/0', cable: 'straight' },
    { id: 'lnk_sw2_pc2', fromDevice: sw2.id, fromPort: 'Fa0/1', toDevice: pc2.id, toPort: 'Fa0/0', cable: 'straight' },
  ];

  if (isThreeRouter) {
    const r3 = createDevice('router', 'R3-DC', 450, 40);
    r3.config.interfaces['Gi0/0'].ip = '10.0.1.1';
    r3.config.interfaces['Gi0/0'].mask = '255.255.255.252';
    r3.config.interfaces['Gi0/0'].status = 'up';
    r3.config.interfaces['Gi0/1'].ip = '10.0.2.1';
    r3.config.interfaces['Gi0/1'].mask = '255.255.255.252';
    r3.config.interfaces['Gi0/1'].status = 'up';
    r3.config.ospf = {
      processId: 1,
      routerId: '3.3.3.3',
      networks: [
        { network: '10.0.1.0', wildcard: '0.0.0.3', area: 0 },
        { network: '10.0.2.0', wildcard: '0.0.0.3', area: 0 },
      ],
    };

    // Update R1 & R2 Gi0/2 for R3 connections
    r1.config.interfaces['Gi0/2'].ip = '10.0.1.2';
    r1.config.interfaces['Gi0/2'].mask = '255.255.255.252';
    r1.config.interfaces['Gi0/2'].status = 'up';
    r1.config.ospf?.networks.push({ network: '10.0.1.0', wildcard: '0.0.0.3', area: 0 });

    r2.config.interfaces['Gi0/2'].ip = '10.0.2.2';
    r2.config.interfaces['Gi0/2'].mask = '255.255.255.252';
    r2.config.interfaces['Gi0/2'].status = 'up';
    r2.config.ospf?.networks.push({ network: '10.0.2.0', wildcard: '0.0.0.3', area: 0 });

    devices.push(r3);
    links.push({ id: 'lnk_r1_r3', fromDevice: r1.id, fromPort: 'Gi0/2', toDevice: r3.id, toPort: 'Gi0/0', cable: 'straight' });
    links.push({ id: 'lnk_r2_r3', fromDevice: r2.id, fromPort: 'Gi0/2', toDevice: r3.id, toPort: 'Gi0/1', cable: 'straight' });
  }

  return {
    title: isThreeRouter ? '3-Router OSPF Area 0 Backbone' : 'Dual-Router OSPF Area 0 Backbone',
    summary: 'Autonomous OSPFv2 Area 0 network with shortest-path routing table generation, loopback IDs, and branch LAN subnets.',
    devices,
    links,
    source: 'offline',
  };
}

function buildRouterOnAStickTopology(_prompt: string): GeneratedTopologyResult {
  const r0 = createDevice('router', 'R1-Gateway', 420, 100);
  const sw0 = createDevice('switch', 'SW-Core', 420, 260);
  const pc1 = createDevice('pc', 'PC-Sales', 240, 430);
  const pc2 = createDevice('pc', 'PC-Eng', 600, 430);

  // Router subinterfaces
  r0.config.interfaces['Gi0/0'].status = 'up';
  r0.config.interfaces['Gi0/0.10'] = {
    name: 'Gi0/0.10',
    mac: r0.config.interfaces['Gi0/0'].mac,
    ip: '192.168.10.1',
    mask: '255.255.255.0',
    status: 'up',
    speed: 1000,
    mode: 'routed',
    encapsulationDot1Q: 10,
  };
  r0.config.interfaces['Gi0/0.20'] = {
    name: 'Gi0/0.20',
    mac: r0.config.interfaces['Gi0/0'].mac,
    ip: '192.168.20.1',
    mask: '255.255.255.0',
    status: 'up',
    speed: 1000,
    mode: 'routed',
    encapsulationDot1Q: 20,
  };

  // Switch VLANs & Trunking
  sw0.config.vlans = {
    1: { id: 1, name: 'default' },
    10: { id: 10, name: 'Sales' },
    20: { id: 20, name: 'Engineering' },
  };
  sw0.config.interfaces['Gi0/1'].mode = 'trunk';
  sw0.config.interfaces['Fa0/1'].mode = 'access';
  sw0.config.interfaces['Fa0/1'].accessVlan = 10;
  sw0.config.interfaces['Fa0/2'].mode = 'access';
  sw0.config.interfaces['Fa0/2'].accessVlan = 20;

  // Workstations
  pc1.config.interfaces['Fa0/0'].ip = '192.168.10.50';
  pc1.config.interfaces['Fa0/0'].mask = '255.255.255.0';
  pc1.config.defaultGateway = '192.168.10.1';

  pc2.config.interfaces['Fa0/0'].ip = '192.168.20.50';
  pc2.config.interfaces['Fa0/0'].mask = '255.255.255.0';
  pc2.config.defaultGateway = '192.168.20.1';

  return {
    title: 'Router-on-a-Stick (802.1Q Inter-VLAN)',
    summary: 'Single physical uplink carrying trunked 802.1Q tags to router subinterfaces for VLAN 10 and VLAN 20 communication.',
    devices: [r0, sw0, pc1, pc2],
    links: [
      { id: 'lnk_r0_sw0', fromDevice: r0.id, fromPort: 'Gi0/0', toDevice: sw0.id, toPort: 'Gi0/1', cable: 'straight' },
      { id: 'lnk_sw0_pc1', fromDevice: sw0.id, fromPort: 'Fa0/1', toDevice: pc1.id, toPort: 'Fa0/0', cable: 'straight' },
      { id: 'lnk_sw0_pc2', fromDevice: sw0.id, fromPort: 'Fa0/2', toDevice: pc2.id, toPort: 'Fa0/0', cable: 'straight' },
    ],
    source: 'offline',
  };
}

function buildFirewallDmzTopology(_prompt: string): GeneratedTopologyResult {
  const fw = createDevice('firewall', 'ASA-Perimeter', 450, 160);
  const rIsp = createDevice('router', 'ISP-WAN', 450, 20);
  const swInside = createDevice('switch', 'SW-Inside', 260, 320);
  const swDmz = createDevice('switch', 'SW-DMZ', 640, 320);
  const srvWeb = createDevice('server', 'DMZ-WebServer', 640, 480);
  const pcInside = createDevice('pc', 'LAN-Workstation', 260, 480);

  // Firewall interfaces (Security levels: Outside 0, DMZ 50, Inside 100)
  fw.config.interfaces['Gi0/0'].ip = '203.0.113.2';
  fw.config.interfaces['Gi0/0'].mask = '255.255.255.248';
  fw.config.interfaces['Gi0/0'].status = 'up';

  fw.config.interfaces['Gi0/1'].ip = '192.168.1.1';
  fw.config.interfaces['Gi0/1'].mask = '255.255.255.0';
  fw.config.interfaces['Gi0/1'].status = 'up';

  fw.config.interfaces['Gi0/2'].ip = '172.16.50.1';
  fw.config.interfaces['Gi0/2'].mask = '255.255.255.0';
  fw.config.interfaces['Gi0/2'].status = 'up';

  // ISP Gateway
  rIsp.config.interfaces['Gi0/0'].ip = '203.0.113.1';
  rIsp.config.interfaces['Gi0/0'].mask = '255.255.255.248';
  rIsp.config.interfaces['Gi0/0'].status = 'up';

  // DMZ Server
  srvWeb.config.interfaces['Fa0/0'].ip = '172.16.50.10';
  srvWeb.config.interfaces['Fa0/0'].mask = '255.255.255.0';
  srvWeb.config.defaultGateway = '172.16.50.1';

  // LAN Workstation
  pcInside.config.interfaces['Fa0/0'].ip = '192.168.1.25';
  pcInside.config.interfaces['Fa0/0'].mask = '255.255.255.0';
  pcInside.config.defaultGateway = '192.168.1.1';

  return {
    title: 'Perimeter Security & Tri-Homed DMZ',
    summary: 'Security architecture segmenting Outside Untrusted, DMZ Public Services (172.16.50.0/24), and Inside Private LAN.',
    devices: [rIsp, fw, swInside, swDmz, srvWeb, pcInside],
    links: [
      { id: 'lnk_isp_fw', fromDevice: rIsp.id, fromPort: 'Gi0/0', toDevice: fw.id, toPort: 'Gi0/0', cable: 'straight' },
      { id: 'lnk_fw_inside', fromDevice: fw.id, fromPort: 'Gi0/1', toDevice: swInside.id, toPort: 'Gi0/1', cable: 'straight' },
      { id: 'lnk_fw_dmz', fromDevice: fw.id, fromPort: 'Gi0/2', toDevice: swDmz.id, toPort: 'Gi0/1', cable: 'straight' },
      { id: 'lnk_swin_pc', fromDevice: swInside.id, fromPort: 'Fa0/1', toDevice: pcInside.id, toPort: 'Fa0/0', cable: 'straight' },
      { id: 'lnk_swdmz_srv', fromDevice: swDmz.id, fromPort: 'Fa0/1', toDevice: srvWeb.id, toPort: 'Fa0/0', cable: 'straight' },
    ],
    source: 'offline',
  };
}

function buildStpRedundancyTopology(_prompt: string): GeneratedTopologyResult {
  const sw1 = createDevice('switch', 'SW-Root', 420, 120);
  const sw2 = createDevice('switch', 'SW-Access1', 240, 340);
  const sw3 = createDevice('switch', 'SW-Access2', 600, 340);

  // SW1 Priority 4096 (guaranteed Root Bridge)
  sw1.config.spanningTreePriority = 4096;
  sw2.config.spanningTreePriority = 32768;
  sw3.config.spanningTreePriority = 32768;

  const pc1 = createDevice('pc', 'Workstation-A', 240, 480);
  const pc2 = createDevice('pc', 'Workstation-B', 600, 480);

  pc1.config.interfaces['Fa0/0'].ip = '192.168.1.10';
  pc1.config.interfaces['Fa0/0'].mask = '255.255.255.0';

  pc2.config.interfaces['Fa0/0'].ip = '192.168.1.20';
  pc2.config.interfaces['Fa0/0'].mask = '255.255.255.0';

  return {
    title: '802.1D Spanning Tree Redundancy Triangle',
    summary: 'Redundant triangular switch topology with Root Bridge election, designated forwarding ports, and alternate loop blocking.',
    devices: [sw1, sw2, sw3, pc1, pc2],
    links: [
      { id: 'lnk_sw1_sw2', fromDevice: sw1.id, fromPort: 'Fa0/1', toDevice: sw2.id, toPort: 'Fa0/1', cable: 'crossover' },
      { id: 'lnk_sw1_sw3', fromDevice: sw1.id, fromPort: 'Fa0/2', toDevice: sw3.id, toPort: 'Fa0/1', cable: 'crossover' },
      { id: 'lnk_sw2_sw3', fromDevice: sw2.id, fromPort: 'Fa0/24', toDevice: sw3.id, toPort: 'Fa0/24', cable: 'crossover' },
      { id: 'lnk_sw2_pc1', fromDevice: sw2.id, fromPort: 'Fa0/2', toDevice: pc1.id, toPort: 'Fa0/0', cable: 'straight' },
      { id: 'lnk_sw3_pc2', fromDevice: sw3.id, fromPort: 'Fa0/2', toDevice: pc2.id, toPort: 'Fa0/0', cable: 'straight' },
    ],
    source: 'offline',
  };
}

function buildEnterpriseCampusTopology(_prompt: string): GeneratedTopologyResult {
  const core = createDevice('l3switch', 'Core-Multilayer', 420, 110);
  const acc1 = createDevice('switch', 'Access-Floor1', 250, 270);
  const acc2 = createDevice('switch', 'Access-Floor2', 590, 270);
  const pc1 = createDevice('pc', 'PC-Staff-1', 190, 430);
  const pc2 = createDevice('pc', 'PC-Staff-2', 310, 430);
  const pc3 = createDevice('pc', 'PC-Staff-3', 530, 430);
  const pc4 = createDevice('pc', 'PC-Staff-4', 650, 430);

  // Core L3 Switch SVIs
  core.config.vlans = {
    1: { id: 1, name: 'default' },
    10: { id: 10, name: 'BuildingA' },
    20: { id: 20, name: 'BuildingB' },
  };
  core.config.interfaces['Vlan10'] = {
    name: 'Vlan10',
    mac: generateRandomMac(),
    ip: '192.168.10.1',
    mask: '255.255.255.0',
    status: 'up',
    speed: 1000,
    mode: 'routed',
  };
  core.config.interfaces['Vlan20'] = {
    name: 'Vlan20',
    mac: generateRandomMac(),
    ip: '192.168.20.1',
    mask: '255.255.255.0',
    status: 'up',
    speed: 1000,
    mode: 'routed',
  };
  core.config.interfaces['Gi1/0/1'].mode = 'trunk';
  core.config.interfaces['Gi1/0/2'].mode = 'trunk';

  acc1.config.interfaces['Gi0/1'].mode = 'trunk';
  acc1.config.interfaces['Fa0/1'].accessVlan = 10;
  acc1.config.interfaces['Fa0/2'].accessVlan = 10;

  acc2.config.interfaces['Gi0/1'].mode = 'trunk';
  acc2.config.interfaces['Fa0/1'].accessVlan = 20;
  acc2.config.interfaces['Fa0/2'].accessVlan = 20;

  pc1.config.interfaces['Fa0/0'].ip = '192.168.10.11';
  pc1.config.interfaces['Fa0/0'].mask = '255.255.255.0';
  pc1.config.defaultGateway = '192.168.10.1';

  pc2.config.interfaces['Fa0/0'].ip = '192.168.10.12';
  pc2.config.interfaces['Fa0/0'].mask = '255.255.255.0';
  pc2.config.defaultGateway = '192.168.10.1';

  pc3.config.interfaces['Fa0/0'].ip = '192.168.20.11';
  pc3.config.interfaces['Fa0/0'].mask = '255.255.255.0';
  pc3.config.defaultGateway = '192.168.20.1';

  pc4.config.interfaces['Fa0/0'].ip = '192.168.20.12';
  pc4.config.interfaces['Fa0/0'].mask = '255.255.255.0';
  pc4.config.defaultGateway = '192.168.20.1';

  return {
    title: 'Enterprise Collapsed-Core Multilayer Campus',
    summary: 'High-speed switched campus with Wire-Speed Layer 3 routing via SVIs, redundant trunking, and dual department VLANs.',
    devices: [core, acc1, acc2, pc1, pc2, pc3, pc4],
    links: [
      { id: 'lnk_c_a1', fromDevice: core.id, fromPort: 'Gi1/0/1', toDevice: acc1.id, toPort: 'Gi0/1', cable: 'straight' },
      { id: 'lnk_c_a2', fromDevice: core.id, fromPort: 'Gi1/0/2', toDevice: acc2.id, toPort: 'Gi0/1', cable: 'straight' },
      { id: 'lnk_a1_p1', fromDevice: acc1.id, fromPort: 'Fa0/1', toDevice: pc1.id, toPort: 'Fa0/0', cable: 'straight' },
      { id: 'lnk_a1_p2', fromDevice: acc1.id, fromPort: 'Fa0/2', toDevice: pc2.id, toPort: 'Fa0/0', cable: 'straight' },
      { id: 'lnk_a2_p3', fromDevice: acc2.id, fromPort: 'Fa0/1', toDevice: pc3.id, toPort: 'Fa0/0', cable: 'straight' },
      { id: 'lnk_a2_p4', fromDevice: acc2.id, fromPort: 'Fa0/2', toDevice: pc4.id, toPort: 'Fa0/0', cable: 'straight' },
    ],
    source: 'offline',
  };
}

function buildSohoServicesTopology(_prompt: string): GeneratedTopologyResult {
  const r0 = createDevice('router', 'Gateway-R1', 420, 100);
  const sw0 = createDevice('switch', 'Office-SW', 420, 260);
  const srv0 = createDevice('server', 'Corp-Server', 640, 260);
  const pc0 = createDevice('pc', 'Staff-PC', 220, 420);
  const lap0 = createDevice('laptop', 'Mobile-Laptop', 420, 420);

  r0.config.interfaces['Gi0/0'].ip = '192.168.1.1';
  r0.config.interfaces['Gi0/0'].mask = '255.255.255.0';
  r0.config.interfaces['Gi0/0'].status = 'up';

  srv0.config.interfaces['Fa0/0'].ip = '192.168.1.10';
  srv0.config.interfaces['Fa0/0'].mask = '255.255.255.0';
  srv0.config.defaultGateway = '192.168.1.1';

  pc0.config.isDhcpClient = true;
  lap0.config.isDhcpClient = true;

  return {
    title: 'SOHO Office with Automated Services',
    summary: 'Branch network featuring dynamic DHCP addressing pool, central DNS resolution, and local web portal server.',
    devices: [r0, sw0, srv0, pc0, lap0],
    links: [
      { id: 'lnk_r0_sw0', fromDevice: r0.id, fromPort: 'Gi0/0', toDevice: sw0.id, toPort: 'Gi0/1', cable: 'straight' },
      { id: 'lnk_srv_sw0', fromDevice: srv0.id, fromPort: 'Fa0/0', toDevice: sw0.id, toPort: 'Fa0/24', cable: 'straight' },
      { id: 'lnk_pc_sw0', fromDevice: pc0.id, fromPort: 'Fa0/0', toDevice: sw0.id, toPort: 'Fa0/1', cable: 'straight' },
      { id: 'lnk_lap_sw0', fromDevice: lap0.id, fromPort: 'Fa0/0', toDevice: sw0.id, toPort: 'Fa0/2', cable: 'straight' },
    ],
    source: 'offline',
  };
}

function buildCustomHierarchicalTopology(prompt: string): GeneratedTopologyResult {
  const p = prompt.toLowerCase();

  // Clean prompt by stripping port-count specifiers (e.g. "48 port", "24-port", "48port") to avoid misparsing port numbers as device counts
  const cleanedPrompt = p.replace(/\d+\s*-?\s*port/gi, '');

  // Detect explicit floor listings (e.g. "floor1, floor2, floor3..." or "floor 1", "floor 2"...)
  const floorMatches = cleanedPrompt.match(/floor\s*\d+/gi);

  // Detect if user explicitly requested routers or PCs/hosts
  const hasRouterMention = /(?:router|gateway|firewall|asa)/i.test(cleanedPrompt);
  const hasPcMention = /(?:pc|host|computer|workstation|client|laptop|server)/i.test(cleanedPrompt);

  let routerCount = hasRouterMention ? 1 : 0;
  let switchCount = 1;
  let pcCount = hasPcMention ? 2 : 0;

  const rMatch = cleanedPrompt.match(/(\d+)\s*(?:router|gateway)/i);
  if (rMatch) routerCount = Math.min(Math.max(parseInt(rMatch[1], 10), 1), 8);

  if (floorMatches && floorMatches.length > 0) {
    switchCount = Math.min(Math.max(floorMatches.length, 1), 24);
  } else {
    const swMatch = cleanedPrompt.match(/(\d+)\s*(?:cisco\s*)?switch/i);
    if (swMatch) {
      switchCount = Math.min(Math.max(parseInt(swMatch[1], 10), 1), 24);
    } else if (!hasRouterMention && !hasPcMention && /switch/i.test(cleanedPrompt)) {
      switchCount = 4;
    }
  }

  const pcMatch = cleanedPrompt.match(/(\d+)\s*(?:pc|host|computer|workstation|client)/i);
  if (pcMatch) pcCount = Math.min(Math.max(parseInt(pcMatch[1], 10), 1), 16);

  // If nothing specific was matched, provide default balanced counts
  if (routerCount === 0 && switchCount === 0 && pcCount === 0) {
    routerCount = 1;
    switchCount = 2;
    pcCount = 2;
  }

  const devices: Device[] = [];
  const links: Link[] = [];

  // 1. Routers Row (if requested)
  const routers: Device[] = [];
  if (routerCount > 0) {
    for (let i = 0; i < routerCount; i++) {
      const x = 300 + i * 240 - ((routerCount - 1) * 120);
      const r = createDevice('router', `R${i + 1}`, x, 120);
      r.config.interfaces['Gi0/0'].ip = `10.0.${i}.1`;
      r.config.interfaces['Gi0/0'].mask = '255.255.255.0';
      r.config.interfaces['Gi0/0'].status = 'up';
      routers.push(r);
      devices.push(r);
    }

    // Interconnect routers sequentially
    for (let i = 0; i < routers.length - 1; i++) {
      const rA = routers[i];
      const rB = routers[i + 1];
      rA.config.interfaces['Gi0/1'].ip = `172.16.${i}.1`;
      rA.config.interfaces['Gi0/1'].mask = '255.255.255.252';
      rA.config.interfaces['Gi0/1'].status = 'up';

      rB.config.interfaces['Gi0/1'].ip = `172.16.${i}.2`;
      rB.config.interfaces['Gi0/1'].mask = '255.255.255.252';
      rB.config.interfaces['Gi0/1'].status = 'up';

      links.push({
        id: `lnk_r${i}_r${i + 1}`,
        fromDevice: rA.id,
        fromPort: 'Gi0/1',
        toDevice: rB.id,
        toPort: 'Gi0/1',
        cable: 'straight',
      });
    }
  }

  // 2. Switches Grid / Stack
  const switches: Device[] = [];
  if (switchCount > 0) {
    const cols = Math.min(3, Math.ceil(Math.sqrt(switchCount)));
    const startY = routerCount > 0 ? 280 : 140;

    for (let i = 0; i < switchCount; i++) {
      let swName = `SW${i + 1}`;
      if (floorMatches && floorMatches[i]) {
        const numStr = floorMatches[i].replace(/floor\s*/i, '');
        swName = `Floor${numStr}-SW`;
      }

      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = 220 + col * 240;
      const y = startY + row * 160;

      const sw = createDevice('switch', swName, x, y);
      switches.push(sw);
      devices.push(sw);

      // Uplink to router if routers exist
      if (routers.length > 0) {
        const parentRouter = routers[i % routers.length];
        links.push({
          id: `lnk_r_sw_${i}`,
          fromDevice: parentRouter.id,
          fromPort: i === 0 ? 'Gi0/0' : `Gi0/${(i % 2) + 1}`,
          toDevice: sw.id,
          toPort: 'Gi0/1',
          cable: 'straight',
        });
      }
    }

    // If NO routers were requested, interconnect all switches sequentially with 802.1Q trunk links
    if (routers.length === 0 && switches.length > 1) {
      for (let i = 0; i < switches.length - 1; i++) {
        const swA = switches[i];
        const swB = switches[i + 1];

        if (swA.config.interfaces['Gi0/1']) {
          swA.config.interfaces['Gi0/1'].mode = 'trunk';
          swA.config.interfaces['Gi0/1'].status = 'up';
        }
        if (swB.config.interfaces['Gi0/1']) {
          swB.config.interfaces['Gi0/1'].mode = 'trunk';
          swB.config.interfaces['Gi0/1'].status = 'up';
        }

        const portA = i === 0 ? 'Gi0/1' : 'Gi0/2';
        const portB = 'Gi0/1';

        links.push({
          id: `lnk_sw_trunk_${i}`,
          fromDevice: swA.id,
          fromPort: portA,
          toDevice: swB.id,
          toPort: portB,
          cable: 'straight',
        });
      }
    }
  }

  // 3. PCs Row (only if requested)
  if (pcCount > 0 && switches.length > 0) {
    const switchRows = Math.ceil(switchCount / 3);
    const startY = (routerCount > 0 ? 280 : 140) + switchRows * 160 + 20;

    for (let i = 0; i < pcCount; i++) {
      const x = 200 + (i % 4) * 180;
      const y = startY + Math.floor(i / 4) * 120;
      const pc = createDevice('pc', `PC${i + 1}`, x, y);
      const parentSw = switches[i % switches.length];
      const subnet = (i % switches.length) + 1;

      pc.config.interfaces['Fa0/0'].ip = `192.168.${subnet}.${10 + i}`;
      pc.config.interfaces['Fa0/0'].mask = '255.255.255.0';
      pc.config.defaultGateway = `192.168.${subnet}.1`;
      devices.push(pc);

      links.push({
        id: `lnk_sw_pc_${i}`,
        fromDevice: parentSw.id,
        fromPort: `Fa0/${i + 1}`,
        toDevice: pc.id,
        toPort: 'Fa0/0',
        cable: 'straight',
      });
    }
  }

  const titleSummary = floorMatches && floorMatches.length > 0
    ? `${floorMatches.length}-Floor Building Switch Infrastructure`
    : `Custom Synthesized Topology (${routerCount > 0 ? routerCount + 'R, ' : ''}${switchCount}SW${pcCount > 0 ? ', ' + pcCount + 'PC' : ''})`;

  const descriptionSummary = switches.length > 1 && routers.length === 0
    ? `Interconnected ${switches.length} floor access switches with 802.1Q trunking links.`
    : 'Hierarchical network architecture generated automatically with appropriate subnets, cabling, and gateway defaults.';

  return {
    title: titleSummary,
    summary: descriptionSummary,
    devices,
    links,
    source: 'offline',
  };
}

// -------------------------------------------------------------------------
// INTERCONNECT TABLE SCHEDULE SYNTHESIZER
// -------------------------------------------------------------------------

export function isInterconnectTablePrompt(rawPrompt: string): boolean {
  const pLower = rawPrompt.toLowerCase();
  if (
    (pLower.includes('switch name') || pLower.includes('switchname') || pLower.includes('trunkport') || pLower.includes('port descrption') || pLower.includes('port description')) &&
    (pLower.includes('description') || pLower.includes('mode') || pLower.includes('port'))
  ) {
    return true;
  }

  const lines = rawPrompt.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let matchCount = 0;
  for (const line of lines) {
    if (
      /\b[A-Za-z0-9_-]+#?\b/.test(line) &&
      /\b(Gi|Te|Fa|Po)\d*[\/\d+]*\b/i.test(line) &&
      (/(\*\*\*|To_|full|1000Base|SFP|SFP-10GBase|a-full|CAB)/i.test(line) || line.includes('\t') || line.includes(','))
    ) {
      matchCount++;
    }
  }
  return matchCount >= 3;
}

interface ParsedRow {
  srcSwitch: string;
  srcPort: string;
  description: string;
  mode: string;
}

function parseInterconnectRows(rawPrompt: string): ParsedRow[] {
  const lines = rawPrompt.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const rows: ParsedRow[] = [];

  for (const line of lines) {
    if (/^switch\s*name/i.test(line) || /^switchname/i.test(line) || /^trunkport/i.test(line)) continue;

    let srcSwitch = '';
    let srcPort = '';
    let description = '';
    let mode = '';

    if (line.includes('\t')) {
      const parts = line.split('\t').map((s) => s.trim());
      srcSwitch = parts[0] || '';
      srcPort = parts[1] || 'Gi0/1';
      description = parts[2] || '';
      mode = parts[3] || '';
    } else if (line.includes('|')) {
      const parts = line.split('|').map((s) => s.trim()).filter(Boolean);
      srcSwitch = parts[0] || '';
      srcPort = parts[1] || 'Gi0/1';
      description = parts[2] || '';
      mode = parts[3] || '';
    } else if (line.includes(',')) {
      const parts = line.split(',').map((s) => s.trim());
      srcSwitch = parts[0] || '';
      srcPort = parts[1] || 'Gi0/1';
      description = parts[2] || '';
      mode = parts[3] || '';
    } else {
      const srcMatch = line.match(/^([A-Za-z0-9_-]+#?)/);
      if (!srcMatch) continue;
      srcSwitch = srcMatch[1];
      const rest = line.slice(srcMatch[0].length).trim();

      const portMatch = rest.match(/^([A-Za-z0-9\/]+)/);
      if (!portMatch) continue;
      srcPort = portMatch[1];
      const rest2 = rest.slice(portMatch[0].length).trim();

      const descMatch = rest2.match(/^(\*{1,3}\s*.*?\s*\*{1,3}|To_[A-Za-z0-9_-]+\s*\*?|[A-Za-z0-9_-]+-AS\d+\s*\*?)/i);
      if (descMatch) {
        description = descMatch[1];
        mode = rest2.slice(descMatch[0].length).trim();
      } else {
        const modeIdx = rest2.search(/(?:full|a-full|10G|1000Base|SFP|a-100)/i);
        if (modeIdx > -1) {
          description = rest2.slice(0, modeIdx).trim();
          mode = rest2.slice(modeIdx).trim();
        } else {
          description = rest2;
        }
      }
    }

    srcSwitch = srcSwitch.replace(/#+$/, '').trim();
    if (srcSwitch) {
      rows.push({ srcSwitch, srcPort, description, mode });
    }
  }

  return rows;
}

function parseTargetFromDescription(
  description: string,
  srcSwitchName: string
): { targetDeviceName: string | null; targetPortName: string | null } {
  if (!description) return { targetDeviceName: null, targetPortName: null };

  const cleanDesc = description.replace(/^\*+|\*+$/g, '').trim();
  if (!cleanDesc) return { targetDeviceName: null, targetPortName: null };

  // 1. Core switch pattern e.g. Core-1/1/2, Core-2/0/7, Core-1/0/6
  const coreMatch = cleanDesc.match(/Core-?(\d+)[_/\s-]*(\d+(?:[\/\d+]*))?/i);
  if (coreMatch) {
    const coreNum = coreMatch[1];
    const portPart = coreMatch[2];
    const targetDeviceName = `Core-${coreNum}`;
    let targetPortName = 'Gi0/1';
    if (portPart) {
      if (portPart.includes('/')) {
        targetPortName = `Gi${portPart}`;
      } else {
        targetPortName = `Gi${coreNum}/0/${portPart}`;
      }
    }
    return { targetDeviceName, targetPortName };
  }

  // 2. Explicit device pattern e.g. To_FLR14-AS2, FLR13-AS2, Basement-AS2, GRD-AS2, FLR1-AS6
  const deviceMatch = cleanDesc.match(/(?:To_)?([A-Za-z0-9_-]+-AS\d+|[A-Za-z0-9_-]+-A\d+)/i);
  if (deviceMatch) {
    let devName = deviceMatch[1].replace(/^To_/i, '').trim();
    devName = devName.replace(/-A(\d+)/i, '-AS$1');
    return { targetDeviceName: devName, targetPortName: null };
  }

  // 3. Port-only description e.g. ***Te2/0/27*** or ***Gi0/1***
  const portOnlyMatch = cleanDesc.match(/^(Te|Gi|Fa|Po)\d*[\/\d+]*$/i);
  if (portOnlyMatch) {
    const targetPortName = portOnlyMatch[0];
    let targetDeviceName: string | null = null;
    const partnerMatch = srcSwitchName.match(/^([A-Za-z0-9_-]+-AS)(\d+)$/i);
    if (partnerMatch) {
      const prefix = partnerMatch[1];
      const num = parseInt(partnerMatch[2], 10);
      targetDeviceName = `${prefix}${num === 1 ? 2 : 1}`;
    }
    return { targetDeviceName, targetPortName };
  }

  return { targetDeviceName: null, targetPortName: null };
}

function determineCable(modeStr: string): 'fiber' | 'dac' | 'straight' {
  const m = modeStr.toLowerCase();
  if (m.includes('cab') || m.includes('cx')) return 'dac';
  if (
    m.includes('sfp') ||
    m.includes('10g') ||
    m.includes('1000base') ||
    m.includes('lx') ||
    m.includes('sx') ||
    m.includes('sr') ||
    m.includes('fiber')
  ) {
    return 'fiber';
  }
  return 'straight';
}

export function buildInterconnectTableTopology(rawPrompt: string): GeneratedTopologyResult {
  const rows = parseInterconnectRows(rawPrompt);
  const deviceMap = new Map<string, Device>();
  const linkMap = new Map<string, Link>();
  const portUsage = new Map<string, Set<string>>();

  const getOrCreateDevice = (name: string): Device => {
    const cleanName = name.replace(/#+$/, '').trim();
    if (deviceMap.has(cleanName)) return deviceMap.get(cleanName)!;

    const isCore = /^core[-_\s]*\d+/i.test(cleanName);
    const devType = isCore ? 'l3switch' : 'switch';
    const dev = createDevice(devType, cleanName, 400, 300);
    deviceMap.set(cleanName, dev);
    portUsage.set(cleanName, new Set());
    return dev;
  };

  for (const row of rows) {
    const srcDev = getOrCreateDevice(row.srcSwitch);

    if (!srcDev.config.interfaces[row.srcPort]) {
      srcDev.config.interfaces[row.srcPort] = {
        name: row.srcPort,
        mac: generateRandomMac(),
        status: 'up',
        speed: row.srcPort.toLowerCase().startsWith('te') ? 10000 : 1000,
        mode: 'trunk',
      };
    } else {
      srcDev.config.interfaces[row.srcPort].mode = 'trunk';
      srcDev.config.interfaces[row.srcPort].status = 'up';
    }
    portUsage.get(srcDev.name)?.add(row.srcPort);

    const { targetDeviceName, targetPortName } = parseTargetFromDescription(row.description, srcDev.name);

    if (targetDeviceName) {
      const targetDev = getOrCreateDevice(targetDeviceName);

      let finalTargetPort = targetPortName;
      if (!finalTargetPort) {
        const usedPorts = portUsage.get(targetDev.name)!;
        if (!usedPorts.has('Gi0/1') && srcDev.name !== targetDev.name) {
          finalTargetPort = 'Gi0/1';
        } else if (!usedPorts.has('Gi0/2')) {
          finalTargetPort = 'Gi0/2';
        } else {
          finalTargetPort = `Gi0/${usedPorts.size + 1}`;
        }
      }

      if (!targetDev.config.interfaces[finalTargetPort]) {
        targetDev.config.interfaces[finalTargetPort] = {
          name: finalTargetPort,
          mac: generateRandomMac(),
          status: 'up',
          speed: finalTargetPort.toLowerCase().startsWith('te') ? 10000 : 1000,
          mode: 'trunk',
        };
      } else {
        targetDev.config.interfaces[finalTargetPort].mode = 'trunk';
        targetDev.config.interfaces[finalTargetPort].status = 'up';
      }
      portUsage.get(targetDev.name)?.add(finalTargetPort);

      const cable = determineCable(row.mode);

      const linkKey =
        [srcDev.id, targetDev.id].sort().join('___') + '::' + [row.srcPort, finalTargetPort].sort().join('___');
      if (!linkMap.has(linkKey) && srcDev.id !== targetDev.id) {
        linkMap.set(linkKey, {
          id: `lnk_${srcDev.name.replace(/[^a-zA-Z0-9]/g, '_')}_${targetDev.name.replace(/[^a-zA-Z0-9]/g, '_')}_${linkMap.size}`,
          fromDevice: srcDev.id,
          fromPort: row.srcPort,
          toDevice: targetDev.id,
          toPort: finalTargetPort,
          cable,
        });
      }
    }
  }

  const allDevices = Array.from(deviceMap.values());
  const coreDevs = allDevices.filter((d) => d.type === 'l3switch' || /^core/i.test(d.name));
  const groundDevs = allDevices.filter((d) => /^grd/i.test(d.name) || /^ground/i.test(d.name));
  const basementDevs = allDevices.filter((d) => /^basement/i.test(d.name) || /^bsm/i.test(d.name));
  const floorDevs = allDevices.filter(
    (d) => !coreDevs.includes(d) && !groundDevs.includes(d) && !basementDevs.includes(d)
  );

  // Core Tier (Top)
  coreDevs.forEach((dev, idx) => {
    const total = coreDevs.length;
    const startX = 400 - (total - 1) * 110;
    dev.x = startX + idx * 220;
    dev.y = 100;
  });

  // Ground Tier
  groundDevs.forEach((dev, idx) => {
    dev.x = 160 + (idx % 6) * 150;
    dev.y = 220 + Math.floor(idx / 6) * 120;
  });

  // Floor Tiers
  floorDevs.sort((a, b) => {
    const numA = parseInt((a.name.match(/flr(\d+)/i) || [])[1] || '0', 10);
    const numB = parseInt((b.name.match(/flr(\d+)/i) || [])[1] || '0', 10);
    if (numA !== numB) return numA - numB;
    return a.name.localeCompare(b.name);
  });

  const floorStartY = groundDevs.length > 0 ? 340 : 240;
  floorDevs.forEach((dev, idx) => {
    const col = idx % 6;
    const row = Math.floor(idx / 6);
    dev.x = 160 + col * 150;
    dev.y = floorStartY + row * 120;
  });

  // Basement Tier (Bottom)
  const maxFloorY = floorDevs.length > 0 ? Math.max(...floorDevs.map((d) => d.y)) : floorStartY;
  const basementStartY = maxFloorY + 140;
  basementDevs.forEach((dev, idx) => {
    dev.x = 160 + (idx % 6) * 150;
    dev.y = basementStartY + Math.floor(idx / 6) * 120;
  });

  return {
    title: 'Enterprise Switch Interconnect Schedule Topology',
    summary: `Synthesized topology from interconnect schedule table containing ${allDevices.length} devices and ${linkMap.size} cabled trunk links.`,
    devices: allDevices,
    links: Array.from(linkMap.values()),
    source: 'offline',
  };
}

