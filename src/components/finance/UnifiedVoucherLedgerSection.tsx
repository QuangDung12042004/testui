import React, { useState } from 'react';
import { FileSearch, Plus, RefreshCw, Trash2 } from 'lucide-react';
import type { DisburseSourceRow, MoneyEntryRow, Voucher } from '../../types/erp';
import { formatDateVN, formatDotInput, parseDotInput } from '../../utils/erpLogic';
import type { UnpaidOrderOption } from './PaymentVoucherSection';

interface UnifiedVoucherLedgerSectionProps {
  type: string;
  title: string;
  addLabel: string;
  accent: 'blue' | 'rust';
  isReadOnly: boolean;
  partner: string;
  date: string;
  note: string;
  rows: MoneyEntryRow[];
  docsFetched: boolean;
  availableDeposits: Voucher[];
  selectedDepositIds: number[];
  availableReceipts: Voucher[];
  selectedReceiptIds: number[];
  unpaidOrders: UnpaidOrderOption[];
  selectedOrderCodes: string[];
  disburseSources: DisburseSourceRow[];
  selectedDisburseKeys: string[];
  goodsTotal: number;
  selectedDocsTotal: number;
  amountToPay: number;
  totalMoney: number;
  diffVal: number;
  onChangeRows: React.Dispatch<React.SetStateAction<MoneyEntryRow[]>>;
  onFetchOrReloadDocs: () => boolean;
  onToggleDeposit: (id: number) => void;
  onToggleAllDeposits: () => void;
  onToggleReceipt: (id: number) => void;
  onToggleAllReceipts: () => void;
  onToggleOrder: (code: string) => void;
  onToggleAllOrders: () => void;
  onToggleDisburseKey: (key: string) => void;
  onToggleAllDisburse: () => void;
  onChangeNote: (val: string) => void;
  onClearError: () => void;
}

function formatCurrentTimeHHMM(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export const UnifiedVoucherLedgerSection: React.FC<UnifiedVoucherLedgerSectionProps> = ({
  type,
  title,
  addLabel,
  accent,
  isReadOnly,
  partner,
  date,
  rows,
  docsFetched,
  availableDeposits,
  selectedDepositIds,
  availableReceipts,
  selectedReceiptIds,
  unpaidOrders,
  selectedOrderCodes,
  disburseSources,
  selectedDisburseKeys,
  goodsTotal,
  selectedDocsTotal,
  onChangeRows,
  onFetchOrReloadDocs,
  onToggleDeposit,
  onToggleAllDeposits,
  onToggleReceipt,
  onToggleAllReceipts,
  onToggleOrder,
  onToggleAllOrders,
  onToggleDisburseKey,
  onToggleAllDisburse,
  onClearError,
}) => {
  const [lastUpdated, setLastUpdated] = useState<string>(() => formatCurrentTimeHHMM());

  const isRust = accent === 'rust';
  const rowsTotal = rows.reduce((s, r) => s + (Number(r.amount) || 0), 0);

  const handleFetchClick = () => {
    const ok = onFetchOrReloadDocs();
    if (ok) {
      setLastUpdated(formatCurrentTimeHHMM());
    }
  };

  const handleAddRow = () => {
    onChangeRows((prev) => [...prev, { date, amount: 0, note: '' }]);
    onClearError();
  };

  const showDeposits = docsFetched && Boolean(partner) && type === 'deposit';
  const showReceipts = docsFetched && Boolean(partner) && type === 'receipt';
  const showReceiptOrders =
    docsFetched && Boolean(partner) && (type === 'receipt' || type === 'deposit');
  const showDisburseDocs = docsFetched && Boolean(partner) && type === 'disburse';

  const selectedDepSum = availableDeposits
    .filter((d) => selectedDepositIds.includes(d.id))
    .reduce((s, d) => s + (Number(d.amount) || 0), 0);
  const selectedRecSum = availableReceipts
    .filter((r) => selectedReceiptIds.includes(r.id))
    .reduce((s, r) => s + (Number(r.amount) || 0), 0);

  const hasAnyFetchedDocs =
    (showDeposits && availableDeposits.length > 0) ||
    (showReceipts && availableReceipts.length > 0) ||
    (showReceiptOrders && unpaidOrders.length > 0) ||
    (showDisburseDocs && disburseSources.length > 0);

  return (
    <div className="space-y-3 lg:flex-1 lg:min-h-0 lg:flex lg:flex-col lg:space-y-0 lg:gap-3">
      {/* Card 1: Các khoản thu/cọc/chi */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shrink-0">
        <div className="px-3.5 py-2.5 bg-slate-50/80 border-b border-slate-200 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${isRust ? 'bg-[#9A3412]' : 'bg-[#0066CC]'}`}
            />
            <h3 className="text-[13px] font-bold text-slate-900">{title}</h3>
            <span
              className={`text-xs font-semibold px-2 py-0.5 rounded-md tabular-nums ${
                isRust ? 'text-[#9A3412] bg-[#FEF2EE]' : 'text-[#0066CC] bg-[#EFF6FF]'
              }`}
            >
              {formatDotInput(rowsTotal) || '0'} ₫
            </span>
          </div>
          {!isReadOnly && (
            <button
              type="button"
              onClick={handleAddRow}
              className={`h-7 px-2.5 rounded-lg border bg-white text-xs font-semibold inline-flex items-center gap-1 ${
                isRust
                  ? 'border-orange-200 text-[#9A3412] hover:bg-orange-50'
                  : 'border-blue-200 text-[#0066CC] hover:bg-[#EFF6FF]'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{addLabel}</span>
            </button>
          )}
        </div>

        <div className="max-h-[180px] overflow-y-auto asa-scroll divide-y divide-slate-100">
          {rows.map((row, idx) => (
            <div
              key={`u-row-${idx}`}
              className="p-2.5 sm:px-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
            >
              <div className="sm:col-span-5">
                {isReadOnly ? (
                  <span className="text-[13px] text-slate-800 font-medium">
                    {row.note || title}
                  </span>
                ) : (
                  <input
                    type="text"
                    aria-label={`Diễn giải dòng ${idx + 1}`}
                    value={row.note}
                    onChange={(e) =>
                      onChangeRows((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, note: e.target.value } : r))
                      )
                    }
                    placeholder="Nội dung..."
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-[13px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0066CC]"
                  />
                )}
              </div>
              <div className="sm:col-span-3">
                {isReadOnly ? (
                  <span className="text-xs text-slate-500 tabular-nums">
                    {formatDateVN(row.date)}
                  </span>
                ) : (
                  <input
                    type="date"
                    aria-label={`Ngày dòng ${idx + 1}`}
                    value={row.date}
                    onChange={(e) =>
                      onChangeRows((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, date: e.target.value } : r))
                      )
                    }
                    className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 tabular-nums outline-none focus:border-[#0066CC]"
                  />
                )}
              </div>
              <div className="sm:col-span-3">
                {isReadOnly ? (
                  <span className="block text-right font-bold text-slate-900 tabular-nums text-[13px]">
                    {formatDotInput(row.amount) || '0'} ₫
                  </span>
                ) : (
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label={`Số tiền dòng ${idx + 1}`}
                    value={formatDotInput(row.amount)}
                    onChange={(e) => {
                      const val = parseDotInput(e.target.value);
                      onChangeRows((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, amount: val } : r))
                      );
                      onClearError();
                    }}
                    placeholder="0"
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-right font-semibold text-[13px] text-slate-900 tabular-nums outline-none focus:border-[#0066CC]"
                  />
                )}
              </div>
              <div className="sm:col-span-1 flex justify-end">
                {!isReadOnly && rows.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Xoá dòng ${idx + 1}`}
                    onClick={() => onChangeRows((prev) => prev.filter((_, i) => i !== idx))}
                    className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Card 2: Chứng từ đối chiếu */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden lg:flex-1 lg:min-h-0 flex flex-col">
        <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 flex items-center justify-between gap-2 flex-wrap shrink-0">
          <h3 className="text-[14px] font-bold text-slate-900">Chứng từ đối chiếu</h3>
          {!isReadOnly && (
            <div className="flex items-center gap-2">
              {docsFetched && (
                <span className="text-[11px] text-slate-400 tabular-nums hidden sm:inline">
                  Cập nhật {lastUpdated}
                </span>
              )}
              <button
                type="button"
                onClick={handleFetchClick}
                className={`h-8 px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 ${
                  isRust
                    ? 'border-orange-200 bg-[#FEF2EE] text-[#9A3412] hover:bg-orange-100/70'
                    : 'border-blue-200 bg-[#EFF6FF] text-[#0066CC] hover:bg-[#DBEAFE]'
                }`}
              >
                {docsFetched ? (
                  <RefreshCw className="w-3.5 h-3.5" />
                ) : (
                  <FileSearch className="w-3.5 h-3.5" />
                )}
                <span>{docsFetched ? 'Tải lại danh sách' : 'Lấy danh sách chứng từ'}</span>
              </button>
            </div>
          )}
        </div>

        <div className="flex-1 min-h-0 max-h-[360px] lg:max-h-none overflow-y-auto asa-scroll">
          {!docsFetched || !partner ? (
            <div className="py-12 px-4 text-center text-sm text-slate-400">
              Chọn đối tác và bấm <strong className="text-slate-600">Lấy danh sách chứng từ</strong> để đối chiếu.
            </div>
          ) : !hasAnyFetchedDocs ? (
            <div className="py-12 px-4 text-center text-sm text-slate-500">
              Khách hàng không có chứng từ.
            </div>
          ) : (
            <table className="w-full border-collapse text-[13.5px]">
              <thead className="sticky top-0 z-10 bg-slate-50/95 border-b border-slate-200 text-[11.5px] font-semibold tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="py-2.5 pl-4 pr-3 text-left">Diễn giải</th>
                  <th className="py-2.5 px-3 text-center w-28">Ngày</th>
                  <th className="py-2.5 px-3 text-right w-36">Số tiền</th>
                  <th className="py-2.5 px-3 text-right w-40">Tổng tiền chọn</th>
                  <th className="py-2.5 pl-2 pr-4 text-center w-16">Chọn</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {showDeposits && availableDeposits.length > 0 && (
                  <>
                    <tr className="bg-emerald-50/75 border-y border-emerald-200/70">
                      <td colSpan={2} className="py-2 pl-4 pr-3">
                        <div className="inline-flex items-center gap-2">
                          <span className="font-bold text-emerald-800 text-[13px] uppercase">
                            Đặt cọc
                          </span>
                          <span className="text-emerald-700/80 tabular-nums text-[12.5px]">
                            ({selectedDepositIds.length}/{availableDeposits.length})
                          </span>
                        </div>
                      </td>
                      <td className="py-2 px-3 text-right font-bold text-emerald-700 tabular-nums text-[14px]">
                        {formatDotInput(selectedDepSum) || '0'}
                      </td>
                      <td className="py-2 px-3 text-right text-slate-400 tabular-nums">—</td>
                      <td className="py-2 pl-2 pr-4 text-center">
                        <input
                          type="checkbox"
                          aria-label="Chọn tất cả phiếu đặt cọc"
                          checked={
                            availableDeposits.length > 0 &&
                            selectedDepositIds.length === availableDeposits.length
                          }
                          onChange={onToggleAllDeposits}
                          className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                        />
                      </td>
                    </tr>
                    {availableDeposits.map((d) => {
                      const checked = selectedDepositIds.includes(d.id);
                      return (
                        <tr
                          key={`u-dep-${d.code}`}
                          onClick={() => onToggleDeposit(d.id)}
                          className={`cursor-pointer transition-colors ${
                            checked ? 'bg-emerald-50/40' : 'bg-white hover:bg-slate-50/80'
                          }`}
                        >
                          <td className="py-2.5 pl-4 pr-3">
                            <div className="font-mono text-[13.5px] font-bold text-slate-900">
                              {d.code}
                            </div>
                            {d.note && (
                              <div className="text-[13px] text-slate-600 truncate max-w-[360px] mt-0.5">
                                {d.note}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center text-[13px] text-slate-600 tabular-nums whitespace-nowrap">
                            {d.dateLabel}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-emerald-700 text-[14px] tabular-nums whitespace-nowrap">
                            {formatDotInput(d.amount)}
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-400 tabular-nums">—</td>
                          <td
                            className="py-2.5 pl-2 pr-4 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => onToggleDeposit(d.id)}
                              className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </>
                )}

                {showReceipts && availableReceipts.length > 0 && (
                  <>
                    <tr className="bg-blue-50/75 border-y border-blue-200/70">
                      <td colSpan={2} className="py-2 pl-4 pr-3">
                        <div className="inline-flex items-center gap-2">
                          <span className="font-bold text-[#0052A3] text-[13px] uppercase">
                            Phiếu thu tiền
                          </span>
                          <span className="text-[#0066CC]/80 tabular-nums text-[12.5px]">
                            ({selectedReceiptIds.length}/{availableReceipts.length})
                          </span>
                        </div>
                      </td>
                      <td className="py-2 px-3 text-right font-bold text-[#0066CC] tabular-nums text-[14px]">
                        {formatDotInput(selectedRecSum) || '0'}
                      </td>
                      <td className="py-2 px-3 text-right text-slate-400 tabular-nums">—</td>
                      <td className="py-2 pl-2 pr-4 text-center">
                        <input
                          type="checkbox"
                          aria-label="Chọn tất cả phiếu thu tiền"
                          checked={
                            availableReceipts.length > 0 &&
                            selectedReceiptIds.length === availableReceipts.length
                          }
                          onChange={onToggleAllReceipts}
                          className="w-4 h-4 accent-[#0066CC] rounded cursor-pointer"
                        />
                      </td>
                    </tr>
                    {availableReceipts.map((r) => {
                      const checked = selectedReceiptIds.includes(r.id);
                      return (
                        <tr
                          key={`u-rec-${r.code}`}
                          onClick={() => onToggleReceipt(r.id)}
                          className={`cursor-pointer transition-colors ${
                            checked ? 'bg-blue-50/40' : 'bg-white hover:bg-slate-50/80'
                          }`}
                        >
                          <td className="py-2.5 pl-4 pr-3">
                            <div className="font-mono text-[13.5px] font-bold text-slate-900">
                              {r.code}
                            </div>
                            {r.note && (
                              <div className="text-[13px] text-slate-600 truncate max-w-[360px] mt-0.5">
                                {r.note}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center text-[13px] text-slate-600 tabular-nums whitespace-nowrap">
                            {r.dateLabel}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-[#0066CC] text-[14px] tabular-nums whitespace-nowrap">
                            {formatDotInput(r.amount)}
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-400 tabular-nums">—</td>
                          <td
                            className="py-2.5 pl-2 pr-4 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => onToggleReceipt(r.id)}
                              className="w-4 h-4 accent-[#0066CC] rounded cursor-pointer"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </>
                )}

                {showReceiptOrders && unpaidOrders.length > 0 && (
                  <>
                    <tr className="bg-amber-50/80 border-y border-amber-200/75">
                      <td colSpan={2} className="py-2 pl-4 pr-3">
                        <div className="inline-flex items-center gap-2">
                          <span className="font-bold text-amber-800 text-[13px] uppercase">
                            Phiếu bán hàng
                          </span>
                          <span className="text-amber-700/80 tabular-nums text-[12.5px]">
                            ({selectedOrderCodes.length}/{unpaidOrders.length})
                          </span>
                        </div>
                      </td>
                      <td className="py-2 px-3 text-right text-slate-400 tabular-nums">—</td>
                      <td className="py-2 px-3 text-right font-bold text-amber-700 tabular-nums text-[14px]">
                        {formatDotInput(goodsTotal) || '0'}
                      </td>
                      <td className="py-2 pl-2 pr-4 text-center">
                        <input
                          type="checkbox"
                          aria-label="Chọn tất cả phiếu bán hàng"
                          checked={
                            unpaidOrders.length > 0 &&
                            selectedOrderCodes.length === unpaidOrders.length
                          }
                          onChange={onToggleAllOrders}
                          className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                        />
                      </td>
                    </tr>
                    {unpaidOrders.map((o) => {
                      const checked = selectedOrderCodes.includes(o.code);
                      return (
                        <tr
                          key={o.code}
                          onClick={() => onToggleOrder(o.code)}
                          className={`cursor-pointer transition-colors ${
                            checked ? 'bg-amber-50/40' : 'bg-white hover:bg-slate-50/80'
                          }`}
                        >
                          <td className="py-2.5 pl-4 pr-3">
                            <div className="font-mono text-[13.5px] font-bold text-slate-900">
                              {o.code}
                            </div>
                            {o.note && (
                              <div className="text-[13px] text-slate-600 truncate max-w-[360px] mt-0.5">
                                {o.note}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center text-[13px] text-slate-600 tabular-nums whitespace-nowrap">
                            {o.date}
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-400 tabular-nums">—</td>
                          <td className="py-2.5 px-3 text-right font-bold text-slate-900 text-[14px] tabular-nums whitespace-nowrap">
                            {formatDotInput(o.totalSell)}
                          </td>
                          <td
                            className="py-2.5 pl-2 pr-4 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => onToggleOrder(o.code)}
                              className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </>
                )}

                {showDisburseDocs && disburseSources.length > 0 && (
                  <>
                    <tr className="bg-orange-50/80 border-y border-orange-200/75">
                      <td colSpan={2} className="py-2 pl-4 pr-3">
                        <div className="inline-flex items-center gap-2">
                          <span className="font-bold text-[#9A3412] text-[13px] uppercase">
                            Chứng từ nguồn
                          </span>
                          <span className="text-[#9A3412]/80 tabular-nums text-[12.5px]">
                            ({selectedDisburseKeys.length}/{disburseSources.length})
                          </span>
                        </div>
                      </td>
                      <td className="py-2 px-3 text-right text-slate-400 tabular-nums">—</td>
                      <td className="py-2 px-3 text-right font-bold text-[#9A3412] tabular-nums text-[14px]">
                        {formatDotInput(selectedDocsTotal) || '0'}
                      </td>
                      <td className="py-2 pl-2 pr-4 text-center">
                        <input
                          type="checkbox"
                          aria-label="Chọn tất cả chứng từ nguồn"
                          checked={
                            disburseSources.length > 0 &&
                            selectedDisburseKeys.length === disburseSources.length
                          }
                          onChange={onToggleAllDisburse}
                          className="w-4 h-4 accent-[#9A3412] rounded cursor-pointer"
                        />
                      </td>
                    </tr>
                    {disburseSources.map((doc) => {
                      const checked = selectedDisburseKeys.includes(doc.key);
                      return (
                        <tr
                          key={doc.key}
                          onClick={() => onToggleDisburseKey(doc.key)}
                          className={`cursor-pointer transition-colors ${
                            checked ? 'bg-orange-50/40' : 'bg-white hover:bg-slate-50/80'
                          }`}
                        >
                          <td className="py-2.5 pl-4 pr-3">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[13.5px] font-bold text-slate-900">
                                {doc.code}
                              </span>
                              <span className="text-[12px] font-medium text-slate-500">
                                · {doc.sourceLabel}
                              </span>
                            </div>
                            {doc.note && (
                              <div className="text-[13px] text-slate-600 truncate max-w-[360px] mt-0.5">
                                {doc.note}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center text-[13px] text-slate-600 tabular-nums whitespace-nowrap">
                            {doc.date}
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-400 tabular-nums">—</td>
                          <td className="py-2.5 px-3 text-right font-bold text-slate-900 text-[14px] tabular-nums whitespace-nowrap">
                            {formatDotInput(doc.amount)}
                          </td>
                          <td
                            className="py-2.5 pl-2 pr-4 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => onToggleDisburseKey(doc.key)}
                              className="w-4 h-4 accent-[#9A3412] rounded cursor-pointer"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
