import React from 'react';
import { Device, Link } from '../../types/network';
import { BlastRadiusImpact } from '../../engine/blastRadiusEngine';

interface BlastRadiusOverlayProps {
  impact: BlastRadiusImpact;
  devices: Device[];
  links: Link[];
}

export const BlastRadiusOverlay: React.FC<BlastRadiusOverlayProps> = ({
  impact,
  devices,
  links,
}) => {
  const epicenterDev = devices.find((d) => d.id === impact.epicenterDeviceId);
  if (!epicenterDev) return null;

  const epiX = epicenterDev.x + 40;
  const epiY = epicenterDev.y + 40;

  const isCritical = impact.severity === 'critical';
  const isHigh = impact.severity === 'high';

  const primaryColor = isCritical ? '#f43f5e' : isHigh ? '#f59e0b' : '#38bdf8';
  const glowFilter = isCritical ? 'url(#blastGlowRed)' : 'url(#blastGlowAmber)';

  return (
    <g className="blast-radius-overlay pointer-events-none select-none">
      <defs>
        {/* Glow filters for tactical holographic halos */}
        <filter id="blastGlowRed" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="blastGlowAmber" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* 1. SEVERED LINKS: Animated laser shear lines with cut badges */}
      {impact.severedLinkIds.map((linkId) => {
        const link = links.find((l) => l.id === linkId);
        if (!link) return null;

        const devA = devices.find((d) => d.id === link.fromDevice);
        const devB = devices.find((d) => d.id === link.toDevice);
        if (!devA || !devB) return null;

        const x1 = devA.x + 40;
        const y1 = devA.y + 40;
        const x2 = devB.x + 40;
        const y2 = devB.y + 40;
        const midX = (x1 + x2) / 2;
        const midY = (y1 + y2) / 2;

        return (
          <g key={`severed-link-${link.id}`}>
            {/* Outer danger halo along the link */}
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={primaryColor}
              strokeWidth={8}
              strokeOpacity={0.35}
              strokeLinecap="round"
              filter={glowFilter}
            />

            {/* Pulsing dashed shear line */}
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#ffffff"
              strokeWidth={3}
              strokeDasharray="8,6"
              className="animate-pulse"
            />

            {/* Animated Laser Scissors/Shear Indicator at Midpoint */}
            <g transform={`translate(${midX}, ${midY})`}>
              <rect
                x={-42}
                y={-12}
                width={84}
                height={24}
                rx={6}
                fill="#1e1b4b"
                fillOpacity={0.95}
                stroke={primaryColor}
                strokeWidth={1.5}
                filter={glowFilter}
              />
              <text
                x={0}
                y={4}
                fill={primaryColor}
                fontSize={10}
                fontWeight="bold"
                textAnchor="middle"
                className="font-mono tracking-wider"
              >
                ✂️ SEVERED
              </text>
            </g>
          </g>
        );
      })}

      {/* 2. ISOLATED / AFFECTED DOWNSTREAM DEVICES: Holographic Warning Halos */}
      {impact.affectedDeviceIds.map((devId) => {
        if (devId === impact.epicenterDeviceId) return null;
        const dev = devices.find((d) => d.id === devId);
        if (!dev) return null;

        const dx = dev.x + 40;
        const dy = dev.y + 40;
        const isIsolated = impact.isolatedDeviceIds.includes(devId);
        const nodeColor = isIsolated ? '#ef4444' : '#f59e0b';

        return (
          <g key={`affected-halo-${dev.id}`}>
            {/* Outer pulsating shockwave ping */}
            <circle
              cx={dx}
              cy={dy}
              r={52}
              fill="none"
              stroke={nodeColor}
              strokeWidth={2}
              opacity={0.4}
              className="animate-ping"
            />

            {/* Glowing boundary ring */}
            <circle
              cx={dx}
              cy={dy}
              r={46}
              fill={nodeColor}
              fillOpacity={0.12}
              stroke={nodeColor}
              strokeWidth={2}
              strokeDasharray={isIsolated ? '6,3' : '4,4'}
              filter={glowFilter}
            />

            {/* Tactical Status Pill Badge */}
            <g transform={`translate(${dx}, ${dy + 54})`}>
              <rect
                x={-45}
                y={-10}
                width={90}
                height={20}
                rx={4}
                fill="#0f172a"
                fillOpacity={0.92}
                stroke={nodeColor}
                strokeWidth={1.5}
              />
              <text
                x={0}
                y={4}
                fill={nodeColor}
                fontSize={9}
                fontWeight="bold"
                textAnchor="middle"
                className="font-mono tracking-tight"
              >
                {isIsolated ? '⚠️ ISOLATED' : '⚡ DISRUPTED'}
              </text>
            </g>
          </g>
        );
      })}

      {/* 3. EPICENTER: The device executing the command */}
      <g key="epicenter-halo">
        {/* Animated radar sonar wave radiating outwards */}
        <circle
          cx={epiX}
          cy={epiY}
          r={62}
          fill="none"
          stroke={primaryColor}
          strokeWidth={2.5}
          strokeOpacity={0.6}
          className="animate-ping"
        />

        {/* Concentric rotating tactical reticle ring */}
        <circle
          cx={epiX}
          cy={epiY}
          r={50}
          fill="none"
          stroke={primaryColor}
          strokeWidth={2}
          strokeDasharray="12,8"
          strokeOpacity={0.85}
          filter={glowFilter}
        />

        {/* Epicenter target crosshairs */}
        <line
          x1={epiX - 58}
          y1={epiY}
          x2={epiX - 44}
          y2={epiY}
          stroke={primaryColor}
          strokeWidth={2}
        />
        <line
          x1={epiX + 44}
          y1={epiY}
          x2={epiX + 58}
          y2={epiY}
          stroke={primaryColor}
          strokeWidth={2}
        />
        <line
          x1={epiX}
          y1={epiY - 58}
          x2={epiX}
          y2={epiY - 44}
          stroke={primaryColor}
          strokeWidth={2}
        />
        <line
          x1={epiX}
          y1={epiY + 44}
          x2={epiX}
          y2={epiY + 58}
          stroke={primaryColor}
          strokeWidth={2}
        />

        {/* Epicenter Badge */}
        <g transform={`translate(${epiX}, ${epiY - 54})`}>
          <rect
            x={-50}
            y={-11}
            width={100}
            height={22}
            rx={5}
            fill="#090d16"
            fillOpacity={0.95}
            stroke={primaryColor}
            strokeWidth={1.5}
            filter={glowFilter}
          />
          <text
            x={0}
            y={4}
            fill={primaryColor}
            fontSize={9.5}
            fontWeight="bold"
            textAnchor="middle"
            className="font-mono tracking-wider uppercase"
          >
            🎯 EPICENTER
          </text>
        </g>
      </g>
    </g>
  );
};
