import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationBarProps {
  totalItems: number;
  currentPage: number;
  pageSize: number;
  unitLabel: string;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

export const PaginationBar: React.FC<PaginationBarProps> = ({
  totalItems,
  currentPage,
  pageSize,
  unitLabel,
  onPageChange,
  onPageSizeChange,
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const start = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const end = Math.min(safePage * pageSize, totalItems);

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <div className="px-3.5 sm:px-5 py-3 border-t border-slate-200 bg-white flex items-center justify-between gap-2.5 flex-wrap shrink-0">
      <div className="flex items-center gap-2.5 text-xs text-slate-600 tabular-nums">
        <span>
          {totalItems > 0
            ? `${start}–${end} / ${totalItems} ${unitLabel}`
            : `0 ${unitLabel}`}
        </span>
        <select
          aria-label="Số dòng mỗi trang"
          value={pageSize}
          onChange={(e) => onPageSizeChange(Number(e.target.value))}
          className="h-9 md:h-8 rounded-lg md:rounded-md border border-slate-200 bg-slate-50 px-2 text-xs font-medium text-slate-700 outline-none focus:border-[#0066CC]"
        >
          <option value={6}>6 / trang</option>
          <option value={10}>10 / trang</option>
          <option value={20}>20 / trang</option>
        </select>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label="Trang trước"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          className="w-9 h-9 md:w-8 md:h-8 rounded-lg md:rounded-md inline-flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            className={`min-w-[36px] md:min-w-[32px] h-9 md:h-8 px-2 rounded-lg md:rounded-md text-xs font-semibold tabular-nums transition-colors ${
              p === safePage
                ? 'bg-[#0066CC] text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {p}
          </button>
        ))}

        <button
          type="button"
          aria-label="Trang sau"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          className="w-9 h-9 md:w-8 md:h-8 rounded-lg md:rounded-md inline-flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

/* Clean, zero-pill semantic status typography */
export const StatusLabel: React.FC<{ status: string }> = ({ status }) => {
  const tone = (() => {
    if (status === 'Đã thanh toán' || status === 'Đã cọc' || status === 'Đã thu' || status === 'Hoàn tất' || status === 'Disable') {
      return 'text-emerald-700';
    }
    if (status === 'Active') {
      return 'text-[#0066CC]';
    }
    if (status === 'Đã sử dụng') {
      return 'text-slate-500';
    }
    return 'text-amber-700';
  })();

  return (
    <span className={`inline-block text-[12.5px] font-semibold whitespace-nowrap ${tone}`}>
      {status}
    </span>
  );
};

interface KpiItem {
  label: string;
  value: string;
  sub?: string;
  accent?: boolean;
}

export const KpiStrip: React.FC<{ items: KpiItem[] }> = ({ items }) => (
  <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-2 lg:grid-cols-4 overflow-hidden shrink-0">
    {items.map((item, idx) => (
      <div
        key={item.label}
        className={`px-4 py-3 flex flex-col gap-0.5 ${
          idx % 2 === 1 ? 'border-l border-slate-200' : ''
        } ${idx >= 2 ? 'border-t border-slate-200 lg:border-t-0' : ''} ${
          idx > 0 ? 'lg:border-l lg:border-slate-200' : ''
        }`}
      >
        <span className="text-[11.5px] font-medium text-slate-500 truncate">{item.label}</span>
        <span
          className={`text-lg font-bold tracking-tight tabular-nums leading-snug ${
            item.accent ? 'text-[#0066CC]' : 'text-slate-900'
          }`}
        >
          {item.value}
        </span>
        {item.sub ? <span className="text-[11.5px] text-slate-500 truncate">{item.sub}</span> : null}
      </div>
    ))}
  </div>
);
