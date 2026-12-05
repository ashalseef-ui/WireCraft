import { LabScenario, Link, Device } from '../types/network';
import { createDevice } from '../engine/deviceSpecs';

const findDev = (devices: Device[], name: string): Device | undefined =>
  devices.find(
    (d) =>
      d.name.toLowerCase() === name.toLowerCase() ||
      d.config.hostname.toLowerCase() === name.toLowerCase()
  );

export const LEARNING_SIM_LABS: LabScenario[] = [
  // =========================================================================
  // TRACK 1: ROUTING PROTOCOLS
  // =========================================================================
  {
    id: 'learn-routing-eigrp',
    title: '11. Dynamic Routing: EIGRP (AS 100)',
    category: 'Routing Protocols',
    track: 'Routing Protocols',
    difficulty: 'Intermediate',
    summary:
      'Build fast-converging Enhanced Interior Gateway Routing Protocol (EIGRP) adjacencies between HQ and Branch routers step-by-step.',
    objective:
      'Configure EIGRP Autonomous System 100 with classless routing (no auto-summary) on R1-HQ and R2-Branch.',
    instructions: [
      'Enter EIGRP AS 100 configuration on R1-HQ and disable auto-summary.',
      'Advertise the HQ LAN (192.168.10.0) and transit WAN link (10.0.0.0) into EIGRP on R1-HQ.',
      'Configure EIGRP AS 100 on R2-Branch and advertise Branch LAN (192.168.20.0) and transit link (10.0.0.0).',
      'Verify EIGRP neighbor adjacency and learned D routes using "show ip route".',
    ],
    steps: [
      {
        id: 'eigrp-step-1',
        title: 'Enable EIGRP AS 100 on R1-HQ',
        conceptNote:
          'EIGRP routers only form neighbor adjacencies when both peers share the exact same Autonomous System (AS) number. Disabling auto-summary ensures classless subnet masks are preserved.',
        targetDevice: 'R1-HQ',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'router eigrp 100',
          'no auto-summary',
          'end',
        ],
        hint: 'Run "router eigrp 100" followed by "no auto-summary" on R1-HQ.',
        check: (devices) => {
          const r1 = findDev(devices, 'R1-HQ');
          return r1?.config.eigrp?.asNumber === 100 && r1?.config.eigrp?.autoSummary === false;
        },
      },
      {
        id: 'eigrp-step-2',
        title: 'Advertise R1-HQ Networks',
        conceptNote:
          'Network statements tell EIGRP which local interfaces participate in sending multicast Hello packets (224.0.0.10) and which prefixes to advertise to peers.',
        targetDevice: 'R1-HQ',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'router eigrp 100',
          'network 192.168.10.0 0.0.0.255',
          'network 10.0.0.0 0.0.0.3',
          'end',
        ],
        hint: 'Add both 192.168.10.0 0.0.0.255 and 10.0.0.0 0.0.0.3 under router eigrp 100.',
        check: (devices) => {
          const r1 = findDev(devices, 'R1-HQ');
          const nets = r1?.config.eigrp?.networks || [];
          return (
            nets.some((n) => n.network === '192.168.10.0') &&
            nets.some((n) => n.network === '10.0.0.0')
          );
        },
      },
      {
        id: 'eigrp-step-3',
        title: 'Configure EIGRP AS 100 on R2-Branch',
        conceptNote:
          'R2-Branch mirrors AS 100 and advertises its local Branch LAN (192.168.20.0/24) plus the shared WAN link (10.0.0.0/30) so bidirectional DUAL convergence completes.',
        targetDevice: 'R2-Branch',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'router eigrp 100',
          'no auto-summary',
          'network 192.168.20.0 0.0.0.255',
          'network 10.0.0.0 0.0.0.3',
          'end',
        ],
        hint: 'On R2-Branch, enable router eigrp 100 and advertise 192.168.20.0 and 10.0.0.0.',
        check: (devices) => {
          const r2 = findDev(devices, 'R2-Branch');
          const nets = r2?.config.eigrp?.networks || [];
          return (
            r2?.config.eigrp?.asNumber === 100 &&
            nets.some((n) => n.network === '192.168.20.0') &&
            nets.some((n) => n.network === '10.0.0.0')
          );
        },
      },
      {
        id: 'eigrp-step-4',
        title: 'Verify EIGRP Neighbors & End-to-End Ping',
        conceptNote:
          'Confirm R1-HQ formed EIGRP AS 100 neighbor adjacency with R2-Branch and trace live ICMP packets from PC-HQ across the DUAL-routed WAN to PC-Branch.',
        targetDevice: 'R1-HQ',
        targetActionType: 'verify',
        commands: ['show ip eigrp neighbors', 'show ip route'],
        verifyPing: { srcDevice: 'PC-HQ', dstIp: '192.168.20.10' },
        hint: 'Run "show ip route" on R1-HQ and test ping from PC-HQ to 192.168.20.10.',
        check: (devices) => {
          const r1 = findDev(devices, 'R1-HQ');
          const r2 = findDev(devices, 'R2-Branch');
          return !!(
            r1?.config.eigrp?.asNumber === 100 &&
            r2?.config.eigrp?.asNumber === 100 &&
            r1.config.eigrp.networks.some((n) => n.network === '10.0.0.0') &&
            r2.config.eigrp.networks.some((n) => n.network === '10.0.0.0')
          );
        },
      },
    ],
    tips: [
      'EIGRP routes appear with code "D" (DUAL) and Administrative Distance 90 in "show ip route".',
      'Always match AS numbers across directly connected neighbors.',
    ],
    solutionCommands: {
      'R1-HQ': [
        'enable',
        'configure terminal',
        'router eigrp 100',
        ' no auto-summary',
        ' network 192.168.10.0 0.0.0.255',
        ' network 10.0.0.0 0.0.0.3',
        'end',
        'show ip route',
      ],
      'R2-Branch': [
        'enable',
        'configure terminal',
        'router eigrp 100',
        ' no auto-summary',
        ' network 192.168.20.0 0.0.0.255',
        ' network 10.0.0.0 0.0.0.3',
        'end',
        'show ip route',
      ],
    },
    initialTopology: () => {
      const r1 = createDevice('router', 'R1-HQ', 260, 140);
      const r2 = createDevice('router', 'R2-Branch', 560, 140);
      const pc1 = createDevice('pc', 'PC-HQ', 260, 320);
      const pc2 = createDevice('pc', 'PC-Branch', 560, 320);

      r1.config.interfaces['Gi0/0'].ip = '192.168.10.1';
      r1.config.interfaces['Gi0/0'].mask = '255.255.255.0';
      r1.config.interfaces['Gi0/0'].status = 'up';
      r1.config.interfaces['Gi0/1'].ip = '10.0.0.1';
      r1.config.interfaces['Gi0/1'].mask = '255.255.255.252';
      r1.config.interfaces['Gi0/1'].status = 'up';

      r2.config.interfaces['Gi0/0'].ip = '192.168.20.1';
      r2.config.interfaces['Gi0/0'].mask = '255.255.255.0';
      r2.config.interfaces['Gi0/0'].status = 'up';
      r2.config.interfaces['Gi0/1'].ip = '10.0.0.2';
      r2.config.interfaces['Gi0/1'].mask = '255.255.255.252';
      r2.config.interfaces['Gi0/1'].status = 'up';

      pc1.config.interfaces['Fa0/0'].ip = '192.168.10.10';
      pc1.config.interfaces['Fa0/0'].mask = '255.255.255.0';
      pc1.config.defaultGateway = '192.168.10.1';

      pc2.config.interfaces['Fa0/0'].ip = '192.168.20.10';
      pc2.config.interfaces['Fa0/0'].mask = '255.255.255.0';
      pc2.config.defaultGateway = '192.168.20.1';

      const links: Link[] = [
        { id: 'lnk_eigrp_wan', fromDevice: r1.id, fromPort: 'Gi0/1', toDevice: r2.id, toPort: 'Gi0/1', cable: 'crossover' },
        { id: 'lnk_eigrp_pc1', fromDevice: r1.id, fromPort: 'Gi0/0', toDevice: pc1.id, toPort: 'Fa0/0', cable: 'straight' },
        { id: 'lnk_eigrp_pc2', fromDevice: r2.id, fromPort: 'Gi0/0', toDevice: pc2.id, toPort: 'Fa0/0', cable: 'straight' },
      ];
      return { devices: [r1, r2, pc1, pc2], links };
    },
    validate: (devices) => {
      const r1 = findDev(devices, 'R1-HQ');
      const r2 = findDev(devices, 'R2-Branch');
      const criteria = [
        {
          name: 'R1-HQ EIGRP AS 100 & no auto-summary configured',
          passed: r1?.config.eigrp?.asNumber === 100 && r1?.config.eigrp?.autoSummary === false,
          message: 'Configure router eigrp 100 and no auto-summary on R1-HQ',
        },
        {
          name: 'R1-HQ advertises 192.168.10.0 and 10.0.0.0',
          passed: !!(
            r1?.config.eigrp?.networks.some((n) => n.network === '192.168.10.0') &&
            r1?.config.eigrp?.networks.some((n) => n.network === '10.0.0.0')
          ),
          message: 'Advertise 192.168.10.0 0.0.0.255 and 10.0.0.0 0.0.0.3 on R1-HQ',
        },
        {
          name: 'R2-Branch EIGRP AS 100 configured with Branch & WAN subnets',
          passed: !!(
            r2?.config.eigrp?.asNumber === 100 &&
            r2?.config.eigrp?.networks.some((n) => n.network === '192.168.20.0') &&
            r2?.config.eigrp?.networks.some((n) => n.network === '10.0.0.0')
          ),
          message: 'Configure router eigrp 100 and advertise 192.168.20.0 and 10.0.0.0 on R2-Branch',
        },
      ];
      const passedCount = criteria.filter((c) => c.passed).length;
      return { passed: passedCount === criteria.length, score: Math.round((passedCount / criteria.length) * 100), criteria };
    },
  },

  {
    id: 'learn-routing-ripv2',
    title: '12. Dynamic Routing: RIPv2 Distance-Vector',
    category: 'Routing Protocols',
    track: 'Routing Protocols',
    difficulty: 'Beginner',
    summary:
      'Configure classless Routing Information Protocol version 2 (RIPv2) across two site routers using hop-count metric.',
    objective:
      'Enable RIP version 2 with no auto-summary on R1-West and R2-East and advertise their local and WAN networks.',
    instructions: [
      'Enable "router rip", "version 2", and "no auto-summary" on R1-West.',
      'Advertise 192.168.1.0 and 10.0.0.0 in RIP on R1-West.',
      'Configure RIPv2 on R2-East and advertise 192.168.2.0 and 10.0.0.0.',
    ],
    steps: [
      {
        id: 'rip-step-1',
        title: 'Enable RIPv2 on R1-West',
        conceptNote:
          'RIPv1 is classful and broadcasts updates without subnet masks. Switching to "version 2" and "no auto-summary" enables VLSM support via multicast 224.0.0.9.',
        targetDevice: 'R1-West',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'router rip',
          'version 2',
          'no auto-summary',
          'network 192.168.1.0',
          'network 10.0.0.0',
          'end',
        ],
        hint: 'Run router rip -> version 2 -> no auto-summary -> network 192.168.1.0 -> network 10.0.0.0 on R1-West.',
        check: (devices) => {
          const r1 = findDev(devices, 'R1-West');
          return (
            r1?.config.rip?.version === 2 &&
            r1?.config.rip?.autoSummary === false &&
            r1?.config.rip?.networks.includes('192.168.1.0') &&
            r1?.config.rip?.networks.includes('10.0.0.0')
          );
        },
      },
      {
        id: 'rip-step-2',
        title: 'Configure RIPv2 on R2-East',
        conceptNote:
          'R2-East exchanges hop-count routing vectors with R1-West over the 10.0.0.0 transit segment, limiting paths up to 15 hops maximum.',
        targetDevice: 'R2-East',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'router rip',
          'version 2',
          'no auto-summary',
          'network 192.168.2.0',
          'network 10.0.0.0',
          'end',
        ],
        hint: 'Mirror RIPv2 config on R2-East with network 192.168.2.0 and network 10.0.0.0.',
        check: (devices) => {
          const r2 = findDev(devices, 'R2-East');
          return (
            r2?.config.rip?.version === 2 &&
            r2?.config.rip?.networks.includes('192.168.2.0') &&
            r2?.config.rip?.networks.includes('10.0.0.0')
          );
        },
      },
      {
        id: 'rip-step-3',
        title: 'Verify RIPv2 Hop-Count Routes & Ping R2-East',
        conceptNote:
          'Confirm RIPv2 updates populated R1-West’s routing table with code "R" and Administrative Distance 120, then ping 192.168.2.1 across the WAN.',
        targetDevice: 'R1-West',
        targetActionType: 'verify',
        commands: ['show ip route', 'show running-config'],
        verifyPing: { srcDevice: 'R1-West', dstIp: '192.168.2.1' },
        hint: 'Run "show ip route" on R1-West and ping 192.168.2.1.',
        check: (devices) => {
          const r1 = findDev(devices, 'R1-West');
          const r2 = findDev(devices, 'R2-East');
          return !!(
            r1?.config.rip?.version === 2 &&
            r2?.config.rip?.version === 2
          );
        },
      },
    ],
    tips: [
      'RIP uses Hop Count as its only metric (max 15 hops, 16 is unreachable).',
      'Administrative Distance of RIP is 120 (compared to OSPF 110 and EIGRP 90).',
    ],
    solutionCommands: {
      'R1-West': ['enable', 'configure terminal', 'router rip', ' version 2', ' no auto-summary', ' network 192.168.1.0', ' network 10.0.0.0', 'end'],
      'R2-East': ['enable', 'configure terminal', 'router rip', ' version 2', ' no auto-summary', ' network 192.168.2.0', ' network 10.0.0.0', 'end'],
    },
    initialTopology: () => {
      const r1 = createDevice('router', 'R1-West', 260, 180);
      const r2 = createDevice('router', 'R2-East', 560, 180);

      r1.config.interfaces['Gi0/0'].ip = '192.168.1.1';
      r1.config.interfaces['Gi0/0'].mask = '255.255.255.0';
      r1.config.interfaces['Gi0/0'].status = 'up';
      r1.config.interfaces['Gi0/1'].ip = '10.0.0.1';
      r1.config.interfaces['Gi0/1'].mask = '255.255.255.252';
      r1.config.interfaces['Gi0/1'].status = 'up';

      r2.config.interfaces['Gi0/0'].ip = '192.168.2.1';
      r2.config.interfaces['Gi0/0'].mask = '255.255.255.0';
      r2.config.interfaces['Gi0/0'].status = 'up';
      r2.config.interfaces['Gi0/1'].ip = '10.0.0.2';
      r2.config.interfaces['Gi0/1'].mask = '255.255.255.252';
      r2.config.interfaces['Gi0/1'].status = 'up';

      return {
        devices: [r1, r2],
        links: [{ id: 'lnk_rip', fromDevice: r1.id, fromPort: 'Gi0/1', toDevice: r2.id, toPort: 'Gi0/1', cable: 'crossover' }],
      };
    },
    validate: (devices) => {
      const r1 = findDev(devices, 'R1-West');
      const r2 = findDev(devices, 'R2-East');
      const criteria = [
        {
          name: 'R1-West running RIPv2 with 192.168.1.0 & 10.0.0.0',
          passed: !!(r1?.config.rip?.version === 2 && r1.config.rip.networks.includes('192.168.1.0') && r1.config.rip.networks.includes('10.0.0.0')),
          message: 'Configure RIPv2 with networks 192.168.1.0 and 10.0.0.0 on R1-West',
        },
        {
          name: 'R2-East running RIPv2 with 192.168.2.0 & 10.0.0.0',
          passed: !!(r2?.config.rip?.version === 2 && r2.config.rip.networks.includes('192.168.2.0') && r2.config.rip.networks.includes('10.0.0.0')),
          message: 'Configure RIPv2 with networks 192.168.2.0 and 10.0.0.0 on R2-East',
        },
      ];
      const passedCount = criteria.filter((c) => c.passed).length;
      return { passed: passedCount === criteria.length, score: Math.round((passedCount / criteria.length) * 100), criteria };
    },
  },

  {
    id: 'learn-routing-ebgp',
    title: '13. Enterprise eBGP WAN Peering',
    category: 'Routing Protocols',
    track: 'Routing Protocols',
    difficulty: 'Advanced',
    summary:
      'Establish External BGP (eBGP) peering between Enterprise AS 65001 and Upstream ISP AS 65002 to advertise public prefixes.',
    objective:
      'Configure eBGP neighbors and advertise enterprise prefix 198.51.100.0/24 from Edge-R1 to ISP-R1.',
    instructions: [
      'On Edge-R1, start "router bgp 65001", peer with neighbor 203.0.113.2 remote-as 65002, and advertise 198.51.100.0/24.',
      'On ISP-R1, start "router bgp 65002" and peer with neighbor 203.0.113.1 remote-as 65001.',
      'Verify BGP session state with "show ip bgp summary".',
    ],
    steps: [
      {
        id: 'bgp-step-1',
        title: 'Configure BGP AS 65001 on Edge-R1',
        conceptNote:
          'Unlike IGP protocols (OSPF/EIGRP), BGP does not auto-discover neighbors via multicast. You must explicitly declare unicast TCP port 179 peers and the remote AS number.',
        targetDevice: 'Edge-R1',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'router bgp 65001',
          'bgp router-id 1.1.1.1',
          'neighbor 203.0.113.2 remote-as 65002',
          'network 198.51.100.0 mask 255.255.255.0',
          'end',
        ],
        hint: 'On Edge-R1: router bgp 65001 -> neighbor 203.0.113.2 remote-as 65002 -> network 198.51.100.0 mask 255.255.255.0',
        check: (devices) => {
          const edge = findDev(devices, 'Edge-R1');
          return !!(
            edge?.config.bgp?.asn === 65001 &&
            edge.config.bgp.neighbors.some((n) => n.ip === '203.0.113.2' && n.remoteAs === 65002) &&
            edge.config.bgp.networks.some((n) => n.network === '198.51.100.0')
          );
        },
      },
      {
        id: 'bgp-step-2',
        title: 'Configure ISP-R1 Peering (AS 65002)',
        conceptNote:
          'BGP peering is bidirectional: ISP-R1 (AS 65002) must explicitly authorize Edge-R1 (203.0.113.1 in AS 65001) to reach the Established state.',
        targetDevice: 'ISP-R1',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'router bgp 65002',
          'bgp router-id 2.2.2.2',
          'neighbor 203.0.113.1 remote-as 65001',
          'network 192.0.2.0 mask 255.255.255.0',
          'end',
        ],
        hint: 'On ISP-R1: router bgp 65002 -> neighbor 203.0.113.1 remote-as 65001',
        check: (devices) => {
          const isp = findDev(devices, 'ISP-R1');
          return !!(
            isp?.config.bgp?.asn === 65002 &&
            isp.config.bgp.neighbors.some((n) => n.ip === '203.0.113.1' && n.remoteAs === 65001)
          );
        },
      },
      {
        id: 'bgp-step-3',
        title: 'Verify eBGP Session & Test Upstream Reachability',
        conceptNote:
          'Confirm the TCP/179 eBGP session reaches Established state with "show ip bgp summary" and send ICMP from Edge-R1 to ISP-R1 LAN 192.0.2.1.',
        targetDevice: 'Edge-R1',
        targetActionType: 'verify',
        commands: ['show ip bgp summary', 'show ip route'],
        verifyPing: { srcDevice: 'Edge-R1', dstIp: '192.0.2.1' },
        hint: 'Execute "show ip bgp summary" on Edge-R1 and test ping to 192.0.2.1.',
        check: (devices) => {
          const edge = findDev(devices, 'Edge-R1');
          const isp = findDev(devices, 'ISP-R1');
          return !!(edge?.config.bgp?.asn === 65001 && isp?.config.bgp?.asn === 65002);
        },
      },
    ],
    tips: [
      'eBGP peers have different AS numbers (AD = 20); iBGP peers share the same AS (AD = 200).',
      'Use "show ip bgp summary" to check Established neighbor state.',
    ],
    solutionCommands: {
      'Edge-R1': ['enable', 'configure terminal', 'router bgp 65001', ' bgp router-id 1.1.1.1', ' neighbor 203.0.113.2 remote-as 65002', ' network 198.51.100.0 mask 255.255.255.0', 'end', 'show ip bgp summary'],
      'ISP-R1': ['enable', 'configure terminal', 'router bgp 65002', ' bgp router-id 2.2.2.2', ' neighbor 203.0.113.1 remote-as 65001', ' network 192.0.2.0 mask 255.255.255.0', 'end', 'show ip bgp summary'],
    },
    initialTopology: () => {
      const edge = createDevice('router', 'Edge-R1', 250, 180);
      const isp = createDevice('router', 'ISP-R1', 560, 180);

      edge.config.interfaces['Gi0/0'].ip = '198.51.100.1';
      edge.config.interfaces['Gi0/0'].mask = '255.255.255.0';
      edge.config.interfaces['Gi0/0'].status = 'up';
      edge.config.interfaces['Gi0/1'].ip = '203.0.113.1';
      edge.config.interfaces['Gi0/1'].mask = '255.255.255.252';
      edge.config.interfaces['Gi0/1'].status = 'up';

      isp.config.interfaces['Gi0/0'].ip = '192.0.2.1';
      isp.config.interfaces['Gi0/0'].mask = '255.255.255.0';
      isp.config.interfaces['Gi0/0'].status = 'up';
      isp.config.interfaces['Gi0/1'].ip = '203.0.113.2';
      isp.config.interfaces['Gi0/1'].mask = '255.255.255.252';
      isp.config.interfaces['Gi0/1'].status = 'up';

      return {
        devices: [edge, isp],
        links: [{ id: 'lnk_bgp_wan', fromDevice: edge.id, fromPort: 'Gi0/1', toDevice: isp.id, toPort: 'Gi0/1', cable: 'straight' }],
      };
    },
    validate: (devices) => {
      const edge = findDev(devices, 'Edge-R1');
      const isp = findDev(devices, 'ISP-R1');
      const criteria = [
        {
          name: 'Edge-R1 AS 65001 peered with 203.0.113.2 (AS 65002)',
          passed: !!(edge?.config.bgp?.asn === 65001 && edge.config.bgp.neighbors.some((n) => n.ip === '203.0.113.2' && n.remoteAs === 65002)),
          message: 'Configure router bgp 65001 and neighbor 203.0.113.2 remote-as 65002 on Edge-R1',
        },
        {
          name: 'Edge-R1 advertises 198.51.100.0/24',
          passed: !!edge?.config.bgp?.networks.some((n) => n.network === '198.51.100.0'),
          message: 'Add network 198.51.100.0 mask 255.255.255.0 on Edge-R1',
        },
        {
          name: 'ISP-R1 AS 65002 peered with 203.0.113.1 (AS 65001)',
          passed: !!(isp?.config.bgp?.asn === 65002 && isp.config.bgp.neighbors.some((n) => n.ip === '203.0.113.1' && n.remoteAs === 65001)),
          message: 'Configure router bgp 65002 and neighbor 203.0.113.1 remote-as 65001 on ISP-R1',
        },
      ];
      const passedCount = criteria.filter((c) => c.passed).length;
      return { passed: passedCount === criteria.length, score: Math.round((passedCount / criteria.length) * 100), criteria };
    },
  },

  // =========================================================================
  // TRACK 2: VPN & TUNNELING (STEP-BY-STEP)
  // =========================================================================
  {
    id: 'learn-vpn-gre-tunnel',
    title: '14. Site-to-Site GRE Point-to-Point Tunnel',
    category: 'VPN & Tunneling',
    track: 'VPN & Tunneling',
    difficulty: 'Intermediate',
    summary:
      'Create a virtual point-to-point GRE tunnel across an ISP transit router to connect two private RFC 1918 LANs.',
    objective:
      'Build interface Tunnel0 on HQ-GW and Branch-GW using 172.16.0.0/30 and route private LANs over the tunnel.',
    instructions: [
      'On HQ-GW: create interface Tunnel0 with IP 172.16.0.1/30, source 198.51.100.1, destination 203.0.113.2, mode gre ip.',
      'On HQ-GW: add static route to 10.20.0.0/24 via 172.16.0.2.',
      'On Branch-GW: create interface Tunnel0 with IP 172.16.0.2/30, source 203.0.113.2, destination 198.51.100.1, mode gre ip.',
      'On Branch-GW: add static route to 10.10.0.0/24 via 172.16.0.1.',
    ],
    steps: [
      {
        id: 'gre-step-1',
        title: 'Create Tunnel0 on HQ-GW',
        conceptNote:
          'GRE (Generic Routing Encapsulation) wraps private LAN packets inside a new public IP header so they can cross the Internet without needing NAT for internal subnets.',
        targetDevice: 'HQ-GW',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'interface Tunnel0',
          'ip address 172.16.0.1 255.255.255.252',
          'tunnel source 198.51.100.1',
          'tunnel destination 203.0.113.2',
          'tunnel mode gre ip',
          'end',
        ],
        hint: 'Configure interface Tunnel0 on HQ-GW with IP 172.16.0.1 255.255.255.252, tunnel source, destination, and mode gre ip.',
        check: (devices) => {
          const hq = findDev(devices, 'HQ-GW');
          const tu = hq?.config.interfaces['Tunnel0'];
          return !!(tu?.ip === '172.16.0.1' && tu.tunnelSource === '198.51.100.1' && tu.tunnelDestination === '203.0.113.2');
        },
      },
      {
        id: 'gre-step-2',
        title: 'Route Branch Subnet Over Tunnel on HQ-GW',
        conceptNote:
          'Creating the tunnel interface alone does not send traffic through it—you must route destination LAN 10.20.0.0/24 toward the remote tunnel IP 172.16.0.2.',
        targetDevice: 'HQ-GW',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'ip route 10.20.0.0 255.255.255.0 172.16.0.2',
          'end',
        ],
        hint: 'Add static route: ip route 10.20.0.0 255.255.255.0 172.16.0.2',
        check: (devices) => {
          const hq = findDev(devices, 'HQ-GW');
          return !!hq?.config.routes.some((r) => r.network === '10.20.0.0' && r.nextHop === '172.16.0.2');
        },
      },
      {
        id: 'gre-step-3',
        title: 'Create Tunnel0 & Return Route on Branch-GW',
        conceptNote:
          'Branch-GW flips the tunnel source/destination endpoints and adds the return static route back to 10.10.0.0/24 via 172.16.0.1.',
        targetDevice: 'Branch-GW',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'interface Tunnel0',
          'ip address 172.16.0.2 255.255.255.252',
          'tunnel source 203.0.113.2',
          'tunnel destination 198.51.100.1',
          'tunnel mode gre ip',
          'exit',
          'ip route 10.10.0.0 255.255.255.0 172.16.0.1',
          'end',
        ],
        hint: 'Configure Tunnel0 (172.16.0.2/30) and route 10.10.0.0/24 via 172.16.0.1 on Branch-GW.',
        check: (devices) => {
          const br = findDev(devices, 'Branch-GW');
          const tu = br?.config.interfaces['Tunnel0'];
          const rt = br?.config.routes.some((r) => r.network === '10.10.0.0' && r.nextHop === '172.16.0.1');
          return !!(tu?.ip === '172.16.0.2' && tu.tunnelDestination === '198.51.100.1' && rt);
        },
      },
      {
        id: 'gre-step-4',
        title: 'Verify Tunnel0 Interface & Ping Across GRE Overlay',
        conceptNote:
          'Verify Tunnel0 is UP/UP in "show interfaces tunnel" and send traffic between HQ-GW private subnet (10.10.0.1) and Branch-GW private subnet (10.20.0.1) encapsulated inside GRE.',
        targetDevice: 'HQ-GW',
        targetActionType: 'verify',
        commands: ['show interfaces tunnel', 'show ip route'],
        verifyPing: { srcDevice: 'HQ-GW', dstIp: '10.20.0.1' },
        hint: 'Run "show interfaces tunnel" on HQ-GW and ping Branch-GW 10.20.0.1.',
        check: (devices) => {
          const hq = findDev(devices, 'HQ-GW');
          const br = findDev(devices, 'Branch-GW');
          return !!(
            hq?.config.interfaces['Tunnel0']?.ip === '172.16.0.1' &&
            br?.config.interfaces['Tunnel0']?.ip === '172.16.0.2'
          );
        },
      },
    ],
    tips: [
      'GRE supports multicast/broadcast traffic (unlike bare IPsec), making it popular for running OSPF/EIGRP over WAN.',
      'GRE itself is NOT encrypted—pair GRE with IPsec (GRE over IPsec) for confidentiality.',
    ],
    solutionCommands: {
      'HQ-GW': [
        'enable', 'configure terminal',
        'interface Tunnel0', ' ip address 172.16.0.1 255.255.255.252', ' tunnel source 198.51.100.1', ' tunnel destination 203.0.113.2', ' tunnel mode gre ip', 'exit',
        'ip route 10.20.0.0 255.255.255.0 172.16.0.2', 'end', 'show interfaces tunnel',
      ],
      'Branch-GW': [
        'enable', 'configure terminal',
        'interface Tunnel0', ' ip address 172.16.0.2 255.255.255.252', ' tunnel source 203.0.113.2', ' tunnel destination 198.51.100.1', ' tunnel mode gre ip', 'exit',
        'ip route 10.10.0.0 255.255.255.0 172.16.0.1', 'end', 'show interfaces tunnel',
      ],
    },
    initialTopology: () => {
      const hq = createDevice('router', 'HQ-GW', 180, 180);
      const isp = createDevice('router', 'ISP-Core', 420, 120);
      const br = createDevice('router', 'Branch-GW', 660, 180);

      hq.config.interfaces['Gi0/0'].ip = '10.10.0.1';
      hq.config.interfaces['Gi0/0'].mask = '255.255.255.0';
      hq.config.interfaces['Gi0/0'].status = 'up';
      hq.config.interfaces['Gi0/1'].ip = '198.51.100.1';
      hq.config.interfaces['Gi0/1'].mask = '255.255.255.252';
      hq.config.interfaces['Gi0/1'].status = 'up';
      hq.config.routes.push({ network: '203.0.113.0', mask: '255.255.255.252', nextHop: '198.51.100.2' });

      isp.config.interfaces['Gi0/0'].ip = '198.51.100.2';
      isp.config.interfaces['Gi0/0'].mask = '255.255.255.252';
      isp.config.interfaces['Gi0/0'].status = 'up';
      isp.config.interfaces['Gi0/1'].ip = '203.0.113.1';
      isp.config.interfaces['Gi0/1'].mask = '255.255.255.252';
      isp.config.interfaces['Gi0/1'].status = 'up';

      br.config.interfaces['Gi0/0'].ip = '10.20.0.1';
      br.config.interfaces['Gi0/0'].mask = '255.255.255.0';
      br.config.interfaces['Gi0/0'].status = 'up';
      br.config.interfaces['Gi0/1'].ip = '203.0.113.2';
      br.config.interfaces['Gi0/1'].mask = '255.255.255.252';
      br.config.interfaces['Gi0/1'].status = 'up';
      br.config.routes.push({ network: '198.51.100.0', mask: '255.255.255.252', nextHop: '203.0.113.1' });

      return {
        devices: [hq, isp, br],
        links: [
          { id: 'lnk_gre_1', fromDevice: hq.id, fromPort: 'Gi0/1', toDevice: isp.id, toPort: 'Gi0/0', cable: 'straight' },
          { id: 'lnk_gre_2', fromDevice: isp.id, fromPort: 'Gi0/1', toDevice: br.id, toPort: 'Gi0/1', cable: 'straight' },
        ],
      };
    },
    validate: (devices) => {
      const hq = findDev(devices, 'HQ-GW');
      const br = findDev(devices, 'Branch-GW');
      const criteria = [
        {
          name: 'HQ-GW Tunnel0 configured (172.16.0.1/30 -> 203.0.113.2)',
          passed: !!(hq?.config.interfaces['Tunnel0']?.ip === '172.16.0.1' && hq.config.interfaces['Tunnel0'].tunnelDestination === '203.0.113.2'),
          message: 'Configure Tunnel0 on HQ-GW',
        },
        {
          name: 'HQ-GW routes 10.20.0.0/24 via Tunnel (172.16.0.2)',
          passed: !!hq?.config.routes.some((r) => r.network === '10.20.0.0' && r.nextHop === '172.16.0.2'),
          message: 'Add ip route 10.20.0.0 255.255.255.0 172.16.0.2 on HQ-GW',
        },
        {
          name: 'Branch-GW Tunnel0 configured & return route added',
          passed: !!(
            br?.config.interfaces['Tunnel0']?.ip === '172.16.0.2' &&
            br.config.routes.some((r) => r.network === '10.10.0.0' && r.nextHop === '172.16.0.1')
          ),
          message: 'Configure Tunnel0 and return route 10.10.0.0/24 via 172.16.0.1 on Branch-GW',
        },
      ];
      const passedCount = criteria.filter((c) => c.passed).length;
      return { passed: passedCount === criteria.length, score: Math.round((passedCount / criteria.length) * 100), criteria };
    },
  },

  {
    id: 'learn-vpn-site-to-site-ipsec',
    title: '15. Site-to-Site IPsec VPN (IKEv1 + ESP Tunnel)',
    category: 'VPN & Tunneling',
    track: 'VPN & Tunneling',
    difficulty: 'Advanced',
    summary:
      'Build an encrypted Site-to-Site IPsec VPN tunnel between SiteA-GW and SiteB-GW across an untrusted ISP using ISAKMP Phase 1, IPsec Phase 2 Transform Sets, Crypto ACLs, and Crypto Maps.',
    objective:
      'Configure IKE Phase 1 & Phase 2 IPsec parameters on both gateways so LAN traffic between 192.168.10.0/24 and 192.168.20.0/24 is ESP-encrypted.',
    instructions: [
      'Step 1 (Phase 1 Policy): On SiteA-GW, configure crypto isakmp policy 10 (AES encryption, SHA hash, pre-share auth, DH group 2).',
      'Step 2 (PSK): Configure pre-shared key "VPNsecret123" for remote peer 203.0.113.2.',
      'Step 3 (Phase 2 Transform & ACL): Create transform-set ESP-AES-SHA and extended ACL VPN-ACL permitting 192.168.10.0 to 192.168.20.0.',
      'Step 4 (Crypto Map & WAN Binding): Create crypto map VPN-MAP 10 ipsec-isakmp, bind peer/transform/ACL, and apply "crypto map VPN-MAP" to Gi0/1.',
      'Step 5 (Mirror Peer): Configure matching Phase 1, Phase 2, and Crypto Map on SiteB-GW toward peer 198.51.100.1.',
    ],
    steps: [
      {
        id: 's2s-step-1',
        title: 'SiteA-GW: IKE Phase 1 (ISAKMP Policy & Key)',
        conceptNote:
          'IKE Phase 1 builds a secure, authenticated management channel (UDP 500) between gateways before any user data moves. Both sides must agree on encryption, hash, DH group, and pre-shared key.',
        targetDevice: 'SiteA-GW',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'crypto isakmp policy 10',
          'encryption aes',
          'hash sha',
          'authentication pre-share',
          'group 2',
          'exit',
          'crypto isakmp key VPNsecret123 address 203.0.113.2',
          'end',
        ],
        hint: 'Define crypto isakmp policy 10 and crypto isakmp key VPNsecret123 address 203.0.113.2 on SiteA-GW.',
        check: (devices) => {
          const gwA = findDev(devices, 'SiteA-GW');
          return !!(
            gwA?.config.ipsec?.isakmpPolicies?.some((p) => p.priority === 10) &&
            gwA.config.ipsec.preSharedKeys?.['203.0.113.2'] === 'VPNsecret123'
          );
        },
      },
      {
        id: 's2s-step-2',
        title: 'SiteA-GW: Phase 2 Transform Set & Interesting Traffic ACL',
        conceptNote:
          'IKE Phase 2 defines how actual IP packets are encrypted (ESP-AES + SHA HMAC). The Crypto ACL identifies which source-to-destination flows trigger encryption.',
        targetDevice: 'SiteA-GW',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'crypto ipsec transform-set ESP-AES-SHA esp-aes esp-sha-hmac',
          'exit',
          'ip access-list extended VPN-ACL',
          'permit ip 192.168.10.0 192.168.20.0',
          'end',
        ],
        hint: 'Create transform-set ESP-AES-SHA and extended ACL VPN-ACL permitting 192.168.10.0 to 192.168.20.0.',
        check: (devices) => {
          const gwA = findDev(devices, 'SiteA-GW');
          return !!(
            gwA?.config.ipsec?.transformSets?.['ESP-AES-SHA'] &&
            gwA.config.accessLists?.['VPN-ACL']?.rules.length
          );
        },
      },
      {
        id: 's2s-step-3',
        title: 'SiteA-GW: Assemble Crypto Map & Apply to WAN (Gi0/1)',
        conceptNote:
          'The Crypto Map ties together the remote peer IP, Phase 2 Transform Set, and Interesting Traffic ACL—and finally activates IPsec when applied to the physical WAN interface.',
        targetDevice: 'SiteA-GW',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'crypto map VPN-MAP 10 ipsec-isakmp',
          'set peer 203.0.113.2',
          'set transform-set ESP-AES-SHA',
          'match address VPN-ACL',
          'exit',
          'interface Gi0/1',
          'crypto map VPN-MAP',
          'end',
        ],
        hint: 'Create crypto map VPN-MAP 10 ipsec-isakmp, set peer 203.0.113.2, transform-set ESP-AES-SHA, match address VPN-ACL, then apply crypto map VPN-MAP on Gi0/1.',
        check: (devices) => {
          const gwA = findDev(devices, 'SiteA-GW');
          const cm = gwA?.config.ipsec?.cryptoMaps?.['VPN-MAP'];
          return !!(
            cm?.peer === '203.0.113.2' &&
            cm?.transformSet === 'ESP-AES-SHA' &&
            cm?.acl === 'VPN-ACL' &&
            gwA?.config.interfaces['Gi0/1']?.ipsecCryptoMap === 'VPN-MAP'
          );
        },
      },
      {
        id: 's2s-step-4',
        title: 'SiteB-GW: Mirror IPsec Configuration Toward SiteA-GW',
        conceptNote:
          'SiteB-GW must have matching ISAKMP policy, identical Pre-Shared Key targeting 198.51.100.1, mirrored ACL, and crypto map bound to its WAN interface Gi0/1.',
        targetDevice: 'SiteB-GW',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'crypto isakmp policy 10',
          'encryption aes',
          'hash sha',
          'authentication pre-share',
          'group 2',
          'exit',
          'crypto isakmp key VPNsecret123 address 198.51.100.1',
          'crypto ipsec transform-set ESP-AES-SHA esp-aes esp-sha-hmac',
          'exit',
          'ip access-list extended VPN-ACL',
          'permit ip 192.168.20.0 192.168.10.0',
          'exit',
          'crypto map VPN-MAP 10 ipsec-isakmp',
          'set peer 198.51.100.1',
          'set transform-set ESP-AES-SHA',
          'match address VPN-ACL',
          'exit',
          'interface Gi0/1',
          'crypto map VPN-MAP',
          'end',
        ],
        hint: 'Apply mirrored Phase 1, Phase 2, and Crypto Map VPN-MAP on SiteB-GW pointing to peer 198.51.100.1.',
        check: (devices) => {
          const gwB = findDev(devices, 'SiteB-GW');
          const cm = gwB?.config.ipsec?.cryptoMaps?.['VPN-MAP'];
          return !!(
            cm?.peer === '198.51.100.1' &&
            gwB?.config.ipsec?.preSharedKeys?.['198.51.100.1'] === 'VPNsecret123' &&
            gwB?.config.interfaces['Gi0/1']?.ipsecCryptoMap === 'VPN-MAP'
          );
        },
      },
      {
        id: 's2s-step-5',
        title: 'Verify Tunnel SAs & Encrypted Ping',
        conceptNote:
          'Verify active IKEv1/IPsec Security Associations with "show crypto ipsec sa". Sending ICMP from PC-SiteA to 192.168.20.10 will now display ESP encapsulation hops on the canvas!',
        targetDevice: 'SiteA-GW',
        targetActionType: 'verify',
        commands: ['show crypto isakmp sa', 'show crypto ipsec sa'],
        verifyPing: { srcDevice: 'PC-SiteA', dstIp: '192.168.20.10' },
        hint: 'Run "show crypto ipsec sa" on SiteA-GW or send a Ping from PC-SiteA to 192.168.20.10.',
        check: (devices) => {
          const gwA = findDev(devices, 'SiteA-GW');
          const gwB = findDev(devices, 'SiteB-GW');
          return !!(
            gwA?.config.interfaces['Gi0/1']?.ipsecCryptoMap &&
            gwB?.config.interfaces['Gi0/1']?.ipsecCryptoMap
          );
        },
      },
    ],
    tips: [
      'Always verify WAN reachability between public peers (198.51.100.1 <-> 203.0.113.2) before troubleshooting IPsec.',
      'Pre-Shared Keys and Phase 1 / Phase 2 parameters must match identically on both ends.',
    ],
    solutionCommands: {
      'SiteA-GW': [
        'enable', 'configure terminal',
        'crypto isakmp policy 10', ' encr aes', ' hash sha', ' authentication pre-share', ' group 2', 'exit',
        'crypto isakmp key VPNsecret123 address 203.0.113.2',
        'crypto ipsec transform-set ESP-AES-SHA esp-aes esp-sha-hmac', 'exit',
        'ip access-list extended VPN-ACL', ' permit ip 192.168.10.0 192.168.20.0', 'exit',
        'crypto map VPN-MAP 10 ipsec-isakmp', ' set peer 203.0.113.2', ' set transform-set ESP-AES-SHA', ' match address VPN-ACL', 'exit',
        'interface Gi0/1', ' crypto map VPN-MAP', 'end', 'show crypto ipsec sa',
      ],
      'SiteB-GW': [
        'enable', 'configure terminal',
        'crypto isakmp policy 10', ' encr aes', ' hash sha', ' authentication pre-share', ' group 2', 'exit',
        'crypto isakmp key VPNsecret123 address 198.51.100.1',
        'crypto ipsec transform-set ESP-AES-SHA esp-aes esp-sha-hmac', 'exit',
        'ip access-list extended VPN-ACL', ' permit ip 192.168.20.0 192.168.10.0', 'exit',
        'crypto map VPN-MAP 10 ipsec-isakmp', ' set peer 198.51.100.1', ' set transform-set ESP-AES-SHA', ' match address VPN-ACL', 'exit',
        'interface Gi0/1', ' crypto map VPN-MAP', 'end', 'show crypto ipsec sa',
      ],
    },
    initialTopology: () => {
      const gwA = createDevice('router', 'SiteA-GW', 200, 180);
      const isp = createDevice('router', 'ISP-Cloud', 420, 100);
      const gwB = createDevice('router', 'SiteB-GW', 640, 180);
      const pcA = createDevice('pc', 'PC-SiteA', 200, 340);
      const pcB = createDevice('pc', 'PC-SiteB', 640, 340);

      gwA.config.interfaces['Gi0/0'].ip = '192.168.10.1';
      gwA.config.interfaces['Gi0/0'].mask = '255.255.255.0';
      gwA.config.interfaces['Gi0/0'].status = 'up';
      gwA.config.interfaces['Gi0/1'].ip = '198.51.100.1';
      gwA.config.interfaces['Gi0/1'].mask = '255.255.255.252';
      gwA.config.interfaces['Gi0/1'].status = 'up';
      gwA.config.routes.push({ network: '0.0.0.0', mask: '0.0.0.0', nextHop: '198.51.100.2' });

      isp.config.interfaces['Gi0/0'].ip = '198.51.100.2';
      isp.config.interfaces['Gi0/0'].mask = '255.255.255.252';
      isp.config.interfaces['Gi0/0'].status = 'up';
      isp.config.interfaces['Gi0/1'].ip = '203.0.113.1';
      isp.config.interfaces['Gi0/1'].mask = '255.255.255.252';
      isp.config.interfaces['Gi0/1'].status = 'up';

      gwB.config.interfaces['Gi0/0'].ip = '192.168.20.1';
      gwB.config.interfaces['Gi0/0'].mask = '255.255.255.0';
      gwB.config.interfaces['Gi0/0'].status = 'up';
      gwB.config.interfaces['Gi0/1'].ip = '203.0.113.2';
      gwB.config.interfaces['Gi0/1'].mask = '255.255.255.252';
      gwB.config.interfaces['Gi0/1'].status = 'up';
      gwB.config.routes.push({ network: '0.0.0.0', mask: '0.0.0.0', nextHop: '203.0.113.1' });

      pcA.config.interfaces['Fa0/0'].ip = '192.168.10.10';
      pcA.config.interfaces['Fa0/0'].mask = '255.255.255.0';
      pcA.config.defaultGateway = '192.168.10.1';

      pcB.config.interfaces['Fa0/0'].ip = '192.168.20.10';
      pcB.config.interfaces['Fa0/0'].mask = '255.255.255.0';
      pcB.config.defaultGateway = '192.168.20.1';

      return {
        devices: [gwA, isp, gwB, pcA, pcB],
        links: [
          { id: 'lnk_s2s_1', fromDevice: gwA.id, fromPort: 'Gi0/1', toDevice: isp.id, toPort: 'Gi0/0', cable: 'straight' },
          { id: 'lnk_s2s_2', fromDevice: isp.id, fromPort: 'Gi0/1', toDevice: gwB.id, toPort: 'Gi0/1', cable: 'straight' },
          { id: 'lnk_s2s_pca', fromDevice: gwA.id, fromPort: 'Gi0/0', toDevice: pcA.id, toPort: 'Fa0/0', cable: 'straight' },
          { id: 'lnk_s2s_pcb', fromDevice: gwB.id, fromPort: 'Gi0/0', toDevice: pcB.id, toPort: 'Fa0/0', cable: 'straight' },
        ],
      };
    },
    validate: (devices) => {
      const gwA = findDev(devices, 'SiteA-GW');
      const gwB = findDev(devices, 'SiteB-GW');
      const criteria = [
        {
          name: 'SiteA-GW ISAKMP Policy & PSK (203.0.113.2)',
          passed: !!(gwA?.config.ipsec?.isakmpPolicies?.length && gwA.config.ipsec.preSharedKeys?.['203.0.113.2'] === 'VPNsecret123'),
          message: 'Configure ISAKMP policy 10 & PSK VPNsecret123 for 203.0.113.2 on SiteA-GW',
        },
        {
          name: 'SiteA-GW Transform Set, ACL & Crypto Map on Gi0/1',
          passed: !!(
            gwA?.config.ipsec?.transformSets?.['ESP-AES-SHA'] &&
            gwA?.config.ipsec?.cryptoMaps?.['VPN-MAP']?.peer === '203.0.113.2' &&
            gwA?.config.interfaces['Gi0/1']?.ipsecCryptoMap === 'VPN-MAP'
          ),
          message: 'Configure crypto map VPN-MAP and bind to Gi0/1 on SiteA-GW',
        },
        {
          name: 'SiteB-GW Mirrored IPsec Tunnel & Crypto Map on Gi0/1',
          passed: !!(
            gwB?.config.ipsec?.preSharedKeys?.['198.51.100.1'] === 'VPNsecret123' &&
            gwB?.config.ipsec?.cryptoMaps?.['VPN-MAP']?.peer === '198.51.100.1' &&
            gwB?.config.interfaces['Gi0/1']?.ipsecCryptoMap === 'VPN-MAP'
          ),
          message: 'Mirror ISAKMP, Transform-Set, and Crypto Map VPN-MAP on SiteB-GW',
        },
      ];
      const passedCount = criteria.filter((c) => c.passed).length;
      return { passed: passedCount === criteria.length, score: Math.round((passedCount / criteria.length) * 100), criteria };
    },
  },

  {
    id: 'learn-vpn-remote-access',
    title: '16. Remote Access VPN (Client-to-Site Portal)',
    category: 'VPN & Tunneling',
    track: 'VPN & Tunneling',
    difficulty: 'Intermediate',
    summary:
      'Configure an HQ Remote Access VPN gateway with local user authentication and a virtual IP pool, then connect a traveling employee laptop via the Desktop VPN Client.',
    objective:
      'Enable Remote Access VPN group "CORP-VPN" on HQ-VPN-GW and authenticate Remote-Laptop to obtain a virtual 172.16.99.x tunnel IP.',
    instructions: [
      'On HQ-VPN-GW, create a local user account: "username remoteuser secret vpnpass123".',
      'Define the client address pool: "ip local pool VPN-POOL 172.16.99.10 172.16.99.50".',
      'Create & enable the Remote Access group: "crypto vpn remote-access group CORP-VPN", "vpn-pool VPN-POOL", "auth-protocol ssl-anyconnect", "enable".',
      'Open Remote-Laptop -> Desktop -> VPN Client, connect to 203.0.113.1 (Group: CORP-VPN, User: remoteuser / vpnpass123).',
    ],
    steps: [
      {
        id: 'ravpn-step-1',
        title: 'Create Local VPN User Credentials on HQ-VPN-GW',
        conceptNote:
          'Remote Access VPN users connect from unpredictable home/hotel IPs, so pre-shared keys per IP do not scale. Instead, the gateway authenticates individual user credentials (or RADIUS/LDAP).',
        targetDevice: 'HQ-VPN-GW',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'username remoteuser secret vpnpass123',
          'end',
        ],
        hint: 'Run "username remoteuser secret vpnpass123" in global config on HQ-VPN-GW.',
        check: (devices) => {
          const gw = findDev(devices, 'HQ-VPN-GW');
          return gw?.config.localUsers?.['remoteuser']?.password === 'vpnpass123';
        },
      },
      {
        id: 'ravpn-step-2',
        title: 'Define Client Virtual IP Pool & Tunnel Group',
        conceptNote:
          'When a remote laptop connects, the VPN gateway leases a virtual tunnel IP from VPN-POOL (172.16.99.10–50) so internal HQ servers treat the laptop like an on-premise client.',
        targetDevice: 'HQ-VPN-GW',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'ip local pool VPN-POOL 172.16.99.10 172.16.99.50',
          'crypto vpn remote-access group CORP-VPN',
          'vpn-pool VPN-POOL 172.16.99.10 172.16.99.50',
          'auth-protocol ssl-anyconnect',
          'enable',
          'end',
        ],
        hint: 'Configure ip local pool VPN-POOL and crypto vpn remote-access group CORP-VPN with enable on HQ-VPN-GW.',
        check: (devices) => {
          const gw = findDev(devices, 'HQ-VPN-GW');
          return !!(
            gw?.config.remoteAccessVpn?.enabled &&
            gw.config.remoteAccessVpn.groupName === 'CORP-VPN' &&
            gw.config.remoteAccessVpn.poolStartIp === '172.16.99.10'
          );
        },
      },
      {
        id: 'ravpn-step-3',
        title: 'Connect Remote-Laptop via Desktop VPN Client',
        conceptNote:
          'Open Remote-Laptop -> Desktop -> VPN Client, enter Gateway 203.0.113.1, Group CORP-VPN, and remoteuser/vpnpass123 to bring up the encrypted SSL/TLS tunnel.',
        targetDevice: 'Remote-Laptop',
        targetActionType: 'desktop-vpn',
        vpnConnectConfig: {
          serverIp: '203.0.113.1',
          groupName: 'CORP-VPN',
          username: 'remoteuser',
          password: 'vpnpass123',
        },
        hint: 'Open Remote-Laptop > Desktop tab > VPN Client, enter 203.0.113.1 / CORP-VPN / remoteuser / vpnpass123 and click Connect.',
        check: (devices) => {
          const laptop = findDev(devices, 'Remote-Laptop');
          return !!laptop?.config.vpnClient?.connected;
        },
      },
      {
        id: 'ravpn-step-4',
        title: 'Verify Active Session on HQ-VPN-GW & Ping HQ File Server',
        conceptNote:
          'Once connected, "show vpn-sessiondb" on HQ-VPN-GW confirms the active remote client username and leased Virtual IP (172.16.99.10). Test encrypted reachability to HQ-FileServer (10.20.0.10).',
        targetDevice: 'HQ-VPN-GW',
        targetActionType: 'verify',
        commands: ['show vpn-sessiondb'],
        verifyPing: { srcDevice: 'Remote-Laptop', dstIp: '10.20.0.10' },
        hint: 'Run "show vpn-sessiondb" on HQ-VPN-GW or ping 10.20.0.10 from Remote-Laptop.',
        check: (devices) => {
          const gw = findDev(devices, 'HQ-VPN-GW');
          const laptop = findDev(devices, 'Remote-Laptop');
          return !!(laptop?.config.vpnClient?.connected && (gw?.config.remoteAccessVpn?.connectedClients?.length || 0) > 0);
        },
      },
    ],
    tips: [
      'Split-tunneling sends only corporate subnets over the VPN while letting general web traffic go directly to the user’s ISP.',
      'After connecting the VPN Client, run "ipconfig" in Remote-Laptop Terminal to inspect the virtual VPN adapter.',
    ],
    solutionCommands: {
      'HQ-VPN-GW': [
        'enable', 'configure terminal',
        'username remoteuser secret vpnpass123',
        'ip local pool VPN-POOL 172.16.99.10 172.16.99.50',
        'crypto vpn remote-access group CORP-VPN',
        ' vpn-pool VPN-POOL 172.16.99.10 172.16.99.50',
        ' auth-protocol ssl-anyconnect',
        ' enable',
        'end',
        'show vpn-sessiondb',
      ],
      'Remote-Laptop (Desktop > VPN Client)': [
        'VPN Gateway IP: 203.0.113.1',
        'Tunnel Group: CORP-VPN',
        'Username: remoteuser',
        'Password: vpnpass123',
      ],
    },
    initialTopology: () => {
      const laptop = createDevice('laptop', 'Remote-Laptop', 160, 200);
      const isp = createDevice('router', 'ISP-Transit', 360, 140);
      const hqGw = createDevice('firewall', 'HQ-VPN-GW', 560, 180);
      const srv = createDevice('server', 'HQ-FileServer', 740, 200);

      laptop.config.interfaces['Fa0/0'].ip = '198.51.100.50';
      laptop.config.interfaces['Fa0/0'].mask = '255.255.255.0';
      laptop.config.defaultGateway = '198.51.100.1';

      isp.config.interfaces['Gi0/0'].ip = '198.51.100.1';
      isp.config.interfaces['Gi0/0'].mask = '255.255.255.0';
      isp.config.interfaces['Gi0/0'].status = 'up';
      isp.config.interfaces['Gi0/1'].ip = '203.0.113.2';
      isp.config.interfaces['Gi0/1'].mask = '255.255.255.252';
      isp.config.interfaces['Gi0/1'].status = 'up';

      hqGw.config.interfaces['Gi0/0'].ip = '203.0.113.1';
      hqGw.config.interfaces['Gi0/0'].mask = '255.255.255.252';
      hqGw.config.interfaces['Gi0/0'].status = 'up';
      hqGw.config.interfaces['Gi0/1'].ip = '10.20.0.1';
      hqGw.config.interfaces['Gi0/1'].mask = '255.255.255.0';
      hqGw.config.interfaces['Gi0/1'].status = 'up';
      hqGw.config.routes.push({ network: '0.0.0.0', mask: '0.0.0.0', nextHop: '203.0.113.2' });

      srv.config.interfaces['Fa0/0'].ip = '10.20.0.10';
      srv.config.interfaces['Fa0/0'].mask = '255.255.255.0';
      srv.config.defaultGateway = '10.20.0.1';

      return {
        devices: [laptop, isp, hqGw, srv],
        links: [
          { id: 'lnk_ra_1', fromDevice: laptop.id, fromPort: 'Fa0/0', toDevice: isp.id, toPort: 'Gi0/0', cable: 'straight' },
          { id: 'lnk_ra_2', fromDevice: isp.id, fromPort: 'Gi0/1', toDevice: hqGw.id, toPort: 'Gi0/0', cable: 'straight' },
          { id: 'lnk_ra_3', fromDevice: hqGw.id, fromPort: 'Gi0/1', toDevice: srv.id, toPort: 'Fa0/0', cable: 'straight' },
        ],
      };
    },
    validate: (devices) => {
      const gw = findDev(devices, 'HQ-VPN-GW');
      const laptop = findDev(devices, 'Remote-Laptop');
      const criteria = [
        {
          name: 'Local VPN user "remoteuser" configured on HQ-VPN-GW',
          passed: gw?.config.localUsers?.['remoteuser']?.password === 'vpnpass123',
          message: 'Run "username remoteuser secret vpnpass123" on HQ-VPN-GW',
        },
        {
          name: 'Remote Access pool & group CORP-VPN enabled on HQ-VPN-GW',
          passed: !!(gw?.config.remoteAccessVpn?.enabled && gw.config.remoteAccessVpn.groupName === 'CORP-VPN'),
          message: 'Configure ip local pool & crypto vpn remote-access group CORP-VPN on HQ-VPN-GW',
        },
        {
          name: 'Remote-Laptop VPN Client connected with Virtual IP',
          passed: !!(laptop?.config.vpnClient?.connected && laptop.config.vpnClient.tunnelIp?.startsWith('172.16.99.')),
          message: 'Connect Remote-Laptop Desktop > VPN Client to 203.0.113.1',
        },
      ];
      const passedCount = criteria.filter((c) => c.passed).length;
      return { passed: passedCount === criteria.length, score: Math.round((passedCount / criteria.length) * 100), criteria };
    },
  },

  // =========================================================================
  // TRACK 3: SECURITY & SERVICES (NAT / PAT + ACL)
  // =========================================================================
  {
    id: 'learn-sec-nat-pat',
    title: '17. NAT Overload (PAT) & Extended ACL Filtering',
    category: 'Security & Services',
    track: 'Security & Services',
    difficulty: 'Intermediate',
    summary:
      'Translate private LAN workstations (192.168.1.0/24) to a single public WAN IP using Port Address Translation (PAT / Overload).',
    objective:
      'Define inside/outside NAT interfaces, permit 192.168.1.0 in ACL 1, and enable NAT overload on Gi0/1.',
    instructions: [
      'Mark Gi0/0 as "ip nat inside" and Gi0/1 as "ip nat outside" on Edge-NAT.',
      'Create standard ACL 1 permitting 192.168.1.0 0.0.0.255.',
      'Enable PAT globally: "ip nat inside source list 1 interface Gi0/1 overload".',
    ],
    steps: [
      {
        id: 'nat-step-1',
        title: 'Assign Inside and Outside NAT Zones',
        conceptNote:
          'Every NAT router must know which interface faces the private internal network ("ip nat inside") and which faces the public Internet ("ip nat outside").',
        targetDevice: 'Edge-NAT',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'interface Gi0/0',
          'ip nat inside',
          'interface Gi0/1',
          'ip nat outside',
          'end',
        ],
        hint: 'Set "ip nat inside" on Gi0/0 and "ip nat outside" on Gi0/1.',
        check: (devices) => {
          const r = findDev(devices, 'Edge-NAT');
          return !!(
            r?.config.interfaces['Gi0/0']?.natType === 'inside' &&
            r?.config.interfaces['Gi0/1']?.natType === 'outside'
          );
        },
      },
      {
        id: 'nat-step-2',
        title: 'Define Translation ACL & PAT Overload Rule',
        conceptNote:
          'ACL 1 specifies which private hosts are allowed to be translated. Adding the "overload" keyword enables PAT, letting thousands of LAN hosts share one public IP via unique TCP/UDP source ports.',
        targetDevice: 'Edge-NAT',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'access-list 1 permit 192.168.1.0 0.0.0.255',
          'ip nat inside source list 1 interface Gi0/1 overload',
          'end',
        ],
        hint: 'Create access-list 1 permit 192.168.1.0 0.0.0.255 and ip nat inside source list 1 interface Gi0/1 overload.',
        check: (devices) => {
          const r = findDev(devices, 'Edge-NAT');
          return !!(r?.config.nat?.enabled && r.config.nat.overloadAcl === '1');
        },
      },
      {
        id: 'nat-step-3',
        title: 'Verify PAT Translations & Public Web Reachability',
        conceptNote:
          'Inspect NAT configuration on Edge-NAT and trace ICMP from private LAN-PC (192.168.1.10) translated through Gi0/1 (203.0.113.1) to Public-Web (203.0.113.2).',
        targetDevice: 'Edge-NAT',
        targetActionType: 'verify',
        commands: ['show ip nat translations', 'show access-lists'],
        verifyPing: { srcDevice: 'LAN-PC', dstIp: '203.0.113.2' },
        hint: 'Check NAT state on Edge-NAT and test ping from LAN-PC to 203.0.113.2.',
        check: (devices) => {
          const r = findDev(devices, 'Edge-NAT');
          return !!(r?.config.nat?.enabled && r.config.nat.overloadAcl === '1');
        },
      },
    ],
    tips: [
      'Use "show ip nat translations" to inspect inside-local to inside-global port mappings.',
    ],
    solutionCommands: {
      'Edge-NAT': [
        'enable', 'configure terminal',
        'interface Gi0/0', ' ip nat inside',
        'interface Gi0/1', ' ip nat outside', 'exit',
        'access-list 1 permit 192.168.1.0 0.0.0.255',
        'ip nat inside source list 1 interface Gi0/1 overload',
        'end',
      ],
    },
    initialTopology: () => {
      const pc = createDevice('pc', 'LAN-PC', 200, 260);
      const r = createDevice('router', 'Edge-NAT', 420, 180);
      const web = createDevice('server', 'Public-Web', 640, 180);

      pc.config.interfaces['Fa0/0'].ip = '192.168.1.10';
      pc.config.interfaces['Fa0/0'].mask = '255.255.255.0';
      pc.config.defaultGateway = '192.168.1.1';

      r.config.interfaces['Gi0/0'].ip = '192.168.1.1';
      r.config.interfaces['Gi0/0'].mask = '255.255.255.0';
      r.config.interfaces['Gi0/0'].status = 'up';
      r.config.interfaces['Gi0/1'].ip = '203.0.113.1';
      r.config.interfaces['Gi0/1'].mask = '255.255.255.252';
      r.config.interfaces['Gi0/1'].status = 'up';

      web.config.interfaces['Fa0/0'].ip = '203.0.113.2';
      web.config.interfaces['Fa0/0'].mask = '255.255.255.252';
      web.config.defaultGateway = '203.0.113.1';

      return {
        devices: [pc, r, web],
        links: [
          { id: 'lnk_nat_1', fromDevice: pc.id, fromPort: 'Fa0/0', toDevice: r.id, toPort: 'Gi0/0', cable: 'straight' },
          { id: 'lnk_nat_2', fromDevice: r.id, fromPort: 'Gi0/1', toDevice: web.id, toPort: 'Fa0/0', cable: 'straight' },
        ],
      };
    },
    validate: (devices) => {
      const r = findDev(devices, 'Edge-NAT');
      const criteria = [
        {
          name: 'Gi0/0 inside & Gi0/1 outside NAT zones set',
          passed: !!(r?.config.interfaces['Gi0/0']?.natType === 'inside' && r?.config.interfaces['Gi0/1']?.natType === 'outside'),
          message: 'Configure ip nat inside on Gi0/0 and ip nat outside on Gi0/1',
        },
        {
          name: 'PAT Overload rule configured with ACL 1',
          passed: !!(r?.config.nat?.enabled && r.config.nat.overloadAcl === '1'),
          message: 'Configure access-list 1 and ip nat inside source list 1 interface Gi0/1 overload',
        },
      ];
      const passedCount = criteria.filter((c) => c.passed).length;
      return { passed: passedCount === criteria.length, score: Math.round((passedCount / criteria.length) * 100), criteria };
    },
  },
];
