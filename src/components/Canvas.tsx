import React, { useRef, useState, useEffect, useMemo } from 'react';
import {
  Device,
  Link,
  CableType,
  StpTopologyState,
  SimulationStep,
} from '../types/network';
import { LivingNetworkState } from '../engine/livingNetworkEngine';
import { DEVICE_SPECS, validateCabling } from '../engine/deviceSpecs';
import { areSameSubnet } from '../utils/ipUtils';
import {
  Network,
  Activity,
  Zap,
  ZapOff,
  Trash2,
  BoxSelect,
  Hand,
  CheckSquare,
  Copy,
  Maximize2,
  Rows3,
  Columns3,
  AlignHorizontalDistributeCenter,
  Grid,
  FlipHorizontal2,
  X,
  Check,
} from 'lucide-react';

import { DeviceFrontPanel } from './DeviceFrontPanel';
import { CanvasLinksOverlay } from './canvas/CanvasLinksOverlay';
import { BlastRadiusOverlay } from './canvas/BlastRadiusOverlay';
import { BlastRadiusHud } from './canvas/BlastRadiusHud';
import { BlastRadiusImpact } from '../engine/cliEngine';
import {
  AlignMode,
  CanvasToolMode,
  MarqueeRect,
  computeFitTransform,
  findItemsInMarquee,
  normalizeMarqueeRect,
} from '../utils/canvasSelection';

interface CanvasProps {
  devices: Device[];
  links: Link[];
  selectedDeviceIds: string[];
  selectedLinkIds: string[];
  canvasToolMode: CanvasToolMode;
  activeCableType: CableType | null;
  cableSource: { deviceId: string; port: string } | null;
  stpState: StpTopologyState;
  currentSimStep: SimulationStep | null;
  livingNetworkState?: LivingNetworkState;
  onChangeCanvasToolMode: (mode: CanvasToolMode) => void;
  onSelectDevice: (id: string | null, additive?: boolean) => void;
  onSelectLink: (id: string | null, additive?: boolean) => void;
  onSetSelection: (deviceIds: string[], linkIds: string[]) => void;
  onSelectAll: () => void;
  onInvertSelection: () => void;
  onSelectSimilarType: () => void;
  onMoveDevices: (updates: { id: string; x: number; y: number }[]) => void;
  onCommitMoveDevices: () => void;
  onDuplicateSelected: () => void;
  onAlignSelected: (mode: AlignMode) => void;
  onOpenDevice: (id: string) => void;
  onStartCabling: (deviceId: string, port: string) => void;
  onCompleteCabling: (targetDeviceId: string, targetPort: string) => void;
  onCancelCabling: () => void;
  onDeleteSelected: () => void;
  onToggleLinkState?: (linkId: string) => void;
  activeBlastRadius?: BlastRadiusImpact | null;
  onDismissBlastRadius?: () => void;
  highlightedDeviceName?: string | null;
}

export const Canvas: React.FC<CanvasProps> = ({
  devices,
  links,
  selectedDeviceIds,
  selectedLinkIds,
  canvasToolMode,
  activeCableType,
  cableSource,
  stpState,
  currentSimStep,
  livingNetworkState,
  onChangeCanvasToolMode,
  onSelectDevice,
  onSelectLink,
  onSetSelection,
  onSelectAll,
  onInvertSelection,
  onSelectSimilarType,
  onMoveDevices,
  onCommitMoveDevices,
  onDuplicateSelected,
  onAlignSelected,
  onOpenDevice,
  onStartCabling,
  onCompleteCabling,
  onCancelCabling,
  onDeleteSelected,
  onToggleLinkState,
  activeBlastRadius,
  onDismissBlastRadius,
  highlightedDeviceName,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [spaceHeld, setSpaceHeld] = useState(false);
  const [showHealthLegend, setShowHealthLegend] = useState(false);
  const [marqueeRect, setMarqueeRect] = useState<MarqueeRect | null>(null);

  // Mouse world coordinates for cabling rubber-band
  const [mouseWorldPos, setMouseWorldPos] = useState({ x: 0, y: 0 });

  // Port selector popover state
  const [portPickerDevice, setPortPickerDevice] = useState<Device | null>(null);
  const [portPickerPos, setPortPickerPos] = useState({ x: 0, y: 0 });

  // Mutable drag/marquee/pan refs to keep window listeners glitch-free during fast drags
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const panRef = useRef(pan);
  panRef.current = pan;

  const panInteractionRef = useRef<{
    active: boolean;
    startClientX: number;
    startClientY: number;
    startPanX: number;
    startPanY: number;
  }>({ active: false, startClientX: 0, startClientY: 0, startPanX: 0, startPanY: 0 });

  const dragDevicesRef = useRef<{
    anchorId: string;
    originWorld: { x: number; y: number };
    startPositions: Record<string, { x: number; y: number }>;
    hasMoved: boolean;
    collapseToId: string | null;
  } | null>(null);

  const marqueeInteractionRef = useRef<{
    startWorld: { x: number; y: number };
    additive: boolean;
    baseDeviceIds: string[];
    baseLinkIds: string[];
    didDrag: boolean;
  } | null>(null);

  const latestRef = useRef({
    devices,
    links,
    onSetSelection,
    onMoveDevices,
    onCommitMoveDevices,
  });
  latestRef.current = {
    devices,
    links,
    onSetSelection,
    onMoveDevices,
    onCommitMoveDevices,
  };

  // Fit selection or all devices to viewport
  const handleFitView = () => {
    const container = containerRef.current;
    if (!container) return;
    const targetDevs =
      selectedDeviceIds.length > 0
        ? devices.filter((d) => selectedDeviceIds.includes(d.id))
        : devices;
    if (targetDevs.length === 0) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      return;
    }
    const fitted = computeFitTransform(targetDevs, container.clientWidth, container.clientHeight);
    if (fitted) {
      setZoom(fitted.zoom);
      setPan(fitted.pan);
    }
  };

  const handleFitViewRef = useRef(handleFitView);
  handleFitViewRef.current = handleFitView;

  // Keyboard listeners for canvas tool switching (V/H), Space-to-Pan, Fit (Shift+1), Escape
  useEffect(() => {
    const isTypingTarget = (el: EventTarget | null) => {
      const target = el as HTMLElement | null;
      return Boolean(
        target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable)
      );
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;

      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        setSpaceHeld(true);
        return;
      }

      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        if (e.key.toLowerCase() === 'v') {
          onChangeCanvasToolMode('select');
          return;
        }
        if (e.key.toLowerCase() === 'h') {
          onChangeCanvasToolMode('pan');
          return;
        }
      }

      if (e.shiftKey && !e.ctrlKey && !e.metaKey && e.key === '!') {
        e.preventDefault();
        handleFitViewRef.current();
        return;
      }

      if (e.key === 'Escape') {
        onCancelCabling();
        setPortPickerDevice(null);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setSpaceHeld(false);
      }
    };

    const handleBlur = () => setSpaceHeld(false);

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [onCancelCabling, onChangeCanvasToolMode]);

  // Native wheel listener with passive: false to reliably capture mouse scroll wheel for zooming
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const onWheelNative = (e: WheelEvent) => {
      e.preventDefault();

      if (e.shiftKey) {
        setPan((p) => ({ x: p.x - e.deltaY, y: p.y }));
        return;
      }

      const rect = container.getBoundingClientRect();
      const cursorX = e.clientX - rect.left;
      const cursorY = e.clientY - rect.top;

      const currentZoom = zoomRef.current;
      const currentPan = panRef.current;

      const zoomFactor = e.deltaY < 0 ? 1.15 : 0.87;
      const nextZoom = Math.min(3.0, Math.max(0.2, +(currentZoom * zoomFactor).toFixed(3)));

      if (nextZoom === currentZoom) return;

      const worldX = (cursorX - currentPan.x) / currentZoom;
      const worldY = (cursorY - currentPan.y) / currentZoom;

      setZoom(nextZoom);
      setPan({
        x: cursorX - worldX * nextZoom,
        y: cursorY - worldY * nextZoom,
      });
    };

    container.addEventListener('wheel', onWheelNative, { passive: false });
    return () => container.removeEventListener('wheel', onWheelNative);
  }, []);

  // Convert client mouse pos to canvas world coordinates using refs
  const clientToWorld = (clientX: number, clientY: number) => {
    if (!containerRef.current) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    const x = (clientX - rect.left - panRef.current.x) / zoomRef.current;
    const y = (clientY - rect.top - panRef.current.y) / zoomRef.current;
    return { x, y };
  };

  // Global window pointer move/up handler so pan, marquee, and group drag never get stuck
  useEffect(() => {
    const handleWindowMouseMove = (e: MouseEvent) => {
      const worldPos = clientToWorld(e.clientX, e.clientY);
      setMouseWorldPos(worldPos);

      if (panInteractionRef.current.active) {
        setPan({
          x: panInteractionRef.current.startPanX + (e.clientX - panInteractionRef.current.startClientX),
          y: panInteractionRef.current.startPanY + (e.clientY - panInteractionRef.current.startClientY),
        });
        return;
      }

      if (marqueeInteractionRef.current) {
        const m = marqueeInteractionRef.current;
        const norm = normalizeMarqueeRect(m.startWorld, worldPos);
        const spanW = norm.x2 - norm.x1;
        const spanH = norm.y2 - norm.y1;

        if (spanW > 4 || spanH > 4) {
          m.didDrag = true;
          setMarqueeRect(norm);
          const { deviceIds, linkIds } = findItemsInMarquee(
            latestRef.current.devices,
            latestRef.current.links,
            norm
          );
          if (m.additive) {
            const mergedDevs = Array.from(new Set([...m.baseDeviceIds, ...deviceIds]));
            const mergedLinks = Array.from(new Set([...m.baseLinkIds, ...linkIds]));
            latestRef.current.onSetSelection(mergedDevs, mergedLinks);
          } else {
            latestRef.current.onSetSelection(deviceIds, linkIds);
          }
        }
        return;
      }

      if (dragDevicesRef.current) {
        const drag = dragDevicesRef.current;
        const anchorStart = drag.startPositions[drag.anchorId];
        if (!anchorStart) return;

        const rawDeltaX = worldPos.x - drag.originWorld.x;
        const rawDeltaY = worldPos.y - drag.originWorld.y;
        const snappedAnchorX = Math.round((anchorStart.x + rawDeltaX) / 10) * 10;
        const snappedAnchorY = Math.round((anchorStart.y + rawDeltaY) / 10) * 10;
        const dx = snappedAnchorX - anchorStart.x;
        const dy = snappedAnchorY - anchorStart.y;

        if (dx !== 0 || dy !== 0) {
          drag.hasMoved = true;
          const updates = Object.entries(drag.startPositions).map(([id, pos]) => ({
            id,
            x: pos.x + dx,
            y: pos.y + dy,
          }));
          latestRef.current.onMoveDevices(updates);
        }
      }
    };

    const handleWindowMouseUp = () => {
      if (panInteractionRef.current.active) {
        panInteractionRef.current.active = false;
        setIsPanning(false);
      }

      if (marqueeInteractionRef.current) {
        const m = marqueeInteractionRef.current;
        if (!m.didDrag && !m.additive) {
          latestRef.current.onSetSelection([], []);
        }
        marqueeInteractionRef.current = null;
        setMarqueeRect(null);
      }

      if (dragDevicesRef.current) {
        const drag = dragDevicesRef.current;
        dragDevicesRef.current = null;
        if (drag.hasMoved) {
          latestRef.current.onCommitMoveDevices();
        } else if (drag.collapseToId) {
          latestRef.current.onSetSelection([drag.collapseToId], []);
        }
      }
    };

    window.addEventListener('mousemove', handleWindowMouseMove);
    window.addEventListener('mouseup', handleWindowMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleWindowMouseMove);
      window.removeEventListener('mouseup', handleWindowMouseUp);
    };
  }, []);

  const handleMouseDown = (e: React.MouseEvent) => {
    const targetEl = e.target as HTMLElement;
    if (targetEl.closest('[data-canvas-hud], [data-canvas-device], [data-canvas-link]')) {
      return;
    }

    setPortPickerDevice(null);

    if (e.button === 1 || (e.button === 0 && (e.altKey || spaceHeld || (canvasToolMode === 'pan' && !activeCableType)))) {
      e.preventDefault();
      panInteractionRef.current = {
        active: true,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPanX: pan.x,
        startPanY: pan.y,
      };
      setIsPanning(true);
      return;
    }

    if (e.button === 0 && !activeCableType) {
      const startWorld = clientToWorld(e.clientX, e.clientY);
      const additive = e.shiftKey || e.ctrlKey || e.metaKey;
      marqueeInteractionRef.current = {
        startWorld,
        additive,
        baseDeviceIds: additive ? [...selectedDeviceIds] : [],
        baseLinkIds: additive ? [...selectedLinkIds] : [],
        didDrag: false,
      };
    }
  };

  // Start dragging, multi-selecting, or cabling on a device card
  const handleDeviceMouseDown = (e: React.MouseEvent, dev: Device) => {
    e.stopPropagation();

    if (activeCableType) {
      if (!cableSource || cableSource.deviceId !== dev.id) {
        setPortPickerDevice(dev);
        setPortPickerPos({ x: dev.x + 85, y: dev.y });
      }
      return;
    }

    if (e.button !== 0) return;

    const additive = e.shiftKey || e.ctrlKey || e.metaKey;
    if (additive) {
      onSelectDevice(dev.id, true);
      return;
    }

    const worldPos = clientToWorld(e.clientX, e.clientY);
    const alreadySelected = selectedDeviceIds.includes(dev.id);
    const activeGroupIds = alreadySelected ? selectedDeviceIds : [dev.id];

    if (!alreadySelected) {
      onSetSelection([dev.id], []);
    }

    const startPositions: Record<string, { x: number; y: number }> = {};
    for (const d of devices) {
      if (activeGroupIds.includes(d.id)) {
        startPositions[d.id] = { x: d.x, y: d.y };
      }
    }

    dragDevicesRef.current = {
      anchorId: dev.id,
      originWorld: worldPos,
      startPositions,
      hasMoved: false,
      collapseToId: alreadySelected && selectedDeviceIds.length > 1 ? dev.id : null,
    };
  };

  // Port selector click handler
  const handleSelectPort = (portName: string) => {
    if (!portPickerDevice) return;

    if (!cableSource) {
      // Source selected
      onStartCabling(portPickerDevice.id, portName);
      setPortPickerDevice(null);
    } else {
      // Destination selected
      onCompleteCabling(portPickerDevice.id, portName);
      setPortPickerDevice(null);
    }
  };

  // Get available ports on device that are not already wired
  const getDevicePortsWithUsage = (dev: Device) => {
    const spec = DEVICE_SPECS[dev.type];
    const ports = spec.defaultPorts.map((p) => {
      const isUsed = links.some(
        (l) =>
          (l.fromDevice === dev.id && l.fromPort === p.name) ||
          (l.toDevice === dev.id && l.toPort === p.name)
      );
      return {
        name: p.name,
        speed: p.speed,
        isUsed,
      };
    });
    return ports;
  };

  // Memoized selected link info for HUD (only shown when exactly 1 link is focused)
  const selectedLink =
    selectedLinkIds.length === 1 && selectedDeviceIds.length === 0
      ? links.find((l) => l.id === selectedLinkIds[0])
      : undefined;
  const selectedLinkInfo = useMemo(() => {
    if (!selectedLink) return null;
    const devA = devices.find((d) => d.id === selectedLink.fromDevice);
    const devB = devices.find((d) => d.id === selectedLink.toDevice);
    if (!devA || !devB) return null;
    const ifaceA = devA.config.interfaces[selectedLink.fromPort];
    const ifaceB = devB.config.interfaces[selectedLink.toPort];
    const isDownA = !ifaceA || ifaceA.status === 'down';
    const isDownB = !ifaceB || ifaceB.status === 'down';
    const isLinkDown = isDownA || isDownB;

    const stpA = stpState.ports[`${devA.id}:${selectedLink.fromPort}`];
    const stpB = stpState.ports[`${devB.id}:${selectedLink.toPort}`];
    const isStpBlocked = stpA?.state === 'BLK' || stpB?.state === 'BLK';
    const cableVal = validateCabling(devA, selectedLink.fromPort, devB, selectedLink.toPort, selectedLink.cable);
    const isMismatch = !cableVal.valid;
    const isIpMismatch =
      Boolean(ifaceA?.ip && ifaceA?.mask && ifaceB?.ip && ifaceB?.mask) &&
      !areSameSubnet(ifaceA!.ip!, ifaceB!.ip!, ifaceA!.mask || '255.255.255.0');

    return {
      link: selectedLink,
      devA,
      devB,
      ifaceA,
      ifaceB,
      isDownA,
      isDownB,
      isLinkDown,
      isStpBlocked,
      isMismatch,
      isIpMismatch,
      cableValMessage: cableVal.message,
      midX: (devA.x + devB.x + 80) / 2,
      midY: (devA.y + devB.y + 80) / 2,
    };
  }, [selectedLink, devices, stpState]);

  // Memoized link health counter
  const linkHealthCounts = useMemo(() => {
    let up = 0;
    let warn = 0;
    let down = 0;

    for (const link of links) {
      const devA = devices.find((d) => d.id === link.fromDevice);
      const devB = devices.find((d) => d.id === link.toDevice);
      if (!devA || !devB) continue;

      const ifaceA = devA.config.interfaces[link.fromPort];
      const ifaceB = devB.config.interfaces[link.toPort];
      const isDownA = !ifaceA || ifaceA.status === 'down';
      const isDownB = !ifaceB || ifaceB.status === 'down';
      const isLinkDown = isDownA || isDownB;

      if (isLinkDown) {
        down++;
        continue;
      }

      const stpA = stpState.ports[`${devA.id}:${link.fromPort}`];
      const stpB = stpState.ports[`${devB.id}:${link.toPort}`];
      const isStpBlocked = stpA?.state === 'BLK' || stpB?.state === 'BLK';
      const cableVal = validateCabling(devA, link.fromPort, devB, link.toPort, link.cable);
      const isMismatch = !cableVal.valid;
      const isIpMismatch =
        Boolean(ifaceA?.ip && ifaceA?.mask && ifaceB?.ip && ifaceB?.mask) &&
        !areSameSubnet(ifaceA!.ip!, ifaceB!.ip!, ifaceA!.mask || '255.255.255.0');

      if (isStpBlocked || isMismatch || isIpMismatch) {
        warn++;
      } else {
        up++;
      }
    }

    return { up, warn, down };
  }, [links, devices, stpState]);

  // Calculate rubber band line if cabling source is set
  let rubberBand: { x1: number; y1: number; x2: number; y2: number } | null = null;
  if (cableSource) {
    const srcDev = devices.find((d) => d.id === cableSource.deviceId);
    if (srcDev) {
      const cAx = srcDev.x + 40;
      const cAy = srcDev.y + 40;
      rubberBand = {
        x1: cAx,
        y1: cAy,
        x2: mouseWorldPos.x,
        y2: mouseWorldPos.y,
      };
    }
  }

  return (
    <div
      ref={containerRef}
      className={`relative flex-1 w-full h-full overflow-hidden bg-slate-950 ${
        isPanning
          ? 'cursor-grabbing'
          : activeCableType
          ? 'cursor-crosshair'
          : canvasToolMode === 'pan' || spaceHeld
          ? 'cursor-grab'
          : 'cursor-default'
      }`}
      onMouseDown={handleMouseDown}
    >
      {/* Background Dots Grid */}
      <div
        className="absolute inset-0 pointer-events-none opacity-25"
        style={{
          backgroundImage: `radial-gradient(#38bdf8 1px, transparent 1px)`,
          backgroundSize: `${20 * zoom}px ${20 * zoom}px`,
          backgroundPosition: `${pan.x}px ${pan.y}px`,
        }}
      />

      {/* SVG Canvas for Links, Port LEDs, Badges, Marquee Box, and Packet Animations */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: '0 0',
        }}
      >
        <defs>
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Cable Lines & Rubber-band Cabling Layer */}
        <CanvasLinksOverlay
          devices={devices}
          links={links}
          selectedLinkIds={selectedLinkIds}
          stpState={stpState}
          currentSimStep={currentSimStep}
          rubberBand={rubberBand}
          livingNetworkState={livingNetworkState}
          onSelectLink={onSelectLink}
          onSelectDevice={onSelectDevice}
        />

        {/* Real-Time Blast Radius Holographic Radar Halo Layer */}
        {activeBlastRadius && (
          <BlastRadiusOverlay
            impact={activeBlastRadius}
            devices={devices}
            links={links}
          />
        )}

        {/* Drag Marquee Selection Rectangle */}
        {marqueeRect && (
          <rect
            x={marqueeRect.x1}
            y={marqueeRect.y1}
            width={Math.max(1, marqueeRect.x2 - marqueeRect.x1)}
            height={Math.max(1, marqueeRect.y2 - marqueeRect.y1)}
            fill="rgba(56, 189, 248, 0.12)"
            stroke="#38bdf8"
            strokeWidth={1.5 / zoom}
            strokeDasharray={`${5 / zoom},${3 / zoom}`}
            rx={3 / zoom}
            className="pointer-events-none"
          />
        )}
      </svg>

      {/* HTML Layer for Device Cards */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: '0 0',
        }}
      >
        {devices.map((dev) => {
          const isSelected = selectedDeviceIds.includes(dev.id);
          const isRootBridge = stpState.rootBridgeId === dev.id;
          const isDemoTarget =
            !!highlightedDeviceName &&
            (dev.name.toLowerCase() === highlightedDeviceName.toLowerCase() ||
              dev.config.hostname.toLowerCase() === highlightedDeviceName.toLowerCase());

          // Find primary IP if assigned
          const primaryIp =
            Object.values(dev.config.interfaces).find((i) => i.ip)?.ip ||
            (dev.config.isDhcpClient ? 'DHCP' : '');

          // Device overall connection health
          const devLinks = links.filter((l) => l.fromDevice === dev.id || l.toDevice === dev.id);
          const hasDownLink = devLinks.some((l) => {
            const isA = l.fromDevice === dev.id;
            const myPort = isA ? l.fromPort : l.toPort;
            const oppDevId = isA ? l.toDevice : l.fromDevice;
            const oppPort = isA ? l.toPort : l.fromPort;
            const oppDev = devices.find((d) => d.id === oppDevId);
            const myIface = dev.config.interfaces[myPort];
            const oppIface = oppDev?.config.interfaces[oppPort];
            return myIface?.status === 'down' || oppIface?.status === 'down';
          });
          const hasWarnLink =
            !hasDownLink &&
            devLinks.some((l) => {
              const isA = l.fromDevice === dev.id;
              const myPort = isA ? l.fromPort : l.toPort;
              const stp = stpState.ports[`${dev.id}:${myPort}`];
              return stp?.state === 'BLK' || l.isMismatch;
            });

          return (
            <div
              key={dev.id}
              data-canvas-device="true"
              className={`absolute pointer-events-auto select-none transition-shadow ${
                isSelected || isDemoTarget ? 'z-30' : 'z-10'
              }`}
              style={{
                left: `${dev.x}px`,
                top: `${dev.y}px`,
                width: '84px',
                height: '82px',
              }}
              onMouseDown={(e) => handleDeviceMouseDown(e, dev)}
              onDoubleClick={(e) => {
                e.stopPropagation();
                onOpenDevice(dev.id);
              }}
            >
              {isDemoTarget && (
                <div className="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap px-1.5 py-0.5 rounded bg-indigo-600 border border-indigo-400 text-[9px] font-mono font-bold text-white shadow-lg pointer-events-none">
                  Active Target
                </div>
              )}
              {/* Realistic Hardware Card */}
              <div
                className={`relative w-full h-full rounded-xl bg-slate-900/90 backdrop-blur-md border p-1.5 flex flex-col items-center justify-between cursor-move shadow-lg transition-all ${
                  isDemoTarget
                    ? 'border-indigo-400 ring-2 ring-indigo-400/50 shadow-indigo-500/25'
                    : isSelected
                    ? 'border-sky-400 ring-2 ring-sky-400/40 shadow-sky-500/20'
                    : 'border-slate-800 hover:border-slate-600 shadow-black/40'
                }`}
              >
                {isSelected && selectedDeviceIds.length > 1 && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-sky-500 border border-slate-950 flex items-center justify-center shadow"
                  >
                    <Check className="w-2.5 h-2.5 text-white stroke-[3]" />
                  </span>
                )}
                {/* Top Badge: Type & Root Bridge & Real-Time Link Health Indicator */}
                <div className="w-full flex items-center justify-between">
                  <span className="text-[9px] font-mono font-medium text-slate-400 uppercase tracking-tighter truncate max-w-[44px]">
                    {dev.type}
                  </span>
                  <div className="flex items-center gap-1">
                    {isRootBridge && (
                      <span
                        title="STP Root Bridge"
                        className="px-1 py-0.2 text-[8px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/40 rounded"
                      >
                        ROOT
                      </span>
                    )}
                    {devLinks.length > 0 && (
                      <span
                        title={
                          hasDownLink
                            ? 'Connection Alert: Link Down / Interface Shutdown'
                            : hasWarnLink
                            ? 'Warning: STP Blocked or Cable Mismatch'
                            : 'All Connected Links Operational (Up/Forwarding)'
                        }
                        className={`w-2 h-2 rounded-full border border-slate-950 ${
                          hasDownLink
                            ? 'bg-rose-500 shadow-sm shadow-rose-500/80 animate-pulse'
                            : hasWarnLink
                            ? 'bg-amber-400 shadow-sm shadow-amber-400/80'
                            : 'bg-emerald-400 shadow-sm shadow-emerald-400/80'
                        }`}
                      />
                    )}
                  </div>
                </div>

                {/* Realistic Device Front Panel Graphic */}
                <div className="relative my-0.5 w-full flex items-center justify-center">
                  <DeviceFrontPanel type={dev.type} mode="compact" device={dev} />
                </div>

                {/* Device Name / Hostname */}
                <span className="text-[10px] font-semibold text-slate-200 text-center truncate w-full px-0.5 leading-none">
                  {dev.config.hostname || dev.name}
                </span>

                {/* IP Subtitle Pill */}
                {primaryIp && (
                  <div className="text-[8px] font-mono text-sky-400/90 truncate w-full text-center leading-none mt-0.5">
                    {primaryIp}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Port Selection Popover (when Cabling) */}
      {portPickerDevice && (() => {
        const popoverWidth = 220;
        const popoverHeight = 280;
        const containerW = containerRef.current?.clientWidth || window.innerWidth;
        const containerH = containerRef.current?.clientHeight || window.innerHeight;
        const rawLeft = portPickerPos.x * zoom + pan.x;
        const rawTop = portPickerPos.y * zoom + pan.y;
        const clampedLeft = Math.max(16, Math.min(rawLeft, containerW - popoverWidth - 16));
        const clampedTop = Math.max(16, Math.min(rawTop, containerH - popoverHeight - 16));

        return (
          <div
            className="absolute z-50 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-3 min-w-[200px]"
            style={{
              left: `${clampedLeft}px`,
              top: `${clampedTop}px`,
            }}
            onClick={(e) => e.stopPropagation()}
          >
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
            <div>
              <div className="text-xs font-bold text-slate-200">
                {portPickerDevice.name}
              </div>
              <div className="text-[10px] text-slate-400">
                {cableSource ? 'Select Target Port' : 'Select Source Port'}
              </div>
            </div>
            <button
              onClick={() => setPortPickerDevice(null)}
              className="text-slate-400 hover:text-white p-1"
            >
              ✕
            </button>
          </div>

          <div className="max-h-60 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
            {getDevicePortsWithUsage(portPickerDevice).map((p) => (
              <button
                key={p.name}
                disabled={p.isUsed}
                onClick={() => handleSelectPort(p.name)}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-mono transition-colors ${
                  p.isUsed
                    ? 'opacity-40 cursor-not-allowed bg-slate-800/40 text-slate-500'
                    : 'bg-slate-800/80 hover:bg-sky-600 text-slate-200 hover:text-white cursor-pointer'
                }`}
              >
                <span>{p.name}</span>
                <span className="text-[10px] opacity-75">
                  {p.isUsed ? 'In-Use' : `${p.speed}M`}
                </span>
              </button>
            ))}
          </div>
        </div>
      );
    })()}

      {/* Active Cabling Mode Notification Banner */}
      {activeCableType && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-40 bg-slate-950/90 border border-sky-500/40 backdrop-blur-xl px-3 py-1.5 rounded-lg shadow-2xl flex items-center gap-2.5 animate-in fade-in slide-in-from-top-1">
          <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-ping" />
          <span className="text-xs font-medium text-slate-200">
            {cableSource
              ? `Connecting ${cableSource.port} to target device...`
              : `Select port on source device to attach ${activeCableType} cable`}
          </span>
          <button
            onClick={onCancelCabling}
            className="text-[11px] font-semibold text-rose-400 hover:text-rose-300 ml-1.5 cursor-pointer px-1.5 py-0.5 rounded hover:bg-rose-500/10 transition-colors"
          >
            Cancel (Esc)
          </button>
        </div>
      )}

      {/* Selected Link Real-Time Inspector / Fault Simulation Floating Action Card */}
      {selectedLinkInfo && (
        <div
          className="absolute z-40 bg-slate-900/95 border border-slate-700/80 backdrop-blur-md rounded-2xl shadow-2xl p-3 min-w-[280px] max-w-sm pointer-events-auto"
          style={{
            left: Math.max(20, Math.min(window.innerWidth - 320, selectedLinkInfo.midX * zoom + pan.x - 140)),
            top: Math.max(20, selectedLinkInfo.midY * zoom + pan.y - 75),
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  selectedLinkInfo.isLinkDown
                    ? 'bg-rose-500 animate-ping'
                    : selectedLinkInfo.isStpBlocked || selectedLinkInfo.isMismatch || selectedLinkInfo.isIpMismatch
                    ? 'bg-amber-400'
                    : 'bg-emerald-400'
                }`}
              />
              <span className="text-xs font-bold text-slate-200">
                {selectedLinkInfo.isLinkDown
                  ? 'Link Down / Broken Connection'
                  : selectedLinkInfo.isStpBlocked
                  ? 'STP Blocked (Loop Prevention)'
                  : selectedLinkInfo.isMismatch
                  ? 'Cable Type Mismatch'
                  : selectedLinkInfo.isIpMismatch
                  ? 'Subnet IP Mismatch'
                  : 'Link Up & Forwarding'}
              </span>
            </div>
            <button
              onClick={() => onSelectLink(null)}
              className="text-slate-400 hover:text-white p-0.5 rounded cursor-pointer text-xs"
            >
              ✕
            </button>
          </div>

          {/* Endpoints & Status */}
          <div className="my-2 space-y-1.5 text-[11px] font-mono">
            <div className="flex items-center justify-between text-slate-300 bg-slate-950/60 px-2 py-1 rounded">
              <span className="text-sky-400 font-semibold truncate max-w-[120px]">
                {selectedLinkInfo.devA.name} ({selectedLinkInfo.link.fromPort})
              </span>
              <span
                className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${
                  selectedLinkInfo.isDownA
                    ? 'bg-rose-950 text-rose-300 border border-rose-800'
                    : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                }`}
              >
                {selectedLinkInfo.isDownA ? 'DOWN' : 'UP'}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-300 bg-slate-950/60 px-2 py-1 rounded">
              <span className="text-sky-400 font-semibold truncate max-w-[120px]">
                {selectedLinkInfo.devB.name} ({selectedLinkInfo.link.toPort})
              </span>
              <span
                className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${
                  selectedLinkInfo.isDownB
                    ? 'bg-rose-950 text-rose-300 border border-rose-800'
                    : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                }`}
              >
                {selectedLinkInfo.isDownB ? 'DOWN' : 'UP'}
              </span>
            </div>
            <div className="text-[10px] text-slate-400 flex items-center justify-between pt-0.5 px-0.5">
              <span>
                Cable: <span className="text-slate-200 capitalize">{selectedLinkInfo.link.cable}</span>
              </span>
              <span className="text-emerald-400">1 Gbps Full-Duplex</span>
            </div>
          </div>

          {/* Action buttons: Break/Restore Link & Delete */}
          <div className="flex items-center gap-2 pt-1 border-t border-slate-800">
            {onToggleLinkState && (
              <button
                onClick={() => onToggleLinkState(selectedLinkInfo.link.id)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1 px-2 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                  selectedLinkInfo.isLinkDown
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm shadow-emerald-600/30'
                    : 'bg-rose-600/90 hover:bg-rose-500 text-white shadow-sm shadow-rose-600/30'
                }`}
              >
                {selectedLinkInfo.isLinkDown ? (
                  <>
                    <Zap className="w-3 h-3" />
                    Restore Link (Bring Up)
                  </>
                ) : (
                  <>
                    <ZapOff className="w-3 h-3" />
                    Simulate Break (Down)
                  </>
                )}
              </button>
            )}
            <button
              onClick={onDeleteSelected}
              title="Delete Cable"
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-900/60 text-slate-400 hover:text-rose-300 border border-slate-700 cursor-pointer transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Top-Left Canvas Tool & Selection Mode Dock */}
      <div
        data-canvas-hud="true"
        onMouseDown={(e) => e.stopPropagation()}
        className="absolute top-2.5 left-2.5 z-30 bg-slate-950/90 border border-white/10 backdrop-blur-xl rounded-lg p-1 shadow-xl flex items-center gap-1 select-none"
      >
        <div className="flex items-center bg-slate-900/80 rounded-md p-0.5">
          <button
            type="button"
            onClick={() => onChangeCanvasToolMode('select')}
            title="Drag-Select Box Tool (V) — Hold Space or Middle-Click to Pan"
            className={`px-2 py-1 rounded text-[11px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              canvasToolMode === 'select' && !spaceHeld
                ? 'bg-sky-500 text-white shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <BoxSelect className="w-3.5 h-3.5" />
            <span>Select</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeCanvasToolMode('pan')}
            title="Pan / Hand Tool (H)"
            className={`px-2 py-1 rounded text-[11px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              canvasToolMode === 'pan' || spaceHeld
                ? 'bg-sky-500 text-white shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Hand className="w-3.5 h-3.5" />
            <span>Pan</span>
          </button>
        </div>

        {devices.length > 0 && (
          <>
            <div className="w-[1px] h-4 bg-white/10 mx-0.5" />
            <button
              type="button"
              onClick={onSelectAll}
              title="Select All Devices & Links (Ctrl+A)"
              className="px-2 py-1 rounded text-[11px] font-medium text-slate-300 hover:text-white hover:bg-white/5 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <CheckSquare className="w-3.5 h-3.5 text-sky-400" />
              <span>Select All</span>
            </button>
            <button
              type="button"
              onClick={onInvertSelection}
              title="Invert Selection (Ctrl+I)"
              className="px-2 py-1 rounded text-[11px] font-medium text-slate-300 hover:text-white hover:bg-white/5 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <FlipHorizontal2 className="w-3.5 h-3.5 text-slate-400" />
              <span>Invert</span>
            </button>
          </>
        )}
      </div>

      {/* Empty Canvas Guidance */}
      {devices.length === 0 && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none text-center px-4">
          <div className="w-14 h-14 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-center mb-3 shadow-xl backdrop-blur-sm">
            <Network className="w-7 h-7 text-sky-400/70" />
          </div>
          <h2 className="text-sm font-semibold text-slate-200 mb-1 tracking-tight">
            Empty Workspace Canvas
          </h2>
          <p className="text-xs text-slate-400 max-w-sm mb-3.5">
            Select devices in the left sidebar to add hardware, or click <span className="text-sky-400 font-medium">Presets</span> in the top bar to load a topology.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-mono text-slate-400">
            <span>Drag Canvas: Box Select</span>
            <span aria-hidden="true">·</span>
            <span>Space + Drag: Pan</span>
            <span aria-hidden="true">·</span>
            <span>Ctrl+A: Select All</span>
            <span aria-hidden="true">·</span>
            <span>Scroll: Zoom</span>
          </div>
        </div>
      )}

      {/* Real-Time Link & Connection Health Indicator HUD */}
      {links.length > 0 && (
        <div
          data-canvas-hud="true"
          onMouseDown={(e) => e.stopPropagation()}
          className="absolute bottom-2.5 left-2.5 z-30 select-none"
        >
          <div className="bg-slate-950/90 border border-white/10 backdrop-blur-xl rounded-lg px-2.5 py-1.5 shadow-xl space-y-1 text-xs max-w-xs">
            <div
              className="flex items-center justify-between gap-3 cursor-pointer"
              onClick={() => setShowHealthLegend(!showHealthLegend)}
            >
              <div className="flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-sky-400" />
                <span className="font-medium text-slate-300 text-[11px]">
                  Link Health
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] font-mono">
                <span
                  className="flex items-center gap-1 text-emerald-400 px-1 py-0.2 rounded bg-emerald-950/40 border border-emerald-900/40 tabular-nums"
                  title="Operational Links (Up & Forwarding)"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  {linkHealthCounts.up}
                </span>
                <span
                  className="flex items-center gap-1 text-amber-400 px-1 py-0.2 rounded bg-amber-950/40 border border-amber-900/40 tabular-nums"
                  title="Blocked / Warning Links"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                  {linkHealthCounts.warn}
                </span>
                <span
                  className="flex items-center gap-1 text-rose-400 px-1 py-0.2 rounded bg-rose-950/40 border border-rose-900/40 tabular-nums"
                  title="Down / Failed Links"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                  {linkHealthCounts.down}
                </span>
                <span className="text-[10px] text-slate-500 font-sans ml-0.5">
                  {showHealthLegend ? '▾' : '▸'}
                </span>
              </div>
            </div>

            {/* Expanded Health Color Legend */}
            {showHealthLegend && (
              <div className="pt-1.5 border-t border-white/5 space-y-1 text-[10px] text-slate-300">
                <div className="flex items-start gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-emerald-400">Green:</strong> Up & STP Forwarding
                  </span>
                </div>
                <div className="flex items-start gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-amber-400">Amber:</strong> STP Blocked / Mismatch
                  </span>
                </div>
                <div className="flex items-start gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0 mt-0.5 animate-pulse" />
                  <span>
                    <strong className="text-rose-400">Red:</strong> Down / Shutdown
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bottom-Center Contextual Selection Bulk Action Dock */}
      {(selectedDeviceIds.length > 0 || selectedLinkIds.length > 0) && (
        <div
          data-canvas-hud="true"
          onMouseDown={(e) => e.stopPropagation()}
          className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-30 bg-slate-950/95 border border-sky-500/30 backdrop-blur-xl rounded-lg px-2.5 py-1 shadow-2xl flex items-center gap-1.5 select-none max-w-[calc(100vw-380px)] overflow-x-auto"
        >
          <span className="text-[11px] font-mono font-medium text-sky-300 tabular-nums whitespace-nowrap shrink-0 pr-1.5 border-r border-white/10">
            {selectedDeviceIds.length > 0 && (
              <span>
                {selectedDeviceIds.length} {selectedDeviceIds.length === 1 ? 'device' : 'devices'}
              </span>
            )}
            {selectedDeviceIds.length > 0 && selectedLinkIds.length > 0 && (
              <span className="text-slate-500 mx-1" aria-hidden="true">·</span>
            )}
            {selectedLinkIds.length > 0 && (
              <span>
                {selectedLinkIds.length} {selectedLinkIds.length === 1 ? 'link' : 'links'}
              </span>
            )}
          </span>

          {selectedDeviceIds.length >= 1 && (
            <button
              type="button"
              onClick={onSelectSimilarType}
              title="Select all devices matching selected hardware type"
              className="px-2 py-1 rounded text-[11px] font-medium text-slate-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Same Type
            </button>
          )}

          {selectedDeviceIds.length >= 2 && (
            <>
              <div className="w-[1px] h-3.5 bg-white/10 shrink-0" />
              <button
                type="button"
                onClick={() => onAlignSelected('row')}
                title="Align Selected in Horizontal Row"
                className="px-2 py-1 rounded text-[11px] font-medium text-slate-200 hover:text-white hover:bg-white/10 flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Rows3 className="w-3.5 h-3.5 text-sky-400" />
                <span>Row</span>
              </button>
              <button
                type="button"
                onClick={() => onAlignSelected('col')}
                title="Align Selected in Vertical Column"
                className="px-2 py-1 rounded text-[11px] font-medium text-slate-200 hover:text-white hover:bg-white/10 flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Columns3 className="w-3.5 h-3.5 text-sky-400" />
                <span>Col</span>
              </button>
              {selectedDeviceIds.length >= 3 && (
                <button
                  type="button"
                  onClick={() => onAlignSelected('distribute')}
                  title="Distribute Spacing Evenly"
                  className="px-2 py-1 rounded text-[11px] font-medium text-slate-200 hover:text-white hover:bg-white/10 flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <AlignHorizontalDistributeCenter className="w-3.5 h-3.5 text-sky-400" />
                  <span>Distribute</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onAlignSelected('snap-grid')}
                title="Snap Selected Devices to 20px Grid"
                className="px-2 py-1 rounded text-[11px] font-medium text-slate-200 hover:text-white hover:bg-white/10 flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Grid className="w-3.5 h-3.5 text-emerald-400" />
                <span>Snap</span>
              </button>
            </>
          )}

          {selectedDeviceIds.length >= 1 && (
            <>
              <div className="w-[1px] h-3.5 bg-white/10 shrink-0" />
              <button
                type="button"
                onClick={onDuplicateSelected}
                title="Duplicate Selected Devices & Links (Ctrl+D)"
                className="px-2 py-1 rounded text-[11px] font-medium text-slate-200 hover:text-white hover:bg-white/10 flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Copy className="w-3.5 h-3.5 text-indigo-400" />
                <span>Duplicate</span>
              </button>
            </>
          )}

          <div className="w-[1px] h-3.5 bg-white/10 shrink-0" />
          <button
            type="button"
            onClick={onDeleteSelected}
            title="Delete Selected (Del)"
            className="px-2 py-1 rounded text-[11px] font-medium text-rose-400 hover:text-rose-200 hover:bg-rose-500/20 flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>
          <button
            type="button"
            onClick={() => onSetSelection([], [])}
            title="Clear Selection (Esc)"
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            aria-label="Clear selection"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Real-Time Blast Radius Tactical Glass HUD */}
      {activeBlastRadius && activeBlastRadius.severity !== 'safe' && (
        <BlastRadiusHud
          impact={activeBlastRadius}
          devices={devices}
          onDismiss={() => onDismissBlastRadius && onDismissBlastRadius()}
          onFocusDevice={(id) => onSelectDevice(id)}
        />
      )}

      {/* Zoom / Viewport HUD Controls - Sleek Horizontal Glass Bar */}
      <div
        data-canvas-hud="true"
        onMouseDown={(e) => e.stopPropagation()}
        className="absolute bottom-2.5 right-2.5 z-30 bg-slate-950/90 border border-white/10 backdrop-blur-xl rounded-lg px-1.5 py-1 shadow-xl flex items-center gap-1 text-slate-300"
      >
        <button
          title="Zoom Out (Scroll Down)"
          onClick={() => setZoom((z) => Math.max(0.2, +(z - 0.15).toFixed(2)))}
          className="p-1 hover:bg-white/5 hover:text-white rounded text-xs font-bold cursor-pointer transition-colors"
        >
          -
        </button>
        <span
          title="Current Zoom"
          className="text-[11px] font-mono px-1 select-none text-slate-400 tabular-nums"
        >
          {Math.round(zoom * 100)}%
        </span>
        <button
          title="Zoom In (Scroll Up)"
          onClick={() => setZoom((z) => Math.min(3.0, +(z + 0.15).toFixed(2)))}
          className="p-1 hover:bg-white/5 hover:text-white rounded text-xs font-bold cursor-pointer transition-colors"
        >
          +
        </button>
        <div className="w-[1px] h-3.5 bg-white/10 mx-0.5" />
        <button
          title="Reset Zoom to 100%"
          onClick={() => {
            setZoom(1);
            setPan({ x: 0, y: 0 });
          }}
          className="px-1.5 py-0.5 hover:bg-white/5 hover:text-white rounded text-[10px] font-mono cursor-pointer transition-colors whitespace-nowrap"
        >
          1:1
        </button>
        <button
          title={selectedDeviceIds.length > 0 ? 'Zoom to Fit Selection (Shift+1)' : 'Zoom to Fit Topology (Shift+1)'}
          onClick={handleFitView}
          className="p-1 hover:bg-white/5 hover:text-white rounded text-slate-300 cursor-pointer transition-colors"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
