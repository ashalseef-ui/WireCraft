import { describe, it, expect } from 'vitest';
import { Device, Link } from '../../types/network';
import { createDevice } from '../deviceSpecs';
import {
  analyzeBlastRadius,
  generateBlastRadiusCliReport,
} from '../blastRadiusEngine';
import { CliSession } from '../cli/cliTypes';

describe('Blast Radius CLI Halo Engine', () => {
  function setupTestTopology(): { devices: Device[]; links: Link[] } {
    const router1 = createDevice('router', 'Router1', 100, 100);
    router1.id = 'r1';
    router1.name = 'R1';
    router1.config.hostname = 'Router1';
    router1.config.interfaces['GigabitEthernet0/0'] = {
      name: 'GigabitEthernet0/0',
      ip: '192.168.1.1',
      mask: '255.255.255.0',
      mac: '00:00:00:00:00:01',
      status: 'up',
      speed: 1000,
    };
    router1.config.interfaces['GigabitEthernet0/1'] = {
      name: 'GigabitEthernet0/1',
      ip: '10.0.0.1',
      mask: '255.255.255.252',
      mac: '00:00:00:00:00:02',
      status: 'up',
      speed: 1000,
    };
    router1.config.ospf = {
      processId: 1,
      routerId: '1.1.1.1',
      networks: [{ network: '10.0.0.0', wildcard: '0.0.0.3', area: 0 }],
    };

    const router2 = createDevice('router', 'Router2', 300, 100);
    router2.id = 'r2';
    router2.name = 'R2';
    router2.config.hostname = 'Router2';
    router2.config.interfaces['GigabitEthernet0/1'] = {
      name: 'GigabitEthernet0/1',
      ip: '10.0.0.2',
      mask: '255.255.255.252',
      mac: '00:00:00:00:00:03',
      status: 'up',
      speed: 1000,
    };
    router2.config.ospf = {
      processId: 1,
      routerId: '2.2.2.2',
      networks: [{ network: '10.0.0.0', wildcard: '0.0.0.3', area: 0 }],
    };

    const switch1 = createDevice('switch', 'SW1', 100, 250);
    switch1.id = 'sw1';
    switch1.name = 'SW1';

    const pc1 = createDevice('pc', 'PC1', 100, 400);
    pc1.id = 'pc1';
    pc1.name = 'PC1';
    pc1.config.defaultGateway = '192.168.1.1';
    pc1.config.interfaces['FastEthernet0'] = {
      name: 'FastEthernet0',
      ip: '192.168.1.50',
      mask: '255.255.255.0',
      mac: '00:00:00:00:00:50',
      status: 'up',
      speed: 100,
    };

    const links: Link[] = [
      {
        id: 'link_r1_sw1',
        fromDevice: 'r1',
        fromPort: 'GigabitEthernet0/0',
        toDevice: 'sw1',
        toPort: 'GigabitEthernet0/1',
        cable: 'straight',
      },
      {
        id: 'link_sw1_pc1',
        fromDevice: 'sw1',
        fromPort: 'FastEthernet0/1',
        toDevice: 'pc1',
        toPort: 'FastEthernet0',
        cable: 'straight',
      },
      {
        id: 'link_r1_r2',
        fromDevice: 'r1',
        fromPort: 'GigabitEthernet0/1',
        toDevice: 'r2',
        toPort: 'GigabitEthernet0/1',
        cable: 'crossover',
      },
    ];

    return { devices: [router1, router2, switch1, pc1], links };
  }

  it('predicts critical blast radius when shutting down uplink to switch isolating PC', () => {
    const { devices, links } = setupTestTopology();
    const router1 = devices.find((d) => d.id === 'r1')!;

    const session: CliSession = {
      mode: 'config-if',
      currentInterface: 'GigabitEthernet0/0',
      history: [],
      historyIndex: -1,
    };

    const impact = analyzeBlastRadius(router1, session, 'shutdown', devices, links);

    expect(impact).not.toBeNull();
    expect(impact?.severity).toBe('high'); // 1 device isolated
    expect(impact?.actionType).toBe('interface_shutdown');
    expect(impact?.severedLinkIds).toContain('link_r1_sw1');
    expect(impact?.isolatedDeviceIds).toContain('pc1');
  });

  it('predicts critical blast radius when removing OSPF routing process with active neighbors', () => {
    const { devices, links } = setupTestTopology();
    const router1 = devices.find((d) => d.id === 'r1')!;

    const session: CliSession = {
      mode: 'config',
      history: [],
      historyIndex: -1,
    };

    const impact = analyzeBlastRadius(router1, session, 'no router ospf 1', devices, links);

    expect(impact).not.toBeNull();
    expect(impact?.actionType).toBe('routing_protocol_removal');
    expect(impact?.severity).toBe('critical');
    expect(impact?.disruptedNeighborIds).toContain('r2');
  });

  it('predicts high blast radius when removing IP address from configured interface', () => {
    const { devices, links } = setupTestTopology();
    const router1 = devices.find((d) => d.id === 'r1')!;

    const session: CliSession = {
      mode: 'config-if',
      currentInterface: 'GigabitEthernet0/1',
      history: [],
      historyIndex: -1,
    };

    const impact = analyzeBlastRadius(router1, session, 'no ip address', devices, links);

    expect(impact).not.toBeNull();
    expect(impact?.actionType).toBe('ip_address_removal');
    expect(impact?.severity).toBe('high');
    expect(impact?.impactedSubnets).toContain('10.0.0.1/255.255.255.252');
  });

  it('predicts critical outage for hardware reload', () => {
    const { devices, links } = setupTestTopology();
    const router1 = devices.find((d) => d.id === 'r1')!;

    const session: CliSession = {
      mode: 'priv',
      history: [],
      historyIndex: -1,
    };

    const impact = analyzeBlastRadius(router1, session, 'reload', devices, links);

    expect(impact).not.toBeNull();
    expect(impact?.actionType).toBe('device_reload');
    expect(impact?.severity).toBe('critical');
    expect(impact?.severedLinkIds.length).toBeGreaterThanOrEqual(2);
  });

  it('returns null for benign show and navigation commands', () => {
    const { devices, links } = setupTestTopology();
    const router1 = devices.find((d) => d.id === 'r1')!;

    const session: CliSession = {
      mode: 'priv',
      history: [],
      historyIndex: -1,
    };

    expect(analyzeBlastRadius(router1, session, 'show ip route', devices, links)).toBeNull();
    expect(analyzeBlastRadius(router1, session, 'sh ip int brief', devices, links)).toBeNull();
    expect(analyzeBlastRadius(router1, session, 'ping 8.8.8.8', devices, links)).toBeNull();
    expect(analyzeBlastRadius(router1, session, 'exit', devices, links)).toBeNull();
    expect(analyzeBlastRadius(router1, session, 'enable', devices, links)).toBeNull();
  });

  it('generates formatted blast radius ASCII audit report', () => {
    const { devices, links } = setupTestTopology();
    const router1 = devices.find((d) => d.id === 'r1')!;

    const report = generateBlastRadiusCliReport(router1, devices, links);

    expect(report).toContain('WireCraft Predictive Blast Radius Radar™');
    expect(report).toContain('GigabitEthernet0/0');
    expect(report).toContain('GigabitEthernet0/1');
    expect(report).toContain('OSPF Process 1');
  });
});
