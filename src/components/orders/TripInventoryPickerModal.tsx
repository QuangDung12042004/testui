import React, { useEffect, useMemo, useState } from 'react';
import { RotateCcw, Search, Truck, X } from 'lucide-react';
import type { SalesOrderItem, TripInventoryRow } from '../../types/erp';
import { formatDotInput, formatMoney, formatNumber, parseDotInput, removeDiacritics } from '../../utils/erpLogic';

interface TripInventoryPickerModalProps {
  open: boolean;
  inventory: TripInventoryRow[];
  onClose: () => void;
  onConfirm: (items: SalesOrderItem[]) => void;
}

export const TripInventoryPickerModal: React.FC<TripInventoryPickerModalProps> = ({
  open,
  inventory,
  onClose,
  onConfirm,
}) => {
  const [tripQuery, setTripQuery] = useState('');
  const [itemQuery, setItemQuery] = useState('');
  const [onlyChecked, setOnlyChecked] = useState(false);
  const [selection, setSelection] = useState<
    Record<string, { checked: boolean; buyQty: number; customPrice: number }>
  >({});
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    const init: Record<string, { checked: boolean; buyQty: number; customPrice: number }> = {};
    for (const row of inventory) {
      init[row.key] = { checked: false, buyQty: 0, customPrice: 0 };
    }
    setSelection(init);
    setTripQuery('');
    setItemQuery('');
    setOnlyChecked(false);
    setErrorMsg('');
  }, [open, inventory]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [open, onClose]);

  const filtered = useMemo(() => {
    const tq = removeDiacritics(tripQuery.trim());
    const iq = removeDiacritics(itemQuery.trim());
    return inventory.filter((inv) => {
      if (onlyChecked && !selection[inv.key]?.checked) return false;
      if (tq && !removeDiacritics(inv.tripCode).includes(tq)) return false;
      if (
        iq &&
        !removeDiacritics(
          `${inv.itemCode} ${inv.itemName} ${inv.tripCode} ${inv.supplierName}`
        ).includes(iq)
      ) {
        return false;
      }
      return true;
    });
  }, [inventory, onlyChecked, selection, tripQuery, itemQuery]);

  const summary = useMemo(() => {
    let count = 0;
    let totalQty = 0;
    let totalMoney = 0;
    for (const inv of inventory) {
      const st = selection[inv.key];
      if (st?.checked && st.buyQty > 0) {
        const unitPrice = st.customPrice > 0 ? st.customPrice : inv.price;
        count += 1;
        totalQty += st.buyQty;
        totalMoney += st.buyQty * unitPrice;
      }
    }
    return { count, totalQty, totalMoney };
  }, [inventory, selection]);

  if (!open) return null;

  const checkedRowCount = Object.values(selection).filter((s) => s.checked).length;
  const allFilteredChecked =
    filtered.length > 0 && filtered.every((inv) => selection[inv.key]?.checked);

  const toggleAll = (checked: boolean) => {
    setErrorMsg('');
    setSelection((prev) => {
      const next = { ...prev };
      for (const inv of filtered) {
        const existing = next[inv.key] || { checked: false, buyQty: 0, customPrice: 0 };
        next[inv.key] = {
          ...existing,
          checked,
          buyQty:
            checked && existing.buyQty <= 0
              ? Math.min(100, inv.remaining)
              : existing.buyQty,
        };
      }
      return next;
    });
  };

  const toggleRow = (inv: TripInventoryRow, checked: boolean) => {
    setErrorMsg('');
    setSelection((prev) => {
      const cur = prev[inv.key] || { checked: false, buyQty: 0, customPrice: 0 };
      return {
        ...prev,
        [inv.key]: {
          ...cur,
          checked,
          buyQty: checked && cur.buyQty <= 0 ? Math.min(100, inv.remaining) : cur.buyQty,
        },
      };
    });
  };

  const handleQtyChange = (inv: TripInventoryRow, rawVal: number) => {
    setErrorMsg('');
    const clamped = Math.min(inv.remaining, Math.max(0, rawVal));
    setSelection((prev) => {
      const cur = prev[inv.key] || { checked: false, buyQty: 0, customPrice: 0 };
      return {
        ...prev,
        [inv.key]: {
          ...cur,
          checked: clamped > 0,
          buyQty: clamped,
        },
      };
    });
  };

  const handlePriceChange = (inv: TripInventoryRow, rawVal: number) => {
    setErrorMsg('');
    setSelection((prev) => {
      const cur = prev[inv.key] || { checked: false, buyQty: 0, customPrice: 0 };
      return {
        ...prev,
        [inv.key]: {
          ...cur,
          customPrice: Math.max(0, rawVal),
        },
      };
    });
  };

  const handleConfirm = () => {
    const added: SalesOrderItem[] = [];
    let hasZeroChecked = false;
    for (const inv of inventory) {
      const st = selection[inv.key];
      if (st?.checked) {
        if (st.buyQty > 0) {
          added.push({
            itemCode: inv.itemCode,
            itemName: inv.itemName,
            tripCode: inv.tripCode,
            supplierCode: inv.supplierCode,
            supplierName: inv.supplierName,
            qty: st.buyQty,
            maxQty: inv.remaining,
            price: st.customPrice > 0 ? st.customPrice : inv.price,
            note: '',
          });
        } else {
          hasZeroChecked = true;
        }
      }
    }
    if (added.length === 0) {
      setErrorMsg(
        hasZeroChecked
          ? 'Vui lòng nhập SL muốn mua (> 0) cho các mặt hàng đã chọn.'
          : 'Vui lòng chọn ít nhất 1 mặt hàng tồn kho.'
      );
      return;
    }
    onConfirm(added);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[150] bg-slate-900/45 backdrop-blur-[2px] flex items-start lg:items-center justify-center p-2.5 pt-3 sm:p-4 sm:pt-5 lg:pt-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tripInvPickerTitle"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-[1120px] h-[calc(100dvh-1.5rem)] sm:h-[min(740px,calc(100dvh-2.5rem))] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-4 sm:px-5 py-3 sm:py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 id="tripInvPickerTitle" className="text-[15.5px] sm:text-[16px] font-bold text-slate-900">
              Chọn hàng hoá từ tồn kho chuyến xe
            </h2>
          </div>
          <button
            type="button"
            aria-label="Đóng bảng chọn tồn kho"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-900 inline-flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 sm:p-4 bg-[#F8FAFC] flex flex-col gap-3 flex-1 min-h-0 overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="relative w-full sm:w-56">
              <Truck className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                aria-label="Lọc theo mã chuyến xe"
                value={tripQuery}
                onChange={(e) => setTripQuery(e.target.value)}
                placeholder="Lọc mã chuyến xe..."
                className="w-full h-10 sm:h-9 pl-9 pr-3 rounded-lg border border-slate-300 bg-white text-[13px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0066CC]"
              />
            </div>

            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                aria-label="Tìm theo mã hàng hoặc tên hàng"
                value={itemQuery}
                onChange={(e) => setItemQuery(e.target.value)}
                placeholder="Tìm mã hàng, tên hàng, nhà cung cấp..."
                className="w-full h-10 sm:h-9 pl-9 pr-3 rounded-lg border border-slate-300 bg-white text-[13px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0066CC]"
              />
            </div>

            <button
              type="button"
              onClick={() => setOnlyChecked((prev) => !prev)}
              className={`h-10 sm:h-9 px-3 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                onlyChecked
                  ? 'bg-[#EFF6FF] border-[#93C5FD] text-[#0066CC]'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {onlyChecked
                ? `Hiện tất cả (${checkedRowCount} đã chọn)`
                : `Chỉ hiện đã chọn (${checkedRowCount})`}
            </button>

            <button
              type="button"
              onClick={() => {
                setTripQuery('');
                setItemQuery('');
                setOnlyChecked(false);
              }}
              className="h-10 sm:h-9 px-3 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-200/70 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Đặt lại</span>
            </button>
          </div>

          {errorMsg && (
            <div className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2 shrink-0">
              {errorMsg}
            </div>
          )}

          <div
            data-testid="trip-inv-scroll-container"
            className="flex-1 min-h-0 bg-white border border-slate-200 rounded-xl overflow-y-auto overflow-x-hidden lg:overflow-auto asa-scroll"
          >
            {/* Mobile & Tablet Vertical Scroll Cards (< lg) */}
            <div className="lg:hidden">
              <div className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200 px-3.5 py-2.5 flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    aria-label="Chọn tất cả lô hàng"
                    checked={allFilteredChecked}
                    onChange={(e) => toggleAll(e.target.checked)}
                    className="w-4 h-4 accent-[#0066CC] rounded cursor-pointer"
                  />
                  <span>Chọn tất cả ({filtered.length})</span>
                </label>
                <span className="text-[11.5px] font-medium text-slate-500 tabular-nums">
                  Đã chọn {checkedRowCount}
                </span>
              </div>

              {filtered.length === 0 ? (
                <div className="py-12 px-4 text-center text-sm text-slate-400">
                  Không tìm thấy hàng hoá tồn kho phù hợp.
                </div>
              ) : (
                <div className="p-2.5 space-y-2.5 bg-slate-50/70">
                  {filtered.map((inv) => {
                    const st = selection[inv.key] || { checked: false, buyQty: 0 };
                    return (
                      <div
                        key={`m-${inv.key}`}
                        onClick={() => toggleRow(inv, !st.checked)}
                        className={`rounded-xl border p-3 cursor-pointer transition-colors space-y-2.5 shadow-xs ${
                          st.checked
                            ? 'bg-[#EFF6FF]/80 border-[#93C5FD]'
                            : 'bg-white border-slate-200 active:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <div
                            className="pt-0.5 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              aria-label={`Chọn ${inv.itemName} từ chuyến ${inv.tripCode}`}
                              checked={st.checked}
                              onChange={(e) => toggleRow(inv, e.target.checked)}
                              className="w-5 h-5 accent-[#0066CC] rounded cursor-pointer"
                            />
                          </div>

                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-blue-50 font-mono text-[11.5px] font-semibold text-[#0066CC] truncate">
                                {inv.tripCode}
                              </span>
                              <span className="text-[11.5px] font-medium text-slate-500 tabular-nums shrink-0">
                                {inv.date}
                              </span>
                            </div>
                            <div className="text-[14px] font-bold text-slate-900 leading-snug break-words">
                              {inv.itemName}
                            </div>
                            <div className="flex items-center gap-1.5 text-[11.5px] text-slate-500 flex-wrap">
                              <span className="font-mono font-semibold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">
                                {inv.itemCode}
                              </span>
                              <span className="truncate">
                                {inv.supplierCode} · {inv.supplierName}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div
                          className="grid grid-cols-3 gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-100 items-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="min-w-0">
                            <div className="text-[11px] font-medium text-slate-500">Còn lại</div>
                            <div className="text-[13px] font-bold text-slate-900 tabular-nums mt-0.5 truncate">
                              {formatNumber(inv.remaining)}{' '}
                              <span className="text-[11px] font-normal text-slate-500">
                                {inv.unit}
                              </span>
                            </div>
                          </div>

                          <div className="min-w-0">
                            <div className="text-[11px] font-medium text-slate-500">Đơn giá</div>
                            <div className="text-[13px] font-semibold text-slate-800 tabular-nums mt-0.5 truncate">
                              {formatMoney(inv.price)}
                            </div>
                          </div>

                          <div className="min-w-0">
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1 text-right">
                              SL muốn mua
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={inv.remaining}
                              aria-label={`Số lượng mua ${inv.itemName} chuyến ${inv.tripCode}`}
                              value={st.buyQty || ''}
                              placeholder="0"
                              onChange={(e) =>
                                handleQtyChange(inv, Number(e.target.value) || 0)
                              }
                              className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-right text-[13.5px] font-bold tabular-nums outline-none focus:border-[#0066CC] focus:ring-2 focus:ring-[#0066CC]/15"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Desktop Full Table (>= lg) */}
            <table className="hidden lg:table w-full border-collapse min-w-[880px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left text-[11.5px] font-semibold text-slate-500 sticky top-0 z-10">
                  <th className="w-11 py-2.5 px-3 text-center">
                    <input
                      type="checkbox"
                      aria-label="Chọn tất cả lô hàng"
                      checked={allFilteredChecked}
                      onChange={(e) => toggleAll(e.target.checked)}
                      className="w-4 h-4 accent-[#0066CC] rounded cursor-pointer"
                    />
                  </th>
                  <th className="w-40 py-2.5 px-2.5">Mã chuyến xe</th>
                  <th className="py-2.5 px-2.5">Nhà cung cấp</th>
                  <th className="py-2.5 px-2.5">Hàng hoá</th>
                  <th className="w-16 py-2.5 px-2 text-center">ĐVT</th>
                  <th className="w-24 py-2.5 px-2.5 text-right">Còn lại</th>
                  <th className="w-28 py-2.5 px-2.5 text-right">Đơn giá</th>
                  <th className="w-36 py-2.5 px-2.5 text-right">Giá nhập (₫)</th>
                  <th className="w-32 py-2.5 px-3 text-right">SL muốn mua</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-sm text-slate-400">
                      Không tìm thấy hàng hoá tồn kho phù hợp.
                    </td>
                  </tr>
                ) : (
                  filtered.map((inv) => {
                    const st = selection[inv.key] || { checked: false, buyQty: 0, customPrice: 0 };
                    return (
                      <tr
                        key={inv.key}
                        onClick={() => toggleRow(inv, !st.checked)}
                        className={`cursor-pointer transition-colors ${
                          st.checked ? 'bg-[#EFF6FF]/75' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td
                          className="py-2 px-3 text-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            aria-label={`Chọn ${inv.itemName} từ chuyến ${inv.tripCode}`}
                            checked={st.checked}
                            onChange={(e) => toggleRow(inv, e.target.checked)}
                            className="w-4 h-4 accent-[#0066CC] rounded cursor-pointer"
                          />
                        </td>
                        <td className="py-2 px-2.5 whitespace-nowrap">
                          <div className="font-mono text-[12.5px] font-semibold text-[#0066CC]">
                            {inv.tripCode}
                          </div>
                          <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                            {inv.date}
                          </div>
                        </td>
                        <td className="py-2 px-2.5 text-slate-700 text-[12.5px]">
                          {inv.supplierCode} · {inv.supplierName}
                        </td>
                        <td className="py-2 px-2.5">
                          <div className="font-mono text-[12px] font-semibold text-slate-800">
                            {inv.itemCode}
                          </div>
                          <div className="text-[12.5px] font-medium text-slate-600 mt-0.5">
                            {inv.itemName}
                          </div>
                        </td>
                        <td className="py-2 px-2 text-center text-slate-500">{inv.unit}</td>
                        <td className="py-2 px-2.5 text-right font-semibold text-slate-900 tabular-nums">
                          {formatNumber(inv.remaining)}
                        </td>
                        <td className="py-2 px-2.5 text-right tabular-nums text-slate-700 whitespace-nowrap">
                          {formatMoney(inv.price)}
                        </td>
                        <td className="py-2 px-2.5" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="text"
                            inputMode="numeric"
                            aria-label={`Giá nhập ${inv.itemName} chuyến ${inv.tripCode}`}
                            value={formatDotInput(st.customPrice)}
                            placeholder="0"
                            onChange={(e) =>
                              handlePriceChange(inv, parseDotInput(e.target.value))
                            }
                            className="w-full h-8 px-2.5 rounded-md border border-slate-300 bg-white text-right font-semibold tabular-nums outline-none focus:border-[#0066CC]"
                          />
                        </td>
                        <td className="py-2 px-3" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="number"
                            min={0}
                            max={inv.remaining}
                            aria-label={`Số lượng mua ${inv.itemName} chuyến ${inv.tripCode}`}
                            value={st.buyQty || ''}
                            placeholder="0"
                            onChange={(e) =>
                              handleQtyChange(inv, Number(e.target.value) || 0)
                            }
                            className="w-full h-8 px-2.5 rounded-md border border-slate-300 bg-white text-right font-semibold tabular-nums outline-none focus:border-[#0066CC]"
                          />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl px-3 sm:px-4 py-2.5 grid grid-cols-3 gap-2 sm:gap-3 items-center shrink-0">
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-500">Đã chọn</div>
              <div className="text-[13.5px] sm:text-[15px] font-bold text-slate-900 tabular-nums truncate">
                {summary.count} mặt hàng
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-500">Tổng SL mua</div>
              <div className="text-[13.5px] sm:text-[15px] font-bold text-slate-900 tabular-nums truncate">
                {formatNumber(summary.totalQty)}
              </div>
            </div>
            <div className="min-w-0 text-right">
              <div className="text-[11px] font-medium text-slate-500">Tổng tạm tính</div>
              <div className="text-[14px] sm:text-[17px] font-bold text-[#0066CC] tabular-nums truncate">
                {formatMoney(summary.totalMoney)}
              </div>
            </div>
          </div>
        </div>

        <div className="px-4 sm:px-5 py-3 border-t border-slate-200 bg-white flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 h-11 sm:h-9 px-4 rounded-xl sm:rounded-lg border border-slate-300 bg-white text-[13.5px] sm:text-[13px] font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            Huỷ
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 sm:flex-none h-11 sm:h-9 px-4 sm:px-5 rounded-xl sm:rounded-lg bg-[#0066CC] text-white text-[13.5px] sm:text-[13px] font-semibold hover:bg-[#0052A3] transition-colors whitespace-nowrap"
          >
            Thêm hàng hoá đã chọn
          </button>
        </div>
      </div>
    </div>
  );
};
