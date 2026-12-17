import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Plus, Trash2, X } from 'lucide-react';
import { GOODS_CATALOG, SUPPLIERS } from '../../data/seed';
import type { Trip, TripExpense, TripItem, WasteMode } from '../../types/erp';
import {
  calcTripItemTotals,
  calcTripStats,
  formatDateVN,
  formatDotInput,
  formatMoney,
  formatNumber,
  generateNextCode,
  parseDotInput,
} from '../../utils/erpLogic';
import { SearchableSelect } from '../SearchableSelect';
import { StatusLabel } from '../TablePrimitives';
import { MultiGoodsPickerModal } from './MultiGoodsPickerModal';

interface TripModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  trip: Trip | null;
  existingCodes: string[];
  currentUser: string;
  wasteMode: WasteMode;
  onClose: () => void;
  onSaveCreate: (trip: Trip) => void;
  onSaveEdit: (trip: Trip) => void;
  onCompleteTrip?: (trip: Trip) => void;
}

export const TripModal: React.FC<TripModalProps> = ({
  open,
  mode,
  trip,
  existingCodes,
  currentUser,
  wasteMode,
  onClose,
  onSaveCreate,
  onSaveEdit,
  onCompleteTrip,
}) => {
  const [activeTab, setActiveTab] = useState<'info' | 'expenses'>('info');
  const [supplier, setSupplier] = useState('');
  const [tripUserCode, setTripUserCode] = useState('');
  const [date, setDate] = useState('2026-12-07');
  const [plate, setPlate] = useState('');
  const [items, setItems] = useState<TripItem[]>([]);
  const [expenses, setExpenses] = useState<TripExpense[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [generalInfoCollapsed, setGeneralInfoCollapsed] = useState(false);
  const [expandedItemIdx, setExpandedItemIdx] = useState<number | null>(null);
  const [expandedExpenseId, setExpandedExpenseId] = useState<number | null>(null);
  const expenseListRef = useRef<HTMLDivElement>(null);

  const isSharedWaste = wasteMode === 'shared';

  const isReadOnly = useMemo(() => {
    if (mode === 'create' || !trip) return false;
    return calcTripStats(trip).status === 'Disable';
  }, [mode, trip]);

  useEffect(() => {
    if (!open) return;
    setActiveTab('info');
    setErrorMsg('');
    setPickerOpen(false);
    setGeneralInfoCollapsed(false);
    setExpandedItemIdx(null);
    setExpandedExpenseId(null);

    if (mode === 'create') {
      setSupplier('');
      setTripUserCode('');
      setDate('2026-12-07');
      setPlate('');
      setItems([]);
      setExpenses([]);
    } else if (trip) {
      setSupplier(trip.supplier);
      setTripUserCode(trip.userCode || '');
      setDate(trip.date || '2026-12-07');
      setPlate(trip.plate || '');
      setItems(trip.items.map((it) => ({ ...it, note: it.note || '' })));
      setExpenses((trip.expenses || []).map((ex) => ({ ...ex, qty: ex.qty ?? 1 })));
    }
  }, [open, mode, trip]);

  useEffect(() => {
    if (!open || pickerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, pickerOpen, onClose]);

  const supplierOptions = useMemo(
    () =>
      SUPPLIERS.map((s) => ({
        value: s.name,
        label: s.name,
        subLabel: s.region,
      })),
    []
  );

  const catalogOptions = useMemo(
    () =>
      GOODS_CATALOG.filter((g) => !g.isWaste).map((g) => ({
        value: g.code,
        label: g.code,
        subLabel: g.name,
      })),
    []
  );

  const stats = useMemo(() => calcTripItemTotals(items, expenses), [items, expenses]);
  const hasWasteRow = items.some((it) => it.isWaste || it.catalogCode === 'RAC');

  if (!open) return null;

  const handleConfirmMultiGoods = (
    additions: TripItem[],
    generalWaste: { qty: number; price: number } | null
  ) => {
    setErrorMsg('');
    setItems((prev) => {
      let next = prev.map((it) => ({ ...it }));
      if (generalWaste && generalWaste.qty > 0) {
        next = next.map((it) =>
          it.isWaste || it.catalogCode === 'RAC' ? it : { ...it, waste: 0 }
        );
        const existingWaste = next.find((it) => it.isWaste || it.catalogCode === 'RAC');
        if (existingWaste) {
          existingWaste.waste += generalWaste.qty;
          if (generalWaste.price > 0) existingWaste.price = generalWaste.price;
        } else {
          next.push({
            catalogCode: 'RAC',
            name: 'Rác huỷ',
            userCode: 'RAC',
            qty: 0,
            price: generalWaste.price,
            sold: 0,
            waste: generalWaste.qty,
            isWaste: true,
          });
        }
      }

      for (const add of additions) {
        const existing = next.find((it) => it.catalogCode === add.catalogCode);
        if (existing) {
          existing.qty += add.qty;
          existing.waste = generalWaste ? 0 : existing.waste + add.waste;
        } else {
          next.push(add);
        }
      }
      return next;
    });
  };

  const updateItem = (idx: number, patch: Partial<TripItem>) => {
    setErrorMsg('');
    setItems((prev) =>
      prev.map((it, i) => (i === idx ? { ...it, ...patch } : it))
    );
  };

  const removeItem = (idx: number) => {
    if ((items[idx]?.sold || 0) > 0) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
    setExpandedItemIdx((prev) => (prev === idx ? null : prev !== null && prev > idx ? prev - 1 : prev));
  };

  const addExpenseRow = () => {
    const newId = Date.now() + Math.floor(Math.random() * 1000);
    setExpenses((prev) => [
      ...prev,
      { id: newId, category: '', desc: '', qty: 1, amount: 0, note: '' },
    ]);
    setExpandedExpenseId(newId);
    requestAnimationFrame(() => {
      if (expenseListRef.current) {
        expenseListRef.current.scrollTo({
          top: expenseListRef.current.scrollHeight,
          behavior: 'smooth',
        });
      }
    });
  };

  const updateExpense = (idx: number, patch: Partial<TripExpense>) => {
    setExpenses((prev) =>
      prev.map((ex, i) => (i === idx ? { ...ex, ...patch } : ex))
    );
  };

  const removeExpense = (idx: number) => {
    const removedId = expenses[idx]?.id;
    setExpenses((prev) => prev.filter((_, i) => i !== idx));
    if (removedId !== undefined && expandedExpenseId === removedId) {
      setExpandedExpenseId(null);
    }
  };

  const buildValidatedTrip = (forceComplete = false): Trip | null => {
    if (!supplier) {
      setActiveTab('info');
      setGeneralInfoCollapsed(false);
      setErrorMsg('Vui lòng chọn nhà cung cấp.');
      return null;
    }

    const validItems = items.filter(
      (it) =>
        it.catalogCode &&
        ((Number(it.qty) || 0) > 0 ||
          ((it.isWaste || it.catalogCode === 'RAC') && (Number(it.waste) || 0) > 0))
    );
    if (validItems.length === 0) {
      setActiveTab('info');
      setErrorMsg('Vui lòng thêm ít nhất 1 mặt hàng hợp lệ (số lượng > 0).');
      return null;
    }

    const invalidSold = validItems.find(
      (it) => !it.isWaste && it.catalogCode !== 'RAC' && (Number(it.qty) || 0) < (Number(it.sold) || 0)
    );
    if (invalidSold) {
      setActiveTab('info');
      setErrorMsg(
        `SL thành phẩm của ${invalidSold.catalogCode} không thể nhỏ hơn SL đã bán (${formatNumber(invalidSold.sold)}).`
      );
      return null;
    }

    const supObj = SUPPLIERS.find((s) => s.name === supplier) || { region: 'Việt Nam' };
    const cleanExpenses = expenses
      .filter((e) => e.category.trim() || e.desc.trim() || (Number(e.amount) || 0) > 0)
      .map((e) => ({
        ...e,
        qty: Math.max(0, Number(e.qty ?? 1) || 0),
      }));

    if (mode === 'create') {
      const finalCode = generateNextCode('CX', date, existingCodes);
      return {
        id: Date.now(),
        code: finalCode,
        userCode: tripUserCode.trim() || undefined,
        date,
        dateLabel: forceComplete
          ? `${formatDateVN(date)} · Đã hoàn thành`
          : `${formatDateVN(date)} · Vừa tạo`,
        supplier,
        region: supObj.region,
        plate: plate.trim(),
        creator: currentUser,
        items: validItems,
        expenses: cleanExpenses,
        ...(forceComplete ? { statusOverride: 'Disable' as const } : {}),
      };
    }

    if (!trip) return null;

    return {
      ...trip,
      userCode: tripUserCode.trim() || undefined,
      supplier,
      region: supObj.region,
      plate: plate.trim(),
      date,
      dateLabel: forceComplete
        ? `${formatDateVN(date)} · Đã hoàn thành`
        : `${formatDateVN(date)} · Đã cập nhật`,
      items: validItems,
      expenses: cleanExpenses,
      ...(forceComplete ? { statusOverride: 'Disable' as const } : {}),
    };
  };

  const handleSave = () => {
    const result = buildValidatedTrip(false);
    if (!result) return;
    if (mode === 'create') {
      onSaveCreate(result);
    } else {
      onSaveEdit(result);
    }
    onClose();
  };

  const handleCompleteTrip = () => {
    const result = buildValidatedTrip(true);
    if (!result) return;
    if (mode === 'create') {
      onSaveCreate(result);
    } else if (onCompleteTrip) {
      onCompleteTrip(result);
    } else {
      onSaveEdit(result);
    }
    onClose();
  };

  const titleText =
    mode === 'create'
      ? 'Tạo mới chuyến xe'
      : isReadOnly
        ? 'Chi tiết chuyến xe'
        : 'Chỉnh sửa chuyến xe';

  return (
    <>
      <div
        className="fixed inset-0 z-[100] bg-slate-900/45 backdrop-blur-[2px] flex items-start lg:items-center justify-center p-2.5 pt-3 sm:p-4 sm:pt-5 lg:pt-4"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tripModalTitle"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full sm:max-w-[1120px] h-[calc(100dvh-1.5rem)] sm:h-[min(760px,calc(100dvh-2.5rem))] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Sheet Header */}
          <div className="px-4 sm:px-5 py-3 sm:py-3.5 border-b border-slate-200 flex items-start justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <div className="flex items-center gap-x-2.5 gap-y-0.5 flex-wrap">
                <h2 id="tripModalTitle" className="text-[16px] sm:text-[17px] font-bold text-slate-900">
                  {titleText}
                </h2>
                {mode === 'edit' && trip && (
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    {tripUserCode.trim() && (
                      <>
                        <span className="font-mono text-[13px] font-semibold text-[#0066CC] tabular-nums">
                          {tripUserCode.trim()}
                        </span>
                        <span className="text-slate-300" aria-hidden="true">·</span>
                      </>
                    )}
                    <StatusLabel status={calcTripStats(trip).status} />
                  </span>
                )}
              </div>
              {mode === 'edit' && trip && (
                <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  <span className="font-mono font-semibold text-[#0066CC]">{trip.code}</span> ·{' '}
                  {trip.dateLabel} · Người tạo: {trip.creator}
                </div>
              )}
            </div>
            <button
              type="button"
              aria-label="Đóng cửa sổ chuyến xe"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-900 inline-flex items-center justify-center shrink-0 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Segmented Tab Bar */}
          <div className="px-4 sm:px-5 py-2.5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3 shrink-0">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
              <button
                type="button"
                onClick={() => setActiveTab('info')}
                className={`px-3.5 py-2 sm:py-1.5 rounded-md text-[13px] font-medium transition-colors whitespace-nowrap ${
                  activeTab === 'info'
                    ? 'bg-white text-[#0066CC] font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isReadOnly ? 'Chi tiết hàng hoá' : 'Thông tin chuyến xe'}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('expenses')}
                className={`px-3.5 py-2 sm:py-1.5 rounded-md text-[13px] font-medium transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
                  activeTab === 'expenses'
                    ? 'bg-white text-[#0066CC] font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>Chi phí chuyến xe</span>
                <span className="text-xs tabular-nums text-slate-500">({expenses.length})</span>
              </button>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 min-h-0 overflow-y-auto asa-scroll p-3.5 sm:p-5 space-y-4">
            {errorMsg && (
              <div
                role="alert"
                className="text-[13px] font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
              >
                {errorMsg}
              </div>
            )}

            {activeTab === 'info' ? (
              <>
                {/* General Info Section (Collapsible on Mobile & Tablet only) */}
                <section
                  className={`bg-slate-50/80 border border-slate-200 rounded-xl transition-all ${
                    generalInfoCollapsed ? 'px-3.5 py-2.5 lg:p-4' : 'p-4'
                  }`}
                >
                  <div
                    className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-3 ${
                      generalInfoCollapsed ? 'lg:mb-3' : 'mb-3'
                    }`}
                  >
                    <div className="flex items-center gap-2 shrink-0">
                      <h3 className="text-[13px] font-semibold text-slate-800 whitespace-nowrap">
                        Thông tin chung
                      </h3>
                      <button
                        type="button"
                        data-testid="toggle-general-info"
                        aria-expanded={!generalInfoCollapsed}
                        aria-label={
                          generalInfoCollapsed ? 'Mở rộng thông tin chung' : 'Thu gọn thông tin chung'
                        }
                        onClick={() => setGeneralInfoCollapsed((prev) => !prev)}
                        className="lg:hidden h-6 px-2 rounded-md border border-slate-200 bg-white text-[11px] font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 inline-flex items-center gap-1 transition-colors shrink-0 whitespace-nowrap"
                      >
                        {generalInfoCollapsed ? (
                          <>
                            <ChevronDown className="w-3.5 h-3.5" />
                            <span>Mở rộng</span>
                          </>
                        ) : (
                          <>
                            <ChevronUp className="w-3.5 h-3.5" />
                            <span>Thu gọn</span>
                          </>
                        )}
                      </button>
                    </div>

                    {generalInfoCollapsed && (
                      <div className="lg:hidden text-[12px] text-slate-500 truncate min-w-0 text-left sm:text-right tabular-nums">
                        <span className="font-medium text-slate-700">
                          {supplier || 'Chưa chọn NCC'}
                        </span>
                        {tripUserCode.trim() ? ` · ${tripUserCode.trim()}` : ''}
                        {plate.trim() ? ` · ${plate.trim()}` : ''}
                        {` · ${formatDateVN(date)}`}
                      </div>
                    )}
                  </div>

                  <div className={generalInfoCollapsed ? 'hidden lg:block' : ''}>
                    {isReadOnly && trip ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-[13.5px]">
                        <div>
                          <div className="text-xs text-slate-500">Nhà cung cấp</div>
                          <div className="font-semibold text-slate-900 mt-0.5">{trip.supplier}</div>
                        </div>
                        <div>
                          <div className="text-xs text-slate-500">Mã user nhập</div>
                          <div className="font-mono font-semibold text-[#0066CC] mt-0.5">
                            {trip.userCode || '—'}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-slate-500">Ngày tạo</div>
                          <div className="font-medium text-slate-800 mt-0.5 tabular-nums">
                            {formatDateVN(trip.date)}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-slate-500">Biển số xe</div>
                          <div className="font-mono font-semibold text-slate-800 mt-0.5">
                            {trip.plate || '—'}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                        <div className="flex flex-col gap-1">
                          <label htmlFor="tripCodeReadonly" className="text-xs font-semibold text-slate-700">
                            Mã phiếu
                          </label>
                          <input
                            id="tripCodeReadonly"
                            type="text"
                            disabled
                            value={mode === 'edit' && trip ? trip.code : 'Tự động tạo khi lưu'}
                            className="h-10 px-3 rounded-lg border border-slate-200 bg-slate-50 font-mono text-[13px] text-slate-500 cursor-not-allowed"
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <label htmlFor="tripSupplierSelect" className="text-xs font-semibold text-slate-700">
                            Nhà cung cấp <span className="text-[#0066CC]">*</span>
                          </label>
                          <SearchableSelect
                            id="tripSupplierSelect"
                            ariaLabel="Chọn nhà cung cấp"
                            value={supplier}
                            options={supplierOptions}
                            placeholder="Chọn nhà cung cấp"
                            onChange={(val) => {
                              setSupplier(val);
                              setErrorMsg('');
                            }}
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <label htmlFor="tripDateInput" className="text-xs font-semibold text-slate-700">
                            Ngày nhập <span className="text-[#0066CC]">*</span>
                          </label>
                          <input
                            id="tripDateInput"
                            type="date"
                            value={date}
                            disabled={mode === 'edit'}
                            onChange={(e) => setDate(e.target.value)}
                            className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-[13.5px] text-slate-900 tabular-nums outline-none focus:border-[#0066CC] disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <label htmlFor="tripUserCodeInput" className="text-xs font-semibold text-slate-700">
                            Mã chuyến xe
                          </label>
                          <input
                            id="tripUserCodeInput"
                            type="text"
                            value={tripUserCode}
                            onChange={(e) => setTripUserCode(e.target.value)}
                            placeholder="Nhập mã chuyến xe..."
                            className="h-10 px-3 rounded-lg border border-slate-300 bg-white font-mono text-[13px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0066CC] focus:ring-2 focus:ring-[#0066CC]/15"
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <label htmlFor="tripPlateInput" className="text-xs font-semibold text-slate-700">
                            Thông tin xe
                          </label>
                          <input
                            id="tripPlateInput"
                            type="text"
                            value={plate}
                            onChange={(e) => setPlate(e.target.value)}
                            placeholder="VD: 51C-842.19"
                            className="h-10 px-3 rounded-lg border border-slate-300 bg-white font-mono text-[13px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0066CC] focus:ring-2 focus:ring-[#0066CC]/15"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </section>

                {/* Responsive 6-column Summary Bar */}
                <div
                  data-testid="trip-summary-bar"
                  className="bg-slate-50 border border-slate-200 rounded-xl overflow-hidden grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y lg:divide-y-0 lg:divide-x divide-slate-200"
                >
                  <div className="px-3.5 py-2.5 flex flex-col">
                    <span className="text-[11px] font-medium text-slate-500">Tổng hàng</span>
                    <span className="text-[15px] font-bold text-slate-900 tabular-nums mt-0.5">
                      {formatNumber(stats.totalWeight)}
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5 flex flex-col">
                    <span className="text-[11px] font-medium text-slate-500">Tiền hàng</span>
                    <span className="text-[15px] font-bold text-slate-900 tabular-nums mt-0.5">
                      {formatMoney(stats.totalGoodsMoney)}
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5 flex flex-col">
                    <span className="text-[11px] font-medium text-slate-500">Tổng rác</span>
                    <span className="text-[15px] font-bold text-slate-900 tabular-nums mt-0.5">
                      {formatNumber(stats.totalWaste)}
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5 flex flex-col">
                    <span className="text-[11px] font-medium text-slate-500">Tiền rác</span>
                    <span className="text-[15px] font-bold text-slate-900 tabular-nums mt-0.5">
                      {formatMoney(stats.totalWasteMoney)}
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5 flex flex-col">
                    <span className="text-[11px] font-medium text-slate-500">Chi phí chuyến</span>
                    <span className="text-[15px] font-bold text-slate-900 tabular-nums mt-0.5">
                      {formatMoney(stats.totalExpense)}
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5 flex flex-col bg-[#EFF6FF]/80">
                    <span className="text-[11px] font-semibold text-[#0066CC]">Tổng tiền chuyến</span>
                    <span className="text-[16px] font-bold text-[#0066CC] tabular-nums mt-0.5">
                      {formatMoney(stats.totalMoney)}
                    </span>
                  </div>
                </div>

                {/* Goods Table Section */}
                <section data-testid="trip-goods-section" className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[14px] font-semibold text-slate-900 whitespace-nowrap">
                      Danh sách hàng hoá{' '}
                      <span className="text-xs font-normal text-slate-500 tabular-nums">
                        ({items.length})
                      </span>
                    </h3>
                    {!isReadOnly && (
                      <button
                        type="button"
                        onClick={() => setPickerOpen(true)}
                        className="h-9 sm:h-8 px-3 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-[#0066CC] text-xs font-semibold hover:bg-[#DBEAFE] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span className="sm:hidden">Thêm hàng</span>
                        <span className="hidden sm:inline">Thêm dòng hàng hoá</span>
                      </button>
                    )}
                  </div>

                  <div className="border border-slate-200 rounded-xl overflow-y-auto overflow-x-hidden lg:overflow-auto asa-scroll max-h-[300px] lg:max-h-[260px]">
                    {items.length === 0 ? (
                      <div className="px-4 py-9 text-center text-sm text-slate-400">
                        Chưa có hàng hoá nào. Nhấn <strong>&ldquo;Thêm dòng hàng hoá&rdquo;</strong> để chọn từ danh mục.
                      </div>
                    ) : (
                      <>
                        {/* Mobile & Tablet Calm Accordion List (< lg) */}
                        <div className="lg:hidden divide-y divide-slate-100">
                          {items.map((it, idx) => {
                            const isWaste = Boolean(it.isWaste || it.catalogCode === 'RAC');
                            const diff = (Number(it.qty) || 0) - (Number(it.sold) || 0);
                            const lineAmt = isWaste
                              ? Number(it.price) || 0
                              : (Number(it.qty) || 0) * (Number(it.price) || 0);
                            const lockDelete = (Number(it.sold) || 0) > 0;
                            const isOpen = expandedItemIdx === idx;

                            return (
                              <div
                                key={`m-${it.catalogCode}-${idx}`}
                                className={isWaste ? 'bg-amber-50/40' : 'bg-white'}
                              >
                                <button
                                  type="button"
                                  aria-expanded={isOpen}
                                  data-testid={`trip-good-row-${idx}`}
                                  onClick={() => setExpandedItemIdx(isOpen ? null : idx)}
                                  className="w-full min-h-[58px] px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/80 active:bg-slate-100/70 transition-colors"
                                >
                                  <div className="min-w-0 flex-1">
                                    <div className="text-[13.5px] font-semibold text-slate-900 truncate">
                                      {it.name}
                                    </div>
                                    <div className="text-[12px] text-slate-500 tabular-nums truncate mt-0.5">
                                      <span
                                        className={`font-mono font-semibold ${
                                          isWaste ? 'text-amber-700' : 'text-[#0066CC]'
                                        }`}
                                      >
                                        {it.catalogCode}
                                      </span>
                                      <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                                      {isWaste ? (
                                        <span>Rác {formatNumber(it.waste)}</span>
                                      ) : (
                                        <span>
                                          {formatNumber(it.qty)} × {formatMoney(it.price)}
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2 shrink-0">
                                    <span className="text-[13.5px] font-bold text-slate-900 tabular-nums">
                                      {formatMoney(lineAmt)}
                                    </span>
                                    <ChevronDown
                                      className={`w-4 h-4 text-slate-400 transition-transform duration-150 ${
                                        isOpen ? 'rotate-180 text-[#0066CC]' : ''
                                      }`}
                                    />
                                  </div>
                                </button>

                                {isOpen && (
                                  <div className="px-3.5 pb-3.5 pt-2.5 bg-slate-50/75 border-t border-slate-100 space-y-3">
                                    {isReadOnly ? (
                                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-3 gap-y-2 text-[12px]">
                                        <div>
                                          <div className="text-[11px] text-slate-500">Mã user nhập</div>
                                          <div className="font-medium text-slate-800 mt-0.5">
                                            {it.userCode || '—'}
                                          </div>
                                        </div>
                                        <div>
                                          <div className="text-[11px] text-slate-500">
                                            {isWaste ? 'Số lượng' : 'SL thành phẩm'}
                                          </div>
                                          <div className="font-semibold text-slate-900 tabular-nums mt-0.5">
                                            {isWaste ? formatNumber(it.waste) : formatNumber(it.qty)}
                                          </div>
                                        </div>
                                        <div>
                                          <div className="text-[11px] text-slate-500">Giá nhập</div>
                                          <div className="font-semibold text-slate-900 tabular-nums mt-0.5">
                                            {formatMoney(it.price)}
                                          </div>
                                        </div>
                                        {!isSharedWaste && !isWaste && (
                                          <div>
                                            <div className="text-[11px] text-slate-500">Rác huỷ</div>
                                            <div className="font-semibold text-slate-700 tabular-nums mt-0.5">
                                              {hasWasteRow ? '—' : formatNumber(it.waste)}
                                            </div>
                                          </div>
                                        )}
                                        <div className="col-span-2 sm:col-span-4">
                                          <div className="text-[11px] text-slate-500">Ghi chú</div>
                                          <div className="text-slate-700 mt-0.5">
                                            {it.note || '—'}
                                          </div>
                                        </div>
                                        {mode === 'edit' && !isWaste && (
                                          <div className="col-span-2 sm:col-span-4 pt-1 border-t border-slate-200/70 flex items-center gap-3 tabular-nums">
                                            <span className="text-slate-600">
                                              Đã bán: <strong className="text-[#0066CC]">{formatNumber(it.sold)}</strong>
                                            </span>
                                            <span className="text-slate-300" aria-hidden="true">·</span>
                                            <span className="text-slate-600">
                                              Còn lại: <strong className="text-slate-900">{formatNumber(diff)}</strong>
                                            </span>
                                          </div>
                                        )}
                                      </div>
                                    ) : (
                                      <>
                                        {!isWaste && (
                                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                            <div>
                                              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                                                Mặt hàng
                                              </label>
                                              <SearchableSelect
                                                compact
                                                ariaLabel={`Mã hàng dòng ${idx + 1}`}
                                                value={it.catalogCode}
                                                options={catalogOptions}
                                                onChange={(newCode) => {
                                                  const found = GOODS_CATALOG.find((g) => g.code === newCode);
                                                  if (found) {
                                                    updateItem(idx, {
                                                      catalogCode: found.code,
                                                      name: found.name,
                                                      price: found.defaultPrice,
                                                    });
                                                  }
                                                }}
                                              />
                                            </div>
                                            {mode === 'create' ? (
                                              <div>
                                                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                                                  Mã user nhập
                                                </label>
                                                <input
                                                  type="text"
                                                  value={it.userCode || ''}
                                                  placeholder="Nhập mã..."
                                                  onChange={(e) => updateItem(idx, { userCode: e.target.value })}
                                                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-[13px] outline-none focus:border-[#0066CC]"
                                                />
                                              </div>
                                            ) : it.userCode ? (
                                              <div className="flex flex-col justify-center">
                                                <span className="text-[11px] text-slate-500">Mã user nhập</span>
                                                <span className="text-[13px] font-medium text-slate-800 mt-0.5">
                                                  {it.userCode}
                                                </span>
                                              </div>
                                            ) : null}
                                          </div>
                                        )}

                                        <div
                                          className={`grid gap-2.5 ${
                                            !isSharedWaste && !isWaste
                                              ? 'grid-cols-2 sm:grid-cols-3'
                                              : 'grid-cols-2'
                                          }`}
                                        >
                                          {isWaste ? (
                                            <div>
                                              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                                                Số lượng
                                              </label>
                                              <input
                                                type="number"
                                                min={0}
                                                aria-label={`Số lượng ${it.name}`}
                                                value={it.waste || ''}
                                                placeholder="0"
                                                onChange={(e) =>
                                                  updateItem(idx, {
                                                    waste: Math.max(0, Number(e.target.value) || 0),
                                                  })
                                                }
                                                className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-right text-[13px] font-semibold tabular-nums outline-none focus:border-[#0066CC]"
                                              />
                                            </div>
                                          ) : (
                                            <div>
                                              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                                                SL thành phẩm
                                              </label>
                                              <input
                                                type="number"
                                                min={it.sold || 0}
                                                aria-label={`SL thành phẩm ${it.name}`}
                                                value={it.qty || ''}
                                                placeholder="0"
                                                onChange={(e) =>
                                                  updateItem(idx, {
                                                    qty: Math.max(0, Number(e.target.value) || 0),
                                                  })
                                                }
                                                className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-right text-[13px] font-semibold tabular-nums outline-none focus:border-[#0066CC]"
                                              />
                                            </div>
                                          )}

                                          <div>
                                            <label className="block text-[11px] font-medium text-slate-500 mb-1">
                                              Giá nhập (₫)
                                            </label>
                                            <input
                                              type="text"
                                              inputMode="numeric"
                                              aria-label={`Giá nhập ${it.name}`}
                                              value={formatDotInput(it.price)}
                                              placeholder="0"
                                              onChange={(e) =>
                                                updateItem(idx, { price: parseDotInput(e.target.value) })
                                              }
                                              className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-right text-[13px] font-medium tabular-nums outline-none focus:border-[#0066CC]"
                                            />
                                          </div>

                                          {!isSharedWaste && !isWaste && (
                                            <div className="col-span-2 sm:col-span-1">
                                              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                                                Rác huỷ
                                              </label>
                                              {hasWasteRow ? (
                                                <div className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white/70 flex items-center justify-end text-[13px] text-slate-400">
                                                  —
                                                </div>
                                              ) : (
                                                <input
                                                  type="number"
                                                  min={0}
                                                  aria-label={`Rác huỷ ${it.name}`}
                                                  value={it.waste || 0}
                                                  onChange={(e) =>
                                                    updateItem(idx, {
                                                      waste: Math.max(0, Number(e.target.value) || 0),
                                                    })
                                                  }
                                                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-right text-[13px] tabular-nums outline-none focus:border-[#0066CC]"
                                                />
                                              )}
                                            </div>
                                          )}
                                        </div>

                                        <div>
                                          <label className="block text-[11px] font-medium text-slate-500 mb-1">
                                            Ghi chú
                                          </label>
                                          <input
                                            type="text"
                                            aria-label={`Ghi chú ${it.name}`}
                                            value={it.note || ''}
                                            placeholder="Nhập ghi chú hàng hoá..."
                                            onChange={(e) => updateItem(idx, { note: e.target.value })}
                                            className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-[13px] outline-none focus:border-[#0066CC]"
                                          />
                                        </div>

                                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70">
                                          {!lockDelete ? (
                                            <button
                                              type="button"
                                              aria-label={`Xoá ${it.name}`}
                                              onClick={() => removeItem(idx)}
                                              className="h-8 px-2 -ml-2 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 inline-flex items-center gap-1 transition-colors"
                                            >
                                              <Trash2 className="w-3.5 h-3.5" />
                                              <span>Xoá dòng</span>
                                            </button>
                                          ) : (
                                            <div className="text-[12px] text-slate-600 tabular-nums">
                                              Đã bán <strong className="text-[#0066CC]">{formatNumber(it.sold)}</strong>
                                              <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                                              Còn <strong className="text-slate-900">{formatNumber(diff)}</strong>
                                            </div>
                                          )}

                                          <button
                                            type="button"
                                            onClick={() => setExpandedItemIdx(null)}
                                            className="h-8 px-3 rounded-lg text-xs font-semibold text-[#0066CC] hover:bg-[#EFF6FF] transition-colors"
                                          >
                                            Xong
                                          </button>
                                        </div>
                                      </>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {/* Desktop Full Table (>= lg) */}
                        <table className="hidden lg:table w-full border-collapse min-w-[960px]">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-left text-[11.5px] font-semibold text-slate-500 sticky top-0 z-10">
                              <th className="py-2.5 px-3 w-28">Mã HH</th>
                              <th className="py-2.5 px-2.5 w-44">Tên hàng hoá</th>
                              <th className="py-2.5 px-2.5 w-28">Mã user nhập</th>
                              <th className="py-2.5 px-2.5 w-28 text-right">SL Thành phẩm</th>
                              <th className="py-2.5 px-2.5 w-32 text-right">Giá nhập (₫)</th>
                              {mode === 'edit' && (
                                <>
                                  <th className="py-2.5 px-2.5 w-20 text-right">Đã bán</th>
                                  <th className="py-2.5 px-2.5 w-20 text-right">Còn lại</th>
                                </>
                              )}
                              {!isSharedWaste && (
                                <th className="py-2.5 px-2.5 w-24 text-right">Rác huỷ</th>
                              )}
                              <th className="py-2.5 px-2.5 w-40">Ghi chú</th>
                              <th className="py-2.5 px-3 w-32 text-right">Thành tiền</th>
                              {!isReadOnly && <th className="py-2.5 px-2 w-10 text-center" />}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-[13px]">
                            {items.map((it, idx) => {
                              const isWaste = Boolean(it.isWaste || it.catalogCode === 'RAC');
                              const diff = (Number(it.qty) || 0) - (Number(it.sold) || 0);
                              const lineAmt = isWaste
                                ? Number(it.price) || 0
                                : (Number(it.qty) || 0) * (Number(it.price) || 0);
                              const lockDelete = (Number(it.sold) || 0) > 0;

                              return (
                                <tr
                                  key={`${it.catalogCode}-${idx}`}
                                  className={isWaste ? 'bg-amber-50/50' : 'hover:bg-slate-50/60'}
                                >
                                  <td className="py-2 px-3">
                                    <span
                                      className={`font-mono text-[12.5px] font-semibold ${
                                        isWaste ? 'text-amber-800' : 'text-[#0066CC]'
                                      }`}
                                    >
                                      {it.catalogCode}
                                    </span>
                                  </td>
                                  <td className="py-2 px-2.5 font-medium text-slate-900">
                                    {it.name}
                                  </td>
                                  <td className="py-2 px-2.5">
                                    {isReadOnly ? (
                                      <span className="font-mono text-[12.5px] font-semibold text-slate-700">
                                        {it.userCode || '—'}
                                      </span>
                                    ) : (
                                      <input
                                        type="text"
                                        value={it.userCode || ''}
                                        placeholder="Nhập mã..."
                                        onChange={(e) => updateItem(idx, { userCode: e.target.value })}
                                        className="w-full h-8 px-2.5 rounded-md border border-slate-300 bg-white font-mono text-[12.5px] font-semibold text-slate-700 outline-none focus:border-[#0066CC]"
                                      />
                                    )}
                                  </td>
                                  <td className="py-2 px-2.5 text-right tabular-nums">
                                    {isWaste ? (
                                      isReadOnly ? (
                                        <span className="font-semibold text-amber-900">
                                          {formatNumber(it.waste)}
                                        </span>
                                      ) : (
                                        <input
                                          type="number"
                                          min={0}
                                          aria-label={`Số lượng ${it.name}`}
                                          value={it.waste || ''}
                                          placeholder="0"
                                          onChange={(e) =>
                                            updateItem(idx, {
                                              waste: Math.max(0, Number(e.target.value) || 0),
                                            })
                                          }
                                          className="w-full h-8 px-2.5 rounded-md border border-amber-300 bg-white text-right font-semibold tabular-nums outline-none focus:border-[#0066CC]"
                                        />
                                      )
                                    ) : isReadOnly ? (
                                      <span className="font-semibold">{formatNumber(it.qty)}</span>
                                    ) : (
                                      <input
                                        type="number"
                                        min={it.sold || 0}
                                        aria-label={`SL thành phẩm ${it.name}`}
                                        value={it.qty || ''}
                                        placeholder="0"
                                        onChange={(e) =>
                                          updateItem(idx, {
                                            qty: Math.max(0, Number(e.target.value) || 0),
                                          })
                                        }
                                        className="w-full h-8 px-2.5 rounded-md border border-slate-300 bg-white text-right font-semibold tabular-nums outline-none focus:border-[#0066CC]"
                                      />
                                    )}
                                  </td>
                                  <td className="py-2 px-2.5 text-right tabular-nums">
                                    {isReadOnly ? (
                                      <span>{formatMoney(it.price)}</span>
                                    ) : (
                                      <input
                                        type="text"
                                        inputMode="numeric"
                                        aria-label={`Giá nhập ${it.name}`}
                                        value={formatDotInput(it.price)}
                                        placeholder="0"
                                        onChange={(e) =>
                                          updateItem(idx, { price: parseDotInput(e.target.value) })
                                        }
                                        className="w-full h-8 px-2.5 rounded-md border border-slate-300 bg-white text-right font-medium tabular-nums outline-none focus:border-[#0066CC]"
                                      />
                                    )}
                                  </td>
                                  {mode === 'edit' && (
                                    <>
                                      <td className="py-2 px-2.5 text-right tabular-nums font-semibold text-[#0066CC]">
                                        {isWaste ? '—' : formatNumber(it.sold)}
                                      </td>
                                      <td className="py-2 px-2.5 text-right tabular-nums font-semibold text-slate-800">
                                        {isWaste ? '—' : formatNumber(diff)}
                                      </td>
                                    </>
                                  )}
                                  {!isSharedWaste && (
                                    <td className="py-2 px-2.5 text-right tabular-nums">
                                      {!isWaste && hasWasteRow ? (
                                        <span className="text-slate-400">—</span>
                                      ) : isReadOnly ? (
                                        <span className="text-slate-600">{formatNumber(it.waste)}</span>
                                      ) : (
                                        <input
                                          type="number"
                                          min={0}
                                          aria-label={`Rác huỷ ${it.name}`}
                                          value={it.waste || 0}
                                          onChange={(e) =>
                                            updateItem(idx, {
                                              waste: Math.max(0, Number(e.target.value) || 0),
                                            })
                                          }
                                          className="w-full h-8 px-2 rounded-md border border-slate-300 bg-white text-right tabular-nums outline-none focus:border-[#0066CC]"
                                        />
                                      )}
                                    </td>
                                  )}
                                  <td className="py-2 px-2.5">
                                    {isReadOnly ? (
                                      <span className="text-slate-600">{it.note || '—'}</span>
                                    ) : (
                                      <input
                                        type="text"
                                        aria-label={`Ghi chú ${it.name}`}
                                        value={it.note || ''}
                                        placeholder="Ghi chú..."
                                        onChange={(e) => updateItem(idx, { note: e.target.value })}
                                        className="w-full h-8 px-2.5 rounded-md border border-slate-300 bg-white text-[13px] outline-none focus:border-[#0066CC]"
                                      />
                                    )}
                                  </td>
                                  <td className="py-2 px-3 text-right font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                                    {formatMoney(lineAmt)}
                                  </td>
                                  {!isReadOnly && (
                                    <td className="py-2 px-2 text-center">
                                      {!lockDelete ? (
                                        <button
                                          type="button"
                                          aria-label={`Xoá ${it.name}`}
                                          onClick={() => removeItem(idx)}
                                          className="w-7 h-7 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 inline-flex items-center justify-center transition-colors"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      ) : (
                                        <span className="text-[11px] text-slate-300" title="Đã phát sinh bán hàng">
                                          —
                                        </span>
                                      )}
                                    </td>
                                  )}
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </>
                    )}
                  </div>
                </section>
              </>
            ) : (
              /* TAB 2: EXPENSES */
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-[14px] font-semibold text-slate-900">
                    Chi phí chuyến xe{' '}
                    <span className="text-xs font-normal text-slate-500 tabular-nums">
                      ({expenses.length} khoản)
                    </span>
                  </h3>
                  {!isReadOnly && (
                    <button
                      type="button"
                      onClick={addExpenseRow}
                      className="h-9 sm:h-8 px-3 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-[#0066CC] text-xs font-semibold hover:bg-[#DBEAFE] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Thêm chi phí</span>
                    </button>
                  )}
                </div>

                <div
                  ref={expenseListRef}
                  className="border border-slate-200 rounded-xl overflow-y-auto overflow-x-hidden lg:overflow-auto asa-scroll max-h-[300px] lg:max-h-[280px]"
                >
                  {expenses.length === 0 ? (
                    <div className="px-4 py-10 text-center text-sm text-slate-400">
                      Chưa có khoản chi phí nào cho chuyến xe này.
                    </div>
                  ) : (
                    <>
                      {/* Mobile & Tablet Calm Accordion Expense List (< lg) */}
                      <div className="lg:hidden divide-y divide-slate-100">
                        {expenses.map((ex, idx) => {
                          const isOpen = expandedExpenseId === ex.id;
                          const qty = Number(ex.qty ?? 1) || 0;
                          const lineTotal = qty * (Number(ex.amount) || 0);
                          const summarySub = ex.desc.trim() || ex.note.trim();

                          return (
                            <div key={`m-ex-${ex.id}`} className="bg-white">
                              <button
                                type="button"
                                aria-expanded={isOpen}
                                onClick={() => setExpandedExpenseId(isOpen ? null : ex.id)}
                                className="w-full min-h-[58px] px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/80 active:bg-slate-100/70 transition-colors"
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="text-[13.5px] font-semibold text-slate-900 truncate">
                                    {ex.category.trim() || 'Khoản chi mới'}
                                  </div>
                                  <div className="text-[12px] text-slate-500 truncate mt-0.5 tabular-nums">
                                    {qty !== 1
                                      ? `SL ${formatNumber(qty)} × ${formatMoney(ex.amount)}${summarySub ? ` · ${summarySub}` : ''}`
                                      : summarySub || (isReadOnly ? '—' : 'Chạm để nhập nội dung')}
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="text-[13.5px] font-bold text-slate-900 tabular-nums">
                                    {formatMoney(lineTotal)}
                                  </span>
                                  <ChevronDown
                                    className={`w-4 h-4 text-slate-400 transition-transform duration-150 ${
                                      isOpen ? 'rotate-180 text-[#0066CC]' : ''
                                    }`}
                                  />
                                </div>
                              </button>

                              {isOpen && (
                                <div className="px-3.5 pb-3.5 pt-2.5 bg-slate-50/75 border-t border-slate-100 space-y-2.5">
                                  {isReadOnly ? (
                                    <div className="space-y-1.5 text-[12.5px]">
                                      <div className="flex items-center gap-3 tabular-nums">
                                        <span>
                                          <span className="text-slate-500">Số lượng: </span>
                                          <strong className="text-slate-900">{formatNumber(qty)}</strong>
                                        </span>
                                        <span className="text-slate-300" aria-hidden="true">·</span>
                                        <span>
                                          <span className="text-slate-500">Đơn giá: </span>
                                          <strong className="text-slate-900">{formatMoney(ex.amount)}</strong>
                                        </span>
                                      </div>
                                      <div>
                                        <span className="text-slate-500">Nội dung: </span>
                                        <span className="text-slate-800">{ex.desc || '—'}</span>
                                      </div>
                                      {ex.note && (
                                        <div>
                                          <span className="text-slate-500">Ghi chú: </span>
                                          <span className="text-slate-700">{ex.note}</span>
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    <>
                                      <div>
                                        <label className="block text-[11px] font-medium text-slate-500 mb-1">
                                          Loại chi phí
                                        </label>
                                        <input
                                          type="text"
                                          aria-label={`Loại chi phí dòng ${idx + 1}`}
                                          value={ex.category}
                                          placeholder="Nhập loại chi phí..."
                                          onChange={(e) => updateExpense(idx, { category: e.target.value })}
                                          className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-[13px] outline-none focus:border-[#0066CC]"
                                        />
                                      </div>

                                      <div className="grid grid-cols-2 gap-2.5">
                                        <div>
                                          <label className="block text-[11px] font-medium text-slate-500 mb-1">
                                            Số lượng
                                          </label>
                                          <input
                                            type="number"
                                            min={0}
                                            aria-label={`Số lượng chi phí dòng ${idx + 1}`}
                                            value={ex.qty ?? 1}
                                            placeholder="1"
                                            onChange={(e) =>
                                              updateExpense(idx, {
                                                qty: Math.max(0, Number(e.target.value) || 0),
                                              })
                                            }
                                            className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-right text-[13px] font-semibold tabular-nums outline-none focus:border-[#0066CC]"
                                          />
                                        </div>
                                        <div>
                                          <label className="block text-[11px] font-medium text-slate-500 mb-1">
                                            Đơn giá (₫)
                                          </label>
                                          <input
                                            type="text"
                                            inputMode="numeric"
                                            aria-label={`Số tiền chi phí dòng ${idx + 1}`}
                                            value={formatDotInput(ex.amount)}
                                            placeholder="0"
                                            onChange={(e) =>
                                              updateExpense(idx, { amount: parseDotInput(e.target.value) })
                                            }
                                            className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-right text-[13px] font-semibold tabular-nums outline-none focus:border-[#0066CC]"
                                          />
                                        </div>
                                      </div>

                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                        <div>
                                          <label className="block text-[11px] font-medium text-slate-500 mb-1">
                                            Nội dung chi phí
                                          </label>
                                          <input
                                            type="text"
                                            aria-label={`Nội dung chi phí dòng ${idx + 1}`}
                                            value={ex.desc}
                                            placeholder="Nhập nội dung chi phí..."
                                            onChange={(e) => updateExpense(idx, { desc: e.target.value })}
                                            className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-[13px] outline-none focus:border-[#0066CC]"
                                          />
                                        </div>
                                        <div>
                                          <label className="block text-[11px] font-medium text-slate-500 mb-1">
                                            Ghi chú
                                          </label>
                                          <input
                                            type="text"
                                            aria-label={`Ghi chú chi phí dòng ${idx + 1}`}
                                            value={ex.note}
                                            placeholder="Ghi chú..."
                                            onChange={(e) => updateExpense(idx, { note: e.target.value })}
                                            className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-[13px] outline-none focus:border-[#0066CC]"
                                          />
                                        </div>
                                      </div>

                                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70">
                                        <button
                                          type="button"
                                          aria-label={`Xoá khoản chi phí ${ex.category || idx + 1}`}
                                          onClick={() => removeExpense(idx)}
                                          className="h-8 px-2 -ml-2 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 inline-flex items-center gap-1 transition-colors"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                          <span>Xoá khoản chi</span>
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => setExpandedExpenseId(null)}
                                          className="h-8 px-3 rounded-lg text-xs font-semibold text-[#0066CC] hover:bg-[#EFF6FF] transition-colors"
                                        >
                                          Xong
                                        </button>
                                      </div>
                                    </>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Desktop Full Table (>= lg) */}
                      <table className="hidden lg:table w-full border-collapse min-w-[820px]">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-left text-[11.5px] font-semibold text-slate-500 sticky top-0 z-10">
                            <th className="py-2.5 px-3">Nội dung chi phí</th>
                            <th className="py-2.5 px-2.5 w-24 text-right">Số lượng</th>
                            <th className="py-2.5 px-2.5 w-32 text-right">Đơn giá (₫)</th>
                            <th className="py-2.5 px-2.5 w-32 text-right">Thành tiền</th>
                            <th className="py-2.5 px-2.5 w-44">Ghi chú</th>
                            {!isReadOnly && <th className="py-2.5 px-2 w-10 text-center" />}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-[13px]">
                          {expenses.map((ex, idx) => {
                            const qty = Number(ex.qty ?? 1) || 0;
                            const lineTotal = qty * (Number(ex.amount) || 0);
                            return (
                              <tr key={ex.id} className="hover:bg-slate-50/60">
                                <td className="py-2 px-3">
                                  {isReadOnly ? (
                                    <span className="font-medium text-slate-900">{ex.desc}</span>
                                  ) : (
                                    <input
                                      type="text"
                                      aria-label={`Nội dung chi phí dòng ${idx + 1}`}
                                      value={ex.desc}
                                      placeholder="Nhập nội dung chi phí..."
                                      onChange={(e) => updateExpense(idx, { desc: e.target.value })}
                                      className="w-full h-8 px-2.5 rounded-md border border-slate-300 bg-white text-[13px] outline-none focus:border-[#0066CC]"
                                    />
                                  )}
                                </td>
                                <td className="py-2 px-2.5 text-right tabular-nums">
                                  {isReadOnly ? (
                                    <span className="font-medium">{formatNumber(qty)}</span>
                                  ) : (
                                    <input
                                      type="number"
                                      min={0}
                                      aria-label={`Số lượng chi phí dòng ${idx + 1}`}
                                      value={ex.qty ?? 1}
                                      placeholder="1"
                                      onChange={(e) =>
                                        updateExpense(idx, {
                                          qty: Math.max(0, Number(e.target.value) || 0),
                                        })
                                      }
                                      className="w-full h-8 px-2.5 rounded-md border border-slate-300 bg-white text-right font-medium tabular-nums outline-none focus:border-[#0066CC]"
                                    />
                                  )}
                                </td>
                                <td className="py-2 px-2.5 text-right tabular-nums">
                                  {isReadOnly ? (
                                    <span className="font-medium">{formatMoney(ex.amount)}</span>
                                  ) : (
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      aria-label={`Số tiền chi phí dòng ${idx + 1}`}
                                      value={formatDotInput(ex.amount)}
                                      placeholder="0"
                                      onChange={(e) =>
                                        updateExpense(idx, { amount: parseDotInput(e.target.value) })
                                      }
                                      className="w-full h-8 px-2.5 rounded-md border border-slate-300 bg-white text-right font-semibold tabular-nums outline-none focus:border-[#0066CC]"
                                    />
                                  )}
                                </td>
                                <td className="py-2 px-2.5 text-right font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                                  {formatMoney(lineTotal)}
                                </td>
                                <td className="py-2 px-2.5">
                                  {isReadOnly ? (
                                    <span className="text-slate-600">{ex.note || '—'}</span>
                                  ) : (
                                    <input
                                      type="text"
                                      aria-label={`Ghi chú chi phí dòng ${idx + 1}`}
                                      value={ex.note}
                                      placeholder="Ghi chú..."
                                      onChange={(e) => updateExpense(idx, { note: e.target.value })}
                                      className="w-full h-8 px-2.5 rounded-md border border-slate-300 bg-white text-[13px] outline-none focus:border-[#0066CC]"
                                    />
                                  )}
                                </td>
                                {!isReadOnly && (
                                  <td className="py-2 px-2 text-center">
                                    <button
                                      type="button"
                                      aria-label={`Xoá khoản chi phí ${ex.category || idx + 1}`}
                                      onClick={() => removeExpense(idx)}
                                      className="w-7 h-7 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 inline-flex items-center justify-center transition-colors"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </td>
                                )}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </>
                  )}
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
                  <span className="text-[13px] text-slate-600">
                    Tổng chi phí ({expenses.length} khoản)
                  </span>
                  <span className="text-[17px] sm:text-lg font-bold text-[#0066CC] tabular-nums whitespace-nowrap shrink-0">
                    {formatMoney(stats.totalExpense)}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Sheet Footer */}
          <div className="px-4 sm:px-5 py-3 border-t border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
            {!isReadOnly ? (
              <button
                type="button"
                onClick={handleCompleteTrip}
                className="w-full sm:w-auto h-10 sm:h-9 px-3.5 rounded-xl sm:rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-700 text-[13px] font-semibold hover:bg-emerald-100 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Hoàn thành chuyến xe</span>
              </button>
            ) : (
              <div className="hidden sm:block" />
            )}

            <div className="flex items-center gap-2 sm:ml-auto w-full sm:w-auto">
              {isReadOnly ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 sm:flex-none h-11 sm:h-9 px-5 rounded-xl sm:rounded-lg bg-[#0066CC] text-white text-[13.5px] sm:text-[13px] font-semibold hover:bg-[#0052A3] transition-colors"
                >
                  Đóng
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 sm:flex-none h-11 sm:h-9 px-4 rounded-xl sm:rounded-lg border border-slate-300 bg-white text-[13.5px] sm:text-[13px] font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    Đóng
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    className="flex-1 sm:flex-none h-11 sm:h-9 px-5 rounded-xl sm:rounded-lg bg-[#0066CC] text-white text-[13.5px] sm:text-[13px] font-semibold hover:bg-[#0052A3] transition-colors"
                  >
                    {mode === 'create' ? 'Tạo chuyến xe' : 'Lưu thay đổi'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <MultiGoodsPickerModal
        open={pickerOpen}
        existingItems={items}
        wasteMode={wasteMode}
        onClose={() => setPickerOpen(false)}
        onConfirm={handleConfirmMultiGoods}
      />
    </>
  );
};
