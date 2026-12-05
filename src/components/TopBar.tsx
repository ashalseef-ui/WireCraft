import React, { useRef, useState, useEffect } from 'react';
import {
  BookOpen,
  LayoutTemplate,
  Binary,
  Layers,
  Sparkles,
  Undo2,
  Redo2,
  Grid,
  ShieldAlert,
  ChevronDown,
  Scale,
  Wand2,
  Bot,
  Flame,
  Terminal,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
  FolderOpen,
  Save,
  Plus,
  Cpu,
  PanelLeftClose,
  PanelLeft,
  Download,
  Camera,
  Rocket,
  Globe,
  Server,
  Shield,
  Activity,
  Code2,
  Network,
  Share2,
  Compass,
  LayoutGrid,
} from 'lucide-react';
import { Tooltip } from './Tooltip';
import { WireCraftLogo } from './WireCraftLogo';
import { BlastRadiusImpact } from '../engine/cliEngine';
import { ArchitecturePattern } from '../utils/topologyAutoArchitect';
import { LAB_SCENARIOS } from '../data/labs';

interface TopBarProps {
  canUndo: boolean;
  canRedo: boolean;
  isSidebarOpen?: boolean;
  onToggleSidebar?: () => void;
  onOpenSpeedrun?: () => void;
  onOpenGremlin?: () => void;
  isMuted?: boolean;
  onToggleMute?: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onOpenLabs: () => void;
  onOpenNoc: () => void;
  onOpenSocratic: () => void;
  onOpenPresets: () => void;
  onOpenSubnetCalc: () => void;
  onOpenPacketInspector: () => void;
  onOpenAiStudio: () => void;
  onOpenTextToTopology?: () => void;
  onOpenWhiteboardScan?: () => void;
  onTileWindows: () => void;
  onCascadeWindows: () => void;
  onExportLab: () => void;
  onExportSvg?: () => void;
  onImportLab: (event: React.ChangeEvent<HTMLInputElement>) => void;
  simulationStepCount: number;
  activeIncidentTitle?: string | null;
  activeLabTitle?: string | null;
  activeLabScore?: number;
  onToggleLabHud?: () => void;
  onOpenLegal?: () => void;
  onOpenMascot?: () => void;
  onOpenChaos?: () => void;
  onOpenCommands?: () => void;
  onOpenLivingNetwork?: () => void;
  isLivingNetworkActive?: boolean;
  activeBlastRadius?: BlastRadiusImpact | null;
  onTriggerBlastRadiusDemo?: () => void;
  hasUnsavedChanges?: boolean;
  promptOnUnsaved?: boolean;
  onTogglePromptOnUnsaved?: (enabled: boolean) => void;
  onOpenElonAutopilot?: () => void;
  onOpenInterplanetary?: () => void;
  onOpenEvpnFabric?: () => void;
  onOpenNextGenSuite?: () => void;
  onOpenNetDevOps?: () => void;
  onExportPcap?: () => void;
  onOpenBgpFabric?: () => void;
  onApplyArchitectureLayout?: (pattern: ArchitecturePattern) => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  canUndo,
  canRedo,
  isSidebarOpen = true,
  onToggleSidebar,
  onOpenSpeedrun,
  onOpenGremlin,
  isMuted = false,
  onToggleMute,
  onUndo,
  onRedo,
  onOpenLabs,
  onOpenNoc,
  onOpenSocratic,
  onOpenPresets,
  onOpenSubnetCalc,
  onOpenPacketInspector,
  onOpenAiStudio,
  onOpenTextToTopology,
  onOpenWhiteboardScan,
  onTileWindows,
  onCascadeWindows,
  onExportLab,
  onExportSvg,
  onImportLab,
  simulationStepCount,
  activeIncidentTitle,
  activeLabTitle,
  activeLabScore = 0,
  onToggleLabHud,
  onOpenLegal,
  onOpenMascot,
  onOpenChaos,
  onOpenCommands,
  onOpenLivingNetwork,
  isLivingNetworkActive = false,
  activeBlastRadius = null,
  onTriggerBlastRadiusDemo,
  hasUnsavedChanges = false,
  promptOnUnsaved = true,
  onTogglePromptOnUnsaved,
  onOpenElonAutopilot,
  onOpenInterplanetary,
  onOpenEvpnFabric,
  onOpenNextGenSuite,
  onOpenNetDevOps,
  onExportPcap,
  onOpenBgpFabric,
  onApplyArchitectureLayout,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeDropdown, setActiveDropdown] = useState<
    'file' | 'tools' | 'engines' | 'practice' | 'ai' | null
  >(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.dropdown-container')) {
        setActiveDropdown(null);
      }
    };
    if (activeDropdown) {
      window.addEventListener('click', handleOutsideClick);
    }
    return () => window.removeEventListener('click', handleOutsideClick);
  }, [activeDropdown]);

  return (
    <header className="h-10 bg-slate-950/95 backdrop-blur-xl border-b border-white/10 px-3 flex items-center justify-between select-none z-40 shrink-0 gap-4">
      <input
        type="file"
        ref={fileInputRef}
        accept=".json"
        onChange={(e) => {
          onImportLab(e);
          if (fileInputRef.current) fileInputRef.current.value = '';
          setActiveDropdown(null);
        }}
        className="hidden"
      />

      {/* ZONE 1: BRAND WORDMARK & PALETTE TOGGLE */}
      <div className="flex items-center gap-2 shrink-0">
        {onToggleSidebar && (
          <Tooltip content={isSidebarOpen ? 'Collapse Palette' : 'Expand Palette'}>
            <button
              onClick={onToggleSidebar}
              className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
            >
              {isSidebarOpen ? (
                <PanelLeftClose className="w-4 h-4" />
              ) : (
                <PanelLeft className="w-4 h-4 text-sky-400" />
              )}
            </button>
          </Tooltip>
        )}

        <div className="flex items-center gap-2 pr-2 border-r border-slate-800">
          <WireCraftLogo size="sm" />
          <span className="text-xs font-bold text-white tracking-tight font-mono whitespace-nowrap">
            WireCraft
          </span>
          <span className="text-[10px] text-slate-500 font-mono">v2.5</span>
        </div>
      </div>

      {/* ZONE 2: CATEGORIZED DROPDOWN ACTION HUBS */}
      <nav className="flex items-center gap-1.5 shrink-0">
        {/* Hub 1: File & Workspace */}
        <div className="relative dropdown-container">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setActiveDropdown(activeDropdown === 'file' ? null : 'file');
            }}
            className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              activeDropdown === 'file'
                ? 'bg-slate-800 text-white'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <span>File</span>
            {hasUnsavedChanges && (
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            )}
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          {activeDropdown === 'file' && (
            <div className="absolute top-full left-0 mt-1.5 w-56 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
              <div className="px-3 py-1 border-b border-slate-800 flex items-center justify-between text-[10px] font-mono text-slate-400">
                <span>Workspace:</span>
                <span className={hasUnsavedChanges ? 'text-amber-400 font-bold' : 'text-emerald-400 font-bold'}>
                  {hasUnsavedChanges ? '● Unsaved' : '✓ Saved'}
                </span>
              </div>

              <button
                onClick={() => {
                  window.location.reload();
                  setActiveDropdown(null);
                }}
                className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-slate-400" />
                <span>New Blank Workspace</span>
              </button>

              <button
                onClick={() => {
                  fileInputRef.current?.click();
                  setActiveDropdown(null);
                }}
                className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5 text-slate-400" />
                <span>Open / Import JSON</span>
              </button>

              <button
                onClick={() => {
                  onExportLab();
                  setActiveDropdown(null);
                }}
                className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center justify-between cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Save className="w-3.5 h-3.5 text-sky-400" />
                  <span>Save / Export JSON</span>
                </div>
                <span className="text-[10px] font-mono text-slate-500">Ctrl+S</span>
              </button>

              {onExportSvg && (
                <button
                  onClick={() => {
                    onExportSvg();
                    setActiveDropdown(null);
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-sky-400" />
                  <span>Export Diagram (SVG)</span>
                </button>
              )}

              <div className="my-1 border-t border-slate-800" />

              <button
                onClick={() => {
                  onOpenPresets();
                  setActiveDropdown(null);
                }}
                className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
              >
                <LayoutTemplate className="w-3.5 h-3.5 text-sky-400" />
                <span>Sample Topologies & Presets</span>
              </button>

              {onTogglePromptOnUnsaved && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onTogglePromptOnUnsaved(!promptOnUnsaved);
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center justify-between cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <Shield className="w-3.5 h-3.5 text-amber-400" />
                    <span>Prompt Unsaved Data</span>
                  </div>
                  <span className={`text-[9px] font-mono px-1 rounded ${promptOnUnsaved ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'}`}>
                    {promptOnUnsaved ? 'ON' : 'OFF'}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Hub 2: Tools */}
        <div className="relative dropdown-container">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setActiveDropdown(activeDropdown === 'tools' ? null : 'tools');
            }}
            className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              activeDropdown === 'tools'
                ? 'bg-slate-800 text-white'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Binary className="w-3.5 h-3.5 text-sky-400" />
            <span>Tools</span>
            {simulationStepCount > 0 && (
              <span className="px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 text-[10px] font-mono font-bold">
                {simulationStepCount}
              </span>
            )}
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          {activeDropdown === 'tools' && (
            <div className="absolute top-full left-0 mt-1.5 w-60 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
              <button
                onClick={() => {
                  onOpenSubnetCalc();
                  setActiveDropdown(null);
                }}
                className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
              >
                <Binary className="w-4 h-4 text-sky-400 shrink-0" />
                <div>
                  <div className="font-semibold">Subnet Calculator</div>
                  <div className="text-[10px] text-slate-400">IPv4 VLSM, CIDR & Wildcard calculations</div>
                </div>
              </button>

              <button
                onClick={() => {
                  onOpenPacketInspector();
                  setActiveDropdown(null);
                }}
                className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
              >
                <Layers className="w-4 h-4 text-amber-400 shrink-0" />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">Packet Inspector</span>
                    {simulationStepCount > 0 && (
                      <span className="px-1.5 py-0.2 rounded bg-amber-500 text-black text-[9px] font-bold">
                        {simulationStepCount}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-400">Trace frame headers & payloads</div>
                </div>
              </button>

              {onOpenCommands && (
                <button
                  onClick={() => {
                    onOpenCommands();
                    setActiveDropdown(null);
                  }}
                  className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                >
                  <Terminal className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <div className="font-semibold">Multi-Vendor CLI Matrix</div>
                    <div className="text-[10px] text-slate-400">Cisco, Junos, Arista, VyOS, MikroTik</div>
                  </div>
                </button>
              )}

              {onOpenNetDevOps && (
                <button
                  onClick={() => {
                    onOpenNetDevOps();
                    setActiveDropdown(null);
                  }}
                  className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                >
                  <Code2 className="w-4 h-4 text-indigo-400 shrink-0" />
                  <div>
                    <div className="font-semibold">Python NetDevOps Sandbox</div>
                    <div className="text-[10px] text-slate-400">Automated Netmiko & RESTCONF engine</div>
                  </div>
                </button>
              )}

              {onExportPcap && (
                <button
                  onClick={() => {
                    onExportPcap();
                    setActiveDropdown(null);
                  }}
                  className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                >
                  <Download className="w-4 h-4 text-sky-400 shrink-0" />
                  <div>
                    <div className="font-semibold">Export Wireshark PCAP (.pcap)</div>
                    <div className="text-[10px] text-slate-400">Native Libpcap binary capture export</div>
                  </div>
                </button>
              )}

              {onApplyArchitectureLayout && (
                <>
                  <div className="my-1 border-t border-slate-800" />
                  <div className="px-3 py-1 text-[10px] font-mono text-slate-500 uppercase tracking-wider flex items-center gap-1">
                    <Compass className="w-3 h-3 text-emerald-400" />
                    <span>Auto-Architect Layouts</span>
                  </div>

                  <button
                    onClick={() => {
                      onApplyArchitectureLayout('spine-leaf');
                      setActiveDropdown(null);
                    }}
                    className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Network className="w-3.5 h-3.5 text-sky-400" />
                    <div>
                      <div className="font-medium">Clos Spine-Leaf Data Center</div>
                      <div className="text-[9px] text-slate-400">Dual-tier Clos fabric alignment</div>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      onApplyArchitectureLayout('three-tier');
                      setActiveDropdown(null);
                    }}
                    className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5 text-indigo-400" />
                    <div>
                      <div className="font-medium">Enterprise 3-Tier Campus</div>
                      <div className="text-[9px] text-slate-400">Core ➔ Distribution ➔ Access</div>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      onApplyArchitectureLayout('wan-ring');
                      setActiveDropdown(null);
                    }}
                    className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5 text-amber-400" />
                    <div>
                      <div className="font-medium">Symmetric WAN Ring Mesh</div>
                      <div className="text-[9px] text-slate-400">Geometric circular ring topology</div>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      onApplyArchitectureLayout('grid-snap');
                      setActiveDropdown(null);
                    }}
                    className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                  >
                    <LayoutGrid className="w-3.5 h-3.5 text-emerald-400" />
                    <div>
                      <div className="font-medium">Engineering Grid Snap</div>
                      <div className="text-[9px] text-slate-400">Orthogonal 200x170px auto-align</div>
                    </div>
                  </button>
                </>
              )}

              <div className="my-1 border-t border-slate-800" />

              <div className="px-3 py-1 text-[10px] font-mono text-slate-500 uppercase tracking-wider">
                Window Management
              </div>

              <button
                onClick={() => {
                  onTileWindows();
                  setActiveDropdown(null);
                }}
                className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
              >
                <Grid className="w-3.5 h-3.5 text-slate-400" />
                <span>Tile Inspector Windows</span>
              </button>

              <button
                onClick={() => {
                  onCascadeWindows();
                  setActiveDropdown(null);
                }}
                className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5 text-slate-400" />
                <span>Cascade Inspector Windows</span>
              </button>
            </div>
          )}
        </div>

        {/* Hub 3: Engines & Physics */}
        <div className="relative dropdown-container">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setActiveDropdown(activeDropdown === 'engines' ? null : 'engines');
            }}
            className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              activeDropdown === 'engines'
                ? 'bg-slate-800 text-white'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Rocket className="w-3.5 h-3.5 text-amber-400" />
            <span>Engines & Physics</span>
            {(isLivingNetworkActive || activeBlastRadius) && (
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
            )}
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          {activeDropdown === 'engines' && (
            <div className="absolute top-full left-0 mt-1.5 w-64 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
              {onOpenLivingNetwork && (
                <button
                  onClick={() => {
                    onOpenLivingNetwork();
                    setActiveDropdown(null);
                  }}
                  className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                >
                  <Flame className="w-4 h-4 text-cyan-400 shrink-0" />
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">Living Network Generator</span>
                      {isLivingNetworkActive && (
                        <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400">Autonomous traffic flows & heatmaps</div>
                  </div>
                </button>
              )}

              <button
                onClick={() => {
                  if (onTriggerBlastRadiusDemo) onTriggerBlastRadiusDemo();
                  setActiveDropdown(null);
                }}
                className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
              >
                <Zap className="w-4 h-4 text-sky-400 shrink-0" />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">CLI Blast Radius Halo</span>
                    {activeBlastRadius && (
                      <span className="w-2 h-2 rounded-full bg-rose-400 animate-ping" />
                    )}
                  </div>
                  <div className="text-[10px] text-slate-400">Predictive outage calculation radar</div>
                </div>
              </button>

              <div className="my-1 border-t border-slate-800" />

              {onOpenEvpnFabric && (
                <button
                  onClick={() => {
                    onOpenEvpnFabric();
                    setActiveDropdown(null);
                  }}
                  className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                >
                  <Server className="w-4 h-4 text-sky-400 shrink-0" />
                  <div>
                    <div className="font-semibold">EVPN-VXLAN & IPv6 Fabric</div>
                    <div className="text-[10px] text-slate-400">Data Center Spine-Leaf & Anycast GW</div>
                  </div>
                </button>
              )}

              {onOpenBgpFabric && (
                <button
                  onClick={() => {
                    onOpenBgpFabric();
                    setActiveDropdown(null);
                  }}
                  className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                >
                  <Globe className="w-4 h-4 text-sky-400 shrink-0" />
                  <div>
                    <div className="font-semibold">BGP Path Vector & AS Fabric</div>
                    <div className="text-[10px] text-slate-400">RFC 4271 multi-AS decision engine & RIB</div>
                  </div>
                </button>
              )}

              {onOpenElonAutopilot && (
                <button
                  onClick={() => {
                    onOpenElonAutopilot();
                    setActiveDropdown(null);
                  }}
                  className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                >
                  <Rocket className="w-4 h-4 text-amber-400 shrink-0" />
                  <div>
                    <div className="font-semibold">Space Physics & Starlink</div>
                    <div className="text-[10px] text-slate-400">Speed-of-light photon delay & Autopilot</div>
                  </div>
                </button>
              )}

              {onOpenInterplanetary && (
                <button
                  onClick={() => {
                    onOpenInterplanetary();
                    setActiveDropdown(null);
                  }}
                  className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                >
                  <Globe className="w-4 h-4 text-rose-400 shrink-0" />
                  <div>
                    <div className="font-semibold">Earth-Mars Interplanetary</div>
                    <div className="text-[10px] text-slate-400">DTN Store & Forward & Neuralink</div>
                  </div>
                </button>
              )}

              {onOpenNextGenSuite && (
                <button
                  onClick={() => {
                    onOpenNextGenSuite();
                    setActiveDropdown(null);
                  }}
                  className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-purple-400 shrink-0" />
                  <div>
                    <div className="font-semibold">Next-Gen Innovation Suite</div>
                    <div className="text-[10px] text-slate-400">SRv6, eBPF XDP, QKD, RoCEv2, Wi-Fi 7</div>
                  </div>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Hub 4: Practice & Arenas */}
        <div className="relative dropdown-container">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setActiveDropdown(activeDropdown === 'practice' ? null : 'practice');
            }}
            className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              activeDropdown === 'practice'
                ? 'bg-slate-800 text-white'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 text-yellow-400" />
            <span>Practice & Labs</span>
            {activeLabTitle && (
              <span className="px-1 py-0.2 rounded bg-indigo-600 text-white text-[9px] font-mono font-bold">
                {activeLabScore}%
              </span>
            )}
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          {activeDropdown === 'practice' && (
            <div className="absolute top-full left-0 mt-1.5 w-60 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
              <button
                onClick={() => {
                  if (onToggleLabHud) onToggleLabHud();
                  else onOpenLabs();
                  setActiveDropdown(null);
                }}
                className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-indigo-400 shrink-0" />
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">Learning Sim & Labs</span>
                    <span className="text-[10px] font-mono text-slate-400 tabular-nums whitespace-nowrap">
                      {LAB_SCENARIOS.length} Topics
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Step-by-step routing, VPN & rubric grading
                  </div>
                </div>
              </button>

              <button
                onClick={() => {
                  onOpenNoc();
                  setActiveDropdown(null);
                }}
                className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
              >
                <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                <div>
                  <div className="font-semibold">NOC Incident Triage</div>
                  <div className="text-[10px] text-slate-400">Real-world outage ticket scenarios</div>
                </div>
              </button>

              {onOpenChaos && (
                <button
                  onClick={() => {
                    onOpenChaos();
                    setActiveDropdown(null);
                  }}
                  className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                >
                  <Flame className="w-4 h-4 text-orange-400 shrink-0" />
                  <div>
                    <div className="font-semibold">Chaos Battle Challenge</div>
                    <div className="text-[10px] text-slate-400">Timed outage repair against Net-Gremlin</div>
                  </div>
                </button>
              )}

              {onOpenSpeedrun && (
                <button
                  onClick={() => {
                    onOpenSpeedrun();
                    setActiveDropdown(null);
                  }}
                  className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                >
                  <Trophy className="w-4 h-4 text-yellow-400 shrink-0" />
                  <div>
                    <div className="font-semibold">Speedrun Arena</div>
                    <div className="text-[10px] text-slate-400">Competitive topology configuration sprint</div>
                  </div>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Hub 5: AI Studio & Architect */}
        <div className="relative dropdown-container">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setActiveDropdown(activeDropdown === 'ai' ? null : 'ai');
            }}
            className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              activeDropdown === 'ai'
                ? 'bg-purple-950/60 border border-purple-500/50 text-purple-200'
                : 'text-purple-300 hover:text-white hover:bg-purple-950/20'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <span>AI Studio</span>
            <ChevronDown className="w-3 h-3 text-purple-400/60" />
          </button>

          {activeDropdown === 'ai' && (
            <div className="absolute top-full left-0 mt-1.5 w-60 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
              {onOpenTextToTopology && (
                <button
                  onClick={() => {
                    onOpenTextToTopology();
                    setActiveDropdown(null);
                  }}
                  className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                >
                  <Wand2 className="w-4 h-4 text-sky-400 shrink-0" />
                  <div>
                    <div className="font-semibold">AI Lab Architect</div>
                    <div className="text-[10px] text-slate-400">Text-to-Topology generator</div>
                  </div>
                </button>
              )}

              {onOpenWhiteboardScan && (
                <button
                  onClick={() => {
                    onOpenWhiteboardScan();
                    setActiveDropdown(null);
                  }}
                  className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                >
                  <Camera className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <div className="font-semibold">Whiteboard Scanner</div>
                    <div className="text-[10px] text-slate-400">OCR photo to active canvas</div>
                  </div>
                </button>
              )}

              <button
                onClick={() => {
                  onOpenAiStudio();
                  setActiveDropdown(null);
                }}
                className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
                <div>
                  <div className="font-semibold">Diagram Studio</div>
                  <div className="text-[10px] text-slate-400">Architectural high-res diagram generator</div>
                </div>
              </button>

              <button
                onClick={() => {
                  onOpenSocratic();
                  setActiveDropdown(null);
                }}
                className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
              >
                <Bot className="w-4 h-4 text-purple-400 shrink-0" />
                <div>
                  <div className="font-semibold">Socratic AI Mentor</div>
                  <div className="text-[10px] text-slate-400">Interactive troubleshooting guide</div>
                </div>
              </button>
            </div>
          )}
        </div>
      </nav>

      {/* ZONE 3: PRIMARY ACTION & WORKSPACE CONTROLS */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Export / Quick Save Button */}
        <button
          onClick={onExportLab}
          className="px-2.5 py-1 rounded-md bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
          title="Export topology & configuration state to JSON (Ctrl+S)"
        >
          <Save className="w-3.5 h-3.5 text-emerald-400" />
          <span className="hidden sm:inline">Export</span>
        </button>

        {/* Undo / Redo */}
        <div className="flex items-center gap-0.5 border-l border-slate-800 pl-1.5">
          <Tooltip content="Undo (Ctrl+Z)">
            <button
              onClick={onUndo}
              disabled={!canUndo}
              className={`p-1 rounded text-slate-400 transition-colors ${
                canUndo ? 'hover:text-white hover:bg-white/5 cursor-pointer' : 'opacity-30 cursor-not-allowed'
              }`}
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
          </Tooltip>

          <Tooltip content="Redo (Ctrl+Y)">
            <button
              onClick={onRedo}
              disabled={!canRedo}
              className={`p-1 rounded text-slate-400 transition-colors ${
                canRedo ? 'hover:text-white hover:bg-white/5 cursor-pointer' : 'opacity-30 cursor-not-allowed'
              }`}
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </Tooltip>
        </div>

        {/* Audio Synthesizer */}
        {onToggleMute && (
          <Tooltip content={isMuted ? 'Unmute Audio Effects' : 'Mute Audio Effects'}>
            <button
              onClick={onToggleMute}
              className={`p-1.5 rounded text-xs transition-colors cursor-pointer ${
                isMuted
                  ? 'text-slate-500 hover:text-slate-300 hover:bg-white/5'
                  : 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20'
              }`}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
          </Tooltip>
        )}

        {/* Packet Pete Mascot */}
        {onOpenMascot && (
          <Tooltip content="Meet Packet Pete">
            <button
              onClick={onOpenMascot}
              className="p-1.5 rounded text-sky-400 hover:bg-sky-500/10 transition-colors cursor-pointer"
            >
              <Bot className="w-3.5 h-3.5" />
            </button>
          </Tooltip>
        )}

        {/* Legal Info */}
        {onOpenLegal && (
          <Tooltip content="Legal & Disclaimer">
            <button
              onClick={onOpenLegal}
              className="p-1.5 text-slate-500 hover:text-slate-300 hover:bg-white/5 rounded cursor-pointer transition-colors"
            >
              <Scale className="w-3.5 h-3.5" />
            </button>
          </Tooltip>
        )}
      </div>
    </header>
  );
};
