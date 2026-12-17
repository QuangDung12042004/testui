import React, { useEffect, useState } from 'react';
import { FileSearch, Plus, RefreshCw, Trash2 } from 'lucide-react';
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
  variant?: 'desktop-footer' | 'mobile-inline' | 'sidebar';
  accent?: 'blue' | 'rust';
}> = ({
  goodsTotal,
  selectedDocsTotal,
  amountToPay,
  totalMoney,
  diffVal,
  accent = 'blue',
}) => {
  const isRust = accent === 'rust';
  const items = [
    { label: 'Tổng tiền hàng', value: goodsTotal, highlight: false },
    { label: 'Tổng tiền phiếu đã chọn', value: selectedDocsTotal, highlight: false },
    { label: 'Tiền phải thanh toán', value: amountToPay, highlight: false },
    { label: 'Tổng tiền', value: totalMoney, highlight: true },
  ];

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-3.5 py-2.5 bg-slate-50/80 border-b border-slate-200 text-[11.5px] font-bold uppercase tracking-wide text-slate-600">
        Tổng hợp thanh toán
      </div>
      <div className="divide-y divide-slate-100">
        {items.map((item) => (
          <div
            key={item.label}
            className="px-3.5 py-2.5 flex items-center justify-between gap-2"
          >
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold text-slate-700 leading-snug">
                {item.label}
              </div>
              {item.highlight && diffVal !== 0 && (
                <div
                  className={`text-[11px] font-semibold tabular-nums mt-0.5 ${
                    diffVal > 0 ? 'text-emerald-600' : 'text-red-600'
                  }`}
                >
                  {diffVal > 0
                    ? `Dư +${formatDotInput(diffVal)} ₫`
                    : `Thiếu ${formatDotInput(Math.abs(diffVal))} ₫`}
                </div>
              )}
            </div>
            <div
              className={`text-[14px] font-bold tabular-nums shrink-0 ${
                item.highlight
                  ? isRust
                    ? 'text-[#9A3412]'
                    : 'text-[#0066CC]'
                  : 'text-slate-900'
              }`}
            >
              {formatDotInput(item.value) || '0'} ₫
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const PaymentVoucherSection: React.FC<PaymentVoucherSectionProps> = ({
  isReadOnly,
  voucher,
  partner,
  date,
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

  const directRowsToRender: MoneyEntryRow[] = isReadOnly
    ? voucher?.customerPaidAmounts && voucher.customerPaidAmounts.length > 0
      ? voucher.customerPaidAmounts
      : (voucher?.customerPaidAmount || 0) > 0
        ? [{ date: voucher?.date || date, amount: voucher?.customerPaidAmount || 0, note: '' }]
        : []
    : paidRows;

  const directTotal = directRowsToRender.reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const selectedDepSum = isReadOnly ? voucher?.depositApplied || 0 : paymentSummary.depSum;
  const selectedRecSum = isReadOnly ? voucher?.receiptApplied || 0 : paymentSummary.recSum;
  const selectedOrdSum = isReadOnly ? voucher?.amount || 0 : paymentSummary.paySum;

  const viewDeposits = voucher?.appliedDeposits || [];
  const viewReceipts = voucher?.appliedReceipts || [];
  const viewOrders = voucher?.paidOrders || [];

  const depCount = isReadOnly ? viewDeposits.length : availableDeposits.length;
  const recCount = isReadOnly ? viewReceipts.length : availableReceipts.length;
  const ordCount = isReadOnly ? viewOrders.length : unpaidOrders.length;
  const totalDocsCount = depCount + recCount + ordCount;

  const showDocsList = isReadOnly ? totalDocsCount > 0 : docsFetched && Boolean(partner);

  return (
    <div className="space-y-3 lg:flex-1 lg:min-h-0 lg:flex lg:flex-col lg:space-y-0 lg:gap-3">
      {/* Card 1: Khoản thu trực tiếp */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shrink-0">
        <div className="px-3.5 py-2.5 bg-slate-50/80 border-b border-slate-200 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#0066CC]" />
            <h3 className="text-[13px] font-bold text-slate-900">Khoản thu trực tiếp</h3>
            <span className="text-xs font-semibold text-[#0066CC] bg-[#EFF6FF] px-2 py-0.5 rounded-md tabular-nums">
              {formatDotInput(directTotal) || '0'} ₫
            </span>
          </div>
          {!isReadOnly && (
            <button
              type="button"
              onClick={handleAddDirectRow}
              className="h-7 px-2.5 rounded-lg border border-blue-200 bg-white text-xs font-semibold text-[#0066CC] hover:bg-[#EFF6FF] inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm dòng</span>
            </button>
          )}
        </div>

        <div className="max-h-[155px] overflow-y-auto asa-scroll divide-y divide-slate-100">
          {directRowsToRender.map((row, idx) => (
            <div
              key={`direct-${idx}`}
              className="p-2.5 sm:px-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
            >
              <div className="sm:col-span-5">
                {isReadOnly ? (
                  <span className="text-[13px] text-slate-800 font-medium">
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
                    placeholder="Nội dung thu tiền..."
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
                    aria-label={`Ngày thanh toán dòng ${idx + 1}`}
                    value={row.date}
                    onChange={(e) =>
                      onChangePaidRows((prev) =>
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
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-right font-semibold text-[13px] text-slate-900 tabular-nums outline-none focus:border-[#0066CC]"
                  />
                )}
              </div>
              <div className="sm:col-span-1 flex justify-end">
                {!isReadOnly && paidRows.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Xoá dòng thanh toán ${idx + 1}`}
                    onClick={() => onChangePaidRows((prev) => prev.filter((_, i) => i !== idx))}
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
                <span className="text-xs text-slate-400 tabular-nums hidden sm:inline">
                  Cập nhật {lastUpdated}
                </span>
              )}
              <button
                type="button"
                onClick={handleReload}
                className="h-8 px-3 rounded-lg border border-blue-200 bg-[#EFF6FF] text-xs font-semibold text-[#0066CC] hover:bg-[#DBEAFE] inline-flex items-center gap-1.5"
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
          {!showDocsList ? (
            <div className="py-12 px-4 text-center text-sm text-slate-400">
              Chọn khách hàng và bấm <strong className="text-slate-600">Lấy danh sách chứng từ</strong> để đối chiếu.
            </div>
          ) : totalDocsCount === 0 ? (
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
                {depCount > 0 && (
                  <>
                    <tr className="bg-emerald-50/75 border-y border-emerald-200/70">
                      <td colSpan={2} className="py-2 pl-4 pr-3">
                        <div className="inline-flex items-center gap-2">
                          <span className="font-bold text-emerald-800 text-[13px] uppercase">
                            Đặt cọc
                          </span>
                          <span className="text-emerald-700/80 tabular-nums text-[12.5px]">
                            ({isReadOnly ? depCount : `${selectedDepositIds.length}/${depCount}`})
                          </span>
                        </div>
                      </td>
                      <td className="py-2 px-3 text-right font-bold text-emerald-700 tabular-nums text-[14px]">
                        {formatDotInput(selectedDepSum) || '0'}
                      </td>
                      <td className="py-2 px-3 text-right text-slate-400 tabular-nums">—</td>
                      <td className="py-2 pl-2 pr-4 text-center">
                        {!isReadOnly && (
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
                        )}
                      </td>
                    </tr>
                    {(isReadOnly ? viewDeposits : availableDeposits).map((d) => {
                      const id = 'id' in d ? d.id : 0;
                      const checked = !isReadOnly && selectedDepositIds.includes(id);
                      return (
                        <tr
                          key={`dep-${d.code}`}
                          onClick={() => !isReadOnly && onToggleDeposit(id)}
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
                            {'dateLabel' in d ? d.dateLabel : d.date}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-emerald-700 text-[14px] tabular-nums whitespace-nowrap">
                            {formatDotInput(d.amount)}
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-400 tabular-nums">—</td>
                          <td
                            className="py-2.5 pl-2 pr-4 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {isReadOnly ? (
                              <span className="text-emerald-600 font-bold">✓</span>
                            ) : (
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => onToggleDeposit(id)}
                                className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                              />
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </>
                )}

                {recCount > 0 && (
                  <>
                    <tr className="bg-blue-50/75 border-y border-blue-200/70">
                      <td colSpan={2} className="py-2 pl-4 pr-3">
                        <div className="inline-flex items-center gap-2">
                          <span className="font-bold text-[#0052A3] text-[13px] uppercase">
                            Phiếu thu tiền
                          </span>
                          <span className="text-[#0066CC]/80 tabular-nums text-[12.5px]">
                            ({isReadOnly ? recCount : `${selectedReceiptIds.length}/${recCount}`})
                          </span>
                        </div>
                      </td>
                      <td className="py-2 px-3 text-right font-bold text-[#0066CC] tabular-nums text-[14px]">
                        {formatDotInput(selectedRecSum) || '0'}
                      </td>
                      <td className="py-2 px-3 text-right text-slate-400 tabular-nums">—</td>
                      <td className="py-2 pl-2 pr-4 text-center">
                        {!isReadOnly && (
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
                        )}
                      </td>
                    </tr>
                    {(isReadOnly ? viewReceipts : availableReceipts).map((r) => {
                      const id = 'id' in r ? r.id : 0;
                      const checked = !isReadOnly && selectedReceiptIds.includes(id);
                      return (
                        <tr
                          key={`rec-${r.code}`}
                          onClick={() => !isReadOnly && onToggleReceipt(id)}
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
                            {'dateLabel' in r ? r.dateLabel : r.date}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-[#0066CC] text-[14px] tabular-nums whitespace-nowrap">
                            {formatDotInput(r.amount)}
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-400 tabular-nums">—</td>
                          <td
                            className="py-2.5 pl-2 pr-4 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {isReadOnly ? (
                              <span className="text-[#0066CC] font-bold">✓</span>
                            ) : (
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => onToggleReceipt(id)}
                                className="w-4 h-4 accent-[#0066CC] rounded cursor-pointer"
                              />
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </>
                )}

                {ordCount > 0 && (
                  <>
                    <tr className="bg-amber-50/80 border-y border-amber-200/75">
                      <td colSpan={2} className="py-2 pl-4 pr-3">
                        <div className="inline-flex items-center gap-2">
                          <span className="font-bold text-amber-800 text-[13px] uppercase">
                            Phiếu bán hàng
                          </span>
                          <span className="text-amber-700/80 tabular-nums text-[12.5px]">
                            ({isReadOnly ? ordCount : `${selectedOrderCodes.length}/${ordCount}`})
                          </span>
                        </div>
                      </td>
                      <td className="py-2 px-3 text-right text-slate-400 tabular-nums">—</td>
                      <td className="py-2 px-3 text-right font-bold text-amber-700 tabular-nums text-[14px]">
                        {formatDotInput(selectedOrdSum) || '0'}
                      </td>
                      <td className="py-2 pl-2 pr-4 text-center">
                        {!isReadOnly && (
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
                        )}
                      </td>
                    </tr>
                    {(isReadOnly ? viewOrders : unpaidOrders).map((o) => {
                      const checked = !isReadOnly && selectedOrderCodes.includes(o.code);
                      return (
                        <tr
                          key={`ord-${o.code}`}
                          onClick={() => !isReadOnly && onToggleOrder(o.code)}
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
                            {isReadOnly ? (
                              <span className="text-amber-700 font-bold">✓</span>
                            ) : (
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => onToggleOrder(o.code)}
                                className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                              />
                            )}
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

      {/* Surplus Handling Box */}
      {!isReadOnly && paymentSummary.hasSurplus && (
        <div className="p-3 rounded-xl bg-amber-50/75 border border-amber-200 space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-bold text-amber-900">Xử lý tiền dư sau cấn trừ</span>
            <span className="text-xs font-bold text-emerald-700 tabular-nums">
              Dư +{formatMoney(paymentSummary.netBalance)}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label
              className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer text-xs ${
                surplusAction === 'new_deposit'
                  ? 'bg-white border-[#0066CC] font-semibold text-slate-900'
                  : 'bg-white/60 border-amber-200 text-slate-700'
              }`}
            >
              <input
                type="radio"
                name="surplusAction"
                checked={surplusAction === 'new_deposit'}
                onChange={() => onChangeSurplusAction('new_deposit')}
                className="accent-[#0066CC]"
              />
              <span>Tạo phiếu đặt cọc mới</span>
            </label>
            <label
              className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer text-xs ${
                surplusAction === 'refund_disburse'
                  ? 'bg-white border-[#0066CC] font-semibold text-slate-900'
                  : 'bg-white/60 border-amber-200 text-slate-700'
              }`}
            >
              <input
                type="radio"
                name="surplusAction"
                checked={surplusAction === 'refund_disburse'}
                onChange={() => onChangeSurplusAction('refund_disburse')}
                className="accent-[#0066CC]"
              />
              <span>Tạo phiếu chi hoàn trả</span>
            </label>
          </div>
        </div>
      )}
    </div>
  );
};
