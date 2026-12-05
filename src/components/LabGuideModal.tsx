import React, { useMemo, useState } from 'react';
import { useDraggable } from '../hooks/useDraggable';
import { LAB_SCENARIOS } from '../data/labs';
import { Device, LearningTrack, Link } from '../types/network';
import {
  X,
  BookOpen,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Award,
  Code,
  Copy,
  Check,
  HelpCircle,
  Play,
  Layers,
} from 'lucide-react';

interface LabGuideModalProps {
  devices: Device[];
  links: Link[];
  onLoadTopology: (
    devices: Device[],
    links: Link[],
    labId?: string,
    autoPlayDemo?: boolean
  ) => void;
  onClose: () => void;
}

type TrackFilter = 'All' | LearningTrack;

const TRACK_FILTERS: { id: TrackFilter; label: string }[] = [
  { id: 'All', label: 'All Topics' },
  { id: 'Routing Protocols', label: 'Routing Protocols' },
  { id: 'VPN & Tunneling', label: 'VPN & Tunneling' },
  { id: 'Security & Services', label: 'Security & Services' },
  { id: 'Fundamentals', label: 'Fundamentals' },
];

export const LabGuideModal: React.FC<LabGuideModalProps> = ({
  devices,
  links,
  onLoadTopology,
  onClose,
}) => {
  const { position, handleMouseDown } = useDraggable();
  const [activeTrack, setActiveTrack] = useState<TrackFilter>('All');
  const [selectedLabId, setSelectedLabId] = useState<string>(LAB_SCENARIOS[0].id);
  const [showSolution, setShowSolution] = useState<boolean>(false);
  const [copiedDevice, setCopiedDevice] = useState<string | null>(null);
  const [validationResult, setValidationResult] = useState<{
    passed: boolean;
    score: number;
    criteria: { name: string; passed: boolean; message: string }[];
  } | null>(null);

  const filteredLabs = useMemo(() => {
    if (activeTrack === 'All') return LAB_SCENARIOS;
    return LAB_SCENARIOS.filter((l) => (l.track || 'Fundamentals') === activeTrack);
  }, [activeTrack]);

  const lab =
    filteredLabs.find((l) => l.id === selectedLabId) ||
    filteredLabs[0] ||
    LAB_SCENARIOS[0];

  const handleTrackChange = (track: TrackFilter) => {
    setActiveTrack(track);
    setValidationResult(null);
    const nextList =
      track === 'All'
        ? LAB_SCENARIOS
        : LAB_SCENARIOS.filter((l) => (l.track || 'Fundamentals') === track);
    if (nextList.length > 0 && !nextList.some((l) => l.id === selectedLabId)) {
      setSelectedLabId(nextList[0].id);
    }
  };

  const handleValidate = () => {
    const res = lab.validate(devices, links);
    setValidationResult(res);
  };

  const handleLoadLab = (autoPlayDemo = false) => {
    const topo = lab.initialTopology();
    onLoadTopology(topo.devices, topo.links, lab.id, autoPlayDemo);
    setValidationResult(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 select-none">
      <div
        style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
        className="w-full max-w-5xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col h-[86vh]"
      >
        {/* Header */}
        <div
          onMouseDown={handleMouseDown}
          className="px-5 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-4 cursor-grab active:cursor-grabbing select-none"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-1.5 rounded-lg bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white truncate">
                Learning Sim & Guided Practice Labs
              </h2>
              <p className="text-[11px] text-slate-400 tabular-nums truncate">
                {LAB_SCENARIOS.length} Interactive Scenarios across Routing Protocols, Site-to-Site VPN, Remote Access & Security
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            aria-label="Close Learning Sim modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Learning Track Filter Bar */}
        <div className="px-4 py-2 bg-slate-950/80 border-b border-slate-800 flex items-center gap-1.5 overflow-x-auto shrink-0">
          {TRACK_FILTERS.map((t) => {
            const count =
              t.id === 'All'
                ? LAB_SCENARIOS.length
                : LAB_SCENARIOS.filter((l) => (l.track || 'Fundamentals') === t.id).length;
            const isActive = activeTrack === t.id;
            return (
              <button
                key={t.id}
                onClick={() => handleTrackChange(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`text-[10px] font-mono tabular-nums ${
                    isActive ? 'text-indigo-200' : 'text-slate-500'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Content: 2-Column Split */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left Column: Labs List */}
          <div className="w-80 border-r border-slate-800 bg-slate-950/60 overflow-y-auto p-2.5 space-y-1.5 custom-scrollbar shrink-0">
            {filteredLabs.map((l, index) => {
              const isSelected = l.id === lab.id;
              const diffColor =
                l.difficulty === 'Beginner'
                  ? 'text-emerald-400'
                  : l.difficulty === 'Intermediate'
                  ? 'text-amber-400'
                  : 'text-rose-400';

              return (
                <button
                  key={l.id}
                  onClick={() => {
                    setSelectedLabId(l.id);
                    setValidationResult(null);
                  }}
                  className={`w-full p-2.5 rounded-xl border text-left flex items-start gap-2.5 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-950/60 border-indigo-400/70'
                      : 'bg-slate-900/40 border-slate-800/80 hover:bg-slate-800/60 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className="font-mono text-xs font-bold text-indigo-400 mt-0.5 tabular-nums shrink-0">
                    {index + 1}.
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-slate-100 truncate">
                      {l.title.replace(/^\d+[a-z]?\.\s*/, '')}
                    </div>
                    <div className="flex items-center gap-1.5 mt-1 text-[10px] font-mono text-slate-400 tabular-nums truncate">
                      <span>{l.track || l.category}</span>
                      <span>·</span>
                      <span className={diffColor}>{l.difficulty}</span>
                      {l.steps && l.steps.length > 0 && (
                        <>
                          <span>·</span>
                          <span className="text-sky-400">{l.steps.length} Steps</span>
                        </>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Column: Lab Detail & Instructions */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar bg-slate-900">
            {/* Header / Unboxed Inline Metadata */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-slate-400 tabular-nums">
                <span className="text-indigo-400 font-semibold">
                  {lab.track || lab.category}
                </span>
                <span>·</span>
                <span>{lab.difficulty}</span>
                {lab.steps && lab.steps.length > 0 && (
                  <>
                    <span>·</span>
                    <span className="text-sky-400">
                      {lab.steps.length} Interactive Walkthrough Steps
                    </span>
                  </>
                )}
              </div>
              <h3 className="text-base font-bold text-white tracking-tight">
                {lab.title}
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                {lab.summary}
              </p>
            </div>

            {/* Objective Box */}
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                Core Objective
              </span>
              <p className="text-xs text-slate-200 font-medium leading-relaxed">
                {lab.objective}
              </p>
            </div>

            {/* Action Bar */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => handleLoadLab(true)}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Watch Interactive Demo</span>
              </button>

              <button
                onClick={() => handleLoadLab(false)}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5 text-sky-400" />
                <span>Guided Practice</span>
              </button>

              <button
                onClick={handleValidate}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Verify Active Canvas</span>
              </button>
            </div>

            {/* View Mode Toggle */}
            <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
              <button
                onClick={() => setShowSolution(false)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  !showSolution
                    ? 'bg-slate-800 text-white border border-slate-700'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                {lab.steps && lab.steps.length > 0
                  ? 'Step-by-Step Curriculum'
                  : 'Instructions & Tasks'}
              </button>
              <button
                onClick={() => setShowSolution(true)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  showSolution
                    ? 'bg-amber-600/20 text-amber-300 border border-amber-500/40'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Code className="w-3.5 h-3.5" />
                <span>Solution & CLI Commands</span>
              </button>
            </div>

            {!showSolution ? (
              <div className="space-y-4">
                {/* Interactive Walkthrough Steps Preview (when available) */}
                {lab.steps && lab.steps.length > 0 ? (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-sky-400" />
                        Interactive Learning Sequence
                      </span>
                      <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                        {lab.steps.length} Guided Steps
                      </span>
                    </div>

                    <div className="space-y-2">
                      {lab.steps.map((step, idx) => (
                        <div
                          key={step.id}
                          className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-mono text-xs font-bold text-indigo-400 tabular-nums shrink-0">
                                Step {idx + 1}
                              </span>
                              <span className="text-xs font-bold text-white truncate">
                                {step.title}
                              </span>
                            </div>
                            <span className="text-[11px] font-mono text-sky-400 shrink-0">
                              {step.targetDevice}
                            </span>
                          </div>
                          <p className="text-xs text-slate-300 leading-relaxed">
                            {step.conceptNote}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Step-by-Step Instructions
                    </span>
                    <div className="space-y-2">
                      {lab.instructions.map((inst, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex items-start gap-3"
                        >
                          <span className="font-mono text-xs font-bold text-indigo-400 tabular-nums shrink-0 mt-0.5">
                            {idx + 1}.
                          </span>
                          <span className="text-xs text-slate-200 leading-relaxed font-mono">
                            {inst}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Helpful Tips */}
                {lab.tips && lab.tips.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-slate-950 border border-amber-500/30 text-amber-200/90 text-xs space-y-1">
                    <span className="font-bold block text-amber-300">
                      Engineering & Exam Notes
                    </span>
                    {lab.tips.map((t, idx) => (
                      <div key={idx} className="text-slate-300">
                        • {t}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {lab.solutionHints && lab.solutionHints.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-slate-950 border border-amber-500/30 text-amber-200 text-xs space-y-1.5">
                    <span className="font-bold flex items-center gap-1.5 text-amber-300">
                      <HelpCircle className="w-3.5 h-3.5" /> Configuration Strategy Hints
                    </span>
                    {lab.solutionHints.map((hint, idx) => (
                      <div key={idx} className="text-slate-300">
                        • {hint}
                      </div>
                    ))}
                  </div>
                )}

                {lab.solutionCommands ? (
                  <div className="space-y-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Target Device Commands & Settings
                    </span>
                    {Object.entries(lab.solutionCommands).map(([deviceKey, cmds]) => (
                      <div
                        key={deviceKey}
                        className="rounded-xl border border-slate-800 bg-slate-950/80 overflow-hidden"
                      >
                        <div className="px-3.5 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
                          <span className="text-xs font-bold font-mono text-indigo-400">
                            {deviceKey}
                          </span>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(cmds.join('\n'));
                              setCopiedDevice(deviceKey);
                              setTimeout(() => setCopiedDevice(null), 1500);
                            }}
                            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-300 font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                          >
                            {copiedDevice === deviceKey ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-400" />
                                <span className="text-emerald-400">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>
                        <pre className="p-3 text-[11px] font-mono text-emerald-300/90 overflow-x-auto whitespace-pre leading-relaxed select-text">
                          {cmds.join('\n')}
                        </pre>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-slate-950 text-center text-xs text-slate-400">
                    No explicit solution commands defined for this scenario.
                  </div>
                )}
              </div>
            )}

            {/* Automated Validation Results */}
            {validationResult && (
              <div
                className={`p-4 rounded-xl border space-y-3 ${
                  validationResult.passed
                    ? 'bg-emerald-950/30 border-emerald-500/50'
                    : 'bg-slate-950 border-amber-500/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {validationResult.passed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <Award className="w-5 h-5 text-amber-400" />
                    )}
                    <span className="text-sm font-bold text-white">
                      {validationResult.passed
                        ? 'Lab Completed Successfully!'
                        : 'Validation in Progress'}
                    </span>
                  </div>
                  <span className="font-mono text-xs font-bold text-sky-400 tabular-nums">
                    Score: {validationResult.score}%
                  </span>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-slate-800">
                  {validationResult.criteria.map((c, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between text-xs py-1 gap-2"
                    >
                      <span className="flex items-center gap-2 text-slate-300">
                        {c.passed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                        )}
                        {c.name}
                      </span>
                      {!c.passed && (
                        <span className="text-[11px] text-slate-400 italic max-w-xs truncate">
                          {c.message}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

