import React from 'react';
import { X, Maximize2, Minimize2 } from 'lucide-react';

interface CompactHudDockProps {
  title: string;
  subtitle?: string;
  badge?: string;
  icon?: React.ReactNode;
  onExpand?: () => void;
  onClose: () => void;
  children: React.ReactNode;
}

export const CompactHudDock: React.FC<CompactHudDockProps> = ({
  title,
  subtitle,
  badge,
  icon,
  onExpand,
  onClose,
  children,
}) => {
  return (
    <aside
      aria-label={title}
      className="fixed top-12 right-3 bottom-10 w-96 bg-slate-900/95 border border-slate-700/80 rounded-xl shadow-2xl backdrop-blur-md flex flex-col z-40 overflow-hidden select-none animate-in fade-in slide-in-from-right-3 duration-200"
    >
      {/* Header Bar */}
      <div className="px-3.5 py-2.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2 truncate">
          {icon && <span className="text-sky-400 shrink-0">{icon}</span>}
          <div className="truncate">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-white truncate">{title}</span>
              {badge && (
                <span className="px-1.5 py-0.2 rounded bg-sky-500/20 border border-sky-500/30 text-sky-300 text-[9px] font-mono font-bold">
                  {badge}
                </span>
              )}
            </div>
            {subtitle && <div className="text-[10px] text-slate-400 truncate">{subtitle}</div>}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {onExpand && (
            <button
              onClick={onExpand}
              className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition-colors"
              title="Expand to Full Dialog Window"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition-colors"
            title="Close Panel"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Dock Content Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 custom-scrollbar text-slate-200">
        {children}
      </div>
    </aside>
  );
};
