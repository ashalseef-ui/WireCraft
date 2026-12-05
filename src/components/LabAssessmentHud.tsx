import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useDraggable } from '../hooks/useDraggable';
import { LAB_SCENARIOS } from '../data/labs';
import { Device, Link, LabScenario, LabStep } from '../types/network';
import {
  Award,
  CheckCircle2,
  Clock,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Sparkles,
  BookOpen,
  X,
  HelpCircle,
  ShieldCheck,
  Terminal,
  Monitor,
  Play,
  Pause,
  Copy,
  Check,
  Activity,
} from 'lucide-react';
import { audioEngine } from '../utils/audioEffects';

interface LabAssessmentHudProps {
  activeLabId: string;
  devices: Device[];
  links: Link[];
  autoPlayTrigger?: number;
  onResetLab: () => void;
  onOpenLabGuide: () => void;
  onCloseLab: () => void;
  onRequestAiHint?: (labTitle: string, failedCriteria: string[]) => void;
  onFocusDeviceWindow?: (deviceName: string, tab: 'cli' | 'desktop') => void;
  onExecuteLabStep?: (
    step: LabStep,
    options?: {
      onLine?: (transcriptLine: string) => void;
      delayMs?: number;
    }
  ) => Promise<{ output: string }>;
  onTriggerVerifyPing?: (srcDeviceName: string, dstIp: string) => void;
  onActiveTargetDeviceChange?: (deviceName: string | null) => void;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const LabAssessmentHud: React.FC<LabAssessmentHudProps> = ({
  activeLabId,
  devices,
  links,
  autoPlayTrigger = 0,
  onResetLab,
  onOpenLabGuide,
  onCloseLab,
  onRequestAiHint,
  onFocusDeviceWindow,
  onExecuteLabStep,
  onTriggerVerifyPing,
  onActiveTargetDeviceChange,
}) => {
  const { position, handleMouseDown } = useDraggable();
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [hudMode, setHudMode] = useState<'steps' | 'rubric'>('steps');
  const [selectedStepIdx, setSelectedStepIdx] = useState<number>(0);
  const [showStepHint, setShowStepHint] = useState<boolean>(false);
  const [showHintId, setShowHintId] = useState<string | null>(null);
  const [hasCelebrated, setHasCelebrated] = useState<boolean>(false);
  const [copiedCmds, setCopiedCmds] = useState<boolean>(false);
  const [liveTranscript, setLiveTranscript] = useState<string>('');
  const [isDemoPlaying, setIsDemoPlaying] = useState<boolean>(false);
  const [isExecutingStep, setIsExecutingStep] = useState<boolean>(false);

  const demoRunIdRef = useRef<number>(0);
  const transcriptBoxRef = useRef<HTMLPreElement>(null);

  const lab: LabScenario | undefined = LAB_SCENARIOS.find((l) => l.id === activeLabId);
  const steps = lab?.steps || [];
  const hasSteps = steps.length > 0;

  const stopDemoPlayback = useCallback(() => {
    demoRunIdRef.current += 1;
    setIsDemoPlaying(false);
    setIsExecutingStep(false);
  }, []);

  // Reset HUD state when switching labs
  useEffect(() => {
    stopDemoPlayback();
    setSelectedStepIdx(0);
    setHudMode(hasSteps ? 'steps' : 'rubric');
    setShowStepHint(false);
    setShowHintId(null);
    setHasCelebrated(false);
    setLiveTranscript('');
  }, [activeLabId, hasSteps, stopDemoPlayback]);

  // Auto-scroll live transcript console
  useEffect(() => {
    if (transcriptBoxRef.current) {
      transcriptBoxRef.current.scrollTop = transcriptBoxRef.current.scrollHeight;
    }
  }, [liveTranscript]);

  const startAutoDemoFromIndex = useCallback(
    async (startIdx: number) => {
      if (!onExecuteLabStep || steps.length === 0) return;

      const myRunId = ++demoRunIdRef.current;
      setIsExpanded(true);
      setHudMode('steps');
      setIsDemoPlaying(true);

      for (let idx = startIdx; idx < steps.length; idx++) {
        if (demoRunIdRef.current !== myRunId) return;

        const step = steps[idx];
        setSelectedStepIdx(idx);
        setShowStepHint(false);
        setLiveTranscript('');
        setIsExecutingStep(true);

        // Give learner a brief beat to see which target device lit up on canvas
        await wait(650);
        if (demoRunIdRef.current !== myRunId) return;

        await onExecuteLabStep(step, {
          delayMs: 220,
          onLine: (line) => {
            if (demoRunIdRef.current !== myRunId) return;
            setLiveTranscript((prev) => (prev ? `${prev}\n${line}` : line));
          },
        });

        setIsExecutingStep(false);
        if (demoRunIdRef.current !== myRunId) return;

        // Pause after step finishes so learner sees state & packet trace
        if (idx < steps.length - 1) {
          await wait(1150);
        }
      }

      if (demoRunIdRef.current === myRunId) {
        setIsDemoPlaying(false);
        setIsExecutingStep(false);
      }
    },
    [onExecuteLabStep, steps]
  );

  // Trigger start-to-finish auto-play when requested from Curriculum Modal
  useEffect(() => {
    if (autoPlayTrigger > 0 && hasSteps) {
      startAutoDemoFromIndex(0);
    }
  }, [autoPlayTrigger, hasSteps, startAutoDemoFromIndex]);

  // Cleanup active demo / canvas highlight on unmount
  useEffect(() => {
    return () => {
      demoRunIdRef.current += 1;
      onActiveTargetDeviceChange?.(null);
    };
  }, [onActiveTargetDeviceChange]);

  const validation = lab
    ? lab.validate(devices, links)
    : { passed: false, score: 0, criteria: [] };
  const passedCount = validation.criteria.filter((c) => c.passed).length;
  const totalCount = validation.criteria.length;
  const is100Percent = validation.passed && validation.score === 100;

  // Trigger celebration sound on 100%
  useEffect(() => {
    if (is100Percent && !hasCelebrated) {
      setHasCelebrated(true);
      audioEngine.playVictoryFanfare();
    }
  }, [is100Percent, hasCelebrated]);

  const stepResults = steps.map((s) => s.check(devices, links));
  const safeStepIdx = Math.min(selectedStepIdx, Math.max(0, steps.length - 1));
  const activeStep = steps[safeStepIdx];
  const activeStepDone = stepResults[safeStepIdx] ?? false;

  // Keep Canvas active target device synchronized with HUD step selection
  useEffect(() => {
    if (lab && hasSteps && hudMode === 'steps' && activeStep) {
      onActiveTargetDeviceChange?.(activeStep.targetDevice);
    } else {
      onActiveTargetDeviceChange?.(null);
    }
  }, [lab, hasSteps, hudMode, activeStep, onActiveTargetDeviceChange]);

  if (!lab) return null;

  const handleRunSingleStep = async () => {
    if (!activeStep || !onExecuteLabStep || isExecutingStep) return;
    stopDemoPlayback();
    setIsExecutingStep(true);
    setLiveTranscript('');

    await onExecuteLabStep(activeStep, {
      delayMs: 140,
      onLine: (line) => {
        setLiveTranscript((prev) => (prev ? `${prev}\n${line}` : line));
      },
    });

    setIsExecutingStep(false);

    if (activeStep.targetActionType !== 'verify' && safeStepIdx < steps.length - 1) {
      setTimeout(() => {
        setSelectedStepIdx((prev) => Math.min(steps.length - 1, prev + 1));
        setShowStepHint(false);
      }, 450);
    }
  };

  const handleTogglePlayDemo = () => {
    if (isDemoPlaying) {
      stopDemoPlayback();
      return;
    }
    const allCompleted = stepResults.every(Boolean);
    if (allCompleted) {
      onResetLab();
      setHasCelebrated(false);
      setTimeout(() => startAutoDemoFromIndex(0), 120);
      return;
    }
    const firstPending = stepResults.findIndex((done) => !done);
    const startIdx = firstPending >= 0 ? firstPending : safeStepIdx;
    startAutoDemoFromIndex(startIdx);
  };

  const handleReplayFromStart = () => {
    stopDemoPlayback();
    onResetLab();
    setHasCelebrated(false);
    setLiveTranscript('');
    setSelectedStepIdx(0);
    setTimeout(() => startAutoDemoFromIndex(0), 150);
  };

  const isDesktopTarget =
    activeStep?.targetActionType === 'desktop-vpn' ||
    activeStep?.targetActionType === 'desktop-ip' ||
    activeStep?.targetActionType === 'desktop-dhcp';

  return (
    <div
      style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
      className="absolute top-3 right-4 z-40 w-[430px] max-w-[calc(100vw-2rem)] select-none"
    >
      <div
        className={`rounded-2xl border backdrop-blur-md shadow-2xl transition-colors duration-300 overflow-hidden ${
          is100Percent
            ? 'bg-slate-900/95 border-emerald-500/50'
            : 'bg-slate-900/95 border-indigo-500/40'
        }`}
      >
        {/* HUD Top Bar Header */}
        <div
          onMouseDown={handleMouseDown}
          className="px-4 py-2.5 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`p-1.5 rounded-lg border shrink-0 ${
                is100Percent
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                  : 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30'
              }`}
            >
              {is100Percent ? (
                <Award className="w-4 h-4" />
              ) : (
                <ShieldCheck className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-400 uppercase tracking-wider truncate">
                <span className="text-indigo-400 font-semibold">
                  {lab.track || lab.category}
                </span>
                <span>·</span>
                <span>{lab.difficulty}</span>
              </div>
              <h3 className="text-xs font-bold text-white truncate mt-0.5" title={lab.title}>
                {lab.title}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              title={isExpanded ? 'Collapse HUD' : 'Expand HUD'}
            >
              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            <button
              onClick={() => {
                stopDemoPlayback();
                onActiveTargetDeviceChange?.(null);
                onCloseLab();
              }}
              className="p-1 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              title="Exit Active Lab"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Progress Bar Header */}
        <div className="px-4 py-2 bg-slate-900/70 border-b border-slate-800/80 space-y-1.5">
          <div className="flex items-center justify-between text-xs tabular-nums">
            <div className="flex items-center gap-1.5 font-bold">
              <span className="text-slate-300 text-[11px]">Completion:</span>
              <span
                className={`font-mono ${
                  is100Percent
                    ? 'text-emerald-400'
                    : validation.score >= 50
                    ? 'text-sky-400'
                    : 'text-amber-400'
                }`}
              >
                {validation.score}%
              </span>
            </div>
            <div className="text-[11px] font-mono text-slate-400">
              {passedCount}/{totalCount} Objectives Verified
            </div>
          </div>

          <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
            <div
              className={`h-full transition-all duration-500 rounded-full ${
                is100Percent
                  ? 'bg-emerald-500'
                  : validation.score >= 50
                  ? 'bg-sky-500'
                  : 'bg-amber-500'
              }`}
              style={{ width: `${validation.score}%` }}
            />
          </div>
        </div>

        {/* 100% Completion Banner */}
        {is100Percent && (
          <div className="bg-emerald-950/50 px-4 py-2 border-b border-emerald-500/30 flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-emerald-300">
                All Lab Objectives Verified
              </div>
              <div className="text-[10px] text-emerald-400/80">
                End-to-end configuration converged on canvas
              </div>
            </div>
            <span className="font-mono text-[11px] font-bold text-emerald-400 uppercase tracking-wider shrink-0">
              PASSED
            </span>
          </div>
        )}

        {/* Mode Switcher + Start-to-Finish Demo Playback Strip */}
        {isExpanded && hasSteps && (
          <div className="px-3 py-2 bg-slate-950/70 flex items-center justify-between gap-2 border-b border-slate-800">
            <div className="flex items-center gap-1">
              <button
                onClick={() => setHudMode('steps')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  hudMode === 'steps'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                Demo ({stepResults.filter(Boolean).length}/{steps.length})
              </button>
              <button
                onClick={() => setHudMode('rubric')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  hudMode === 'rubric'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                Rubric ({passedCount}/{totalCount})
              </button>
            </div>

            {onExecuteLabStep && (
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={handleTogglePlayDemo}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isDemoPlaying
                      ? 'bg-amber-600 hover:bg-amber-500 text-white'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  }`}
                  title={
                    isDemoPlaying
                      ? 'Pause interactive demonstration'
                      : 'Automatically demonstrate every step from start to finish'
                  }
                >
                  {isDemoPlaying ? (
                    <>
                      <Pause className="w-3 h-3" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3 h-3" />
                      <span>Play Full Demo</span>
                    </>
                  )}
                </button>
                <button
                  onClick={handleReplayFromStart}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  title="Reset lab & replay demo from Step 1"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Body */}
        {isExpanded && (
          <div className="p-3 space-y-2.5 max-h-[56vh] overflow-y-auto custom-scrollbar bg-slate-950/40">
            {hasSteps && hudMode === 'steps' && activeStep ? (
              <div className="space-y-2.5">
                {/* Step Selector Strip */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 overflow-x-auto">
                    {steps.map((s, idx) => {
                      const done = stepResults[idx];
                      const active = idx === safeStepIdx;
                      return (
                        <button
                          key={s.id}
                          onClick={() => {
                            stopDemoPlayback();
                            setSelectedStepIdx(idx);
                            setShowStepHint(false);
                            setLiveTranscript('');
                          }}
                          className={`w-6 h-6 rounded-md text-[11px] font-mono font-bold tabular-nums transition-colors cursor-pointer shrink-0 flex items-center justify-center border ${
                            active
                              ? 'bg-indigo-600 border-indigo-400 text-white'
                              : done
                              ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-400'
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                          }`}
                          title={`Step ${idx + 1}: ${s.title}`}
                        >
                          {done ? '✓' : idx + 1}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => {
                        stopDemoPlayback();
                        setSelectedStepIdx((i) => Math.max(0, i - 1));
                        setShowStepHint(false);
                        setLiveTranscript('');
                      }}
                      disabled={safeStepIdx === 0}
                      className="p-1 rounded bg-slate-900 border border-slate-800 text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                      title="Previous Step"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        stopDemoPlayback();
                        setSelectedStepIdx((i) => Math.min(steps.length - 1, i + 1));
                        setShowStepHint(false);
                        setLiveTranscript('');
                      }}
                      disabled={safeStepIdx >= steps.length - 1}
                      className="p-1 rounded bg-slate-900 border border-slate-800 text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                      title="Next Step"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Active Step Card */}
                <div
                  className={`p-3 rounded-xl border space-y-2.5 ${
                    activeStepDone
                      ? 'bg-emerald-950/20 border-emerald-500/40'
                      : 'bg-slate-900/90 border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[10px] font-mono tabular-nums">
                        <span className="text-indigo-400 font-bold uppercase">
                          Step {safeStepIdx + 1} of {steps.length}
                        </span>
                        <span className="text-slate-600">·</span>
                        <span className="text-sky-400 font-semibold">
                          Target: {activeStep.targetDevice}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-white mt-0.5 leading-snug">
                        {activeStep.title}
                      </h4>
                    </div>
                    <span
                      className={`text-[10px] font-mono font-bold uppercase shrink-0 ${
                        isExecutingStep
                          ? 'text-sky-400'
                          : activeStepDone
                          ? 'text-emerald-400'
                          : 'text-amber-400'
                      }`}
                    >
                      {isExecutingStep
                        ? 'Running'
                        : activeStepDone
                        ? 'Completed'
                        : 'Pending'}
                    </span>
                  </div>

                  {/* Why We Do This Concept Note */}
                  <div className="p-2.5 rounded-lg bg-slate-950/90 border border-slate-800/80 space-y-0.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                      Why We Do This
                    </div>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      {activeStep.conceptNote}
                    </p>
                  </div>

                  {/* Declarative Step Action Spec (CLI / Desktop IP / VPN / DHCP) */}
                  {activeStep.commands && activeStep.commands.length > 0 ? (
                    <div className="rounded-lg border border-slate-800 bg-slate-950 overflow-hidden">
                      <div className="px-2.5 py-1.5 bg-slate-900/80 border-b border-slate-800 flex items-center justify-between">
                        <span className="text-[10px] font-mono text-slate-400">
                          {activeStep.targetDevice} CLI Commands
                        </span>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(activeStep.commands!.join('\n'));
                            setCopiedCmds(true);
                            setTimeout(() => setCopiedCmds(false), 1500);
                          }}
                          className="text-[10px] font-medium text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {copiedCmds ? (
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
                      <pre className="p-2.5 text-[11px] font-mono text-emerald-300 overflow-x-auto whitespace-pre leading-relaxed select-text">
                        {activeStep.commands.join('\n')}
                      </pre>
                    </div>
                  ) : activeStep.desktopIpConfig ? (
                    <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-[11px] font-mono text-sky-300 space-y-0.5">
                      <div>IP Address: {activeStep.desktopIpConfig.ip}</div>
                      <div>Subnet Mask: {activeStep.desktopIpConfig.mask}</div>
                      {activeStep.desktopIpConfig.gateway && (
                        <div>Default Gateway: {activeStep.desktopIpConfig.gateway}</div>
                      )}
                    </div>
                  ) : activeStep.vpnConnectConfig ? (
                    <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-[11px] font-mono text-indigo-300 space-y-0.5">
                      <div>VPN Gateway: {activeStep.vpnConnectConfig.serverIp}</div>
                      <div>Group: {activeStep.vpnConnectConfig.groupName}</div>
                      <div>User: {activeStep.vpnConnectConfig.username}</div>
                    </div>
                  ) : (
                    <div className="p-2.5 rounded-lg bg-indigo-950/30 border border-indigo-500/30 text-[11px] text-indigo-200 leading-relaxed">
                      {activeStep.hint}
                    </div>
                  )}

                  {/* Interactive Step Action Buttons */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {onExecuteLabStep && (
                      <button
                        onClick={handleRunSingleStep}
                        disabled={isExecutingStep}
                        className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Play className="w-3 h-3" />
                        <span>
                          {activeStep.targetActionType === 'verify'
                            ? 'Run Verification'
                            : isDesktopTarget
                            ? 'Apply Desktop Action'
                            : 'Run Step CLI'}
                        </span>
                      </button>
                    )}

                    {onFocusDeviceWindow && (
                      <button
                        onClick={() =>
                          onFocusDeviceWindow(
                            activeStep.targetDevice,
                            isDesktopTarget ? 'desktop' : 'cli'
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {isDesktopTarget ? (
                          <Monitor className="w-3.5 h-3.5 text-sky-400" />
                        ) : (
                          <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                        )}
                        <span>Open {activeStep.targetDevice}</span>
                      </button>
                    )}

                    {activeStep.verifyPing && onTriggerVerifyPing && (
                      <button
                        onClick={() =>
                          onTriggerVerifyPing(
                            activeStep.verifyPing!.srcDevice,
                            activeStep.verifyPing!.dstIp
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Activity className="w-3.5 h-3.5" />
                        <span>Trace Live Ping</span>
                      </button>
                    )}

                    <button
                      onClick={() => setShowStepHint((v) => !v)}
                      className="px-2 py-1.5 rounded-lg text-[11px] text-slate-400 hover:text-indigo-300 hover:bg-slate-800 flex items-center gap-1 transition-colors cursor-pointer ml-auto whitespace-nowrap shrink-0"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>Hint</span>
                    </button>
                  </div>

                  {showStepHint && (
                    <div className="p-2 rounded-lg bg-slate-950 border border-indigo-500/30 text-[11px] font-mono text-indigo-300 leading-relaxed">
                      {activeStep.hint}
                    </div>
                  )}

                  {/* Live Animated Execution Console */}
                  {liveTranscript && (
                    <div className="rounded-lg border border-sky-500/30 bg-black p-2.5 space-y-1">
                      <div className="text-[10px] font-mono text-sky-400 uppercase flex items-center justify-between">
                        <span>Live Simulation Transcript ({activeStep.targetDevice})</span>
                      </div>
                      <pre
                        ref={transcriptBoxRef}
                        className="text-[10px] font-mono text-emerald-300 whitespace-pre-wrap max-h-36 overflow-y-auto leading-relaxed"
                      >
                        {liveTranscript}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1">
                  Live Grading Rubric
                </div>

                {validation.criteria.map((crit, idx) => {
                  const isPassed = crit.passed;
                  const isHintOpen = showHintId === `hint_${idx}`;

                  return (
                    <div
                      key={idx}
                      className={`p-2.5 rounded-xl border text-xs transition-colors ${
                        isPassed
                          ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-200'
                          : 'bg-slate-900/80 border-slate-800 text-slate-300'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <div className="mt-0.5 shrink-0">
                          {isPassed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <Clock className="w-4 h-4 text-amber-400/80" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className={`font-semibold ${
                                isPassed ? 'text-emerald-300' : 'text-slate-200'
                              }`}
                            >
                              {crit.name}
                            </span>
                            <button
                              onClick={() =>
                                setShowHintId(isHintOpen ? null : `hint_${idx}`)
                              }
                              className="text-slate-500 hover:text-indigo-400 text-[10px] flex items-center gap-0.5 shrink-0 cursor-pointer"
                              title="View Guidance Hint"
                            >
                              <HelpCircle className="w-3 h-3" />
                              <span>Hint</span>
                            </button>
                          </div>

                          {isHintOpen && (
                            <div className="mt-2 p-2 rounded-lg bg-slate-950 border border-indigo-500/30 text-[11px] font-mono text-indigo-300 leading-relaxed">
                              {crit.message}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </>
            )}

            {/* Quick Actions Footer */}
            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
              <button
                onClick={onOpenLabGuide}
                className="px-2.5 py-1.5 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-300 text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Curriculum</span>
              </button>

              {onRequestAiHint && !is100Percent && (
                <button
                  onClick={() => {
                    const failed = validation.criteria
                      .filter((c) => !c.passed)
                      .map((c) => c.name);
                    onRequestAiHint(lab.title, failed);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 text-purple-300 text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI TAC Hint</span>
                </button>
              )}

              <button
                onClick={() => {
                  stopDemoPlayback();
                  onResetLab();
                  setLiveTranscript('');
                  setSelectedStepIdx(0);
                  setHasCelebrated(false);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold flex items-center gap-1.5 transition-colors ml-auto cursor-pointer whitespace-nowrap shrink-0"
                title="Reset topology to initial lab state"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
