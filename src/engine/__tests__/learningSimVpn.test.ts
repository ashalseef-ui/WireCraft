import { describe, it, expect } from 'vitest';
import { LAB_SCENARIOS } from '../../data/labs';
import { createCliSession, executeCliCommand, generateRunningConfig } from '../cliEngine';
import { simulatePing, simulateDhcp } from '../simulationEngine';
import { Device, LabStep, Link } from '../../types/network';
import { deepClone } from '../../utils/deepClone';

function findByName(devices: Device[], name: string): Device | undefined {
  return devices.find(
    (d) =>
      d.name.toLowerCase() === name.toLowerCase() ||
      d.config.hostname.toLowerCase() === name.toLowerCase()
  );
}

function runCommandsOnDevice(
  deviceName: string,
  commands: string[],
  devices: Device[],
  links: Link[]
): { devices: Device[]; output: string } {
  const idx = devices.findIndex(
    (d) =>
      d.name.toLowerCase() === deviceName.toLowerCase() ||
      d.config.hostname.toLowerCase() === deviceName.toLowerCase()
  );
  if (idx === -1) {
    throw new Error(`Device not found: ${deviceName}`);
  }

  let currentList = devices;
  let target: Device = deepClone(currentList[idx]);
  let session = createCliSession();
  const outputs: string[] = [];

  for (const cmd of commands) {
    const res = executeCliCommand(
      cmd,
      target,
      currentList,
      session,
      (updatedConfig) => {
        target = { ...target, config: updatedConfig };
        currentList = currentList.map((d, i) => (i === idx ? target : d));
      },
      links
    );
    session = res.newSession;
    if (res.output.trim()) {
      outputs.push(res.output);
    }
  }

  return { devices: currentList, output: outputs.join('\n') };
}

function executeInteractiveStep(
  step: LabStep,
  devices: Device[],
  links: Link[]
): { devices: Device[]; output: string } {
  let current = deepClone(devices);
  const outputs: string[] = [];

  if (step.commands && step.commands.length > 0) {
    const res = runCommandsOnDevice(step.targetDevice, step.commands, current, links);
    current = res.devices;
    if (res.output) outputs.push(res.output);
  }

  if (step.targetActionType === 'desktop-ip' && step.desktopIpConfig) {
    const pc = findByName(current, step.targetDevice);
    if (pc) {
      const port = step.desktopIpConfig.port || Object.keys(pc.config.interfaces)[0] || 'Fa0/0';
      const ifaces = { ...pc.config.interfaces };
      ifaces[port] = {
        ...ifaces[port],
        ip: step.desktopIpConfig.ip,
        mask: step.desktopIpConfig.mask,
        status: 'up',
      };
      current = current.map((d) =>
        d.id === pc.id
          ? {
              ...d,
              config: {
                ...d.config,
                interfaces: ifaces,
                defaultGateway: step.desktopIpConfig!.gateway ?? d.config.defaultGateway,
                dnsServer: step.desktopIpConfig!.dns ?? d.config.dnsServer,
              },
            }
          : d
      );
    }
  }

  if (step.targetActionType === 'desktop-dhcp') {
    const pc = findByName(current, step.targetDevice);
    if (pc) {
      const dhcpSim = simulateDhcp(pc.id, current, links);
      expect(dhcpSim.steps.length).toBeGreaterThan(0);
      expect(dhcpSim.allocatedConfig).toBeDefined();
      const allocated = dhcpSim.allocatedConfig!;
      current = current.map((d) => {
        if (d.id !== pc.id) return d;
        const ifaces = { ...d.config.interfaces };
        const firstKey = Object.keys(ifaces)[0];
        ifaces[firstKey] = {
          ...ifaces[firstKey],
          ip: allocated.ip,
          mask: allocated.mask,
        };
        return {
          ...d,
          config: {
            ...d.config,
            isDhcpClient: true,
            interfaces: ifaces,
            defaultGateway: allocated.gateway,
            dnsServer: allocated.dns,
          },
        };
      });
    }
  }

  if (step.targetActionType === 'desktop-vpn' && step.vpnConnectConfig) {
    const { serverIp, groupName, username } = step.vpnConnectConfig;
    const laptop = findByName(current, step.targetDevice)!;
    const gw = current.find((d) =>
      Object.values(d.config.interfaces || {}).some((i) => i.ip === serverIp && i.status === 'up')
    )!;
    const nowIso = new Date().toISOString();
    const assignedIp = gw.config.remoteAccessVpn?.poolStartIp || '172.16.99.10';
    current = current.map((d) => {
      if (d.id === gw.id) {
        return {
          ...d,
          config: {
            ...d.config,
            remoteAccessVpn: {
              ...d.config.remoteAccessVpn!,
              connectedClients: [
                {
                  username,
                  assignedIp,
                  publicIp: '198.51.100.50',
                  connectedAt: nowIso,
                },
              ],
            },
          },
        };
      }
      if (d.id === laptop.id) {
        return {
          ...d,
          config: {
            ...d.config,
            vpnClient: {
              connected: true,
              serverIp,
              groupName,
              username,
              tunnelIp: assignedIp,
              tunnelMask: '255.255.255.0',
              connectedAt: nowIso,
            },
          },
        };
      }
      return d;
    });
  }

  if (step.verifyPing) {
    const src = findByName(current, step.verifyPing.srcDevice);
    expect(src, `Missing verifyPing srcDevice ${step.verifyPing.srcDevice}`).toBeDefined();
    const pingRes = simulatePing(src!.id, step.verifyPing.dstIp, current, links);
    expect(pingRes.steps.length).toBeGreaterThan(0);
  }

  return { devices: current, output: outputs.join('\n') };
}

describe('Learning Sim & VPN Engine Integration', () => {
  it('initializes and validates every scenario in LAB_SCENARIOS cleanly', () => {
    expect(LAB_SCENARIOS.length).toBe(18);

    for (const lab of LAB_SCENARIOS) {
      const topo = lab.initialTopology();
      expect(topo.devices.length).toBeGreaterThan(0);
      expect(lab.title.length).toBeGreaterThan(0);
      expect(lab.objective.length).toBeGreaterThan(0);
      expect(lab.steps?.length, `Missing interactive steps for ${lab.id}`).toBeGreaterThanOrEqual(2);
      const res = lab.validate(topo.devices, topo.links);
      expect(typeof res.passed).toBe('boolean');
      expect(res.score).toBeGreaterThanOrEqual(0);
      expect(res.score).toBeLessThanOrEqual(100);
    }
  });

  it('completes Site-to-Site IPsec VPN walkthrough via CLI and brings SAs UP-ACTIVE', () => {
    const lab = LAB_SCENARIOS.find((l) => l.id === 'learn-vpn-site-to-site-ipsec')!;
    expect(lab).toBeDefined();
    expect(lab.steps?.length).toBe(5);

    const topo = lab.initialTopology();
    let devices = topo.devices;
    const links = topo.links;

    // Initially incomplete
    expect(lab.validate(devices, links).passed).toBe(false);

    // Apply CLI steps 1..4
    for (const step of lab.steps!.slice(0, 4)) {
      const res = executeInteractiveStep(step, devices, links);
      devices = res.devices;
      expect(step.check(devices, links)).toBe(true);
    }

    // Verify step 5 (show crypto isakmp sa & show crypto ipsec sa + ESP ping)
    const verifyStep = lab.steps![4];
    expect(verifyStep.check(devices, links)).toBe(true);
    const verifyRes = executeInteractiveStep(verifyStep, devices, links);
    expect(verifyRes.output).toContain('QM_IDLE');
    expect(verifyRes.output).toContain('ACTIVE');
    expect(verifyRes.output).toContain('203.0.113.2');

    // Verify running-config includes crypto directives
    const gwA = devices.find((d) => d.name === 'SiteA-GW')!;
    const runCfg = generateRunningConfig(gwA);
    expect(runCfg).toContain('crypto isakmp policy 10');
    expect(runCfg).toContain('crypto isakmp key ****** address 203.0.113.2');
    expect(runCfg).toContain('crypto ipsec transform-set ESP-AES-SHA');
    expect(runCfg).toContain('crypto map VPN-MAP');

    // Overall lab score 100%
    const finalValidation = lab.validate(devices, links);
    expect(finalValidation.passed).toBe(true);
    expect(finalValidation.score).toBe(100);
  });

  it('executes ALL 18 Learning Sim scenarios from start to finish and scores 100%', () => {
    for (const lab of LAB_SCENARIOS) {
      const topo = lab.initialTopology();
      let devices = topo.devices;
      const links = topo.links;

      for (const step of lab.steps!) {
        const res = executeInteractiveStep(step, devices, links);
        devices = res.devices;
        expect(step.check(devices, links), `Step failed: ${lab.id} -> ${step.id}`).toBe(true);
      }

      const finalValidation = lab.validate(devices, links);
      expect(finalValidation.passed, `Validation failed for ${lab.id}`).toBe(true);
      expect(finalValidation.score, `Score not 100 for ${lab.id}`).toBe(100);
    }
  });
});
