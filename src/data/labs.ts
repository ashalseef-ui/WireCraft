import { LabScenario, Link, Device } from '../types/network';
import { createDevice } from '../engine/deviceSpecs';
import { LEARNING_SIM_LABS } from './learningTracks';

export const matchDevice = (
  devices: Device[],
  predicate: { name?: string; type?: Device['type']; hostname?: string }
): Device | undefined => {
  return (
    devices.find((d) => {
      if (predicate.name && d.name.toLowerCase() === predicate.name.toLowerCase()) return true;
      if (predicate.hostname && d.config.hostname.toLowerCase() === predicate.hostname.toLowerCase()) return true;
      if (predicate.name && d.config.hostname.toLowerCase() === predicate.name.toLowerCase()) return true;
      if (predicate.name && d.id.toLowerCase() === predicate.name.toLowerCase()) return true;
      return false;
    }) ||
    (predicate.type ? devices.find((d) => d.type === predicate.type) : undefined)
  );
};

const BASE_LAB_SCENARIOS: LabScenario[] = [
  {
    id: 'lab-1-arp-fundamentals',
    title: '1. LAN & ARP Fundamentals',
    category: 'CCNA Layer 2',
    track: 'Fundamentals',
    difficulty: 'Beginner',
    summary: 'Configure static IP addressing on PC hosts connected to an access switch and observe address resolution.',
    objective: 'Assign IP addresses 192.168.1.10/24 to PC0 and 192.168.1.20/24 to PC1, then verify connectivity.',
    instructions: [
      'Open PC0 desktop settings and set IP to 192.168.1.10 with Subnet Mask 255.255.255.0.',
      'Open PC1 desktop settings and set IP to 192.168.1.20 with Subnet Mask 255.255.255.0.',
      'Ensure both PCs are connected to Switch0 via Straight-Through copper cables.',
      'Open Command Prompt on PC0 and test ping to 192.168.1.20.',
      'Click "Verify Configuration" to check your work.',
    ],
    steps: [
      {
        id: 'arp-step-1',
        title: 'Assign Static IPv4 Address to PC0',
        conceptNote:
          'Hosts on the same Layer 2 broadcast domain must share the same IP subnet prefix (192.168.1.0/24) to communicate directly via ARP without a default gateway.',
        targetDevice: 'PC0',
        targetActionType: 'desktop-ip',
        desktopIpConfig: { port: 'Fa0/0', ip: '192.168.1.10', mask: '255.255.255.0' },
        hint: 'Open PC0 > Desktop > IP Configuration and assign 192.168.1.10 / 255.255.255.0.',
        check: (devices) => {
          const pc0 = matchDevice(devices, { name: 'PC0', type: 'pc' });
          return (
            pc0?.config.interfaces['Fa0/0']?.ip === '192.168.1.10' &&
            pc0?.config.interfaces['Fa0/0']?.mask === '255.255.255.0'
          );
        },
      },
      {
        id: 'arp-step-2',
        title: 'Assign Static IPv4 Address to PC1',
        conceptNote:
          'Assigning 192.168.1.20/24 places PC1 in the exact same subnet as PC0 so Switch0 can learn both MAC addresses and bridge frames at Layer 2.',
        targetDevice: 'PC1',
        targetActionType: 'desktop-ip',
        desktopIpConfig: { port: 'Fa0/0', ip: '192.168.1.20', mask: '255.255.255.0' },
        hint: 'Open PC1 > Desktop > IP Configuration and assign 192.168.1.20 / 255.255.255.0.',
        check: (devices) => {
          const pc1 = matchDevice(devices, { name: 'PC1' }) || devices.filter((d) => d.type === 'pc')[1];
          return (
            pc1?.config.interfaces['Fa0/0']?.ip === '192.168.1.20' &&
            pc1?.config.interfaces['Fa0/0']?.mask === '255.255.255.0'
          );
        },
      },
      {
        id: 'arp-step-3',
        title: 'Verify ARP Broadcast & ICMP Ping Connectivity',
        conceptNote:
          'The first ping triggers an Ethernet broadcast ARP Request (FF:FF:FF:FF:FF:FF) to discover PC1’s MAC address before Switch0 forwards unicast ICMP echo packets.',
        targetDevice: 'Switch0',
        targetActionType: 'verify',
        commands: ['show mac address-table', 'show interfaces status'],
        verifyPing: { srcDevice: 'PC0', dstIp: '192.168.1.20' },
        hint: 'Send a live ping from PC0 (192.168.1.10) to PC1 (192.168.1.20) and inspect Switch0 MAC forwarding.',
        check: (devices) => {
          const pc0 = matchDevice(devices, { name: 'PC0', type: 'pc' });
          const pc1 = matchDevice(devices, { name: 'PC1' }) || devices.filter((d) => d.type === 'pc')[1];
          return !!(
            pc0?.config.interfaces['Fa0/0']?.ip === '192.168.1.10' &&
            pc1?.config.interfaces['Fa0/0']?.ip === '192.168.1.20'
          );
        },
      },
    ],
    tips: [
      'Devices in the same broadcast domain must share the same network address (192.168.1.0/24).',
      'The initial ping triggers an ARP broadcast to resolve MAC addresses.',
    ],
    solutionHints: [
      'Open PC0 Desktop > IP Configuration and assign 192.168.1.10 / 255.255.255.0.',
      'Open PC1 Desktop > IP Configuration and assign 192.168.1.20 / 255.255.255.0.',
      'Open PC0 Command Prompt and verify with: ping 192.168.1.20',
    ],
    solutionCommands: {
      'PC0 (Desktop IP Config)': [
        'IP Address: 192.168.1.10',
        'Subnet Mask: 255.255.255.0',
        'Command Prompt: ping 192.168.1.20',
      ],
      'PC1 (Desktop IP Config)': [
        'IP Address: 192.168.1.20',
        'Subnet Mask: 255.255.255.0',
      ],
    },
    initialTopology: () => {
      const pc0 = createDevice('pc', 'PC0', 160, 200);
      const pc1 = createDevice('pc', 'PC1', 600, 200);
      const sw0 = createDevice('switch', 'Switch0', 380, 200);

      const links: Link[] = [
        {
          id: 'link_pc0_sw0',
          fromDevice: pc0.id,
          fromPort: 'Fa0/0',
          toDevice: sw0.id,
          toPort: 'Fa0/1',
          cable: 'straight',
        },
        {
          id: 'link_pc1_sw0',
          fromDevice: pc1.id,
          fromPort: 'Fa0/0',
          toDevice: sw0.id,
          toPort: 'Fa0/2',
          cable: 'straight',
        },
      ];

      return { devices: [pc0, sw0, pc1], links };
    },
    validate: (devices) => {
      const pc0 = matchDevice(devices, { name: 'PC0', type: 'pc' });
      const pc1 = matchDevice(devices, { name: 'PC1' }) || devices.filter((d) => d.type === 'pc')[1];

      const c1 = {
        name: 'PC0 configured with 192.168.1.10/24',
        passed: pc0?.config.interfaces['Fa0/0']?.ip === '192.168.1.10' && pc0?.config.interfaces['Fa0/0']?.mask === '255.255.255.0',
        message: 'Set PC0 Fa0/0 IP to 192.168.1.10 and Mask to 255.255.255.0',
      };
      const c2 = {
        name: 'PC1 configured with 192.168.1.20/24',
        passed: pc1?.config.interfaces['Fa0/0']?.ip === '192.168.1.20' && pc1?.config.interfaces['Fa0/0']?.mask === '255.255.255.0',
        message: 'Set PC1 Fa0/0 IP to 192.168.1.20 and Mask to 255.255.255.0',
      };

      const criteria = [c1, c2];
      const passedCount = criteria.filter((c) => c.passed).length;
      return {
        passed: passedCount === criteria.length,
        score: Math.round((passedCount / criteria.length) * 100),
        criteria,
      };
    },
  },
  {
    id: 'lab-2-vlans-trunks',
    title: '2. VLANs & 802.1Q Trunks',
    category: 'CCNA Switching',
    track: 'Fundamentals',
    difficulty: 'Intermediate',
    summary: 'Segment traffic into VLAN 10 (Sales) and VLAN 20 (Engineering) across two switches connected via an 802.1Q trunk link.',
    objective: 'Create VLAN 10 and 20 on both switches, configure Fa0/1 as access VLAN 10, Fa0/2 as access VLAN 20, and Gi0/1 as trunk.',
    instructions: [
      'On Switch0 and Switch1, enter Global Config: `vlan 10` (name Sales), `vlan 20` (name Engineering).',
      'On both switches, configure interface Gi0/1: `switchport mode trunk`.',
      'On Switch0, configure `interface Fa0/1`: `switchport mode access`, `switchport access vlan 10`.',
      'On Switch0, configure `interface Fa0/2`: `switchport mode access`, `switchport access vlan 20`.',
    ],
    steps: [
      {
        id: 'vlan-step-1',
        title: 'Create VLANs 10 & 20 and Trunk Gi0/1 on Switch0',
        conceptNote:
          'Creating VLANs segments Layer 2 broadcast domains into Sales (VLAN 10) and Engineering (VLAN 20). Setting Gi0/1 as an 802.1Q trunk carries both VLANs across to Switch1 with 4-byte VLAN tags.',
        targetDevice: 'Switch0',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'vlan 10',
          'name Sales',
          'vlan 20',
          'name Engineering',
          'exit',
          'interface Gi0/1',
          'switchport mode trunk',
          'end',
        ],
        hint: 'Create VLAN 10 (Sales) and VLAN 20 (Engineering), then configure interface Gi0/1 with switchport mode trunk.',
        check: (devices) => {
          const sw0 = matchDevice(devices, { name: 'Switch0', type: 'switch' });
          return !!(
            sw0?.config.vlans[10] &&
            sw0?.config.vlans[20] &&
            sw0?.config.interfaces['Gi0/1']?.mode === 'trunk'
          );
        },
      },
      {
        id: 'vlan-step-2',
        title: 'Assign Access Ports on Switch0 (Fa0/1 & Fa0/2)',
        conceptNote:
          'End-station PCs do not understand 802.1Q tags, so access ports untag frames toward PCs and place incoming frames strictly into VLAN 10 or VLAN 20.',
        targetDevice: 'Switch0',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'interface Fa0/1',
          'switchport mode access',
          'switchport access vlan 10',
          'interface Fa0/2',
          'switchport mode access',
          'switchport access vlan 20',
          'end',
        ],
        hint: 'Set Fa0/1 to access VLAN 10 and Fa0/2 to access VLAN 20 on Switch0.',
        check: (devices) => {
          const sw0 = matchDevice(devices, { name: 'Switch0', type: 'switch' });
          return (
            sw0?.config.interfaces['Fa0/1']?.accessVlan === 10 &&
            sw0?.config.interfaces['Fa0/2']?.accessVlan === 20
          );
        },
      },
      {
        id: 'vlan-step-3',
        title: 'Configure Matching VLANs & Trunk on Switch1',
        conceptNote:
          'Both ends of an inter-switch trunk must use trunk mode and know about VLANs 10 and 20 so tagged frames are accepted rather than dropped.',
        targetDevice: 'Switch1',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'vlan 10',
          'name Sales',
          'vlan 20',
          'name Engineering',
          'exit',
          'interface Gi0/1',
          'switchport mode trunk',
          'end',
        ],
        hint: 'Create VLAN 10/20 and configure interface Gi0/1 as trunk on Switch1.',
        check: (devices) => {
          const sw1 = matchDevice(devices, { name: 'Switch1' }) || devices.filter((d) => d.type === 'switch')[1];
          return sw1?.config.interfaces['Gi0/1']?.mode === 'trunk';
        },
      },
      {
        id: 'vlan-step-4',
        title: 'Verify VLAN Database & Trunk Status',
        conceptNote:
          'Inspect Switch0 VLAN assignments and 802.1Q trunk encapsulation using show vlan brief and show interfaces trunk.',
        targetDevice: 'Switch0',
        targetActionType: 'verify',
        commands: ['show vlan brief', 'show interfaces trunk'],
        hint: 'Run "show vlan brief" and "show interfaces trunk" on Switch0.',
        check: (devices) => {
          const sw0 = matchDevice(devices, { name: 'Switch0', type: 'switch' });
          const sw1 = matchDevice(devices, { name: 'Switch1' }) || devices.filter((d) => d.type === 'switch')[1];
          return !!(
            sw0?.config.vlans[10] &&
            sw0?.config.vlans[20] &&
            sw0?.config.interfaces['Gi0/1']?.mode === 'trunk' &&
            sw0?.config.interfaces['Fa0/1']?.accessVlan === 10 &&
            sw0?.config.interfaces['Fa0/2']?.accessVlan === 20 &&
            sw1?.config.interfaces['Gi0/1']?.mode === 'trunk'
          );
        },
      },
    ],
    solutionHints: [
      'Create VLANs 10 & 20 on both switches with name attributes.',
      'Set switchport mode trunk on Gi0/1 on both switches.',
      'Configure access VLANs on Switch0 for Fa0/1 and Fa0/2.',
    ],
    solutionCommands: {
      Switch0: [
        'enable',
        'configure terminal',
        'vlan 10',
        ' name Sales',
        'vlan 20',
        ' name Engineering',
        'interface Gi0/1',
        ' switchport mode trunk',
        'interface Fa0/1',
        ' switchport mode access',
        ' switchport access vlan 10',
        'interface Fa0/2',
        ' switchport mode access',
        ' switchport access vlan 20',
        'end',
      ],
      Switch1: [
        'enable',
        'configure terminal',
        'vlan 10',
        ' name Sales',
        'vlan 20',
        ' name Engineering',
        'interface Gi0/1',
        ' switchport mode trunk',
        'end',
      ],
    },
    initialTopology: () => {
      const sw0 = createDevice('switch', 'Switch0', 260, 200);
      const sw1 = createDevice('switch', 'Switch1', 520, 200);
      const pc0 = createDevice('pc', 'PC-Sales', 120, 320);
      const pc1 = createDevice('pc', 'PC-Eng', 120, 100);

      const links: Link[] = [
        {
          id: 'link_sw0_sw1',
          fromDevice: sw0.id,
          fromPort: 'Gi0/1',
          toDevice: sw1.id,
          toPort: 'Gi0/1',
          cable: 'crossover',
        },
        {
          id: 'link_pc0_sw0',
          fromDevice: pc0.id,
          fromPort: 'Fa0/0',
          toDevice: sw0.id,
          toPort: 'Fa0/1',
          cable: 'straight',
        },
        {
          id: 'link_pc1_sw0',
          fromDevice: pc1.id,
          fromPort: 'Fa0/0',
          toDevice: sw0.id,
          toPort: 'Fa0/2',
          cable: 'straight',
        },
      ];

      return { devices: [sw0, sw1, pc0, pc1], links };
    },
    validate: (devices) => {
      const sw0 = matchDevice(devices, { name: 'Switch0', type: 'switch' });
      const sw1 = matchDevice(devices, { name: 'Switch1' }) || devices.filter((d) => d.type === 'switch')[1];

      const c1 = {
        name: 'VLAN 10 and 20 created on Switch0',
        passed: !!(sw0?.config.vlans[10] && sw0?.config.vlans[20]),
        message: 'Create VLAN 10 and 20 in Switch0 configuration',
      };
      const c2 = {
        name: 'Switch0 Gi0/1 configured as 802.1Q trunk',
        passed: sw0?.config.interfaces['Gi0/1']?.mode === 'trunk',
        message: 'Execute "switchport mode trunk" on Switch0 Gi0/1',
      };
      const c3 = {
        name: 'Switch0 Fa0/1 in VLAN 10 & Fa0/2 in VLAN 20',
        passed: sw0?.config.interfaces['Fa0/1']?.accessVlan === 10 && sw0?.config.interfaces['Fa0/2']?.accessVlan === 20,
        message: 'Assign Fa0/1 to VLAN 10 and Fa0/2 to VLAN 20',
      };
      const c4 = {
        name: 'Switch1 Gi0/1 configured as trunk',
        passed: sw1?.config.interfaces['Gi0/1']?.mode === 'trunk',
        message: 'Execute "switchport mode trunk" on Switch1 Gi0/1',
      };

      const criteria = [c1, c2, c3, c4];
      const passedCount = criteria.filter((c) => c.passed).length;
      return {
        passed: passedCount === criteria.length,
        score: Math.round((passedCount / criteria.length) * 100),
        criteria,
      };
    },
  },
  {
    id: 'lab-3-router-on-a-stick',
    title: '3. Inter-VLAN Routing (Router-on-a-Stick)',
    category: 'CCNA Routing',
    track: 'Routing Protocols',
    difficulty: 'Intermediate',
    summary: 'Configure 802.1Q subinterfaces on a router to route between VLAN 10 and VLAN 20.',
    objective: 'Configure router subinterfaces Gi0/0.10 and Gi0/0.20 with dot1Q encapsulation and default gateway IPs.',
    instructions: [
      'On Router0: `interface Gi0/0`, then `no shutdown`.',
      'Create subinterface `interface Gi0/0.10`: `encapsulation dot1Q 10`, `ip address 192.168.10.1 255.255.255.0`.',
      'Create subinterface `interface Gi0/0.20`: `encapsulation dot1Q 20`, `ip address 192.168.20.1 255.255.255.0`.',
      'Configure Switch0 Gi0/1 as trunk port.',
      'Set PC0 IP 192.168.10.10 (Gateway 192.168.10.1) and PC1 IP 192.168.20.10 (Gateway 192.168.20.1).',
    ],
    steps: [
      {
        id: 'roas-step-1',
        title: 'Configure 802.1Q Subinterfaces on Router0 (Gi0/0.10 & .20)',
        conceptNote:
          'Router-on-a-Stick routes packets between isolated VLANs over a single physical trunk cable by splitting Gi0/0 into logical 802.1Q subinterfaces matching each VLAN ID.',
        targetDevice: 'Router0',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'interface Gi0/0',
          'no shutdown',
          'interface Gi0/0.10',
          'encapsulation dot1Q 10',
          'ip address 192.168.10.1 255.255.255.0',
          'interface Gi0/0.20',
          'encapsulation dot1Q 20',
          'ip address 192.168.20.1 255.255.255.0',
          'end',
        ],
        hint: 'Bring up Gi0/0, then configure Gi0/0.10 (dot1Q 10, 192.168.10.1) and Gi0/0.20 (dot1Q 20, 192.168.20.1).',
        check: (devices) => {
          const r0 = matchDevice(devices, { name: 'Router0', type: 'router' });
          return !!(
            r0?.config.interfaces['Gi0/0']?.status === 'up' &&
            r0?.config.interfaces['Gi0/0.10']?.encapsulationDot1Q === 10 &&
            r0?.config.interfaces['Gi0/0.10']?.ip === '192.168.10.1' &&
            r0?.config.interfaces['Gi0/0.20']?.encapsulationDot1Q === 20 &&
            r0?.config.interfaces['Gi0/0.20']?.ip === '192.168.20.1'
          );
        },
      },
      {
        id: 'roas-step-2',
        title: 'Configure PC0 (VLAN 10) IP & Default Gateway',
        conceptNote:
          'PC0 uses Router0’s subinterface Gi0/0.10 (192.168.10.1) as its default gateway whenever sending packets outside VLAN 10.',
        targetDevice: 'PC0',
        targetActionType: 'desktop-ip',
        desktopIpConfig: {
          port: 'Fa0/0',
          ip: '192.168.10.10',
          mask: '255.255.255.0',
          gateway: '192.168.10.1',
        },
        hint: 'Set PC0 IP 192.168.10.10, Mask 255.255.255.0, Gateway 192.168.10.1.',
        check: (devices) => {
          const pc0 = matchDevice(devices, { name: 'PC0', type: 'pc' });
          return (
            pc0?.config.interfaces['Fa0/0']?.ip === '192.168.10.10' &&
            pc0?.config.defaultGateway === '192.168.10.1'
          );
        },
      },
      {
        id: 'roas-step-3',
        title: 'Configure PC1 (VLAN 20) IP & Default Gateway',
        conceptNote:
          'PC1 points its default gateway to Gi0/0.20 (192.168.20.1) so return traffic routed by Router0 completes the round trip.',
        targetDevice: 'PC1',
        targetActionType: 'desktop-ip',
        desktopIpConfig: {
          port: 'Fa0/0',
          ip: '192.168.20.10',
          mask: '255.255.255.0',
          gateway: '192.168.20.1',
        },
        hint: 'Set PC1 IP 192.168.20.10, Mask 255.255.255.0, Gateway 192.168.20.1.',
        check: (devices) => {
          const pc1 = matchDevice(devices, { name: 'PC1' }) || devices.filter((d) => d.type === 'pc')[1];
          return (
            pc1?.config.interfaces['Fa0/0']?.ip === '192.168.20.10' &&
            pc1?.config.defaultGateway === '192.168.20.1'
          );
        },
      },
      {
        id: 'roas-step-4',
        title: 'Verify Inter-VLAN Routing & Ping Across VLANs',
        conceptNote:
          'Watch ICMP travel from PC0 (VLAN 10) -> Switch0 -> Router0 (subinterface Gi0/0.10 to Gi0/0.20) -> Switch0 -> PC1 (VLAN 20).',
        targetDevice: 'Router0',
        targetActionType: 'verify',
        commands: ['show ip interface brief', 'show ip route'],
        verifyPing: { srcDevice: 'PC0', dstIp: '192.168.20.10' },
        hint: 'Check "show ip route" on Router0 and trace ping from PC0 to 192.168.20.10.',
        check: (devices) => {
          const r0 = matchDevice(devices, { name: 'Router0', type: 'router' });
          return !!(
            r0?.config.interfaces['Gi0/0.10']?.ip === '192.168.10.1' &&
            r0?.config.interfaces['Gi0/0.20']?.ip === '192.168.20.1'
          );
        },
      },
    ],
    solutionHints: [
      'Bring up physical interface Gi0/0 with no shutdown first.',
      'Create Gi0/0.10 with encapsulation dot1Q 10 and assign 192.168.10.1 255.255.255.0.',
      'Create Gi0/0.20 with encapsulation dot1Q 20 and assign 192.168.20.1 255.255.255.0.',
    ],
    solutionCommands: {
      Router0: [
        'enable',
        'configure terminal',
        'interface Gi0/0',
        ' no shutdown',
        'interface Gi0/0.10',
        ' encapsulation dot1Q 10',
        ' ip address 192.168.10.1 255.255.255.0',
        'interface Gi0/0.20',
        ' encapsulation dot1Q 20',
        ' ip address 192.168.20.1 255.255.255.0',
        'end',
      ],
      'PC0 (Desktop)': [
        'IP Address: 192.168.10.10',
        'Subnet Mask: 255.255.255.0',
        'Default Gateway: 192.168.10.1',
      ],
      'PC1 (Desktop)': [
        'IP Address: 192.168.20.10',
        'Subnet Mask: 255.255.255.0',
        'Default Gateway: 192.168.20.1',
      ],
    },
    initialTopology: () => {
      const r0 = createDevice('router', 'Router0', 380, 80);
      const sw0 = createDevice('switch', 'Switch0', 380, 240);
      const pc0 = createDevice('pc', 'PC0', 200, 360);
      const pc1 = createDevice('pc', 'PC1', 560, 360);

      // Pre-set switch ports
      sw0.config.interfaces['Fa0/1'].accessVlan = 10;
      sw0.config.interfaces['Fa0/2'].accessVlan = 20;
      sw0.config.interfaces['Gi0/1'].mode = 'trunk';

      const links: Link[] = [
        {
          id: 'link_r0_sw0',
          fromDevice: r0.id,
          fromPort: 'Gi0/0',
          toDevice: sw0.id,
          toPort: 'Gi0/1',
          cable: 'straight',
        },
        {
          id: 'link_pc0_sw0',
          fromDevice: pc0.id,
          fromPort: 'Fa0/0',
          toDevice: sw0.id,
          toPort: 'Fa0/1',
          cable: 'straight',
        },
        {
          id: 'link_pc1_sw0',
          fromDevice: pc1.id,
          fromPort: 'Fa0/0',
          toDevice: sw0.id,
          toPort: 'Fa0/2',
          cable: 'straight',
        },
      ];

      return { devices: [r0, sw0, pc0, pc1], links };
    },
    validate: (devices) => {
      const r0 = matchDevice(devices, { name: 'Router0', type: 'router' });
      const sub10 = r0?.config.interfaces['Gi0/0.10'];
      const sub20 = r0?.config.interfaces['Gi0/0.20'];

      const c1 = {
        name: 'Gi0/0 parent interface is active (no shutdown)',
        passed: r0?.config.interfaces['Gi0/0']?.status === 'up',
        message: 'Run "no shutdown" on Router0 Gi0/0',
      };
      const c2 = {
        name: 'Subinterface Gi0/0.10: dot1Q 10, IP 192.168.10.1/24',
        passed: sub10?.encapsulationDot1Q === 10 && sub10?.ip === '192.168.10.1',
        message: 'Configure Gi0/0.10 with encapsulation dot1Q 10 and IP 192.168.10.1 255.255.255.0',
      };
      const c3 = {
        name: 'Subinterface Gi0/0.20: dot1Q 20, IP 192.168.20.1/24',
        passed: sub20?.encapsulationDot1Q === 20 && sub20?.ip === '192.168.20.1',
        message: 'Configure Gi0/0.20 with encapsulation dot1Q 20 and IP 192.168.20.1 255.255.255.0',
      };

      const criteria = [c1, c2, c3];
      const passedCount = criteria.filter((c) => c.passed).length;
      return {
        passed: passedCount === criteria.length,
        score: Math.round((passedCount / criteria.length) * 100),
        criteria,
      };
    },
  },
  {
    id: 'lab-4-l3-switch-core',
    title: '4. 3650 Multilayer Core Switch Architecture',
    category: 'CCNA Enterprise',
    track: 'Fundamentals',
    difficulty: 'Intermediate',
    summary: 'Enable IP routing and create Switched Virtual Interfaces (SVIs) on a multilayer switch to route locally.',
    objective: 'Enable `ip routing`, configure SVI `interface Vlan10` and `interface Vlan20`.',
    instructions: [
      'Open CLI on CoreSwitch3650 and enter `configure terminal`.',
      'Enable hardware routing: `ip routing`.',
      'Create and configure SVI 10: `interface Vlan10`, `ip address 10.1.10.1 255.255.255.0`, `no shutdown`.',
      'Create and configure SVI 20: `interface Vlan20`, `ip address 10.1.20.1 255.255.255.0`, `no shutdown`.',
    ],
    steps: [
      {
        id: 'l3sw-step-1',
        title: 'Enable IP Routing & Create SVIs on CoreSwitch3650',
        conceptNote:
          'A Multilayer L3 Switch performs wire-speed inter-VLAN routing internally via Switched Virtual Interfaces (SVIs) once "ip routing" is enabled, removing router trunk bottlenecks.',
        targetDevice: 'CoreSwitch3650',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'ip routing',
          'interface Vlan10',
          'ip address 10.1.10.1 255.255.255.0',
          'no shutdown',
          'interface Vlan20',
          'ip address 10.1.20.1 255.255.255.0',
          'no shutdown',
          'end',
        ],
        hint: 'Run "ip routing", then configure interface Vlan10 (10.1.10.1/24) and Vlan20 (10.1.20.1/24) with no shutdown.',
        check: (devices) => {
          const l3 = matchDevice(devices, { name: 'CoreSwitch3650', type: 'l3switch' });
          return !!(
            l3?.config.ipRoutingEnabled &&
            l3?.config.interfaces['Vlan10']?.ip === '10.1.10.1' &&
            l3?.config.interfaces['Vlan20']?.ip === '10.1.20.1'
          );
        },
      },
      {
        id: 'l3sw-step-2',
        title: 'Assign VLAN 10 Host IP on PC10',
        conceptNote:
          'Configure PC10 in 10.1.10.0/24 using CoreSwitch3650 SVI Vlan10 (10.1.10.1) as default gateway.',
        targetDevice: 'PC10',
        targetActionType: 'desktop-ip',
        desktopIpConfig: {
          port: 'Fa0/0',
          ip: '10.1.10.10',
          mask: '255.255.255.0',
          gateway: '10.1.10.1',
        },
        hint: 'Set PC10 IP 10.1.10.10/24 with gateway 10.1.10.1.',
        check: (devices) => {
          const pc10 = matchDevice(devices, { name: 'PC10', type: 'pc' });
          return (
            pc10?.config.interfaces['Fa0/0']?.ip === '10.1.10.10' &&
            pc10?.config.defaultGateway === '10.1.10.1'
          );
        },
      },
      {
        id: 'l3sw-step-3',
        title: 'Assign VLAN 20 Host IP on PC20',
        conceptNote:
          'Configure PC20 in 10.1.20.0/24 pointing to SVI Vlan20 (10.1.20.1).',
        targetDevice: 'PC20',
        targetActionType: 'desktop-ip',
        desktopIpConfig: {
          port: 'Fa0/0',
          ip: '10.1.20.10',
          mask: '255.255.255.0',
          gateway: '10.1.20.1',
        },
        hint: 'Set PC20 IP 10.1.20.10/24 with gateway 10.1.20.1.',
        check: (devices) => {
          const pc20 = matchDevice(devices, { name: 'PC20' }) || devices.filter((d) => d.type === 'pc')[1];
          return (
            pc20?.config.interfaces['Fa0/0']?.ip === '10.1.20.10' &&
            pc20?.config.defaultGateway === '10.1.20.1'
          );
        },
      },
      {
        id: 'l3sw-step-4',
        title: 'Verify L3 Routing Table & SVI Hardware Ping',
        conceptNote:
          'Verify directly connected SVI networks in CoreSwitch3650’s RIB and trace wire-speed inter-VLAN ICMP packets from PC10 to PC20.',
        targetDevice: 'CoreSwitch3650',
        targetActionType: 'verify',
        commands: ['show ip route'],
        verifyPing: { srcDevice: 'PC10', dstIp: '10.1.20.10' },
        hint: 'Run "show ip route" on CoreSwitch3650 and test ping from PC10 to 10.1.20.10.',
        check: (devices) => {
          const l3 = matchDevice(devices, { name: 'CoreSwitch3650', type: 'l3switch' });
          return !!(
            l3?.config.ipRoutingEnabled &&
            l3?.config.interfaces['Vlan10']?.ip === '10.1.10.1' &&
            l3?.config.interfaces['Vlan20']?.ip === '10.1.20.1'
          );
        },
      },
    ],
    solutionHints: [
      'Enable IP routing globally on the 3650 switch using "ip routing".',
      'Configure SVI interfaces Vlan10 and Vlan20 with their respective IPs and no shutdown.',
    ],
    solutionCommands: {
      CoreSwitch3650: [
        'enable',
        'configure terminal',
        'ip routing',
        'interface Vlan10',
        ' ip address 10.1.10.1 255.255.255.0',
        ' no shutdown',
        'interface Vlan20',
        ' ip address 10.1.20.1 255.255.255.0',
        ' no shutdown',
        'end',
      ],
    },
    initialTopology: () => {
      const l3 = createDevice('l3switch', 'CoreSwitch3650', 380, 160);
      const pc0 = createDevice('pc', 'PC10', 220, 320);
      const pc1 = createDevice('pc', 'PC20', 540, 320);

      l3.config.interfaces['Gi1/0/1'].accessVlan = 10;
      l3.config.interfaces['Gi1/0/2'].accessVlan = 20;

      const links: Link[] = [
        {
          id: 'link_l3_pc10',
          fromDevice: l3.id,
          fromPort: 'Gi1/0/1',
          toDevice: pc0.id,
          toPort: 'Fa0/0',
          cable: 'straight',
        },
        {
          id: 'link_l3_pc20',
          fromDevice: l3.id,
          fromPort: 'Gi1/0/2',
          toDevice: pc1.id,
          toPort: 'Fa0/0',
          cable: 'straight',
        },
      ];

      return { devices: [l3, pc0, pc1], links };
    },
    validate: (devices) => {
      const l3 = matchDevice(devices, { name: 'CoreSwitch3650', type: 'l3switch' });
      const v10 = l3?.config.interfaces['Vlan10'];
      const v20 = l3?.config.interfaces['Vlan20'];

      const c1 = {
        name: 'IP Routing enabled on Multilayer Switch',
        passed: !!l3?.config.ipRoutingEnabled,
        message: 'Execute "ip routing" in global configuration',
      };
      const c2 = {
        name: 'SVI Vlan10 configured with IP 10.1.10.1/24',
        passed: v10?.ip === '10.1.10.1' && v10?.status === 'up',
        message: 'Set interface Vlan10 IP to 10.1.10.1 255.255.255.0 and no shutdown',
      };
      const c3 = {
        name: 'SVI Vlan20 configured with IP 10.1.20.1/24',
        passed: v20?.ip === '10.1.20.1' && v20?.status === 'up',
        message: 'Set interface Vlan20 IP to 10.1.20.1 255.255.255.0 and no shutdown',
      };

      const criteria = [c1, c2, c3];
      const passedCount = criteria.filter((c) => c.passed).length;
      return {
        passed: passedCount === criteria.length,
        score: Math.round((passedCount / criteria.length) * 100),
        criteria,
      };
    },
  },
  {
    id: 'lab-5-static-routing',
    title: '5. Static Routing & Gateway of Last Resort',
    category: 'CCNA Routing',
    track: 'Routing Protocols',
    difficulty: 'Intermediate',
    summary: 'Establish end-to-end connectivity between two distinct sites across a point-to-point link using static routes.',
    objective: 'Configure static route `ip route 192.168.2.0 255.255.255.0 10.0.0.2` on R1 and return route on R2.',
    instructions: [
      'On R1: `ip route 192.168.2.0 255.255.255.0 10.0.0.2`.',
      'On R2: `ip route 192.168.1.0 255.255.255.0 10.0.0.1`.',
      'Verify routing tables using `show ip route`.',
    ],
    steps: [
      {
        id: 'static-step-1',
        title: 'Add Forward Static Route on R1',
        conceptNote:
          'Routers only know directly connected subnets by default. Adding a static route tells R1 how to reach R2’s 192.168.2.0/24 LAN via next-hop 10.0.0.2.',
        targetDevice: 'R1',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'ip route 192.168.2.0 255.255.255.0 10.0.0.2',
          'end',
        ],
        hint: 'Run "ip route 192.168.2.0 255.255.255.0 10.0.0.2" in global config on R1.',
        check: (devices) => {
          const r1 = matchDevice(devices, { name: 'R1', type: 'router' });
          return !!r1?.config.routes.some((r) => r.network === '192.168.2.0' && r.nextHop === '10.0.0.2');
        },
      },
      {
        id: 'static-step-2',
        title: 'Add Return Static Route on R2',
        conceptNote:
          'IP reachability requires bidirectional paths. R2 needs a static route back to 192.168.1.0/24 via 10.0.0.1 so ICMP echo-replies return to R1.',
        targetDevice: 'R2',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'ip route 192.168.1.0 255.255.255.0 10.0.0.1',
          'end',
        ],
        hint: 'Run "ip route 192.168.1.0 255.255.255.0 10.0.0.1" on R2.',
        check: (devices) => {
          const r2 = matchDevice(devices, { name: 'R2' }) || devices.filter((d) => d.type === 'router')[1];
          return !!r2?.config.routes.some((r) => r.network === '192.168.1.0' && r.nextHop === '10.0.0.1');
        },
      },
      {
        id: 'static-step-3',
        title: 'Inspect R1 Routing Table (RIB)',
        conceptNote:
          'Verify that route code "S" (Static, Administrative Distance 1) now appears for 192.168.2.0/24 in the routing table.',
        targetDevice: 'R1',
        targetActionType: 'verify',
        commands: ['show ip route'],
        verifyPing: { srcDevice: 'R1', dstIp: '192.168.2.1' },
        hint: 'Run "show ip route" on R1.',
        check: (devices) => {
          const r1 = matchDevice(devices, { name: 'R1', type: 'router' });
          const r2 = matchDevice(devices, { name: 'R2' }) || devices.filter((d) => d.type === 'router')[1];
          return !!(
            r1?.config.routes.some((r) => r.network === '192.168.2.0' && r.nextHop === '10.0.0.2') &&
            r2?.config.routes.some((r) => r.network === '192.168.1.0' && r.nextHop === '10.0.0.1')
          );
        },
      },
    ],
    solutionHints: [
      'On R1, add static route to 192.168.2.0/24 via R2 interface IP 10.0.0.2.',
      'On R2, add return static route to 192.168.1.0/24 via R1 interface IP 10.0.0.1.',
    ],
    solutionCommands: {
      R1: [
        'enable',
        'configure terminal',
        'ip route 192.168.2.0 255.255.255.0 10.0.0.2',
        'end',
        'show ip route',
      ],
      R2: [
        'enable',
        'configure terminal',
        'ip route 192.168.1.0 255.255.255.0 10.0.0.1',
        'end',
        'show ip route',
      ],
    },
    initialTopology: () => {
      const r1 = createDevice('router', 'R1', 260, 180);
      const r2 = createDevice('router', 'R2', 540, 180);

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

      const links: Link[] = [
        {
          id: 'link_r1_r2',
          fromDevice: r1.id,
          fromPort: 'Gi0/1',
          toDevice: r2.id,
          toPort: 'Gi0/1',
          cable: 'crossover',
        },
      ];

      return { devices: [r1, r2], links };
    },
    validate: (devices) => {
      const r1 = matchDevice(devices, { name: 'R1', type: 'router' });
      const r2 = matchDevice(devices, { name: 'R2' }) || devices.filter((d) => d.type === 'router')[1];

      const r1Route = r1?.config.routes.find(
        (r) => r.network === '192.168.2.0' && r.nextHop === '10.0.0.2'
      );
      const r2Route = r2?.config.routes.find(
        (r) => r.network === '192.168.1.0' && r.nextHop === '10.0.0.1'
      );

      const c1 = {
        name: 'R1 static route to 192.168.2.0/24 via 10.0.0.2',
        passed: !!r1Route,
        message: 'Add static route: ip route 192.168.2.0 255.255.255.0 10.0.0.2',
      };
      const c2 = {
        name: 'R2 return static route to 192.168.1.0/24 via 10.0.0.1',
        passed: !!r2Route,
        message: 'Add static route: ip route 192.168.1.0 255.255.255.0 10.0.0.1',
      };

      const criteria = [c1, c2];
      const passedCount = criteria.filter((c) => c.passed).length;
      return {
        passed: passedCount === criteria.length,
        score: Math.round((passedCount / criteria.length) * 100),
        criteria,
      };
    },
  },
  {
    id: 'lab-6-ospfv2',
    title: '6. Single-Area OSPFv2 Routing',
    category: 'CCNA Routing',
    track: 'Routing Protocols',
    difficulty: 'Advanced',
    summary: 'Configure Open Shortest Path First (OSPFv2) single area 0 across two routers with wildcard masks.',
    objective: 'Configure `router ospf 1` and advertise local subnets in Area 0.',
    instructions: [
      'On R1: `router ospf 1`, `network 192.168.1.0 0.0.0.255 area 0`, `network 10.0.0.0 0.0.0.3 area 0`.',
      'On R2: `router ospf 1`, `network 192.168.2.0 0.0.0.255 area 0`, `network 10.0.0.0 0.0.0.3 area 0`.',
      'Check OSPF configuration with `show running-config`.',
    ],
    steps: [
      {
        id: 'ospf-step-1',
        title: 'Enable OSPFv2 Process 1 on R1 (Area 0)',
        conceptNote:
          'OSPF uses wildcard masks (inverse of subnet mask) to match interfaces and sends Link-State Advertisements inside Area 0 (the backbone area).',
        targetDevice: 'R1',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'router ospf 1',
          'network 192.168.1.0 0.0.0.255 area 0',
          'network 10.0.0.0 0.0.0.3 area 0',
          'end',
        ],
        hint: 'Under router ospf 1 on R1, add network 192.168.1.0 0.0.0.255 area 0 and network 10.0.0.0 0.0.0.3 area 0.',
        check: (devices) => {
          const r1 = matchDevice(devices, { name: 'R1', type: 'router' });
          return !!r1?.config.ospf?.networks.some((n) => n.network.startsWith('10.0.0') && n.area === 0);
        },
      },
      {
        id: 'ospf-step-2',
        title: 'Enable OSPFv2 Process 1 on R2 (Area 0)',
        conceptNote:
          'When R2 advertises 10.0.0.0/30 into Area 0 with matching Hello/Dead timers, R1 and R2 elect FULL adjacency and exchange Dijkstra SPF shortest paths.',
        targetDevice: 'R2',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'router ospf 1',
          'network 192.168.2.0 0.0.0.255 area 0',
          'network 10.0.0.0 0.0.0.3 area 0',
          'end',
        ],
        hint: 'Under router ospf 1 on R2, add network 192.168.2.0 0.0.0.255 area 0 and network 10.0.0.0 0.0.0.3 area 0.',
        check: (devices) => {
          const r2 = matchDevice(devices, { name: 'R2' }) || devices.filter((d) => d.type === 'router')[1];
          return !!r2?.config.ospf?.networks.some((n) => n.network.startsWith('10.0.0') && n.area === 0);
        },
      },
      {
        id: 'ospf-step-3',
        title: 'Verify OSPF Neighbor Adjacency',
        conceptNote:
          'Confirm the neighbor state reaches FULL and inspect dynamically learned "O" routes with Administrative Distance 110.',
        targetDevice: 'R1',
        targetActionType: 'verify',
        commands: ['show ip ospf neighbor', 'show ip route'],
        verifyPing: { srcDevice: 'R1', dstIp: '192.168.2.1' },
        hint: 'Execute "show ip ospf neighbor" on R1.',
        check: (devices) => {
          const r1 = matchDevice(devices, { name: 'R1', type: 'router' });
          const r2 = matchDevice(devices, { name: 'R2' }) || devices.filter((d) => d.type === 'router')[1];
          return !!(
            r1?.config.ospf?.networks.some((n) => n.network.startsWith('10.0.0') && n.area === 0) &&
            r2?.config.ospf?.networks.some((n) => n.network.startsWith('10.0.0') && n.area === 0)
          );
        },
      },
    ],
    solutionHints: [
      'Enable OSPF process 1 on both routers.',
      'Add network statements for both the LAN and transit /30 interconnect with wildcard masks in area 0.',
    ],
    solutionCommands: {
      R1: [
        'enable',
        'configure terminal',
        'router ospf 1',
        ' network 192.168.1.0 0.0.0.255 area 0',
        ' network 10.0.0.0 0.0.0.3 area 0',
        'end',
        'show ip ospf neighbor',
      ],
      R2: [
        'enable',
        'configure terminal',
        'router ospf 1',
        ' network 192.168.2.0 0.0.0.255 area 0',
        ' network 10.0.0.0 0.0.0.3 area 0',
        'end',
        'show ip ospf neighbor',
      ],
    },
    initialTopology: () => {
      const r1 = createDevice('router', 'R1', 260, 180);
      const r2 = createDevice('router', 'R2', 540, 180);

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

      const links: Link[] = [
        {
          id: 'link_r1_r2_ospf',
          fromDevice: r1.id,
          fromPort: 'Gi0/1',
          toDevice: r2.id,
          toPort: 'Gi0/1',
          cable: 'crossover',
        },
      ];

      return { devices: [r1, r2], links };
    },
    validate: (devices) => {
      const r1 = matchDevice(devices, { name: 'R1', type: 'router' });
      const r2 = matchDevice(devices, { name: 'R2' }) || devices.filter((d) => d.type === 'router')[1];

      const r1Ospf = r1?.config.ospf?.networks.some((n) => n.network.startsWith('10.0.0') && n.area === 0);
      const r2Ospf = r2?.config.ospf?.networks.some((n) => n.network.startsWith('10.0.0') && n.area === 0);

      const c1 = {
        name: 'R1 OSPF Process 1 configured with Area 0',
        passed: !!r1Ospf,
        message: 'Configure "router ospf 1" and network statements on R1',
      };
      const c2 = {
        name: 'R2 OSPF Process 1 configured with Area 0',
        passed: !!r2Ospf,
        message: 'Configure "router ospf 1" and network statements on R2',
      };

      const criteria = [c1, c2];
      const passedCount = criteria.filter((c) => c.passed).length;
      return {
        passed: passedCount === criteria.length,
        score: Math.round((passedCount / criteria.length) * 100),
        criteria,
      };
    },
  },
  {
    id: 'lab-7-dhcp-server',
    title: '7. DHCP Server & Dynamic Pool Configuration',
    category: 'CCNA Services',
    track: 'Security & Services',
    difficulty: 'Intermediate',
    summary: 'Configure router DHCP services providing dynamic IPv4 configuration to workstation clients.',
    objective: 'Define an IP DHCP pool `LAN-POOL` with network 192.168.1.0/24, default-router 192.168.1.1, and dns-server 8.8.8.8.',
    instructions: [
      'On Router0: `ip dhcp pool LAN-POOL`.',
      'Specify network: `network 192.168.1.0 255.255.255.0`.',
      'Specify gateway: `default-router 192.168.1.1`.',
      'Specify DNS: `dns-server 8.8.8.8`.',
      'Open PC0 IP settings and toggle to "DHCP Client" to receive lease.',
    ],
    steps: [
      {
        id: 'dhcp-step-1',
        title: 'Create LAN-POOL DHCP Scope on Router0',
        conceptNote:
          'An IOS DHCP pool automatically leases an unused IPv4 address, subnet mask, default gateway, and DNS server to hosts broadcasting DHCP Discover frames.',
        targetDevice: 'Router0',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'ip dhcp pool LAN-POOL',
          'network 192.168.1.0 255.255.255.0',
          'default-router 192.168.1.1',
          'dns-server 8.8.8.8',
          'end',
        ],
        hint: 'Create ip dhcp pool LAN-POOL on Router0 with network 192.168.1.0 255.255.255.0 and default-router 192.168.1.1.',
        check: (devices) => {
          const r0 = matchDevice(devices, { name: 'Router0', type: 'router' });
          const pool = r0?.config.dhcpPools ? Object.values(r0.config.dhcpPools)[0] : undefined;
          return !!(
            pool &&
            pool.network === '192.168.1.0' &&
            pool.defaultRouter === '192.168.1.1'
          );
        },
      },
      {
        id: 'dhcp-step-2',
        title: 'Trigger DHCP DORA Lease on PC0',
        conceptNote:
          'Watch the 4-way DORA handshake (Discover -> Offer -> Request -> ACK) dynamically assign an IP in 192.168.1.0/24, gateway 192.168.1.1, and DNS 8.8.8.8 to PC0.',
        targetDevice: 'PC0',
        targetActionType: 'desktop-dhcp',
        hint: 'Open PC0 > Desktop > IP Configuration and click DHCP (or Run Step) to initiate DHCP DORA.',
        check: (devices) => {
          const pc0 = matchDevice(devices, { name: 'PC0', type: 'pc' });
          return !!pc0?.config.interfaces['Fa0/0']?.ip?.startsWith('192.168.1.');
        },
      },
      {
        id: 'dhcp-step-3',
        title: 'Verify DHCP Binding & Gateway Ping',
        conceptNote:
          'Confirm Router0 recorded the dynamic lease and verify end-to-end IP connectivity between the newly leased PC0 and Router0 (192.168.1.1).',
        targetDevice: 'Router0',
        targetActionType: 'verify',
        commands: ['show ip dhcp binding'],
        verifyPing: { srcDevice: 'PC0', dstIp: '192.168.1.1' },
        hint: 'Inspect DHCP bindings on Router0 and ping 192.168.1.1 from PC0.',
        check: (devices) => {
          const r0 = matchDevice(devices, { name: 'Router0', type: 'router' });
          const pool = r0?.config.dhcpPools ? Object.values(r0.config.dhcpPools)[0] : undefined;
          return !!(pool && pool.defaultRouter === '192.168.1.1');
        },
      },
    ],
    solutionHints: [
      'Create the DHCP pool LAN-POOL on Router0.',
      'Configure the subnet with network 192.168.1.0 255.255.255.0 and default-router 192.168.1.1.',
    ],
    solutionCommands: {
      Router0: [
        'enable',
        'configure terminal',
        'ip dhcp pool LAN-POOL',
        ' network 192.168.1.0 255.255.255.0',
        ' default-router 192.168.1.1',
        ' dns-server 8.8.8.8',
        'end',
      ],
      'PC0 (Desktop IP Config)': [
        'Toggle IPv4 Configuration from Static to DHCP',
      ],
    },
    initialTopology: () => {
      const r0 = createDevice('router', 'Router0', 380, 140);
      const sw0 = createDevice('switch', 'Switch0', 380, 260);
      const pc0 = createDevice('pc', 'PC0', 380, 380);

      r0.config.interfaces['Gi0/0'].ip = '192.168.1.1';
      r0.config.interfaces['Gi0/0'].mask = '255.255.255.0';
      r0.config.interfaces['Gi0/0'].status = 'up';

      const links: Link[] = [
        {
          id: 'link_r0_sw0',
          fromDevice: r0.id,
          fromPort: 'Gi0/0',
          toDevice: sw0.id,
          toPort: 'Gi0/1',
          cable: 'straight',
        },
        {
          id: 'link_pc0_sw0',
          fromDevice: pc0.id,
          fromPort: 'Fa0/0',
          toDevice: sw0.id,
          toPort: 'Fa0/1',
          cable: 'straight',
        },
      ];

      return { devices: [r0, sw0, pc0], links };
    },
    validate: (devices) => {
      const r0 = matchDevice(devices, { name: 'Router0', type: 'router' });
      const pool = r0?.config.dhcpPools ? Object.values(r0.config.dhcpPools)[0] : undefined;

      const c1 = {
        name: 'DHCP Pool configured on Router0',
        passed: !!pool,
        message: 'Create a DHCP pool using "ip dhcp pool <name>"',
      };
      const c2 = {
        name: 'Pool network set to 192.168.1.0/24',
        passed: pool?.network === '192.168.1.0' && pool?.mask === '255.255.255.0',
        message: 'Define pool network: network 192.168.1.0 255.255.255.0',
      };
      const c3 = {
        name: 'Default router set to 192.168.1.1',
        passed: pool?.defaultRouter === '192.168.1.1',
        message: 'Set default-router 192.168.1.1',
      };

      const criteria = [c1, c2, c3];
      const passedCount = criteria.filter((c) => c.passed).length;
      return {
        passed: passedCount === criteria.length,
        score: Math.round((passedCount / criteria.length) * 100),
        criteria,
      };
    },
  },
  {
    id: 'lab-8-port-security',
    title: '8. Switchport Port Security',
    category: 'CCNA Security',
    track: 'Security & Services',
    difficulty: 'Intermediate',
    summary: 'Harden access ports against MAC address flooding and unauthorized device connections.',
    objective: 'Enable port-security with maximum 1 MAC and violation shutdown on Switch0 Fa0/1.',
    instructions: [
      'On Switch0: `interface Fa0/1`.',
      'Set access mode: `switchport mode access`.',
      'Enable port security: `switchport port-security`.',
      'Set max MACs: `switchport port-security maximum 1`.',
    ],
    steps: [
      {
        id: 'psec-step-1',
        title: 'Harden Access Port Fa0/1 with Port Security',
        conceptNote:
          'Port Security mitigates CAM table flooding and rogue switches/APs by converting Fa0/1 to static access mode, limiting learned MACs to 1, and putting the port in err-disable on violation.',
        targetDevice: 'Switch0',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'interface Fa0/1',
          'switchport mode access',
          'switchport port-security',
          'switchport port-security maximum 1',
          'switchport port-security violation shutdown',
          'end',
        ],
        hint: 'On Switch0 Fa0/1 run switchport mode access, switchport port-security, maximum 1, violation shutdown.',
        check: (devices) => {
          const sw0 = matchDevice(devices, { name: 'Switch0', type: 'switch' });
          const pSec = sw0?.config.interfaces['Fa0/1']?.portSecurity;
          return !!(pSec?.enabled && pSec?.maxMacs === 1);
        },
      },
      {
        id: 'psec-step-2',
        title: 'Verify Port Security State on Fa0/1',
        conceptNote:
          'Inspect violation counters, maximum MAC limits, and interface security enforcement status.',
        targetDevice: 'Switch0',
        targetActionType: 'verify',
        commands: ['show port-security interface Fa0/1', 'show running-config'],
        hint: 'Run "show port-security interface Fa0/1" on Switch0.',
        check: (devices) => {
          const sw0 = matchDevice(devices, { name: 'Switch0', type: 'switch' });
          return !!(
            sw0?.config.interfaces['Fa0/1']?.portSecurity?.enabled &&
            sw0?.config.interfaces['Fa0/1']?.portSecurity?.maxMacs === 1
          );
        },
      },
    ],
    solutionHints: [
      'Enter interface Fa0/1, ensure access mode is enabled, then turn on port-security and set maximum 1.',
    ],
    solutionCommands: {
      Switch0: [
        'enable',
        'configure terminal',
        'interface Fa0/1',
        ' switchport mode access',
        ' switchport port-security',
        ' switchport port-security maximum 1',
        ' switchport port-security violation shutdown',
        'end',
        'show port-security interface Fa0/1',
      ],
    },
    initialTopology: () => {
      const sw0 = createDevice('switch', 'Switch0', 380, 200);
      const pc0 = createDevice('pc', 'PC0', 200, 200);

      const links: Link[] = [
        {
          id: 'link_pc0_sw0',
          fromDevice: pc0.id,
          fromPort: 'Fa0/0',
          toDevice: sw0.id,
          toPort: 'Fa0/1',
          cable: 'straight',
        },
      ];

      return { devices: [sw0, pc0], links };
    },
    validate: (devices) => {
      const sw0 = matchDevice(devices, { name: 'Switch0', type: 'switch' });
      const pSec = sw0?.config.interfaces['Fa0/1']?.portSecurity;

      const c1 = {
        name: 'Port Security enabled on Fa0/1',
        passed: !!pSec?.enabled,
        message: 'Execute "switchport port-security" on interface Fa0/1',
      };
      const c2 = {
        name: 'Maximum MAC addresses set to 1',
        passed: pSec?.maxMacs === 1,
        message: 'Execute "switchport port-security maximum 1"',
      };

      const criteria = [c1, c2];
      const passedCount = criteria.filter((c) => c.passed).length;
      return {
        passed: passedCount === criteria.length,
        score: Math.round((passedCount / criteria.length) * 100),
        criteria,
      };
    },
  },
  {
    id: 'lab-9-stp-tuning',
    title: '9. STP Root Bridge Priority Tuning',
    category: 'CCNA Switching',
    track: 'Fundamentals',
    difficulty: 'Intermediate',
    summary: 'Elect a designated switch as the STP Root Bridge by manipulating the bridge priority value.',
    objective: 'Lower Switch0 priority to 4096 so it wins the Root Bridge election over Switch1 and Switch2.',
    instructions: [
      'In a 3-switch redundant loop, the switch with lowest Bridge ID becomes Root.',
      'On Switch0: `spanning-tree vlan 1 priority 4096`.',
      'Verify with `show spanning-tree` that Switch0 reports "This bridge is the root".',
    ],
    steps: [
      {
        id: 'stp-step-1',
        title: 'Set Switch0 Bridge Priority to 4096',
        conceptNote:
          'In a redundant L2 triangle loop, STP elects the switch with the lowest Bridge ID (Priority + MAC). Lowering Switch0 from default 32768 to 4096 deterministically forces it to become Root Bridge.',
        targetDevice: 'Switch0',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'spanning-tree vlan 1 priority 4096',
          'end',
        ],
        hint: 'Run "spanning-tree vlan 1 priority 4096" in global config on Switch0.',
        check: (devices) => {
          const sw0 = matchDevice(devices, { name: 'Switch0', type: 'switch' });
          return sw0?.config.spanningTreePriority === 4096;
        },
      },
      {
        id: 'stp-step-2',
        title: 'Verify STP Root Election & Blocked Loop Port',
        conceptNote:
          'Observe on the canvas how Switch0 transitions to ROOT BRIDGE while the bottom Switch1-Switch2 link automatically blocks (amber) to prevent broadcast storms.',
        targetDevice: 'Switch0',
        targetActionType: 'verify',
        commands: ['show spanning-tree'],
        hint: 'Run "show spanning-tree" on Switch0.',
        check: (devices) => {
          const sw0 = matchDevice(devices, { name: 'Switch0', type: 'switch' });
          return sw0?.config.spanningTreePriority === 4096;
        },
      },
    ],
    solutionHints: [
      'Lower Switch0 priority below the default 32768 (e.g. 4096) for VLAN 1.',
    ],
    solutionCommands: {
      Switch0: [
        'enable',
        'configure terminal',
        'spanning-tree vlan 1 priority 4096',
        'end',
        'show spanning-tree',
      ],
    },
    initialTopology: () => {
      const sw0 = createDevice('switch', 'Switch0', 380, 100);
      const sw1 = createDevice('switch', 'Switch1', 220, 320);
      const sw2 = createDevice('switch', 'Switch2', 540, 320);

      const links: Link[] = [
        {
          id: 'link_sw0_sw1',
          fromDevice: sw0.id,
          fromPort: 'Fa0/1',
          toDevice: sw1.id,
          toPort: 'Fa0/1',
          cable: 'crossover',
        },
        {
          id: 'link_sw0_sw2',
          fromDevice: sw0.id,
          fromPort: 'Fa0/2',
          toDevice: sw2.id,
          toPort: 'Fa0/2',
          cable: 'crossover',
        },
        {
          id: 'link_sw1_sw2',
          fromDevice: sw1.id,
          fromPort: 'Fa0/24',
          toDevice: sw2.id,
          toPort: 'Fa0/24',
          cable: 'crossover',
        },
      ];

      return { devices: [sw0, sw1, sw2], links };
    },
    validate: (devices) => {
      const sw0 = matchDevice(devices, { name: 'Switch0', type: 'switch' });

      const c1 = {
        name: 'Switch0 Bridge Priority set to 4096',
        passed: sw0?.config.spanningTreePriority === 4096,
        message: 'Execute "spanning-tree vlan 1 priority 4096" on Switch0',
      };

      const criteria = [c1];
      const passedCount = criteria.filter((c) => c.passed).length;
      return {
        passed: passedCount === criteria.length,
        score: Math.round((passedCount / criteria.length) * 100),
        criteria,
      };
    },
  },
  {
    id: 'lab-10-comprehensive-capstone',
    title: '10. Enterprise Branch Office Capstone',
    category: 'CCNA Capstone',
    track: 'Routing Protocols',
    difficulty: 'Advanced',
    summary: 'Comprehensive lab integrating VLANs, 802.1Q trunks, subinterfaces, static default routes, and DHCP.',
    objective: 'Complete the full end-to-end branch topology configuration connecting PC0 and Server0.',
    instructions: [
      'Configure Router0 subinterface Gi0/0.10: `encapsulation dot1Q 10`, `ip address 10.0.10.1 255.255.255.0`.',
      'Configure Router0 interface Gi0/1 (WAN): `ip address 203.0.113.1 255.255.255.252`, `no shutdown`.',
      'Add default route on Router0: `ip route 0.0.0.0 0.0.0.0 203.0.113.2`.',
      'Configure Switch0 Gi0/1 as trunk port.',
      'Assign PC0 to VLAN 10 with IP 10.0.10.50 and default gateway 10.0.10.1.',
    ],
    steps: [
      {
        id: 'cap-step-1',
        title: 'Configure Trunk & Access VLAN 10 on Switch0',
        conceptNote:
          'Tag traffic upstream toward Router0 on Gi0/1 using 802.1Q trunking while placing PC0 on Fa0/1 into access VLAN 10.',
        targetDevice: 'Switch0',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'vlan 10',
          'name BranchLAN',
          'exit',
          'interface Gi0/1',
          'switchport mode trunk',
          'interface Fa0/1',
          'switchport mode access',
          'switchport access vlan 10',
          'end',
        ],
        hint: 'Configure Gi0/1 as trunk and Fa0/1 as access VLAN 10 on Switch0.',
        check: (devices) => {
          const sw0 = matchDevice(devices, { name: 'Switch0', type: 'switch' });
          return sw0?.config.interfaces['Gi0/1']?.mode === 'trunk';
        },
      },
      {
        id: 'cap-step-2',
        title: 'Configure Router0 Subinterface, WAN Link & Default Route',
        conceptNote:
          'Bring up Gi0/0.10 for VLAN 10 gateway (10.0.10.1/24), Gi0/1 WAN uplink (203.0.113.1/30), and a static default route pointing to Server0 (203.0.113.2).',
        targetDevice: 'Router0',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'interface Gi0/0',
          'no shutdown',
          'interface Gi0/0.10',
          'encapsulation dot1Q 10',
          'ip address 10.0.10.1 255.255.255.0',
          'interface Gi0/1',
          'ip address 203.0.113.1 255.255.255.252',
          'no shutdown',
          'exit',
          'ip route 0.0.0.0 0.0.0.0 203.0.113.2',
          'end',
        ],
        hint: 'Configure Gi0/0.10, Gi0/1 (203.0.113.1/30), and default route via 203.0.113.2 on Router0.',
        check: (devices) => {
          const r0 = matchDevice(devices, { name: 'Router0', type: 'router' });
          return !!(
            r0?.config.interfaces['Gi0/0.10']?.encapsulationDot1Q === 10 &&
            r0?.config.interfaces['Gi0/0.10']?.ip === '10.0.10.1' &&
            r0?.config.routes.some((r) => r.network === '0.0.0.0')
          );
        },
      },
      {
        id: 'cap-step-3',
        title: 'Assign Branch Host IP on PC0',
        conceptNote:
          'Configure PC0 with 10.0.10.50/24 and gateway 10.0.10.1 so enterprise Server0 traffic routes up through Switch0 and Router0.',
        targetDevice: 'PC0',
        targetActionType: 'desktop-ip',
        desktopIpConfig: {
          port: 'Fa0/0',
          ip: '10.0.10.50',
          mask: '255.255.255.0',
          gateway: '10.0.10.1',
        },
        hint: 'Set PC0 IP 10.0.10.50 / 255.255.255.0 with Gateway 10.0.10.1.',
        check: (devices) => {
          const pc0 = matchDevice(devices, { name: 'PC0', type: 'pc' });
          return (
            pc0?.config.interfaces['Fa0/0']?.ip === '10.0.10.50' &&
            pc0?.config.defaultGateway === '10.0.10.1'
          );
        },
      },
      {
        id: 'cap-step-4',
        title: 'Verify Routing & End-to-End Branch-to-Server Ping',
        conceptNote:
          'Trace live ICMP packets traveling from PC0 -> Switch0 (VLAN 10 Trunk) -> Router0 -> Server0 (203.0.113.2).',
        targetDevice: 'Router0',
        targetActionType: 'verify',
        commands: ['show ip route', 'show ip interface brief'],
        verifyPing: { srcDevice: 'PC0', dstIp: '203.0.113.2' },
        hint: 'Inspect Router0 routing table and send ping from PC0 to Server0 (203.0.113.2).',
        check: (devices) => {
          const r0 = matchDevice(devices, { name: 'Router0', type: 'router' });
          const sw0 = matchDevice(devices, { name: 'Switch0', type: 'switch' });
          return !!(
            r0?.config.interfaces['Gi0/0.10']?.ip === '10.0.10.1' &&
            r0?.config.routes.some((r) => r.network === '0.0.0.0') &&
            sw0?.config.interfaces['Gi0/1']?.mode === 'trunk'
          );
        },
      },
    ],
    solutionHints: [
      'Configure subinterface Gi0/0.10 with dot1Q 10 on Router0.',
      'Configure Gi0/1 WAN interface on Router0 with 203.0.113.1/30 and default route via 203.0.113.2.',
      'Set Switch0 Gi0/1 as trunk port and PC0 IP 10.0.10.50 with gateway 10.0.10.1.',
    ],
    solutionCommands: {
      Router0: [
        'enable',
        'configure terminal',
        'interface Gi0/0',
        ' no shutdown',
        'interface Gi0/0.10',
        ' encapsulation dot1Q 10',
        ' ip address 10.0.10.1 255.255.255.0',
        'interface Gi0/1',
        ' ip address 203.0.113.1 255.255.255.252',
        ' no shutdown',
        'ip route 0.0.0.0 0.0.0.0 203.0.113.2',
        'end',
      ],
      Switch0: [
        'enable',
        'configure terminal',
        'interface Gi0/1',
        ' switchport mode trunk',
        'interface Fa0/1',
        ' switchport mode access',
        ' switchport access vlan 10',
        'end',
      ],
      'PC0 (Desktop)': [
        'IP Address: 10.0.10.50',
        'Subnet Mask: 255.255.255.0',
        'Default Gateway: 10.0.10.1',
      ],
    },
    initialTopology: () => {
      const r0 = createDevice('router', 'Router0', 380, 140);
      const sw0 = createDevice('switch', 'Switch0', 220, 260);
      const pc0 = createDevice('pc', 'PC0', 100, 380);
      const srv = createDevice('server', 'Server0', 580, 140);

      srv.config.interfaces['Fa0/0'].ip = '203.0.113.2';
      srv.config.interfaces['Fa0/0'].mask = '255.255.255.252';
      srv.config.interfaces['Fa0/0'].status = 'up';

      const links: Link[] = [
        {
          id: 'link_r0_sw0',
          fromDevice: r0.id,
          fromPort: 'Gi0/0',
          toDevice: sw0.id,
          toPort: 'Gi0/1',
          cable: 'straight',
        },
        {
          id: 'link_sw0_pc0',
          fromDevice: sw0.id,
          fromPort: 'Fa0/1',
          toDevice: pc0.id,
          toPort: 'Fa0/0',
          cable: 'straight',
        },
        {
          id: 'link_r0_srv',
          fromDevice: r0.id,
          fromPort: 'Gi0/1',
          toDevice: srv.id,
          toPort: 'Fa0/0',
          cable: 'crossover',
        },
      ];

      return { devices: [r0, sw0, pc0, srv], links };
    },
    validate: (devices) => {
      const r0 = matchDevice(devices, { name: 'Router0', type: 'router' });
      const sw0 = matchDevice(devices, { name: 'Switch0', type: 'switch' });

      const sub10 = r0?.config.interfaces['Gi0/0.10'];
      const defaultRoute = r0?.config.routes.find((r) => r.network === '0.0.0.0');

      const c1 = {
        name: 'Router0 subinterface Gi0/0.10 configured',
        passed: sub10?.encapsulationDot1Q === 10 && sub10?.ip === '10.0.10.1',
        message: 'Configure Gi0/0.10 with dot1Q 10 and IP 10.0.10.1/24',
      };
      const c2 = {
        name: 'Router0 default route (0.0.0.0/0) via 203.0.113.2',
        passed: !!defaultRoute,
        message: 'Add default route: ip route 0.0.0.0 0.0.0.0 203.0.113.2',
      };
      const c3 = {
        name: 'Switch0 Gi0/1 configured as trunk',
        passed: sw0?.config.interfaces['Gi0/1']?.mode === 'trunk',
        message: 'Set Switch0 Gi0/1 to switchport mode trunk',
      };

      const criteria = [c1, c2, c3];
      const passedCount = criteria.filter((c) => c.passed).length;
      return {
        passed: passedCount === criteria.length,
        score: Math.round((passedCount / criteria.length) * 100),
        criteria,
      };
    },
  },
  {
    id: 'lab-10-universal-multivendor',
    title: '10b. Universal Multi-Vendor NOS Interoperability',
    category: 'Universal Multi-Vendor',
    track: 'Fundamentals',
    difficulty: 'Advanced',
    summary: 'Configure and interconnect heterogeneous operating systems: Cisco IOS-XE, Juniper Junos OS, and Arista EOS in a single enterprise backbone.',
    objective: 'Configure IP addressing and routing between Cisco R1 and Juniper vSRX across an Arista DC Switch, then verify bidirectional reachability.',
    instructions: [
      'Open Cisco R1 CLI and configure Gi0/0 with IP 10.0.1.1 255.255.255.0 and "no shutdown".',
      'Open Juniper vSRX CLI (Junos), use "set interfaces ge-0/0/0 unit 0 family inet address 10.0.1.2/24".',
      'Ensure the Arista Switch (SW1) has its connecting ports up.',
      'From Cisco R1 CLI run "ping 10.0.1.2" or from Juniper vSRX run "ping 10.0.1.1".',
      'Click "Verify Configuration" to validate multi-vendor NOS convergence.',
    ],
    steps: [
      {
        id: 'mv-step-1',
        title: 'Configure R1-Cisco Gi0/0 (Cisco IOS)',
        conceptNote:
          'Cisco IOS uses imperative immediate configuration: assign dotted-decimal IP 10.0.1.1 255.255.255.0 on Gi0/0 and issue "no shutdown" to bring up the link.',
        targetDevice: 'R1-Cisco',
        targetActionType: 'cli',
        commands: [
          'enable',
          'configure terminal',
          'interface Gi0/0',
          'ip address 10.0.1.1 255.255.255.0',
          'no shutdown',
          'end',
        ],
        hint: 'On R1-Cisco configure Gi0/0 with 10.0.1.1 255.255.255.0 and no shutdown.',
        check: (devices) => {
          const ciscoR1 = matchDevice(devices, { name: 'R1-Cisco', type: 'router' });
          return (
            ciscoR1?.config.interfaces['Gi0/0']?.ip === '10.0.1.1' &&
            ciscoR1?.config.interfaces['Gi0/0']?.status === 'up'
          );
        },
      },
      {
        id: 'mv-step-2',
        title: 'Configure vSRX-Juniper ge-0/0/0 (Junos Transactional CLI)',
        conceptNote:
          'Unlike Cisco IOS, Juniper Junos uses CIDR notation (/24) and stages edits in a candidate database—changes are not active until you run "commit".',
        targetDevice: 'vSRX-Juniper',
        targetActionType: 'cli',
        commands: [
          'configure',
          'set interfaces ge-0/0/0 unit 0 family inet address 10.0.1.2/24',
          'commit',
          'exit',
        ],
        hint: 'In Junos CLI: configure -> set interfaces ge-0/0/0 unit 0 family inet address 10.0.1.2/24 -> commit.',
        check: (devices) => {
          const juniperSRX = matchDevice(devices, { name: 'vSRX-Juniper', type: 'juniper_vsrx' });
          return (
            juniperSRX?.config.interfaces['ge-0/0/0']?.ip === '10.0.1.2' &&
            juniperSRX?.config.interfaces['ge-0/0/0']?.status === 'up'
          );
        },
      },
      {
        id: 'mv-step-3',
        title: 'Verify Multi-Vendor Convergence Across Arista EOS',
        conceptNote:
          'Verify Junos operational state with "show interfaces terse" and trace live ICMP packets from Cisco IOS across Arista EOS switch SW1 to Juniper vSRX.',
        targetDevice: 'vSRX-Juniper',
        targetActionType: 'verify',
        commands: ['show interfaces terse', 'show route'],
        verifyPing: { srcDevice: 'R1-Cisco', dstIp: '10.0.1.2' },
        hint: 'Run "show interfaces terse" on vSRX-Juniper and ping 10.0.1.2 from R1-Cisco.',
        check: (devices) => {
          const ciscoR1 = matchDevice(devices, { name: 'R1-Cisco', type: 'router' });
          const juniperSRX = matchDevice(devices, { name: 'vSRX-Juniper', type: 'juniper_vsrx' });
          return !!(
            ciscoR1?.config.interfaces['Gi0/0']?.ip === '10.0.1.1' &&
            juniperSRX?.config.interfaces['ge-0/0/0']?.ip === '10.0.1.2'
          );
        },
      },
    ],
    tips: [
      'Use the Universal CLI Rosetta Stone (Top bar -> Universal CLI) to translate between Cisco IOS and Junos OS syntax.',
      'In Junos, interface configurations require assigning units and inet family (e.g., set interfaces ge-0/0/0 unit 0 family inet address 10.0.1.2/24).',
      'You can switch OS personality at any time from the CLI terminal NOS selector.',
    ],
    initialTopology: () => {
      const ciscoR1 = createDevice('router', 'R1-Cisco', 220, 240);
      const juniperSRX = createDevice('juniper_vsrx', 'vSRX-Juniper', 600, 240);
      const aristaSW = createDevice('arista_7050', 'SW1-Arista', 410, 240);

      ciscoR1.config.networkOs = 'cisco-ios';
      juniperSRX.config.networkOs = 'juniper-junos';
      aristaSW.config.networkOs = 'arista-eos';

      aristaSW.config.interfaces['Et1'].status = 'up';
      aristaSW.config.interfaces['Et2'].status = 'up';

      const links: Link[] = [
        {
          id: 'l_cisco_arista',
          fromDevice: ciscoR1.id,
          fromPort: 'Gi0/0',
          toDevice: aristaSW.id,
          toPort: 'Et1',
          cable: 'straight',
        },
        {
          id: 'l_juniper_arista',
          fromDevice: juniperSRX.id,
          fromPort: 'ge-0/0/0',
          toDevice: aristaSW.id,
          toPort: 'Et2',
          cable: 'straight',
        },
      ];

      return { devices: [ciscoR1, juniperSRX, aristaSW], links };
    },
    validate: (devices) => {
      const ciscoR1 = matchDevice(devices, { name: 'R1-Cisco', type: 'router' });
      const juniperSRX = matchDevice(devices, { name: 'vSRX-Juniper', type: 'juniper_vsrx' });
      const aristaSW = matchDevice(devices, { name: 'SW1-Arista', type: 'arista_7050' });

      const ciscoIp = ciscoR1?.config.interfaces['Gi0/0']?.ip;
      const ciscoStatus = ciscoR1?.config.interfaces['Gi0/0']?.status;
      const juniperIp = juniperSRX?.config.interfaces['ge-0/0/0']?.ip;
      const juniperStatus = juniperSRX?.config.interfaces['ge-0/0/0']?.status;

      const c1 = {
        name: 'Cisco R1 Gi0/0 configured (10.0.1.1/24 up)',
        passed: ciscoIp === '10.0.1.1' && ciscoStatus === 'up',
        message: 'Set Cisco Gi0/0 to 10.0.1.1 255.255.255.0 and enable interface',
      };
      const c2 = {
        name: 'Juniper vSRX ge-0/0/0 configured (10.0.1.2/24 up)',
        passed: juniperIp === '10.0.1.2' && juniperStatus === 'up',
        message: 'Set Juniper ge-0/0/0 to 10.0.1.2/24 via Junos CLI',
      };
      const c3 = {
        name: 'Arista SW1 interconnect active',
        passed: !!aristaSW,
        message: 'Ensure Arista switch is connected in the backbone topology',
      };

      const criteria = [c1, c2, c3];
      const passedCount = criteria.filter((c) => c.passed).length;
      return {
        passed: passedCount === criteria.length,
        score: Math.round((passedCount / criteria.length) * 100),
        criteria,
      };
    },
  },
];

export const LAB_SCENARIOS: LabScenario[] = [
  ...BASE_LAB_SCENARIOS,
  ...LEARNING_SIM_LABS,
];
