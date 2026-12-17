import React, { useEffect, useRef, useState } from 'react';
import { LayoutGrid, Plus, SlidersHorizontal, Table2, X } from 'lucide-react';

/* Reusable Touch Bottom Sheet for mobile filter drawer */
interface BottomSheetProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  open,
  title,
  subtitle,
  onClose,
  footer,
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-end md:items-center justify-center md:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="w-full md:max-w-lg max-h-[85dvh] bg-white rounded-t-3xl md:rounded-2xl border-t md:border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="md:hidden pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1.5 rounded-full bg-slate-300" />
        </div>

        <div className="px-5 pt-2 md:pt-4 pb-3 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="text-[16px] font-bold text-slate-900 truncate">{title}</h2>
            {subtitle ? <p className="text-xs text-slate-500 mt-0.5 truncate">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            aria-label="Đóng"
            onClick={onClose}
            className="w-10 h-10 -mr-1.5 rounded-full inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto asa-scroll px-5 py-4 space-y-4">
          {children}
        </div>

        {footer ? (
          <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50/80 shrink-0">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
};

/* Mobile/Tablet Filter Drawer Trigger Button */
export const FilterSheetButton: React.FC<{
  activeCount: number;
  onClick: () => void;
}> = ({ activeCount, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label="Mở bộ lọc"
    className={`h-11 px-3.5 rounded-xl border text-[13px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
      activeCount > 0
        ? 'bg-[#EFF6FF] border-[#93C5FD] text-[#0066CC]'
        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
    }`}
  >
    <SlidersHorizontal className="w-4 h-4 shrink-0" />
    <span>Lọc</span>
    {activeCount > 0 ? (
      <span className="w-5 h-5 rounded-full bg-[#0066CC] text-white text-[11px] font-bold inline-flex items-center justify-center tabular-nums">
        {activeCount}
      </span>
    ) : null}
  </button>
);

/* Tablet View Switcher: Touch Cards vs Table (md:inline-flex lg:hidden) */
export const TabletViewToggle: React.FC<{
  mode: 'cards' | 'table';
  onChange: (mode: 'cards' | 'table') => void;
}> = ({ mode, onChange }) => (
  <div
    role="group"
    aria-label="Chế độ hiển thị"
    className="hidden md:inline-flex lg:hidden items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 shrink-0"
  >
    <button
      type="button"
      onClick={() => onChange('cards')}
      aria-pressed={mode === 'cards'}
      className={`h-8 px-2.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
        mode === 'cards' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
      }`}
    >
      <LayoutGrid className="w-3.5 h-3.5" />
      <span>Thẻ</span>
    </button>
    <button
      type="button"
      onClick={() => onChange('table')}
      aria-pressed={mode === 'table'}
      className={`h-8 px-2.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
        mode === 'table' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
      }`}
    >
      <Table2 className="w-3.5 h-3.5" />
      <span>Bảng</span>
    </button>
  </div>
);

/* Primary Action Bar that smoothly reveals a bottom-right floating CTA on mobile when scrolled out of view */
export const PrimaryActionBarWithMobileFab: React.FC<{
  label: string;
  onClick: () => void;
  hideFloating?: boolean;
}> = ({ label, onClick, hideFloating = false }) => {
  const barRef = useRef<HTMLDivElement>(null);
  const [barOutOfView, setBarOutOfView] = useState(false);

  useEffect(() => {
    const el = barRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setBarOutOfView(!entry.isIntersecting && entry.boundingClientRect.top < 60);
      },
      {
        root: null,
        rootMargin: '-48px 0px 0px 0px',
        threshold: 0.1,
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const showFab = barOutOfView && !hideFloating;

  return (
    <>
      <div
        ref={barRef}
        className="bg-white border border-slate-200 rounded-xl p-2.5 flex items-center justify-start gap-2 shrink-0"
      >
        <button
          type="button"
          onClick={onClick}
          aria-label={label}
          className="h-10 md:h-9 px-3.5 md:px-4 rounded-xl md:rounded-lg bg-[#0066CC] text-white text-[13px] font-semibold hover:bg-[#0052A3] active:scale-[0.98] inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{label}</span>
        </button>
      </div>

      {/* Mobile Floating Action Button (bottom-right when scrolled past top action bar) */}
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        aria-hidden={!showFab}
        tabIndex={showFab ? 0 : -1}
        data-testid="mobile-scroll-fab"
        className={`md:hidden fixed bottom-5 right-4 z-30 h-12 px-4 rounded-2xl bg-[#0066CC] text-white text-[13.5px] font-semibold shadow-[0_12px_28px_-6px_rgba(0,102,204,0.55)] hover:bg-[#0052A3] active:scale-[0.96] inline-flex items-center gap-1.5 whitespace-nowrap transition-all duration-200 ease-out ${
          showFab
            ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
            : 'opacity-0 translate-y-3 scale-95 pointer-events-none'
        }`}
      >
        <Plus className="w-4 h-4 shrink-0" />
        <span>{label}</span>
      </button>
    </>
  );
};
