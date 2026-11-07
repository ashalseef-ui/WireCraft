import React from 'react';
import { useDraggable } from '../hooks/useDraggable';
import {
  AlertTriangle,
  Save,
  Trash2,
  X,
  ShieldAlert,
  ArrowRight,
  CheckCircle,
} from 'lucide-react';

interface UnsavedChangesModalProps {
  isOpen: boolean;
  actionTitle: string;
  deviceCount: number;
  linkCount: number;
  promptOnUnsaved: boolean;
  onTogglePromptOnUnsaved: (enabled: boolean) => void;
  onSaveAndProceed: () => void;
  onDiscardAndProceed: () => void;
  onCancel: () => void;
}

export const UnsavedChangesModal: React.FC<UnsavedChangesModalProps> = ({
  isOpen,
  actionTitle,
  deviceCount,
  linkCount,
  promptOnUnsaved,
  onTogglePromptOnUnsaved,
  onSaveAndProceed,
  onDiscardAndProceed,
  onCancel,
}) => {
  const { position, handleMouseDown } = useDraggable();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div
        style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
        className="bg-slate-900 border border-amber-500/40 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden flex flex-col text-slate-100 select-none animate-in zoom-in-95 duration-150"
      >
        {/* Draggable Header */}
        <div
          onMouseDown={handleMouseDown}
          className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60 cursor-grab active:cursor-grabbing"
        >
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400">
              <AlertTriangle className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white leading-tight">
                Unsaved Topology Changes
              </h2>
              <span className="text-[10px] font-mono text-amber-400/90">
                Data Loss Protection Guard
              </span>
            </div>
          </div>
          <button
            onClick={onCancel}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            title="Cancel and keep workspace"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 space-y-4 text-xs font-sans">
          <p className="text-slate-300 leading-relaxed">
            You are about to <strong className="text-amber-300 font-semibold">{actionTitle}</strong>.
            Your current topology has unsaved modifications that will be permanently discarded.
          </p>

          {/* Topology Stats Pill */}
          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-around font-mono text-center">
            <div>
              <div className="text-[10px] text-slate-400 uppercase">Active Devices</div>
              <div className="text-base font-bold text-sky-400">{deviceCount}</div>
            </div>
            <div className="h-6 w-[1px] bg-slate-800" />
            <div>
              <div className="text-[10px] text-slate-400 uppercase">Configured Links</div>
              <div className="text-base font-bold text-emerald-400">{linkCount}</div>
            </div>
            <div className="h-6 w-[1px] bg-slate-800" />
            <div>
              <div className="text-[10px] text-slate-400 uppercase">Status</div>
              <div className="text-xs font-bold text-amber-400">Unsaved</div>
            </div>
          </div>

          {/* Toggle Option Checkbox */}
          <label className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-slate-800/40 cursor-pointer transition-colors text-[11px] text-slate-400 select-none">
            <input
              type="checkbox"
              checked={promptOnUnsaved}
              onChange={(e) => onTogglePromptOnUnsaved(e.target.checked)}
              className="rounded bg-slate-800 border-slate-700 text-sky-500 focus:ring-0 cursor-pointer"
            />
            <span>Keep Prompting for unsaved data (Toggleable in File Menu)</span>
          </label>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 bg-slate-950/80 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2">
          <button
            onClick={onCancel}
            className="w-full sm:w-auto px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer text-center"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={onDiscardAndProceed}
              className="flex-1 sm:flex-none px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 border border-rose-500/40 transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Discard & Proceed
            </button>

            <button
              onClick={onSaveAndProceed}
              className="flex-1 sm:flex-none px-4 py-1.5 rounded-lg text-xs font-bold bg-sky-500 hover:bg-sky-400 text-slate-950 shadow-lg shadow-sky-500/20 transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              Save JSON & Proceed
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
