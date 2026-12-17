import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search } from 'lucide-react';
import { removeDiacritics } from '../utils/erpLogic';

export interface SelectOption {
  value: string;
  label: string;
  subLabel?: string;
}

interface SearchableSelectProps {
  id?: string;
  ariaLabel?: string;
  value: string;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  compact?: boolean;
  active?: boolean;
  onChange: (value: string) => void;
  className?: string;
}

export const SearchableSelect: React.FC<SearchableSelectProps> = ({
  id,
  ariaLabel,
  value,
  options,
  placeholder = '-- Chọn --',
  disabled = false,
  compact = false,
  active = false,
  onChange,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [coords, setCoords] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 240,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const selectedOption = useMemo(
    () => options.find((o) => o.value === value),
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = removeDiacritics(query.trim());
    if (!q) return options;
    return options.filter(
      (o) =>
        removeDiacritics(o.label).includes(q) ||
        (o.subLabel && removeDiacritics(o.subLabel).includes(q))
    );
  }, [options, query]);

  const updatePosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const panelWidth = Math.min(Math.max(rect.width, 240), window.innerWidth - 24);
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - panelWidth - 12));
    const estHeight = 252;
    const spaceBelow = window.innerHeight - rect.bottom;
    const top =
      spaceBelow < estHeight && rect.top > estHeight
        ? Math.max(10, rect.top - estHeight - 6)
        : rect.bottom + 6;
    setCoords({ top, left, width: panelWidth });
  };

  useLayoutEffect(() => {
    if (open) {
      updatePosition();
      setQuery('');
      setTimeout(() => searchRef.current?.focus(), 10);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        triggerRef.current?.contains(e.target as Node) ||
        panelRef.current?.contains(e.target as Node)
      ) {
        return;
      }
      setOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const handleScroll = (e: Event) => {
      if (panelRef.current?.contains(e.target as Node)) return;
      setOpen(false);
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey, true);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', handleScroll, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey, true);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [open]);

  const displayLabel = selectedOption ? selectedOption.label : placeholder;
  const isPlaceholder = !selectedOption || value === '';

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel || placeholder}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={`inline-flex items-center justify-between gap-2 w-full rounded-lg border text-left transition-colors ${
          compact ? 'h-9 px-3 text-[13px]' : 'h-10 px-3 text-[13.5px]'
        } ${
          disabled
            ? 'bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed'
            : active
              ? 'bg-[#EFF6FF] border-[#93C5FD] text-[#0066CC] font-medium'
              : 'bg-white border-slate-300 text-slate-900 hover:border-slate-400'
        } ${open ? 'border-[#0066CC] ring-2 ring-[#0066CC]/15' : ''} ${className}`}
      >
        <span
          className={`truncate ${
            isPlaceholder && !active ? 'text-slate-400 font-normal' : ''
          }`}
        >
          {displayLabel}
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-[#0066CC]' : 'text-slate-400'
          }`}
        />
      </button>

      {open &&
        createPortal(
          <div
            ref={panelRef}
            role="listbox"
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: coords.width,
              zIndex: 200,
            }}
            className="bg-white border border-slate-200 rounded-xl shadow-[0_16px_40px_-10px_rgba(15,23,42,0.2)] overflow-hidden flex flex-col"
          >
            <div className="p-2 border-b border-slate-100 bg-slate-50/70 flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && filteredOptions.length > 0) {
                    e.preventDefault();
                    onChange(filteredOptions[0].value);
                    setOpen(false);
                  }
                }}
                placeholder="Tìm nhanh..."
                className="w-full bg-white border border-slate-200 rounded-md px-2.5 py-1.5 text-[13px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0066CC]"
              />
            </div>

            {/* Max 5 items visible (5 * 38px = 190px), 6th scrolls smoothly */}
            <div className="max-h-[198px] overflow-y-auto asa-scroll p-1">
              {filteredOptions.length === 0 ? (
                <div className="py-5 px-3 text-center text-xs text-slate-400">
                  Không tìm thấy kết quả phù hợp
                </div>
              ) : (
                filteredOptions.map((opt) => {
                  const selected = opt.value === value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      className={`w-full min-h-[38px] px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 text-left text-[13px] transition-colors ${
                        selected
                          ? 'bg-[#EFF6FF] text-[#0066CC] font-semibold'
                          : 'text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <span className="truncate flex-1">
                        {opt.label}
                        {opt.subLabel ? (
                          <span className="text-xs text-slate-400 font-normal ml-1.5">
                            · {opt.subLabel}
                          </span>
                        ) : null}
                      </span>
                      {selected ? <Check className="w-3.5 h-3.5 shrink-0 text-[#0066CC]" /> : null}
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
