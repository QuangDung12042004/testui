import React, { useState } from 'react';
import { Plus, RefreshCw, Trash2 } from 'lucide-react';
import type { DisburseSourceRow, MoneyEntryRow } from '../../types/erp';
import { formatDateVN, formatDotInput, parseDotInput } from '../../utils/erpLogic';
import { PaymentSummaryBoxes, type UnpaidOrderOption } from './PaymentVoucherSection';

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
  note,
  rows,
  docsFetched,
  unpaidOrders,
  selectedOrderCodes,
  disburseSources,
  selectedDisburseKeys,
  goodsTotal,
  selectedDocsTotal,
  amountToPay,
  totalMoney,
  diffVal,
  onChangeRows,
  onFetchOrReloadDocs,
  onToggleOrder,
  onToggleAllOrders,
  onToggleDisburseKey,
  onToggleAllDisburse,
  onChangeNote,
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

  const showReceiptOrders = docsFetched && Boolean(partner) && type === 'receipt';
  const showDisburseDocs = docsFetched && Boolean(partner) && type === 'disburse';
  const hasAnyFetchedDocs =
    (showReceiptOrders && unpaidOrders.length > 0) ||
    (showDisburseDocs && disburseSources.length > 0);
  const showEmptyNotice = docsFetched && Boolean(partner) && !hasAnyFetchedDocs;

  const allOrdersSelected =
    unpaidOrders.length > 0 && selectedOrderCodes.length === unpaidOrders.length;
  const allDisburseSelected =
    disburseSources.length > 0 && selectedDisburseKeys.length === disburseSources.length;

  return (
    <div className="space-y-3 lg:flex-1 lg:min-h-0 lg:flex lg:flex-col lg:space-y-0 lg:gap-3">
      {/* Section Title + Legend */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <span
            className={`w-1 h-4 rounded-full shrink-0 ${isRust ? 'bg-[#9A3412]' : 'bg-[#0066CC]'}`}
            aria-hidden="true"
          />
          <h3 className="text-[13px] font-bold tracking-wide text-slate-900 uppercase">
            {title}
          </h3>
        </div>
        <div className="flex items-center gap-3 flex-wrap text-[12px] font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span
              className={`w-2.5 h-2.5 rounded-[3px] shrink-0 ${isRust ? 'bg-[#9A3412]' : 'bg-[#0066CC]'}`}
              aria-hidden="true"
            />
            <span>{title}</span>
          </span>
        </div>
      </div>

      {/* Unified Grouped Ledger Table */}
      <div className="border border-slate-200 rounded-xl overflow-hidden bg-white lg:flex-1 lg:min-h-0 lg:flex lg:flex-col">
        {/* Desktop Table */}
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
              <tr
                className={
                  isRust
                    ? 'bg-[#FEF2EE] border-y border-[#F5C2B2]/80 border-l-[3px] border-l-[#9A3412]'
                    : 'bg-[#F1F6FE] border-y border-blue-100/80 border-l-[3px] border-l-[#0066CC]'
                }
              >
                <td colSpan={2} className="py-2 pl-3.5 pr-3">
                  <span
                    className={`text-[11.5px] font-bold tracking-wide uppercase ${
                      isRust ? 'text-[#9A3412]' : 'text-[#0052A3]'
                    }`}
                  >
                    {title}
                  </span>
                </td>
                <td
                  className={`py-2 px-3 text-right font-bold tabular-nums ${
                    isRust ? 'text-[#9A3412]' : 'text-[#0066CC]'
                  }`}
                >
                  {formatDotInput(rowsTotal) || '0'}
                </td>
                <td className="py-2 px-3 text-right text-slate-400 tabular-nums">—</td>
                <td className="py-2 pl-2 pr-4" />
              </tr>

              {rows.map((row, idx) => (
                <tr key={`u-row-${idx}`} className="bg-white">
                  <td className="py-2.5 pl-4 pr-3">
                    {isReadOnly ? (
                      <span className="text-slate-700 font-medium">{row.note || title}</span>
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
                        placeholder="Diễn giải"
                        className="w-full max-w-[300px] h-9 px-3 rounded-lg border border-slate-200 bg-white text-[13px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0066CC]"
                      />
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    {isReadOnly ? (
                      <span className="text-slate-600 tabular-nums">{formatDateVN(row.date)}</span>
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
                        className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-[13px] text-slate-800 tabular-nums outline-none focus:border-[#0066CC]"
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
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-right font-semibold text-[13px] text-slate-900 tabular-nums outline-none focus:border-[#0066CC]"
                      />
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right text-slate-400 tabular-nums">—</td>
                  <td className="py-2.5 pl-2 pr-4 text-center">
                    {!isReadOnly && rows.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Xoá dòng ${idx + 1}`}
                        onClick={() => onChangeRows((prev) => prev.filter((_, i) => i !== idx))}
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
                      onClick={handleAddRow}
                      className="h-8 px-3 rounded-lg border border-slate-200 bg-white text-[12.5px] font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{addLabel}</span>
                    </button>
                  </td>
                </tr>
              )}

              {showReceiptOrders && unpaidOrders.length > 0 && (
                <>
                  <tr className="bg-amber-50/75 border-y border-amber-200/70 border-l-[3px] border-l-amber-500">
                    <td colSpan={2} className="py-2 pl-3.5 pr-3">
                      <div className="inline-flex items-center gap-2">
                        <span className="text-[11.5px] font-bold tracking-wide text-amber-800 uppercase">
                          Phiếu bán hàng
                        </span>
                        <span className="text-[11.5px] font-medium text-amber-800/80 tabular-nums">
                          {selectedOrderCodes.length}/{unpaidOrders.length} phiếu
                        </span>
                      </div>
                    </td>
                    <td className="py-2 px-3 text-right text-slate-400 tabular-nums">—</td>
                    <td className="py-2 px-3 text-right font-bold text-amber-700 tabular-nums">
                      {formatDotInput(goodsTotal) || '0'}
                    </td>
                    <td className="py-2 pl-2 pr-4 text-center">
                      <input
                        type="checkbox"
                        aria-label="Chọn tất cả phiếu bán hàng"
                        checked={allOrdersSelected}
                        onChange={onToggleAllOrders}
                        className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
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
                          checked ? 'bg-amber-50/40' : 'bg-white hover:bg-slate-50/70'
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
                        <td className="py-2.5 px-3 text-center text-slate-600 tabular-nums">
                          {o.date}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-400 tabular-nums">—</td>
                        <td className="py-2.5 px-3 text-right font-bold text-slate-900 tabular-nums">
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
                            className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </>
              )}

              {showDisburseDocs && disburseSources.length > 0 && (
                <>
                  <tr className="bg-orange-50/75 border-y border-orange-200/70 border-l-[3px] border-l-[#9A3412]">
                    <td colSpan={2} className="py-2 pl-3.5 pr-3">
                      <div className="inline-flex items-center gap-2">
                        <span className="text-[11.5px] font-bold tracking-wide text-[#9A3412] uppercase">
                          Chứng từ nguồn
                        </span>
                        <span className="text-[11.5px] font-medium text-[#9A3412]/80 tabular-nums">
                          {selectedDisburseKeys.length}/{disburseSources.length} phiếu
                        </span>
                      </div>
                    </td>
                    <td className="py-2 px-3 text-right text-slate-400 tabular-nums">—</td>
                    <td className="py-2 px-3 text-right font-bold text-[#9A3412] tabular-nums">
                      {formatDotInput(selectedDocsTotal) || '0'}
                    </td>
                    <td className="py-2 pl-2 pr-4 text-center">
                      <input
                        type="checkbox"
                        aria-label="Chọn tất cả chứng từ nguồn"
                        checked={allDisburseSelected}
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
                          checked ? 'bg-orange-50/50' : 'bg-white hover:bg-slate-50/70'
                        }`}
                      >
                        <td className="py-2.5 pl-4 pr-3">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 font-mono text-[12.5px]">
                              {doc.code}
                            </span>
                            <span className="text-[11px] font-medium text-slate-500">
                              · {doc.sourceLabel}
                            </span>
                          </div>
                          {doc.note ? (
                            <div className="text-[11.5px] text-slate-500 truncate max-w-[320px]">
                              {doc.note}
                            </div>
                          ) : null}
                        </td>
                        <td className="py-2.5 px-3 text-center text-slate-600 tabular-nums">
                          {doc.date}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-400 tabular-nums">—</td>
                        <td className="py-2.5 px-3 text-right font-bold text-slate-900 tabular-nums">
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
        </div>

        {/* Mobile Stacked View */}
        <div className="lg:hidden max-h-[380px] overflow-y-auto asa-scroll divide-y divide-slate-100">
          {rows.map((row, idx) => (
            <div key={`m-row-${idx}`} className="p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-semibold text-slate-500">
                  {title} #{idx + 1}
                </span>
                {!isReadOnly && rows.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onChangeRows((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-slate-400 hover:text-red-600 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <input
                type="text"
                disabled={isReadOnly}
                value={row.note}
                onChange={(e) =>
                  onChangeRows((prev) =>
                    prev.map((r, i) => (i === idx ? { ...r, note: e.target.value } : r))
                  )
                }
                placeholder="Diễn giải"
                className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-[13px]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  disabled={isReadOnly}
                  value={row.date}
                  onChange={(e) =>
                    onChangeRows((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, date: e.target.value } : r))
                    )
                  }
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-[13px] tabular-nums"
                />
                <input
                  type="text"
                  inputMode="numeric"
                  disabled={isReadOnly}
                  value={formatDotInput(row.amount)}
                  onChange={(e) => {
                    const val = parseDotInput(e.target.value);
                    onChangeRows((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, amount: val } : r))
                    );
                    onClearError();
                  }}
                  placeholder="0"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-right font-semibold text-[13px] tabular-nums"
                />
              </div>
            </div>
          ))}
          {!isReadOnly && (
            <div className="p-3">
              <button
                type="button"
                onClick={handleAddRow}
                className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{addLabel}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {showEmptyNotice && (
        <div className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-500">
          Khách hàng không có chứng từ.
        </div>
      )}

      {!isReadOnly && (
        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={handleFetchClick}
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

      <div>
        <label
          htmlFor="unified-voucher-note-input"
          className="block text-[12.5px] font-semibold text-slate-700 mb-1.5"
        >
          Diễn giải
        </label>
        <textarea
          id="unified-voucher-note-input"
          rows={2}
          disabled={isReadOnly}
          value={note}
          onChange={(e) => onChangeNote(e.target.value)}
          placeholder="Nhập diễn giải..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-[13px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0066CC] disabled:bg-slate-50 resize-none"
        />
      </div>

      <div className="lg:hidden pt-1">
        <PaymentSummaryBoxes
          goodsTotal={goodsTotal}
          selectedDocsTotal={selectedDocsTotal}
          amountToPay={amountToPay}
          totalMoney={totalMoney}
          diffVal={diffVal}
          variant="mobile-inline"
          accent={accent}
        />
      </div>
    </div>
  );
};
