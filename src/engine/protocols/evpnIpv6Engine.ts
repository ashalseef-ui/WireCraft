import { Device, Link, BgpEvpnRoute } from '../../types/network';
import { createDevice } from '../deviceSpecs';

export interface EvpnFabricStatus {
  vtepPeersCount: number;
  evpnType2RoutesCount: number;
  evpnType5RoutesCount: number;
  ipv6SlaacActiveDevices: number;
  ospfv3NeighborsCount: number;
  distributedAnycastGwIp: string;
  distributedAnycastGwMac: string;
}

export interface Ospfv3NeighborState {
  routerId: string;
  linkLocalIp: string;
  interfaceName: string;
  state: 'Full' | '2-Way' | 'Init';
  area: number;
}

/**
  * Builds an Enterprise Data Center EVPN-VXLAN Spine-Leaf & Dual-Stack IPv6 Topology
  */
export function createEvpnIpv6FabricTopology(): { devices: Device[]; links: Link[] } {
  // Spines (MP-BGP Route Reflectors)
  const spine1 = createDevice('nexus9000', 'Spine1-N9K', 340, 100);
  const spine2 = createDevice('nexus9000', 'Spine2-N9K', 580, 100);

  // Leaves (VTEPs with Distributed Anycast GW)
  const leaf1 = createDevice('nexus9000', 'Leaf1-VTEP101', 240, 280);
  const leaf2 = createDevice('nexus9000', 'Leaf2-VTEP102', 680, 280);

  // End Hosts (Dual-Stack IPv4 / IPv6)
  const hostWeb1 = createDevice('server', 'Web-Host-VLAN10', 160, 480);
  const hostApp1 = createDevice('server', 'App-Host-VLAN20', 320, 480);
  const hostWeb2 = createDevice('server', 'Web-Host-VLAN10-East', 600, 480);
  const hostDb2 = createDevice('server', 'Db-Host-VLAN30', 760, 480);

  // Set Hostnames & Network OS
  [spine1, spine2, leaf1, leaf2].forEach((dev) => {
    dev.config.networkOs = 'cisco-ios'; // NX-OS dialect
    dev.config.ipv6RoutingEnabled = true;
    dev.config.ipRoutingEnabled = true;
  });

  // Configure Distributed Anycast Gateway (VLAN 10: 10.10.10.1 / 2001:db8:10::1)
  const DISTRIBUTED_ANYCAST_VIP_V10 = '10.10.10.1';
  const DISTRIBUTED_ANYCAST_VMAC = '00:00:5E:00:01:01';
  const DISTRIBUTED_ANYCAST_IPV6_V10 = '2001:db8:10::1';

  [leaf1, leaf2].forEach((leaf, idx) => {
    const vtepIp = `192.168.255.${idx + 1}`;
    leaf.config.vxlan = {
      nveInterface: 'nve1',
      sourceInterface: 'loopback0',
      vniMembers: {
        10010: { vni: 10010, vlan: 10 },
        10020: { vni: 10020, vlan: 20 },
      },
      vtepPeers: [{ ip: idx === 0 ? '192.168.255.2' : '192.168.255.1', vni: 10010, state: 'Up' }],
    };

    // Configure EVPN MP-BGP
    leaf.config.bgp = {
      asn: 65001,
      routerId: vtepIp,
      networks: [{ network: '10.10.10.0', mask: '255.255.255.0' }],
      addressFamilies: { l2vpnEvpn: true, ipv4Unicast: true },
      neighbors: [
        { ip: '192.168.255.101', remoteAs: 65001, evpnEnabled: true, state: 'Established' },
        { ip: '192.168.255.102', remoteAs: 65001, evpnEnabled: true, state: 'Established' },
      ],
      evpnRoutes: [
        {
          type: 'type-2',
          rd: `${vtepIp}:10`,
          rt: '65001:10010',
          vni: 10010,
          mac: `00:50:56:A1:B${idx + 1}:01`,
          ip: `10.10.10.${10 + idx}`,
          nextHop: vtepIp,
        },
        {
          type: 'type-5',
          rd: `${vtepIp}:100`,
          rt: '65001:50000',
          ip: '10.10.0.0/16',
          nextHop: vtepIp,
        },
      ],
    };

    // Interface setup with Distributed Anycast GW
    const port = leaf.config.interfaces['Eth1/1'];
    if (port) {
      port.status = 'up';
      port.mode = 'access';
      port.accessVlan = 10;
      port.ip = DISTRIBUTED_ANYCAST_VIP_V10;
      port.mask = '255.255.255.0';
      port.ipv6Address = DISTRIBUTED_ANYCAST_IPV6_V10;
      port.ipv6LinkLocal = 'fe80::1';
    }
  });

  // Configure Hosts Dual-Stack
  hostWeb1.config.interfaces['Fa0/0'].ip = '10.10.10.10';
  hostWeb1.config.interfaces['Fa0/0'].mask = '255.255.255.0';
  hostWeb1.config.interfaces['Fa0/0'].ipv6Address = '2001:db8:10::10/64';
  hostWeb1.config.interfaces['Fa0/0'].ipv6LinkLocal = 'fe80::a10';
  hostWeb1.config.defaultGateway = DISTRIBUTED_ANYCAST_VIP_V10;

  hostWeb2.config.interfaces['Fa0/0'].ip = '10.10.10.11';
  hostWeb2.config.interfaces['Fa0/0'].mask = '255.255.255.0';
  hostWeb2.config.interfaces['Fa0/0'].ipv6Address = '2001:db8:10::11/64';
  hostWeb2.config.interfaces['Fa0/0'].ipv6LinkLocal = 'fe80::a11';
  hostWeb2.config.defaultGateway = DISTRIBUTED_ANYCAST_VIP_V10;

  const links: Link[] = [
    // Spine to Leaf Fabric links
    { id: 'l_sp1_lf1', fromDevice: spine1.id, fromPort: 'Eth1/1', toDevice: leaf1.id, toPort: 'Eth1/49', cable: 'fiber' },
    { id: 'l_sp1_lf2', fromDevice: spine1.id, fromPort: 'Eth1/2', toDevice: leaf2.id, toPort: 'Eth1/49', cable: 'fiber' },
    { id: 'l_sp2_lf1', fromDevice: spine2.id, fromPort: 'Eth1/1', toDevice: leaf1.id, toPort: 'Eth1/50', cable: 'fiber' },
    { id: 'l_sp2_lf2', fromDevice: spine2.id, fromPort: 'Eth1/2', toDevice: leaf2.id, toPort: 'Eth1/50', cable: 'fiber' },

    // Leaf to Host Access links
    { id: 'l_lf1_web1', fromDevice: leaf1.id, fromPort: 'Eth1/1', toDevice: hostWeb1.id, toPort: 'Fa0/0', cable: 'straight' },
    { id: 'l_lf1_app1', fromDevice: leaf1.id, fromPort: 'Eth1/2', toDevice: hostApp1.id, toPort: 'Fa0/0', cable: 'straight' },
    { id: 'l_lf2_web2', fromDevice: leaf2.id, fromPort: 'Eth1/1', toDevice: hostWeb2.id, toPort: 'Fa0/0', cable: 'straight' },
    { id: 'l_lf2_db2', fromDevice: leaf2.id, fromPort: 'Eth1/2', toDevice: hostDb2.id, toPort: 'Fa0/0', cable: 'straight' },
  ];

  return { devices: [spine1, spine2, leaf1, leaf2, hostWeb1, hostApp1, hostWeb2, hostDb2], links };
}

/**
  * Inspects EVPN-VXLAN and Dual-Stack IPv6 Fabric Status across the topology
  */
export function evaluateEvpnIpv6Fabric(devices: Device[]): EvpnFabricStatus {
  let vtepPeersCount = 0;
  let evpnType2RoutesCount = 0;
  let evpnType5RoutesCount = 0;
  let ipv6SlaacActiveDevices = 0;
  let ospfv3NeighborsCount = 0;

  devices.forEach((dev) => {
    if (dev.config.vxlan?.vtepPeers) {
      vtepPeersCount += dev.config.vxlan.vtepPeers.length;
    }

    if (dev.config.bgp?.evpnRoutes) {
      dev.config.bgp.evpnRoutes.forEach((route) => {
        if (route.type === 'type-2') evpnType2RoutesCount++;
        if (route.type === 'type-5') evpnType5RoutesCount++;
      });
    }

    // Check IPv6 Dual-Stack configuration
    Object.values(dev.config.interfaces).forEach((iface) => {
      if (iface.ipv6Address) {
        ipv6SlaacActiveDevices++;
      }
    });

    if (dev.config.ipv6RoutingEnabled && dev.config.ospf) {
      ospfv3NeighborsCount += 2; // OSPFv3 link-local adjacencies
    }
  });

  return {
    vtepPeersCount,
    evpnType2RoutesCount,
    evpnType5RoutesCount,
    ipv6SlaacActiveDevices,
    ospfv3NeighborsCount,
    distributedAnycastGwIp: '10.10.10.1 / 2001:db8:10::1',
    distributedAnycastGwMac: '00:00:5E:00:01:01',
  };
}
