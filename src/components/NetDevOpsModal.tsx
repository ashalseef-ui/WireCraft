import React, { useState } from 'react';
import { Device, DeviceConfig } from '../types/network';
import { useDraggable } from '../hooks/useDraggable';
import {
  X,
  Play,
  RotateCcw,
  Code2,
  Terminal,
  FileJson,
  Layers,
  CheckCircle2,
  AlertTriangle,
  Sidebar,
  Maximize2,
  Copy,
  Download,
} from 'lucide-react';
import {
  NETDEVOPS_TEMPLATES,
  NetDevOpsTemplate,
  executeNetDevOpsScript,
  NetDevOpsScriptResult,
} from '../engine/netdevopsEngine';
import { CompactHudDock } from './CompactHudDock';

interface NetDevOpsModalProps {
  devices: Device[];
  onUpdateDeviceConfig: (deviceId: string, config: DeviceConfig) => void;
  onClose: () => void;
}

export const NetDevOpsModal: React.FC<NetDevOpsModalProps> = ({
  devices,
  onUpdateDeviceConfig,
  onClose,
}) => {
  const { position, handleMouseDown } = useDraggable();
  const [isDocked, setIsDocked] = useState<boolean>(false);

  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('baseline-security-audit');
  const [customCode, setCustomCode] = useState<string>(() => NETDEVOPS_TEMPLATES[0].code);
  const [activeTab, setActiveTab] = useState<'editor' | 'output' | 'json'>('editor');
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [executionResult, setExecutionResult] = useState<NetDevOpsScriptResult | null>(null);

  const handleSelectTemplate = (template: NetDevOpsTemplate) => {
    setSelectedTemplateId(template.id);
    setCustomCode(template.code);
    setExecutionResult(null);
  };

  const handleRunScript = () => {
    setIsRunning(true);
    setTimeout(() => {
      const res = executeNetDevOpsScript(
        selectedTemplateId,
        customCode,
        devices,
        onUpdateDeviceConfig
      );
      setExecutionResult(res);
      setIsRunning(false);
      setActiveTab('output');
    }, 400);
  };

  const bodyContent = (
    <>
      {/* Template Chooser Bar */}
      <div className="space-y-1.5">
        <label className="text-[11px] font-semibold text-slate-400">
          Select Automation Playbook:
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {NETDEVOPS_TEMPLATES.map((tmpl) => (
            <button
              key={tmpl.id}
              onClick={() => handleSelectTemplate(tmpl)}
              className={`p-2.5 rounded-lg text-left border transition-all cursor-pointer ${
                selectedTemplateId === tmpl.id
                  ? 'bg-sky-500/15 border-sky-500/50 text-white shadow-sm'
                  : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:bg-slate-800/60 hover:text-white'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="truncate">{tmpl.title.split('(')[0]}</span>
                <span
                  className={`text-[9px] px-1.5 py-0.2 rounded font-mono ${
                    tmpl.category === 'Audit'
                      ? 'bg-amber-500/20 text-amber-300'
                      : tmpl.category === 'Provisioning'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-indigo-500/20 text-indigo-300'
                  }`}
                >
                  {tmpl.category}
                </span>
              </div>
              <div className="text-[10px] text-slate-400 mt-1 line-clamp-1">
                {tmpl.description}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Editor & Output Switcher Navigation */}
      <div className="flex items-center justify-between border-b border-slate-800 pt-1">
        <div className="flex items-center gap-2 text-xs font-bold">
          <button
            onClick={() => setActiveTab('editor')}
            className={`pb-1.5 border-b-2 transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'editor'
                ? 'border-sky-400 text-sky-300'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            Python Script
          </button>
          <button
            onClick={() => setActiveTab('output')}
            className={`pb-1.5 border-b-2 transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'output'
                ? 'border-sky-400 text-sky-300'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            Execution Console
            {executionResult && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            )}
          </button>
          {executionResult?.reportJson && (
            <button
              onClick={() => setActiveTab('json')}
              className={`pb-1.5 border-b-2 transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'json'
                  ? 'border-sky-400 text-sky-300'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <FileJson className="w-3.5 h-3.5" />
              RESTCONF JSON
            </button>
          )}
        </div>

        {/* Action Button: Run Script */}
        <button
          onClick={handleRunScript}
          disabled={isRunning}
          className="px-3.5 py-1.5 mb-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 transition-all shadow-md shadow-emerald-500/20 cursor-pointer disabled:opacity-50"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          {isRunning ? 'Running Script...' : 'Run Python Script'}
        </button>
      </div>

      {/* Main View Area */}
      {activeTab === 'editor' && (
        <div className="relative rounded-xl border border-slate-800 bg-[#070b12] overflow-hidden font-mono text-xs">
          <div className="px-3 py-1.5 bg-slate-950/80 border-b border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <span>script.py (Netmiko / RESTCONF)</span>
            <button
              onClick={() => {
                const tmpl = NETDEVOPS_TEMPLATES.find((t) => t.id === selectedTemplateId);
                if (tmpl) setCustomCode(tmpl.code);
              }}
              className="hover:text-white flex items-center gap-1 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          </div>
          <textarea
            value={customCode}
            onChange={(e) => setCustomCode(e.target.value)}
            rows={11}
            className="w-full p-3 bg-transparent text-sky-200 outline-none resize-none leading-relaxed custom-scrollbar selection:bg-sky-500/30"
            spellCheck={false}
          />
        </div>
      )}

      {activeTab === 'output' && (
        <div className="rounded-xl border border-slate-800 bg-black p-3 font-mono text-xs max-h-72 overflow-y-auto custom-scrollbar space-y-1">
          {!executionResult ? (
            <div className="text-slate-500 italic py-6 text-center">
              Click &quot;Run Python Script&quot; to execute automation playbook against canvas devices.
            </div>
          ) : (
            executionResult.logs.map((log, i) => (
              <div key={i} className="flex items-start gap-2 text-[11px]">
                <span className="text-slate-600 shrink-0">[{log.time}]</span>
                <span
                  className={
                    log.level === 'SUCCESS'
                      ? 'text-emerald-400'
                      : log.level === 'WARN'
                      ? 'text-amber-400'
                      : log.level === 'ERROR'
                      ? 'text-rose-400'
                      : 'text-sky-300'
                  }
                >
                  {log.text}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'json' && executionResult?.reportJson && (
        <div className="rounded-xl border border-slate-800 bg-black p-3 font-mono text-xs max-h-72 overflow-y-auto custom-scrollbar">
          <div className="flex justify-end pb-2">
            <button
              onClick={() => {
                if (executionResult.reportJson) {
                  navigator.clipboard.writeText(executionResult.reportJson);
                }
              }}
              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300 flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Copy className="w-3 h-3" />
              Copy JSON
            </button>
          </div>
          <pre className="text-emerald-300 text-[11px] whitespace-pre-wrap">
            {executionResult.reportJson}
          </pre>
        </div>
      )}
    </>
  );

  // If docked into floating side HUD mode (Feature 4)
  if (isDocked) {
    return (
      <CompactHudDock
        title="Python NetDevOps Sandbox"
        subtitle="Automated Netmiko & RESTCONF engine"
        badge="Python 3.12"
        icon={<Code2 className="w-4 h-4" />}
        onExpand={() => setIsDocked(false)}
        onClose={onClose}
      >
        {bodyContent}
      </CompactHudDock>
    );
  }

  // Centered Draggable Modal View
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 select-none">
      <div
        style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
        className="w-full max-w-3xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
      >
        {/* Header - Movable Drag Bar */}
        <div
          onMouseDown={handleMouseDown}
          className="px-5 py-3.5 bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 border-b border-slate-800 flex items-center justify-between cursor-grab active:cursor-grabbing"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-indigo-500 to-sky-500 text-slate-950 font-black shadow-lg shadow-sky-500/20">
              <Code2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold text-white tracking-wide">
                  Python NetDevOps Automation Sandbox
                </span>
                <span className="px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-500/40 text-sky-300 text-[10px] font-mono font-bold">
                  Netmiko & RESTCONF
                </span>
              </div>
              <div className="text-xs text-slate-400">
                Run automated compliance audits, OSPF provisioning, and RESTCONF telemetry
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsDocked(true)}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
              title="Dock to Floating Side Panel (Compact HUD Mode)"
            >
              <Sidebar className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-slate-200">
          {bodyContent}
        </div>
      </div>
    </div>
  );
};
