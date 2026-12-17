import React, { useEffect, useMemo, useState } from 'react';
import { Search, Trash2, X } from 'lucide-react';
import { GOODS_CATALOG } from '../../data/seed';
import type { TripItem, WasteMode } from '../../types/erp';
import {
  formatDotInput,
  formatNumber,
  parseDotInput,
  removeDiacritics,
} from '../../utils/erpLogic';

interface MultiGoodsPickerModalProps {
  open: boolean;
  existingItems: TripItem[];
  wasteMode: WasteMode;
  onClose: () => void;
  onConfirm: (additions: TripItem[], generalWaste: { qty: number; price: number } | null) => void;
}

interface RowDraft {
  checked: boolean;
  qty: number;
  waste: number;
  price: number;
}

export const MultiGoodsPickerModal: React.FC<MultiGoodsPickerModalProps> = ({
  open,
  existingItems,
  wasteMode,
  onClose,
  onConfirm,
}) => {
  const [search, setSearch] = useState('');
  const [drafts, setDrafts] = useState<Record<string, RowDraft>>({});
  const [rowWasteQty, setRowWasteQty] = useState(0);
  const [rowWastePrice, setRowWastePrice] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');

  const isSharedWaste = wasteMode === 'shared';

  useEffect(() => {
    if (!open) return;
    const init: Record<string, RowDraft> = {};
    for (const g of GOODS_CATALOG) {
      if (!g.isWaste) {
        init[g.code] = { checked: false, qty: 0, waste: 0, price: 0 };
      }
    }
    setDrafts(init);
    setSearch('');
    setRowWasteQty(0);
    setRowWastePrice(0);
    setErrorMsg('');
  }, [open]);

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

  const existingCodes = useMemo(
    () => new Set(existingItems.map((it) => it.catalogCode).filter(Boolean)),
    [existingItems]
  );

  const hasExistingWasteRow = existingItems.some((it) => it.isWaste || it.catalogCode === 'RAC');
  const showSharedWasteRow = isSharedWaste && !hasExistingWasteRow;

  const filteredCatalog = useMemo(() => {
    const q = removeDiacritics(search.trim());
    return GOODS_CATALOG.filter(
      (g) =>
        !g.isWaste &&
        !existingCodes.has(g.code) &&
        (!q || removeDiacritics(`${g.code} ${g.name}`).includes(q))
    );
  }, [existingCodes, search]);

  if (!open) return null;

  const selectedCount = Object.values(drafts).filter((d) => d.checked).length;
  const allFilteredChecked =
    filteredCatalog.length > 0 && filteredCatalog.every((g) => drafts[g.code]?.checked);

  const toggleAll = (checked: boolean) => {
    setDrafts((prev) => {
      const next = { ...prev };
      for (const g of filteredCatalog) {
        next[g.code] = { ...next[g.code], checked };
      }
      return next;
    });
  };

  const updateField = (code: string, field: keyof RowDraft, val: number | boolean) => {
    setErrorMsg('');
    setDrafts((prev) => {
      const cur = prev[code] || { checked: false, qty: 0, waste: 0, price: 0 };
      const updated = { ...cur, [field]: val };
      if ((field === 'qty' || field === 'waste') && Number(val) > 0) {
        updated.checked = true;
      }
      return { ...prev, [code]: updated };
    });
  };

  const handleRowWasteQtyChange = (val: number) => {
    setErrorMsg('');
    setRowWasteQty(Math.max(0, val));
  };

  const handleConfirm = () => {
    const chosenCodes = Object.keys(drafts).filter((c) => drafts[c].checked);
    const hasValidSharedWaste = showSharedWasteRow && rowWasteQty > 0;

    if (chosenCodes.length === 0 && !hasValidSharedWaste) {
      setErrorMsg(
        showSharedWasteRow
          ? 'Vui lòng chọn ít nhất 1 mặt hàng hoặc nhập số lượng Rác huỷ.'
          : 'Vui lòng chọn ít nhất 1 mặt hàng.'
      );
      return;
    }

    const additions: TripItem[] = [];
    for (const code of chosenCodes) {
      const cat = GOODS_CATALOG.find((g) => g.code === code);
      const st = drafts[code];
      if (!cat) continue;
      additions.push({
        catalogCode: cat.code,
        name: cat.name,
        userCode: '',
        note: '',
        qty: st.qty || 0,
        price: st.price || 0,
        sold: 0,
        waste: isSharedWaste ? 0 : st.waste || 0,
        isWaste: false,
      });
    }

    onConfirm(
      additions,
      hasValidSharedWaste ? { qty: rowWasteQty, price: rowWastePrice } : null
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[150] bg-slate-900/45 backdrop-blur-[2px] flex items-start lg:items-center justify-center p-2.5 pt-3 sm:p-4 sm:pt-5 lg:pt-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="multiGoodsTitle"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-[920px] h-[calc(100dvh-1.5rem)] sm:h-[min(720px,calc(100dvh-2.5rem))] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-4 sm:px-5 py-3 sm:py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 id="multiGoodsTitle" className="text-[15.5px] sm:text-[16px] font-bold text-slate-900">
              Chọn nhiều hàng hoá từ danh mục
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isSharedWaste
                ? 'Chế độ Rác huỷ chung · Chọn hàng hoá và nhập nhanh số lượng, giá nhập'
                : 'Chế độ Rác huỷ riêng · Chọn hàng hoá và nhập nhanh số lượng, rác huỷ, giá nhập'}
            </p>
          </div>
          <button
            type="button"
            aria-label="Đóng chọn hàng hoá"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-900 inline-flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 sm:p-4 bg-[#F8FAFC] flex flex-col gap-3 flex-1 min-h-0 overflow-hidden">
          <div className="relative shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo mã hàng hoặc tên hàng hoá..."
              className="w-full h-10 sm:h-9 pl-9 pr-3 rounded-lg border border-slate-300 bg-white text-[13.5px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0066CC] focus:ring-2 focus:ring-[#0066CC]/15"
            />
          </div>

          {errorMsg && (
            <div className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2 shrink-0">
              {errorMsg}
            </div>
          )}

          <div
            data-testid="multi-goods-scroll-container"
            className="flex-1 min-h-0 bg-white border border-slate-200 rounded-xl overflow-y-auto overflow-x-hidden lg:overflow-auto asa-scroll"
          >
            {/* Mobile & Tablet Vertical Card List (< lg) — Zero horizontal scroll */}
            <div className="lg:hidden divide-y divide-slate-100">
              <div className="sticky top-0 z-10 bg-slate-50/95 backdrop-blur-xs border-b border-slate-200 px-3.5 py-2.5 flex items-center justify-between gap-2">
                <label className="flex items-center gap-2.5 cursor-pointer text-[12.5px] font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    aria-label="Chọn tất cả hàng hoá"
                    checked={allFilteredChecked}
                    onChange={(e) => toggleAll(e.target.checked)}
                    className="w-4.5 h-4.5 accent-[#0066CC] rounded cursor-pointer"
                  />
                  <span>Chọn tất cả ({filteredCatalog.length})</span>
                </label>
                <span className="text-[12px] text-slate-500 tabular-nums">
                  Đã chọn <strong className="text-[#0066CC]">{selectedCount}</strong>
                </span>
              </div>

              {showSharedWasteRow && (
                <div className="p-3.5 bg-amber-50/75 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <Trash2 className="w-4 h-4 text-amber-700 shrink-0" />
                    <span className="font-mono text-[12px] font-bold text-amber-800">RAC</span>
                    <span className="text-[13.5px] font-semibold text-amber-950 truncate">
                      Rác huỷ (chung cả chuyến)
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-medium text-amber-900/80 mb-1">
                        Số lượng
                      </label>
                      <input
                        type="number"
                        min={0}
                        aria-label="Số lượng rác huỷ chung"
                        value={rowWasteQty || ''}
                        placeholder="0"
                        onChange={(e) => handleRowWasteQtyChange(Number(e.target.value) || 0)}
                        className="w-full h-9 px-2.5 rounded-lg border border-amber-300 bg-white text-right text-[13px] font-semibold tabular-nums outline-none focus:border-[#0066CC]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-amber-900/80 mb-1">
                        Giá nhập (₫)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        aria-label="Tiền rác huỷ chung"
                        value={formatDotInput(rowWastePrice)}
                        placeholder="0"
                        onChange={(e) => setRowWastePrice(parseDotInput(e.target.value))}
                        className="w-full h-9 px-2.5 rounded-lg border border-amber-300 bg-white text-right text-[13px] font-semibold tabular-nums outline-none focus:border-[#0066CC]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {filteredCatalog.length === 0 ? (
                <div className="py-10 px-4 text-center text-sm text-slate-400">
                  Không còn hàng hoá phù hợp trong danh mục.
                </div>
              ) : (
                filteredCatalog.map((g) => {
                  const st = drafts[g.code] || {
                    checked: false,
                    qty: 0,
                    waste: 0,
                    price: 0,
                  };
                  return (
                    <div
                      key={`m-${g.code}`}
                      className={`p-3.5 space-y-2.5 transition-colors ${
                        st.checked ? 'bg-[#EFF6FF]/70' : 'bg-white'
                      }`}
                    >
                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          aria-label={`Chọn ${g.name}`}
                          checked={st.checked}
                          onChange={(e) => updateField(g.code, 'checked', e.target.checked)}
                          className="w-4.5 h-4.5 mt-0.5 accent-[#0066CC] rounded cursor-pointer shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono text-[12px] font-semibold text-[#0066CC]">
                              {g.code}
                            </span>
                            <span className="text-[13.5px] font-semibold text-slate-900 leading-snug">
                              {g.name}
                            </span>
                          </div>
                        </div>
                      </label>

                      <div
                        className={`grid gap-2.5 ${
                          isSharedWaste ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'
                        }`}
                      >
                        <div>
                          <label className="block text-[11px] font-medium text-slate-500 mb-1">
                            Số lượng
                          </label>
                          <input
                            type="number"
                            min={0}
                            aria-label={`Số lượng ${g.name}`}
                            value={st.qty || ''}
                            placeholder="0"
                            onChange={(e) =>
                              updateField(g.code, 'qty', Math.max(0, Number(e.target.value) || 0))
                            }
                            className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-right text-[13px] font-medium tabular-nums outline-none focus:border-[#0066CC]"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-medium text-slate-500 mb-1">
                            Giá nhập (₫)
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            aria-label={`Giá nhập ${g.name}`}
                            value={formatDotInput(st.price)}
                            placeholder="0"
                            onChange={(e) =>
                              updateField(g.code, 'price', parseDotInput(e.target.value))
                            }
                            className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-right text-[13px] font-medium tabular-nums outline-none focus:border-[#0066CC]"
                          />
                        </div>

                        {!isSharedWaste && (
                          <div className="col-span-2 sm:col-span-1">
                            <label className="block text-[11px] font-medium text-slate-500 mb-1">
                              Rác huỷ
                            </label>
                            <input
                              type="number"
                              min={0}
                              aria-label={`Rác huỷ ${g.name}`}
                              value={st.waste || ''}
                              placeholder="0"
                              onChange={(e) =>
                                updateField(
                                  g.code,
                                  'waste',
                                  Math.max(0, Number(e.target.value) || 0)
                                )
                              }
                              className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-right text-[13px] font-medium tabular-nums outline-none focus:border-[#0066CC]"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Desktop Table (>= lg) */}
            <table className="hidden lg:table w-full border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left text-[11.5px] font-semibold text-slate-500 sticky top-0 z-10">
                  <th className="w-11 py-2.5 px-3 text-center">
                    <input
                      type="checkbox"
                      aria-label="Chọn tất cả hàng hoá"
                      checked={allFilteredChecked}
                      onChange={(e) => toggleAll(e.target.checked)}
                      className="w-4 h-4 accent-[#0066CC] rounded cursor-pointer"
                    />
                  </th>
                  <th className="w-24 py-2.5 px-2.5">Mã HH</th>
                  <th className="py-2.5 px-2.5">Tên hàng hoá</th>
                  <th className="w-28 py-2.5 px-2.5 text-right">Số lượng</th>
                  <th className="w-36 py-2.5 px-3 text-right">Giá nhập (₫)</th>
                  {!isSharedWaste && (
                    <th className="w-28 py-2.5 px-2.5 text-right">Rác huỷ</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {showSharedWasteRow && (
                  <tr className="bg-amber-50/70">
                    <td className="py-2.5 px-3 text-center">
                      <Trash2 className="w-4 h-4 text-amber-700 mx-auto" />
                    </td>
                    <td className="py-2.5 px-2.5 font-mono font-semibold text-amber-800">
                      RAC
                    </td>
                    <td className="py-2.5 px-2.5 font-semibold text-amber-900">
                      Rác huỷ (chung cả chuyến)
                    </td>
                    <td className="py-2.5 px-2.5">
                      <input
                        type="number"
                        min={0}
                        aria-label="Số lượng rác huỷ chung"
                        value={rowWasteQty || ''}
                        placeholder="0"
                        onChange={(e) => handleRowWasteQtyChange(Number(e.target.value) || 0)}
                        className="w-full h-8 px-2.5 rounded-md border border-amber-300 bg-white text-right font-semibold tabular-nums outline-none focus:border-[#0066CC]"
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <input
                        type="text"
                        inputMode="numeric"
                        aria-label="Tiền rác huỷ chung"
                        value={formatDotInput(rowWastePrice)}
                        placeholder="0"
                        onChange={(e) => setRowWastePrice(parseDotInput(e.target.value))}
                        className="w-full h-8 px-2.5 rounded-md border border-amber-300 bg-white text-right font-semibold tabular-nums outline-none focus:border-[#0066CC]"
                      />
                    </td>
                  </tr>
                )}

                {filteredCatalog.length === 0 ? (
                  <tr>
                    <td
                      colSpan={isSharedWaste ? 5 : 6}
                      className="py-10 text-center text-sm text-slate-400"
                    >
                      Không còn hàng hoá phù hợp trong danh mục.
                    </td>
                  </tr>
                ) : (
                  filteredCatalog.map((g) => {
                    const st = drafts[g.code] || {
                      checked: false,
                      qty: 0,
                      waste: 0,
                      price: 0,
                    };
                    return (
                      <tr
                        key={g.code}
                        onClick={() => updateField(g.code, 'checked', !st.checked)}
                        className={`cursor-pointer transition-colors ${
                          st.checked ? 'bg-[#EFF6FF]/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td
                          className="py-2 px-3 text-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            aria-label={`Chọn ${g.name}`}
                            checked={st.checked}
                            onChange={(e) => updateField(g.code, 'checked', e.target.checked)}
                            className="w-4 h-4 accent-[#0066CC] rounded cursor-pointer"
                          />
                        </td>
                        <td className="py-2 px-2.5 font-mono text-[12.5px] font-semibold text-[#0066CC]">
                          {g.code}
                        </td>
                        <td className="py-2 px-2.5 font-medium text-slate-900">{g.name}</td>
                        <td className="py-2 px-2.5" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="number"
                            min={0}
                            aria-label={`Số lượng ${g.name}`}
                            value={st.qty || ''}
                            placeholder="0"
                            onChange={(e) =>
                              updateField(g.code, 'qty', Math.max(0, Number(e.target.value) || 0))
                            }
                            className="w-full h-8 px-2.5 rounded-md border border-slate-300 bg-white text-right font-medium tabular-nums outline-none focus:border-[#0066CC]"
                          />
                        </td>
                        <td className="py-2 px-3" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="text"
                            inputMode="numeric"
                            aria-label={`Giá nhập ${g.name}`}
                            value={formatDotInput(st.price)}
                            placeholder="0"
                            onChange={(e) =>
                              updateField(g.code, 'price', parseDotInput(e.target.value))
                            }
                            className="w-full h-8 px-2.5 rounded-md border border-slate-300 bg-white text-right font-medium tabular-nums outline-none focus:border-[#0066CC]"
                          />
                        </td>
                        {!isSharedWaste && (
                          <td className="py-2 px-2.5" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="number"
                              min={0}
                              aria-label={`Rác huỷ ${g.name}`}
                              value={st.waste || ''}
                              placeholder="0"
                              onChange={(e) =>
                                updateField(
                                  g.code,
                                  'waste',
                                  Math.max(0, Number(e.target.value) || 0)
                                )
                              }
                              className="w-full h-8 px-2.5 rounded-md border border-slate-300 bg-white text-right font-medium tabular-nums outline-none focus:border-[#0066CC]"
                            />
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="px-4 sm:px-5 py-3 border-t border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
          <span className="text-xs font-medium text-slate-600 tabular-nums">
            Đã chọn <strong className="text-slate-900">{selectedCount}</strong> mặt hàng
            {showSharedWasteRow && rowWasteQty > 0
              ? ` · Rác huỷ chung: ${formatNumber(rowWasteQty)}`
              : ''}
          </span>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none h-11 sm:h-9 px-3 sm:px-4 rounded-xl sm:rounded-lg border border-slate-300 bg-white text-[13px] font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              Đóng
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="flex-1 sm:flex-none h-11 sm:h-9 px-3 sm:px-4 rounded-xl sm:rounded-lg bg-[#0066CC] text-white text-[13px] font-semibold hover:bg-[#0052A3] transition-colors whitespace-nowrap"
            >
              {selectedCount > 0 ? `Thêm ${selectedCount} mặt hàng` : 'Thêm vào danh sách'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
