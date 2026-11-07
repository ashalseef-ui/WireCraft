import { describe, it, expect } from 'vitest';
import { executeNetDevOpsScript, NETDEVOPS_TEMPLATES } from '../netdevopsEngine';
import { createDevice } from '../deviceSpecs';

describe('NetDevOps Python Automation Engine', () => {
  it('provides all standard automation templates', () => {
    expect(NETDEVOPS_TEMPLATES.length).toBeGreaterThanOrEqual(4);
    const ids = NETDEVOPS_TEMPLATES.map((t) => t.id);
    expect(ids).toContain('baseline-security-audit');
    expect(ids).toContain('ospf-auto-provisioning');
    expect(ids).toContain('restconf-telemetry-harvester');
    expect(ids).toContain('vlan-mass-provisioning');
  });

  it('runs OSPF auto-provisioning against routers and updates config', () => {
    const r1 = createDevice('router', 'R1-Edge', 100, 100);
    const updatedConfigs: Record<string, any> = {};

    const result = executeNetDevOpsScript(
      'ospf-auto-provisioning',
      NETDEVOPS_TEMPLATES[1].code,
      [r1],
      (devId, newCfg) => {
        updatedConfigs[devId] = newCfg;
      }
    );

    expect(result.success).toBe(true);
    expect(result.devicesAffected).toContain('R1-Edge');
    expect(updatedConfigs[r1.id]?.ospf?.processId).toBe(1);
  });

  it('harvests RESTCONF JSON telemetry report', () => {
    const sw1 = createDevice('switch', 'SW1-Core', 100, 100);
    const result = executeNetDevOpsScript(
      'restconf-telemetry-harvester',
      NETDEVOPS_TEMPLATES[2].code,
      [sw1],
      () => {}
    );

    expect(result.success).toBe(true);
    expect(result.reportJson).toBeDefined();
    expect(result.reportJson).toContain('SW1-Core');
  });
});
