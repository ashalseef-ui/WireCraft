import { Device, DeviceConfig } from '../types/network';
import { executeCliCommand, createCliSession } from './cliEngine';

export interface NetDevOpsScriptResult {
  success: boolean;
  timestamp: string;
  logs: { time: string; level: 'INFO' | 'SUCCESS' | 'WARN' | 'ERROR'; text: string }[];
  devicesAffected: string[];
  reportJson?: string;
}

export interface NetDevOpsTemplate {
  id: string;
  title: string;
  category: 'Audit' | 'Provisioning' | 'Telemetry';
  description: string;
  code: string;
}

export const NETDEVOPS_TEMPLATES: NetDevOpsTemplate[] = [
  {
    id: 'baseline-security-audit',
    title: 'Automated Security Baseline & Compliance Audit (Netmiko)',
    category: 'Audit',
    description: 'Audits banner MOTD, SSH v2, NTP configuration, and active interface descriptions across all canvas routers.',
    code: `# Netmiko Security Baseline Audit
from netmiko import ConnectHandler

def audit_baseline(devices):
    print("[*] Starting Automated Enterprise Baseline Audit...")
    results = {}
    for dev in devices:
        print(f"[*] Connecting to {dev.name} ({dev.type})...")
        conn = ConnectHandler(dev)
        sh_run = conn.send_command("show running-config")
        
        checks = {
            "ssh_configured": "ip ssh" in sh_run or "transport input ssh" in sh_run,
            "domain_name": "ip domain" in sh_run,
            "banner_motd": "banner motd" in sh_run,
            "ntp_server": "ntp server" in sh_run
        }
        results[dev.name] = checks
        status = "COMPLIANT" if all(checks.values()) else "NON-COMPLIANT"
        print(f"  └─ {dev.name}: {status} -> {checks}")
    return results`,
  },
  {
    id: 'ospf-auto-provisioning',
    title: 'OSPF Dynamic Area 0 Provisioner (Netmiko configure_set)',
    category: 'Provisioning',
    description: 'Pushes OSPF routing process 1 and Area 0 subnet statements to all routers, triggering dynamic neighbor discovery.',
    code: `# Netmiko OSPF Area 0 Auto-Configurator
from netmiko import ConnectHandler

def provision_ospf(routers):
    print("[*] Deploying OSPF Area 0 Baseline...")
    for router in routers:
        conn = ConnectHandler(router)
        config_commands = [
            "router ospf 1",
            "router-id 1.1.1." + str(hash(router.name) % 250 + 1),
            "network 10.0.0.0 0.255.255.255 area 0",
            "network 192.168.0.0 0.0.255.255 area 0"
        ]
        print(f"[*] Pushing config set to {router.name}...")
        output = conn.send_config_set(config_commands)
        print(f"  └─ Success: OSPF Process 1 activated on {router.name}")`,
  },
  {
    id: 'restconf-telemetry-harvester',
    title: 'RESTCONF Interface State & IP Telemetry Harvester',
    category: 'Telemetry',
    description: 'Queries /restconf/data/ietf-interfaces:interfaces and generates an audit JSON telemetry inventory report.',
    code: `# RESTCONF Telemetry Harvester
import json
import requests

def harvest_telemetry(devices):
    print("[*] Harvesting RESTCONF /restconf/data/ietf-interfaces...")
    inventory = []
    for dev in devices:
        res = requests.get(f"https://{dev.name}/restconf/data/ietf-interfaces:interfaces")
        data = {
            "device": dev.name,
            "hostname": dev.config.hostname or dev.name,
            "interfaces": [
                {"name": name, "ip": iface.ip, "status": iface.status, "speed": iface.speed}
                for name, iface in dev.config.interfaces.items() if iface.ip
            ]
        }
        inventory.append(data)
    print(f"[+] Harvested telemetry for {len(inventory)} active nodes.")
    return inventory`,
  },
  {
    id: 'vlan-mass-provisioning',
    title: 'Campus VLAN Trunking & Access Mass Provisioner',
    category: 'Provisioning',
    description: 'Instantly provisions VLAN 10 (Sales), VLAN 20 (Engineering), and VLAN 30 (Management) across all switches.',
    code: `# Switch VLAN Mass Configuration
from netmiko import ConnectHandler

def configure_vlans(switches):
    print("[*] Pushing Enterprise Campus VLAN Matrix...")
    vlan_configs = [
        "vlan 10", "name Sales",
        "vlan 20", "name Engineering",
        "vlan 30", "name Management"
    ]
    for sw in switches:
        conn = ConnectHandler(sw)
        conn.send_config_set(vlan_configs)
        print(f"  └─ {sw.name}: VLANs 10, 20, 30 active.")`,
  },
];

/**
  * Executes a NetDevOps automation script in-browser against live canvas devices
  */
export function executeNetDevOpsScript(
  scriptId: string,
  customCode: string,
  devices: Device[],
  onUpdateDeviceConfig: (deviceId: string, config: DeviceConfig) => void
): NetDevOpsScriptResult {
  const logs: { time: string; level: 'INFO' | 'SUCCESS' | 'WARN' | 'ERROR'; text: string }[] = [];
  const affectedDevices: string[] = [];
  const timeNow = () => new Date().toLocaleTimeString();

  logs.push({ time: timeNow(), level: 'INFO', text: `[NetDevOps Sandbox] Initializing Python execution environment...` });

  try {
    const routers = devices.filter((d) => d.type.includes('router'));
    const switches = devices.filter((d) => d.type.includes('switch'));

    if (devices.length === 0) {
      logs.push({ time: timeNow(), level: 'WARN', text: 'Canvas is empty. No active devices found to automate.' });
      return { success: false, timestamp: timeNow(), logs, devicesAffected: [] };
    }

    if (scriptId === 'baseline-security-audit' || customCode.includes('audit_baseline')) {
      logs.push({ time: timeNow(), level: 'INFO', text: `Running Security Audit against ${devices.length} network nodes...` });
      devices.forEach((dev) => {
        const hasSsh = Boolean(dev.config.sshVersion || dev.config.transportInput?.includes('ssh'));
        const hasBanner = Boolean(dev.config.bannerMotd);
        const hasDomain = Boolean(dev.config.domainName);
        const hasNtp = Boolean(dev.config.ntpServer);
        const passedCount = [hasSsh, hasBanner, hasDomain, hasNtp].filter(Boolean).length;

        if (passedCount >= 2) {
          logs.push({ time: timeNow(), level: 'SUCCESS', text: `[PASS] ${dev.name} (Compliance Score: ${passedCount}/4) -> SSH: ${hasSsh}, Banner: ${hasBanner}, Domain: ${hasDomain}` });
        } else {
          logs.push({ time: timeNow(), level: 'WARN', text: `[AUDIT WARN] ${dev.name} lacks baseline security hardening (Score: ${passedCount}/4). Recommendation: configure 'transport input ssh' & 'banner motd'.` });
        }
      });
      return { success: true, timestamp: timeNow(), logs, devicesAffected: devices.map((d) => d.name) };
    }

    if (scriptId === 'ospf-auto-provisioning' || customCode.includes('provision_ospf')) {
      if (routers.length === 0) {
        logs.push({ time: timeNow(), level: 'WARN', text: 'No router devices found on canvas. Place a router to run OSPF provisioning.' });
        return { success: false, timestamp: timeNow(), logs, devicesAffected: [] };
      }

      routers.forEach((r, idx) => {
        let session = createCliSession();
        let currentConfig: DeviceConfig = JSON.parse(JSON.stringify(r.config));
        const dummyDev: Device = { ...r, config: currentConfig };

        const runCmd = (cmdStr: string) => {
          const res = executeCliCommand(cmdStr, dummyDev, devices, session, (cfg) => {
            currentConfig = JSON.parse(JSON.stringify(cfg));
            dummyDev.config = currentConfig;
          });
          session = res.newSession;
        };

        runCmd('enable');
        runCmd('configure terminal');
        runCmd('router ospf 1');
        runCmd(`router-id 1.1.1.${idx + 1}`);
        runCmd('network 10.0.0.0 0.255.255.255 area 0');
        runCmd('network 192.168.0.0 0.0.255.255 area 0');
        runCmd('end');

        onUpdateDeviceConfig(r.id, currentConfig);
        affectedDevices.push(r.name);
        logs.push({ time: timeNow(), level: 'SUCCESS', text: `[NETMIKO] Successfully pushed OSPF Area 0 config to ${r.name} (Router-ID: 1.1.1.${idx + 1}).` });
      });

      return { success: true, timestamp: timeNow(), logs, devicesAffected: affectedDevices };
    }

    if (scriptId === 'vlan-mass-provisioning' || customCode.includes('configure_vlans')) {
      if (switches.length === 0) {
        logs.push({ time: timeNow(), level: 'WARN', text: 'No switches found on canvas. Place switches to run VLAN provisioning.' });
        return { success: false, timestamp: timeNow(), logs, devicesAffected: [] };
      }

      switches.forEach((sw) => {
        let session = createCliSession();
        let currentConfig: DeviceConfig = JSON.parse(JSON.stringify(sw.config));
        const dummyDev: Device = { ...sw, config: currentConfig };

        const runCmd = (cmdStr: string) => {
          const res = executeCliCommand(cmdStr, dummyDev, devices, session, (cfg) => {
            currentConfig = JSON.parse(JSON.stringify(cfg));
            dummyDev.config = currentConfig;
          });
          session = res.newSession;
        };

        runCmd('enable');
        runCmd('configure terminal');
        runCmd('vlan 10');
        runCmd('name Sales');
        runCmd('vlan 20');
        runCmd('name Engineering');
        runCmd('vlan 30');
        runCmd('name Management');
        runCmd('end');

        onUpdateDeviceConfig(sw.id, currentConfig);
        affectedDevices.push(sw.name);
        logs.push({ time: timeNow(), level: 'SUCCESS', text: `[NETMIKO] Configured VLANs 10, 20, 30 on switch: ${sw.name}` });
      });

      return { success: true, timestamp: timeNow(), logs, devicesAffected: affectedDevices };
    }

    // Default RESTCONF Telemetry Harvester
    const inventory = devices.map((dev) => ({
      device: dev.name,
      type: dev.type,
      hostname: dev.config.hostname || dev.name,
      os: dev.config.networkOs || 'cisco-ios',
      interfaces: Object.values(dev.config.interfaces).map((i) => ({
        name: i.name,
        ip: i.ip,
        mask: i.mask,
        status: i.status,
        speed: i.speed,
      })),
    }));

    const reportJson = JSON.stringify(inventory, null, 2);
    logs.push({ time: timeNow(), level: 'SUCCESS', text: `[RESTCONF 200 OK] Successfully harvested JSON telemetry model for ${devices.length} devices.` });

    return {
      success: true,
      timestamp: timeNow(),
      logs,
      devicesAffected: devices.map((d) => d.name),
      reportJson,
    };
  } catch (err: any) {
    logs.push({ time: timeNow(), level: 'ERROR', text: `[Traceback Error]: ${err.message || String(err)}` });
    return { success: false, timestamp: timeNow(), logs, devicesAffected: [] };
  }
}
