import React, { useEffect, useState } from 'react';
import { Plus, RefreshCw, Trash2 } from 'lucide-react';
import type { MoneyEntryRow, Voucher } from '../../types/erp';
import type { PaymentSummaryResult } from '../../utils/erpLogic';
import { formatDateVN, formatDotInput, formatMoney, parseDotInput } from '../../utils/erpLogic';

export interface UnpaidOrderOption {
  code: string;
  date: string;
  totalSell: number;
  note: string;
}

interface PaymentVoucherSectionProps {
  isReadOnly: boolean;
  voucher: Voucher | null;
  partner: string;
  date: string;
  note: string;
  availableDeposits: Voucher[];
  availableReceipts: Voucher[];
  unpaidOrders: UnpaidOrderOption[];
  selectedDepositIds: number[];
  selectedReceiptIds: number[];
  selectedOrderCodes: string[];
  paidRows: MoneyEntryRow[];
  docsFetched: boolean;
  paymentSummary: PaymentSummaryResult;
  surplusAction: 'new_deposit' | 'refund_disburse';
  onToggleDeposit: (id: number) => void;
  onToggleAllDeposits: () => void;
  onToggleReceipt: (id: number) => void;
  onToggleAllReceipts: () => void;
  onToggleOrder: (code: string) => void;
  onToggleAllOrders: () => void;
  onReloadDocs: () => boolean;
  onChangePaidRows: React.Dispatch<React.SetStateAction<MoneyEntryRow[]>>;
  onChangeNote: (val: string) => void;
  onChangeSurplusAction: (val: 'new_deposit' | 'refund_disburse') => void;
  onClearError: () => void;
}

function formatCurrentTimeHHMM(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export const PaymentSummaryBoxes: React.FC<{
  goodsTotal: number;
  selectedDocsTotal: number;
  amountToPay: number;
  totalMoney: number;
  diffVal: number;
  variant?: 'desktop-footer' | 'mobile-inline';
  accent?: 'blue' | 'rust';
}> = ({
  goodsTotal,
  selectedDocsTotal,
  amountToPay,
  totalMoney,
  diffVal,
  variant = 'desktop-footer',
  accent = 'blue',
}) => {
  const isDesktop = variant === 'desktop-footer';
  const isRust = accent === 'rust';
  return (
    <div
      data-testid={isDesktop ? 'payment-summary-desktop' : 'payment-summary-mobile'}
      className={
        isDesktop
          ? 'grid grid-cols-4 divide-x divide-slate-200 border border-slate-200 rounded-xl overflow-hidden bg-white w-full lg:w-auto lg:min-w-[660px]'
          : 'grid grid-cols-2 border border-slate-200 rounded-xl overflow-hidden bg-white w-full'
      }
    >
      <div className="px-3.5 py-2.5 min-w-0 flex flex-col justify-between">
        <div className="text-[11px] font-medium text-slate-500 leading-snug">
          Tổng tiền hàng
        </div>
        <div className="text-[15px] font-bold text-slate-900 tabular-nums text-right mt-1 truncate">
          {formatDotInput(goodsTotal) || '0'}
        </div>
      </div>

      <div className="px-3.5 py-2.5 min-w-0 flex flex-col justify-between">
        <div className="text-[11px] font-medium text-slate-500 leading-snug">
          Tổng tiền phiếu đã chọn
        </div>
        <div className="text-[15px] font-bold text-slate-900 tabular-nums text-right mt-1 truncate">
          {formatDotInput(selectedDocsTotal) || '0'}
        </div>
      </div>

      <div className="px-3.5 py-2.5 min-w-0 flex flex-col justify-between">
        <div className="text-[11px] font-medium text-slate-500 leading-snug">
          Tiền phải thanh toán
        </div>
        <div className="text-[15px] font-bold text-slate-900 tabular-nums text-right mt-1 truncate">
          {formatDotInput(amountToPay) || '0'}
        </div>
      </div>

      <div
        className={`px-3.5 py-2.5 min-w-0 flex flex-col justify-between ${
          isRust ? 'bg-[#FEF2EE]' : 'bg-[#EFF6FF]'
        }`}
      >
        <div className="text-[11px] font-semibold text-slate-600 leading-snug whitespace-nowrap">
          Tổng tiền
        </div>
        <div className="text-right mt-1">
          <div
            className={`text-[15.5px] font-bold tabular-nums truncate ${
              isRust ? 'text-[#9A3412]' : 'text-[#0066CC]'
            }`}
          >
            {formatDotInput(totalMoney) || '0'}
          </div>
          {diffVal !== 0 && (
            <div
              className={`text-[10.5px] font-semibold tabular-nums truncate mt-0.5 ${
                diffVal > 0 ? 'text-emerald-600' : 'text-red-600'
              }`}
            >
              {diffVal > 0
                ? `Dư +${formatDotInput(diffVal)}`
                : `Thiếu ${formatDotInput(Math.abs(diffVal))}`}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const PaymentVoucherSection: React.FC<PaymentVoucherSectionProps> = ({
  isReadOnly,
  voucher,
  partner,
  date,
  note,
  availableDeposits,
  availableReceipts,
  unpaidOrders,
  selectedDepositIds,
  selectedReceiptIds,
  selectedOrderCodes,
  paidRows,
  docsFetched,
  paymentSummary,
  surplusAction,
  onToggleDeposit,
  onToggleAllDeposits,
  onToggleReceipt,
  onToggleAllReceipts,
  onToggleOrder,
  onToggleAllOrders,
  onReloadDocs,
  onChangePaidRows,
  onChangeNote,
  onChangeSurplusAction,
  onClearError,
}) => {
  const [lastUpdated, setLastUpdated] = useState<string>(() => formatCurrentTimeHHMM());

  useEffect(() => {
    setLastUpdated(formatCurrentTimeHHMM());
  }, [partner, availableDeposits.length, availableReceipts.length, unpaidOrders.length]);

  const handleReload = () => {
    const ok = onReloadDocs();
    if (ok) {
      setLastUpdated(formatCurrentTimeHHMM());
    }
  };

  const handleAddDirectRow = () => {
    onChangePaidRows((prev) => [...prev, { date, amount: 0, note: '' }]);
    onClearError();
  };

  // Group subtotals
  const directRowsToRender: MoneyEntryRow[] = isReadOnly
    ? voucher?.customerPaidAmounts && voucher.customerPaidAmounts.length > 0
      ? voucher.customerPaidAmounts
      : (voucher?.customerPaidAmount || 0) > 0
        ? [{ date: voucher?.date || date, amount: voucher?.customerPaidAmount || 0, note: '' }]
        : []
    : paidRows;

  const directTotal = directRowsToRender.reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const selectedDepSum = isReadOnly
    ? voucher?.depositApplied || 0
    : paymentSummary.depSum;
  const selectedRecSum = isReadOnly
    ? voucher?.receiptApplied || 0
    : paymentSummary.recSum;
  const selectedOrdSum = isReadOnly
    ? voucher?.amount || 0
    : paymentSummary.paySum;

  const leftColGrandTotal = directTotal + selectedDepSum + selectedRecSum;
  const rightColGrandTotal = selectedOrdSum;

  // Summary metrics
  const goodsTotal = selectedOrdSum;
  const selectedDocsTotal = selectedDepSum + selectedRecSum;
  const amountToPay = Math.max(0, goodsTotal - selectedDocsTotal);
  const totalMoney = leftColGrandTotal;
  const diffVal = isReadOnly ? voucher?.diff || 0 : paymentSummary.netBalance;

  const allDepositsSelected =
    availableDeposits.length > 0 && selectedDepositIds.length === availableDeposits.length;
  const allReceiptsSelected =
    availableReceipts.length > 0 && selectedReceiptIds.length === availableReceipts.length;
  const allOrdersSelected =
    unpaidOrders.length > 0 && selectedOrderCodes.length === unpaidOrders.length;

  const viewDeposits = voucher?.appliedDeposits || [];
  const viewReceipts = voucher?.appliedReceipts || [];
  const viewOrders = voucher?.paidOrders || [];

  return (
    <div className="space-y-3 lg:flex-1 lg:min-h-0 lg:flex lg:flex-col lg:space-y-0 lg:gap-3">
      {/* Section Title + Color Legend */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="w-1 h-4 rounded-full bg-[#2563EB] shrink-0" aria-hidden="true" />
          <h3 className="text-[13px] font-bold tracking-wide text-slate-900 uppercase">
            Phiếu thanh toán
          </h3>
        </div>
        <div className="flex items-center gap-3 flex-wrap text-[12px] font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[3px] bg-emerald-600 shrink-0" aria-hidden="true" />
            <span>Đặt cọc</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[3px] bg-[#2563EB] shrink-0" aria-hidden="true" />
            <span>Phiếu thu</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[3px] bg-amber-500 shrink-0" aria-hidden="true" />
            <span>Phiếu bán hàng</span>
          </span>
        </div>
      </div>

      {/* Unified Grouped Ledger Table */}
      <div
        data-testid="payment-unified-table"
        className="border border-slate-200 rounded-xl overflow-hidden bg-white lg:flex-1 lg:min-h-0 lg:flex lg:flex-col"
      >
        {/* ================= DESKTOP TABLE (>= lg) ================= */}
        <div className="hidden lg:block lg:flex-1 lg:min-h-0 overflow-y-auto asa-scroll">
          <table className="w-full border-collapse text-[13px]">
            <thead className="sticky top-0 z-20 bg-slate-50/95">
              <tr className="border-b border-slate-200 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                <th className="py-2.5 pl-4 pr-3 text-left">Diễn giải</th>
                <th className="py-2.5 px-3 text-center w-40">Ngày</th>
                <th className="py-2.5 px-3 text-right w-44">Số tiền</th>
                <th className="py-2.5 px-3 text-right w-44">Tổng tiền chọn</th>
                <th className="py-2.5 pl-2 pr-4 text-center w-16">Chọn</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {/* GROUP 1: Direct Customer Cash Entries (Thu trực tiếp) */}
              {(!isReadOnly || directRowsToRender.length > 0) && (
                <>
                  <tr className="bg-[#F1F6FE] border-y border-blue-100/80 border-l-[3px] border-l-[#0066CC]">
                    <td colSpan={2} className="py-2 pl-3.5 pr-3">
                      <span className="text-[11.5px] font-bold tracking-wide text-[#0052A3] uppercase">
                        Thu trực tiếp
                      </span>
                    </td>
                    <td className="py-2 px-3 text-right font-bold text-[#2563EB] tabular-nums">
                      {formatDotInput(directTotal) || '0'}
                    </td>
                    <td className="py-2 px-3 text-right text-slate-400 tabular-nums">—</td>
                    <td className="py-2 pl-2 pr-4" />
                  </tr>

                  {directRowsToRender.map((row, idx) => (
                    <tr key={`d-cash-${idx}`} className="bg-white">
                      <td className="py-2.5 pl-4 pr-3">
                        {isReadOnly ? (
                          <span className="text-slate-700 font-medium">
                            {row.note || 'Khách thanh toán trực tiếp'}
                          </span>
                        ) : (
                          <input
                            type="text"
                            aria-label={`Diễn giải thanh toán dòng ${idx + 1}`}
                            value={row.note}
                            onChange={(e) =>
                              onChangePaidRows((prev) =>
                                prev.map((r, i) => (i === idx ? { ...r, note: e.target.value } : r))
                              )
                            }
                            placeholder="Diễn giải"
                            className="w-full max-w-[300px] h-9 px-3 rounded-lg border border-slate-200 bg-white text-[13px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
                          />
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        {isReadOnly ? (
                          <span className="text-slate-600 tabular-nums">
                            {formatDateVN(row.date)}
                          </span>
                        ) : (
                          <input
                            type="date"
                            aria-label={`Ngày thanh toán dòng ${idx + 1}`}
                            value={row.date}
                            onChange={(e) =>
                              onChangePaidRows((prev) =>
                                prev.map((r, i) => (i === idx ? { ...r, date: e.target.value } : r))
                              )
                            }
                            className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-[13px] text-slate-800 tabular-nums outline-none focus:border-[#2563EB]"
                          />
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {isReadOnly ? (
                          <span className="font-bold text-slate-900 tabular-nums">
                            {formatDotInput(row.amount) || '0'}
                          </span>
                        ) : (
                          <input
                            type="text"
                            inputMode="numeric"
                            aria-label={`Số tiền thanh toán dòng ${idx + 1}`}
                            value={formatDotInput(row.amount)}
                            onChange={(e) => {
                              const val = parseDotInput(e.target.value);
                              onChangePaidRows((prev) =>
                                prev.map((r, i) => (i === idx ? { ...r, amount: val } : r))
                              );
                              onClearError();
                            }}
                            placeholder="0"
                            className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-right font-semibold text-[13px] text-slate-900 tabular-nums outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
                          />
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-400 tabular-nums">—</td>
                      <td className="py-2.5 pl-2 pr-4 text-center">
                        {!isReadOnly && paidRows.length > 1 && (
                          <button
                            type="button"
                            aria-label={`Xoá dòng thanh toán ${idx + 1}`}
                            onClick={() =>
                              onChangePaidRows((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}

                  {!isReadOnly && (
                    <tr className="bg-white">
                      <td colSpan={5} className="py-2.5 pl-4 pr-4">
                        <button
                          type="button"
                          onClick={handleAddDirectRow}
                          className="h-8 px-3 rounded-lg border border-slate-200 bg-white text-[12.5px] font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 inline-flex items-center gap-1.5 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Thêm thanh toán</span>
                        </button>
                      </td>
                    </tr>
                  )}
                </>
              )}

              {/* GROUP 2: ĐẶT CỌC (Emerald) */}
              {(!isReadOnly ? docsFetched && Boolean(partner) : viewDeposits.length > 0) && (
                <>
                  <tr
                    data-testid="group-header-deposit"
                    className="bg-emerald-50/70 border-y border-emerald-200/70 border-l-[3px] border-l-emerald-600"
                  >
                    <td colSpan={2} className="py-2 pl-3.5 pr-3">
                      <div className="inline-flex items-center gap-2">
                        <span className="text-[11.5px] font-bold tracking-wide text-emerald-800 uppercase">
                          Đặt cọc
                        </span>
                        <span className="text-[11.5px] font-medium text-emerald-800/80 tabular-nums">
                          {isReadOnly
                            ? `${viewDeposits.length} phiếu`
                            : `${selectedDepositIds.length}/${availableDeposits.length} phiếu`}
                        </span>
                      </div>
                    </td>
                    <td className="py-2 px-3 text-right font-bold text-emerald-700 tabular-nums">
                      {formatDotInput(selectedDepSum) || '0'}
                    </td>
                    <td className="py-2 px-3 text-right text-slate-400 tabular-nums">—</td>
                    <td className="py-2 pl-2 pr-4 text-center">
                      {!isReadOnly && availableDeposits.length > 0 && (
                        <input
                          type="checkbox"
                          aria-label="Chọn tất cả phiếu đặt cọc"
                          checked={allDepositsSelected}
                          onChange={onToggleAllDeposits}
                          className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                        />
                      )}
                    </td>
                  </tr>

                  {isReadOnly ? (
                    viewDeposits.map((d) => (
                      <tr key={`vd-${d.code}`} className="bg-white">
                        <td className="py-2.5 pl-4 pr-3">
                          <div className="font-bold text-slate-900 font-mono text-[12.5px]">
                            {d.code}
                          </div>
                          {d.note ? (
                            <div className="text-[11.5px] text-slate-500 truncate max-w-[320px]">
                              {d.note}
                            </div>
                          ) : null}
                        </td>
                        <td className="py-2.5 px-3 text-center text-slate-600 tabular-nums">
                          {d.date}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-emerald-700 tabular-nums">
                          {formatDotInput(d.amount)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-400 tabular-nums">—</td>
                        <td className="py-2.5 pl-2 pr-4 text-center text-emerald-600 text-xs font-semibold">
                          ✓
                        </td>
                      </tr>
                    ))
                  ) : availableDeposits.length === 0 ? (
                    <tr className="bg-white">
                      <td colSpan={5} className="py-2.5 pl-4 pr-4 text-xs text-slate-400">
                        Không có phiếu đặt cọc khả dụng.
                      </td>
                    </tr>
                  ) : (
                    availableDeposits.map((d) => {
                      const checked = selectedDepositIds.includes(d.id);
                      return (
                        <tr
                          key={`ed-${d.id}`}
                          onClick={() => onToggleDeposit(d.id)}
                          className={`cursor-pointer transition-colors ${
                            checked ? 'bg-emerald-50/40' : 'bg-white hover:bg-slate-50/80'
                          }`}
                        >
                          <td className="py-2.5 pl-4 pr-3">
                            <div className="font-bold text-slate-900 font-mono text-[12.5px]">
                              {d.code}
                            </div>
                            {d.note ? (
                              <div className="text-[11.5px] text-slate-500 truncate max-w-[320px]">
                                {d.note}
                              </div>
                            ) : null}
                          </td>
                          <td className="py-2.5 px-3 text-center text-slate-600 tabular-nums whitespace-nowrap">
                            {d.dateLabel}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-slate-900 tabular-nums whitespace-nowrap">
                            {formatDotInput(d.amount)}
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-400 tabular-nums">—</td>
                          <td
                            className="py-2.5 pl-2 pr-4 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              aria-label={`Chọn phiếu đặt cọc ${d.code}`}
                              checked={checked}
                              onChange={() => onToggleDeposit(d.id)}
                              className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                            />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </>
              )}

              {/* GROUP 3: PHIẾU THU TIỀN (Blue) */}
              {(!isReadOnly ? docsFetched && Boolean(partner) : viewReceipts.length > 0) && (
                <>
                  <tr
                    data-testid="group-header-receipt"
                    className="bg-[#F1F6FE] border-y border-blue-200/70 border-l-[3px] border-l-[#0066CC]"
                  >
                    <td colSpan={2} className="py-2 pl-3.5 pr-3">
                      <div className="inline-flex items-center gap-2">
                        <span className="text-[11.5px] font-bold tracking-wide text-[#0052A3] uppercase">
                          Phiếu thu tiền
                        </span>
                        <span className="text-[11.5px] font-medium text-[#1D4ED8]/80 tabular-nums">
                          {isReadOnly
                            ? `${viewReceipts.length} phiếu`
                            : `${selectedReceiptIds.length}/${availableReceipts.length} phiếu`}
                        </span>
                      </div>
                    </td>
                    <td className="py-2 px-3 text-right font-bold text-[#2563EB] tabular-nums">
                      {formatDotInput(selectedRecSum) || '0'}
                    </td>
                    <td className="py-2 px-3 text-right text-slate-400 tabular-nums">—</td>
                    <td className="py-2 pl-2 pr-4 text-center">
                      {!isReadOnly && availableReceipts.length > 0 && (
                        <input
                          type="checkbox"
                          aria-label="Chọn tất cả phiếu thu tiền"
                          checked={allReceiptsSelected}
                          onChange={onToggleAllReceipts}
                          className="w-4 h-4 accent-[#2563EB] rounded cursor-pointer"
                        />
                      )}
                    </td>
                  </tr>

                  {isReadOnly ? (
                    viewReceipts.map((r) => (
                      <tr key={`vr-${r.code}`} className="bg-white">
                        <td className="py-2.5 pl-4 pr-3">
                          <div className="font-bold text-slate-900 font-mono text-[12.5px]">
                            {r.code}
                          </div>
                          {r.note ? (
                            <div className="text-[11.5px] text-slate-500 truncate max-w-[320px]">
                              {r.note}
                            </div>
                          ) : null}
                        </td>
                        <td className="py-2.5 px-3 text-center text-slate-600 tabular-nums">
                          {r.date}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-[#2563EB] tabular-nums">
                          {formatDotInput(r.amount)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-400 tabular-nums">—</td>
                        <td className="py-2.5 pl-2 pr-4 text-center text-[#2563EB] text-xs font-semibold">
                          ✓
                        </td>
                      </tr>
                    ))
                  ) : availableReceipts.length === 0 ? (
                    <tr className="bg-white">
                      <td colSpan={5} className="py-2.5 pl-4 pr-4 text-xs text-slate-400">
                        Không có phiếu thu tiền khả dụng.
                      </td>
                    </tr>
                  ) : (
                    availableReceipts.map((r) => {
                      const checked = selectedReceiptIds.includes(r.id);
                      return (
                        <tr
                          key={`er-${r.id}`}
                          onClick={() => onToggleReceipt(r.id)}
                          className={`cursor-pointer transition-colors ${
                            checked ? 'bg-[#EFF6FF]/65' : 'bg-white hover:bg-slate-50/80'
                          }`}
                        >
                          <td className="py-2.5 pl-4 pr-3">
                            <div className="font-bold text-slate-900 font-mono text-[12.5px]">
                              {r.code}
                            </div>
                            {r.note ? (
                              <div className="text-[11.5px] text-slate-500 truncate max-w-[320px]">
                                {r.note}
                              </div>
                            ) : null}
                          </td>
                          <td className="py-2.5 px-3 text-center text-slate-600 tabular-nums whitespace-nowrap">
                            {r.dateLabel}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-slate-900 tabular-nums whitespace-nowrap">
                            {formatDotInput(r.amount)}
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-400 tabular-nums">—</td>
                          <td
                            className="py-2.5 pl-2 pr-4 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              aria-label={`Chọn phiếu thu ${r.code}`}
                              checked={checked}
                              onChange={() => onToggleReceipt(r.id)}
                              className="w-4 h-4 accent-[#2563EB] rounded cursor-pointer"
                            />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </>
              )}

              {/* GROUP 4: PHIẾU BÁN HÀNG (Amber — Values in RIGHT column: Tổng tiền chọn) */}
              {(!isReadOnly ? docsFetched && Boolean(partner) : viewOrders.length > 0) && (
                <>
                  <tr
                    data-testid="group-header-order"
                    className="bg-amber-50/75 border-y border-amber-200/75 border-l-[3px] border-l-amber-500"
                  >
                    <td colSpan={2} className="py-2 pl-3.5 pr-3">
                      <div className="inline-flex items-center gap-2">
                        <span className="text-[11.5px] font-bold tracking-wide text-amber-800 uppercase">
                          Phiếu bán hàng
                        </span>
                        <span className="text-[11.5px] font-medium text-amber-800/85 tabular-nums">
                          {isReadOnly
                            ? `${viewOrders.length} phiếu`
                            : `${selectedOrderCodes.length}/${unpaidOrders.length} phiếu`}
                        </span>
                      </div>
                    </td>
                    <td className="py-2 px-3 text-right text-slate-400 tabular-nums">—</td>
                    <td className="py-2 px-3 text-right font-bold text-amber-700 tabular-nums">
                      {formatDotInput(selectedOrdSum) || '0'}
                    </td>
                    <td className="py-2 pl-2 pr-4 text-center">
                      {!isReadOnly && unpaidOrders.length > 0 && (
                        <input
                          type="checkbox"
                          aria-label="Chọn tất cả phiếu bán hàng"
                          checked={allOrdersSelected}
                          onChange={onToggleAllOrders}
                          className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                        />
                      )}
                    </td>
                  </tr>

                  {isReadOnly ? (
                    viewOrders.map((o) => (
                      <tr key={`vo-${o.code}`} className="bg-white">
                        <td className="py-2.5 pl-4 pr-3">
                          <div className="font-bold text-slate-900 font-mono text-[12.5px]">
                            {o.code}
                          </div>
                          {o.note ? (
                            <div className="text-[11.5px] text-slate-500 truncate max-w-[320px]">
                              {o.note}
                            </div>
                          ) : null}
                        </td>
                        <td className="py-2.5 px-3 text-center text-slate-600 tabular-nums">
                          {o.date}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-400 tabular-nums">—</td>
                        <td className="py-2.5 px-3 text-right font-bold text-amber-700 tabular-nums">
                          {formatDotInput(o.totalSell)}
                        </td>
                        <td className="py-2.5 pl-2 pr-4 text-center text-amber-600 text-xs font-semibold">
                          ✓
                        </td>
                      </tr>
                    ))
                  ) : unpaidOrders.length === 0 ? (
                    <tr className="bg-white">
                      <td colSpan={5} className="py-2.5 pl-4 pr-4 text-xs text-slate-400">
                        Không còn phiếu bán hàng chưa thanh toán.
                      </td>
                    </tr>
                  ) : (
                    unpaidOrders.map((o) => {
                      const checked = selectedOrderCodes.includes(o.code);
                      return (
                        <tr
                          key={`eo-${o.code}`}
                          onClick={() => onToggleOrder(o.code)}
                          className={`cursor-pointer transition-colors ${
                            checked ? 'bg-amber-50/45' : 'bg-white hover:bg-slate-50/80'
                          }`}
                        >
                          <td className="py-2.5 pl-4 pr-3">
                            <div className="font-bold text-slate-900 font-mono text-[12.5px]">
                              {o.code}
                            </div>
                            {o.note ? (
                              <div className="text-[11.5px] text-slate-500 truncate max-w-[320px]">
                                {o.note}
                              </div>
                            ) : null}
                          </td>
                          <td className="py-2.5 px-3 text-center text-slate-600 tabular-nums whitespace-nowrap">
                            {o.date}
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-400 tabular-nums">—</td>
                          <td className="py-2.5 px-3 text-right font-bold text-slate-900 tabular-nums whitespace-nowrap">
                            {formatDotInput(o.totalSell)}
                          </td>
                          <td
                            className="py-2.5 pl-2 pr-4 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              aria-label={`Chọn phiếu bán hàng ${o.code}`}
                              checked={checked}
                              onChange={() => onToggleOrder(o.code)}
                              className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                            />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </>
              )}

              {/* TỔNG CỘNG Row */}
              <tr className="bg-white border-t border-slate-200">
                <td className="py-2.5 pl-4 pr-3" />
                <td className="py-2.5 px-3 text-center text-[11.5px] font-semibold tracking-wide text-slate-500 uppercase">
                  Tổng cộng
                </td>
                <td className="py-2.5 px-3 text-right text-[13.5px] font-bold text-[#2563EB] tabular-nums">
                  {formatDotInput(leftColGrandTotal) || '0'}
                </td>
                <td className="py-2.5 px-3 text-right text-[13.5px] font-bold text-emerald-600 tabular-nums">
                  {formatDotInput(rightColGrandTotal) || '0'}
                </td>
                <td className="py-2.5 pl-2 pr-4" />
              </tr>
            </tbody>
          </table>
        </div>

        {/* ================= MOBILE & TABLET VERTICAL CARDS (< lg) ================= */}
        <div className="lg:hidden max-h-[420px] overflow-y-auto asa-scroll divide-y divide-slate-200">
          {/* Group 1: Thu trực tiếp */}
          {(!isReadOnly || directRowsToRender.length > 0) && (
            <div>
              <div className="px-3.5 py-2 bg-[#EEF4FF] flex items-center justify-between gap-2">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#2563EB] text-white text-[10.5px] font-bold tracking-wide uppercase">
                  Thu trực tiếp
                </span>
                <span className="text-[13px] font-bold text-[#2563EB] tabular-nums">
                  {formatDotInput(directTotal) || '0'}
                </span>
              </div>
              <div className="divide-y divide-slate-100 bg-white">
                {directRowsToRender.map((row, idx) => (
                  <div key={`m-cash-${idx}`} className="px-3.5 py-2.5 space-y-2">
                    {isReadOnly ? (
                      <>
                        <div className="flex items-center justify-between gap-2 text-[12.5px]">
                          <span className="font-medium text-slate-800 truncate">
                            {row.note || 'Khách thanh toán trực tiếp'}
                          </span>
                          <span className="text-slate-500 tabular-nums shrink-0">
                            {formatDateVN(row.date)}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-slate-100 text-[12px]">
                          <div>
                            <div className="text-[10.5px] text-slate-400">Số tiền</div>
                            <div className="font-bold text-[#2563EB] tabular-nums">
                              {formatDotInput(row.amount) || '0'}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-[10.5px] text-slate-400">Tổng tiền chọn</div>
                            <div className="text-slate-300">—</div>
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            aria-label={`Diễn giải thanh toán dòng ${idx + 1}`}
                            value={row.note}
                            onChange={(e) =>
                              onChangePaidRows((prev) =>
                                prev.map((r, i) => (i === idx ? { ...r, note: e.target.value } : r))
                              )
                            }
                            placeholder="Diễn giải"
                            className="flex-1 min-w-0 h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-[13px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#2563EB]"
                          />
                          {paidRows.length > 1 && (
                            <button
                              type="button"
                              aria-label={`Xoá dòng thanh toán ${idx + 1}`}
                              onClick={() =>
                                onChangePaidRows((prev) => prev.filter((_, i) => i !== idx))
                              }
                              className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 shrink-0"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10.5px] text-slate-400 mb-1">Ngày</label>
                            <input
                              type="date"
                              aria-label={`Ngày thanh toán dòng ${idx + 1}`}
                              value={row.date}
                              onChange={(e) =>
                                onChangePaidRows((prev) =>
                                  prev.map((r, i) =>
                                    i === idx ? { ...r, date: e.target.value } : r
                                  )
                                )
                              }
                              className="w-full h-9 px-2 rounded-lg border border-slate-200 bg-white text-[12.5px] tabular-nums outline-none focus:border-[#2563EB]"
                            />
                          </div>
                          <div>
                            <label className="block text-[10.5px] text-slate-400 mb-1">
                              Số tiền
                            </label>
                            <input
                              type="text"
                              inputMode="numeric"
                              aria-label={`Số tiền thanh toán dòng ${idx + 1}`}
                              value={formatDotInput(row.amount)}
                              onChange={(e) => {
                                const val = parseDotInput(e.target.value);
                                onChangePaidRows((prev) =>
                                  prev.map((r, i) => (i === idx ? { ...r, amount: val } : r))
                                );
                                onClearError();
                              }}
                              placeholder="0"
                              className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-right font-semibold text-[13px] text-slate-900 tabular-nums outline-none focus:border-[#2563EB]"
                            />
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                ))}
                {!isReadOnly && (
                  <div className="px-3.5 py-2.5">
                    <button
                      type="button"
                      onClick={handleAddDirectRow}
                      className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Thêm thanh toán</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Group 2: Đặt cọc (Mobile) */}
          {(!isReadOnly ? docsFetched && Boolean(partner) : viewDeposits.length > 0) && (
            <div>
              <div className="px-3.5 py-2 bg-emerald-50/85 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10.5px] font-bold tracking-wide uppercase shrink-0">
                    Đặt cọc
                  </span>
                  <span className="text-[11.5px] text-emerald-800/80 tabular-nums">
                    {isReadOnly
                      ? `${viewDeposits.length}`
                      : `${selectedDepositIds.length}/${availableDeposits.length}`}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-[13px] font-bold text-emerald-700 tabular-nums">
                    {formatDotInput(selectedDepSum) || '0'}
                  </span>
                  {!isReadOnly && availableDeposits.length > 0 && (
                    <input
                      type="checkbox"
                      aria-label="Chọn tất cả phiếu đặt cọc"
                      checked={allDepositsSelected}
                      onChange={onToggleAllDeposits}
                      className="w-4.5 h-4.5 accent-emerald-600 rounded"
                    />
                  )}
                </div>
              </div>
              <div className="divide-y divide-slate-100 bg-white">
                {isReadOnly ? (
                  viewDeposits.map((d) => (
                    <div key={`m-vd-${d.code}`} className="px-3.5 py-2.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[12.5px] font-bold text-slate-900 truncate">
                          {d.code}
                        </span>
                        <span className="text-[11.5px] text-slate-500 tabular-nums shrink-0">
                          {d.date}
                        </span>
                      </div>
                      {d.note ? <div className="text-[12px] text-slate-500">{d.note}</div> : null}
                      <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-slate-100 text-[12px]">
                        <div>
                          <div className="text-[10.5px] text-slate-400">Số tiền</div>
                          <div className="font-bold text-emerald-700 tabular-nums">
                            {formatDotInput(d.amount)}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-[10.5px] text-slate-400">Tổng tiền chọn</div>
                          <div className="text-slate-300">—</div>
                        </div>
                      </div>
                    </div>
                  ))
                ) : availableDeposits.length === 0 ? (
                  <div className="px-3.5 py-3 text-xs text-slate-400">
                    Không có phiếu đặt cọc khả dụng.
                  </div>
                ) : (
                  availableDeposits.map((d) => {
                    const checked = selectedDepositIds.includes(d.id);
                    return (
                      <div
                        key={`m-ed-${d.id}`}
                        onClick={() => onToggleDeposit(d.id)}
                        className={`px-3.5 py-2.5 flex items-start gap-2.5 cursor-pointer transition-colors ${
                          checked ? 'bg-emerald-50/45' : 'bg-white active:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          aria-label={`Chọn phiếu đặt cọc ${d.code}`}
                          checked={checked}
                          onClick={(e) => e.stopPropagation()}
                          onChange={() => onToggleDeposit(d.id)}
                          className="w-5 h-5 mt-0.5 accent-emerald-600 rounded shrink-0"
                        />
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[12.5px] font-bold text-slate-900 truncate">
                              {d.code}
                            </span>
                            <span className="text-[11.5px] text-slate-500 tabular-nums shrink-0">
                              {d.dateLabel}
                            </span>
                          </div>
                          {d.note ? (
                            <div className="text-[12px] text-slate-500 leading-snug">{d.note}</div>
                          ) : null}
                          <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-slate-100 text-[12px]">
                            <div>
                              <div className="text-[10.5px] text-slate-400">Số tiền</div>
                              <div className="font-bold text-slate-900 tabular-nums">
                                {formatDotInput(d.amount)}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-[10.5px] text-slate-400">Tổng tiền chọn</div>
                              <div className="text-slate-300">—</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Group 3: Phiếu thu tiền (Mobile) */}
          {(!isReadOnly ? docsFetched && Boolean(partner) : viewReceipts.length > 0) && (
            <div>
              <div className="px-3.5 py-2 bg-[#EEF4FF] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#2563EB] text-white text-[10.5px] font-bold tracking-wide uppercase shrink-0">
                    Phiếu thu tiền
                  </span>
                  <span className="text-[11.5px] text-[#1D4ED8]/80 tabular-nums">
                    {isReadOnly
                      ? `${viewReceipts.length}`
                      : `${selectedReceiptIds.length}/${availableReceipts.length}`}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-[13px] font-bold text-[#2563EB] tabular-nums">
                    {formatDotInput(selectedRecSum) || '0'}
                  </span>
                  {!isReadOnly && availableReceipts.length > 0 && (
                    <input
                      type="checkbox"
                      aria-label="Chọn tất cả phiếu thu tiền"
                      checked={allReceiptsSelected}
                      onChange={onToggleAllReceipts}
                      className="w-4.5 h-4.5 accent-[#2563EB] rounded"
                    />
                  )}
                </div>
              </div>
              <div className="divide-y divide-slate-100 bg-white">
                {isReadOnly ? (
                  viewReceipts.map((r) => (
                    <div key={`m-vr-${r.code}`} className="px-3.5 py-2.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[12.5px] font-bold text-slate-900 truncate">
                          {r.code}
                        </span>
                        <span className="text-[11.5px] text-slate-500 tabular-nums shrink-0">
                          {r.date}
                        </span>
                      </div>
                      {r.note ? <div className="text-[12px] text-slate-500">{r.note}</div> : null}
                      <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-slate-100 text-[12px]">
                        <div>
                          <div className="text-[10.5px] text-slate-400">Số tiền</div>
                          <div className="font-bold text-[#2563EB] tabular-nums">
                            {formatDotInput(r.amount)}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-[10.5px] text-slate-400">Tổng tiền chọn</div>
                          <div className="text-slate-300">—</div>
                        </div>
                      </div>
                    </div>
                  ))
                ) : availableReceipts.length === 0 ? (
                  <div className="px-3.5 py-3 text-xs text-slate-400">
                    Không có phiếu thu tiền khả dụng.
                  </div>
                ) : (
                  availableReceipts.map((r) => {
                    const checked = selectedReceiptIds.includes(r.id);
                    return (
                      <div
                        key={`m-er-${r.id}`}
                        onClick={() => onToggleReceipt(r.id)}
                        className={`px-3.5 py-2.5 flex items-start gap-2.5 cursor-pointer transition-colors ${
                          checked ? 'bg-[#EFF6FF]/65' : 'bg-white active:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          aria-label={`Chọn phiếu thu ${r.code}`}
                          checked={checked}
                          onClick={(e) => e.stopPropagation()}
                          onChange={() => onToggleReceipt(r.id)}
                          className="w-5 h-5 mt-0.5 accent-[#2563EB] rounded shrink-0"
                        />
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[12.5px] font-bold text-slate-900 truncate">
                              {r.code}
                            </span>
                            <span className="text-[11.5px] text-slate-500 tabular-nums shrink-0">
                              {r.dateLabel}
                            </span>
                          </div>
                          {r.note ? (
                            <div className="text-[12px] text-slate-500 leading-snug">{r.note}</div>
                          ) : null}
                          <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-slate-100 text-[12px]">
                            <div>
                              <div className="text-[10.5px] text-slate-400">Số tiền</div>
                              <div className="font-bold text-slate-900 tabular-nums">
                                {formatDotInput(r.amount)}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-[10.5px] text-slate-400">Tổng tiền chọn</div>
                              <div className="text-slate-300">—</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Group 4: Phiếu bán hàng (Mobile — Values on RIGHT) */}
          {(!isReadOnly ? docsFetched && Boolean(partner) : viewOrders.length > 0) && (
            <div>
              <div className="px-3.5 py-2 bg-amber-50/90 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-amber-600 text-white text-[10.5px] font-bold tracking-wide uppercase shrink-0">
                    Phiếu bán hàng
                  </span>
                  <span className="text-[11.5px] text-amber-800/85 tabular-nums">
                    {isReadOnly
                      ? `${viewOrders.length}`
                      : `${selectedOrderCodes.length}/${unpaidOrders.length}`}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-[13px] font-bold text-amber-700 tabular-nums">
                    {formatDotInput(selectedOrdSum) || '0'}
                  </span>
                  {!isReadOnly && unpaidOrders.length > 0 && (
                    <input
                      type="checkbox"
                      aria-label="Chọn tất cả phiếu bán hàng"
                      checked={allOrdersSelected}
                      onChange={onToggleAllOrders}
                      className="w-4.5 h-4.5 accent-amber-600 rounded"
                    />
                  )}
                </div>
              </div>
              <div className="divide-y divide-slate-100 bg-white">
                {isReadOnly ? (
                  viewOrders.map((o) => (
                    <div key={`m-vo-${o.code}`} className="px-3.5 py-2.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[12.5px] font-bold text-slate-900 truncate">
                          {o.code}
                        </span>
                        <span className="text-[11.5px] text-slate-500 tabular-nums shrink-0">
                          {o.date}
                        </span>
                      </div>
                      {o.note ? <div className="text-[12px] text-slate-500">{o.note}</div> : null}
                      <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-slate-100 text-[12px]">
                        <div>
                          <div className="text-[10.5px] text-slate-400">Số tiền</div>
                          <div className="text-slate-300">—</div>
                        </div>
                        <div className="text-right">
                          <div className="text-[10.5px] text-slate-400">Tổng tiền chọn</div>
                          <div className="font-bold text-amber-700 tabular-nums">
                            {formatDotInput(o.totalSell)}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                ) : unpaidOrders.length === 0 ? (
                  <div className="px-3.5 py-3 text-xs text-slate-400">
                    Không còn phiếu bán hàng chưa thanh toán.
                  </div>
                ) : (
                  unpaidOrders.map((o) => {
                    const checked = selectedOrderCodes.includes(o.code);
                    return (
                      <div
                        key={`m-eo-${o.code}`}
                        onClick={() => onToggleOrder(o.code)}
                        className={`px-3.5 py-2.5 flex items-start gap-2.5 cursor-pointer transition-colors ${
                          checked ? 'bg-amber-50/50' : 'bg-white active:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          aria-label={`Chọn phiếu bán hàng ${o.code}`}
                          checked={checked}
                          onClick={(e) => e.stopPropagation()}
                          onChange={() => onToggleOrder(o.code)}
                          className="w-5 h-5 mt-0.5 accent-amber-600 rounded shrink-0"
                        />
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[12.5px] font-bold text-slate-900 truncate">
                              {o.code}
                            </span>
                            <span className="text-[11.5px] text-slate-500 tabular-nums shrink-0">
                              {o.date}
                            </span>
                          </div>
                          {o.note ? (
                            <div className="text-[12px] text-slate-500 leading-snug">{o.note}</div>
                          ) : null}
                          <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-slate-100 text-[12px]">
                            <div>
                              <div className="text-[10.5px] text-slate-400">Số tiền</div>
                              <div className="text-slate-300">—</div>
                            </div>
                            <div className="text-right">
                              <div className="text-[10.5px] text-slate-400">Tổng tiền chọn</div>
                              <div className="font-bold text-amber-800 tabular-nums">
                                {formatDotInput(o.totalSell)}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Mobile TỔNG CỘNG Footer */}
          <div className="px-3.5 py-2.5 bg-slate-50/75 grid grid-cols-2 gap-2 text-[12.5px]">
            <div>
              <div className="text-[10.5px] font-semibold uppercase text-slate-500">
                Tổng cộng (Số tiền)
              </div>
              <div className="font-bold text-[#2563EB] tabular-nums mt-0.5">
                {formatDotInput(leftColGrandTotal) || '0'}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10.5px] font-semibold uppercase text-slate-500">
                Tổng tiền chọn
              </div>
              <div className="font-bold text-emerald-600 tabular-nums mt-0.5">
                {formatDotInput(rightColGrandTotal) || '0'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Fetch / Reload List Action Bar */}
      {!isReadOnly && (
        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={handleReload}
            className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white text-[12.5px] font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 inline-flex items-center gap-1.5 transition-colors"
          >
            {docsFetched && <RefreshCw className="w-3.5 h-3.5 text-slate-500" />}
            <span>{docsFetched ? 'Tải lại danh sách' : 'Lấy danh sách chứng từ'}</span>
          </button>
          {docsFetched && (
            <span className="text-xs text-slate-400 tabular-nums">
              Cập nhật lúc {lastUpdated}
            </span>
          )}
        </div>
      )}

      {/* Surplus Handling Box (only when customer overpays) */}
      {!isReadOnly && paymentSummary.hasSurplus && (
        <div className="p-3.5 rounded-xl bg-amber-50/75 border border-amber-200 space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-bold text-amber-900">
              Xử lý khoản tiền dư sau cấn trừ
            </span>
            <span className="text-xs font-bold text-emerald-700 tabular-nums">
              Dư +{formatMoney(paymentSummary.netBalance)}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label
              className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                surplusAction === 'new_deposit'
                  ? 'bg-white border-[#2563EB] ring-1 ring-[#2563EB]/20'
                  : 'bg-white/60 border-amber-200 hover:bg-white'
              }`}
            >
              <input
                type="radio"
                name="surplusAction"
                checked={surplusAction === 'new_deposit'}
                onChange={() => onChangeSurplusAction('new_deposit')}
                className="mt-0.5 accent-[#2563EB]"
              />
              <div>
                <div className="text-xs font-semibold text-slate-900">
                  Tạo phiếu đặt cọc mới với số tiền dư
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Giữ lại làm tiền cọc cho các đơn hàng tiếp theo
                </div>
              </div>
            </label>
            <label
              className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                surplusAction === 'refund_disburse'
                  ? 'bg-white border-[#2563EB] ring-1 ring-[#2563EB]/20'
                  : 'bg-white/60 border-amber-200 hover:bg-white'
              }`}
            >
              <input
                type="radio"
                name="surplusAction"
                checked={surplusAction === 'refund_disburse'}
                onChange={() => onChangeSurplusAction('refund_disburse')}
                className="mt-0.5 accent-[#2563EB]"
              />
              <div>
                <div className="text-xs font-semibold text-slate-900">
                  Tạo phiếu chi hoàn trả tiền dư
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Xuất phiếu chi trả lại khách hàng ngay khi chốt
                </div>
              </div>
            </label>
          </div>
        </div>
      )}

      {/* Diễn giải Textarea */}
      <div>
        <label
          htmlFor="payment-note-input"
          className="block text-[12.5px] font-semibold text-slate-700 mb-1.5"
        >
          Diễn giải
        </label>
        <textarea
          id="payment-note-input"
          rows={2}
          disabled={isReadOnly}
          value={note}
          onChange={(e) => onChangeNote(e.target.value)}
          placeholder="Nhập diễn giải thanh toán..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-[13px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 disabled:bg-slate-50 resize-y"
        />
      </div>

      {/* Mobile & Tablet Inline 4 Summary Cards */}
      <div className="lg:hidden pt-1">
        <PaymentSummaryBoxes
          goodsTotal={goodsTotal}
          selectedDocsTotal={selectedDocsTotal}
          amountToPay={amountToPay}
          totalMoney={totalMoney}
          diffVal={diffVal}
          variant="mobile-inline"
        />
      </div>
    </div>
  );
};
