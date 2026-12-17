import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Plus, Trash2, X } from 'lucide-react';
import { CUSTOMERS } from '../../data/seed';
import type { SalesOrder, SalesOrderItem, TripInventoryRow } from '../../types/erp';
import {
  calcOrderTotals,
  formatDateVN,
  formatDotInput,
  formatMoney,
  formatNumber,
  generateNextCode,
  parseDotInput,
} from '../../utils/erpLogic';
import { SearchableSelect } from '../SearchableSelect';
import { StatusLabel } from '../TablePrimitives';
import { TripInventoryPickerModal } from './TripInventoryPickerModal';

interface OrderModalProps {
  open: boolean;
  mode: 'create' | 'update' | 'view';
  order: SalesOrder | null;
  inventory: TripInventoryRow[];
  existingCodes: string[];
  currentUser: string;
  onClose: () => void;
  onSaveCreate: (order: SalesOrder) => void;
  onSaveUpdate: (updated: SalesOrder, previousItems: SalesOrderItem[]) => void;
}

export const OrderModal: React.FC<OrderModalProps> = ({
  open,
  mode,
  order,
  inventory,
  existingCodes,
  currentUser,
  onClose,
  onSaveCreate,
  onSaveUpdate,
}) => {
  const [customer, setCustomer] = useState('');
  const [date, setDate] = useState('2026-12-07');
  const [note, setNote] = useState('');
  const [items, setItems] = useState<SalesOrderItem[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [expandedItemIdx, setExpandedItemIdx] = useState<number | null>(null);
  const [generalInfoCollapsed, setGeneralInfoCollapsed] = useState(false);

  const isView = mode === 'view';
  const isEdit = mode === 'update';

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    setPickerOpen(false);
    setExpandedItemIdx(null);
    setGeneralInfoCollapsed(false);
    if (mode === 'create') {
      setCustomer('');
      setDate('2026-12-07');
      setNote('');
      setItems([]);
    } else if (order) {
      setCustomer(order.customer);
      setDate(order.date);
      setNote(order.note || '');
      setItems(order.items.map((it) => ({ ...it, note: it.note || '' })));
    }
  }, [open, mode, order]);

  useEffect(() => {
    if (!open || pickerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, pickerOpen, onClose]);

  const customerOptions = useMemo(
    () =>
      CUSTOMERS.map((c) => ({
        value: c.name,
        label: c.name,
        subLabel: c.phone,
      })),
    []
  );

  const totals = useMemo(() => calcOrderTotals({ items }), [items]);

  if (!open) return null;

  const updateLine = (idx: number, field: 'qty' | 'price', raw: number) => {
    setErrorMsg('');
    setItems((prev) =>
      prev.map((it, i) => {
        if (i !== idx) return it;
        if (field === 'qty') {
          const clamped = it.maxQty ? Math.min(it.maxQty, Math.max(1, raw)) : Math.max(0, raw);
          return { ...it, qty: clamped };
        }
        return { ...it, price: Math.max(0, raw) };
      })
    );
  };

  const updateLineNote = (idx: number, val: string) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, note: val } : it)));
  };

  const removeLine = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
    setExpandedItemIdx((prev) => (prev === idx ? null : prev !== null && prev > idx ? prev - 1 : prev));
  };

  const handleSave = () => {
    if (!customer) {
      setGeneralInfoCollapsed(false);
      setErrorMsg('Vui lòng chọn khách hàng.');
      return;
    }
    if (!date) {
      setGeneralInfoCollapsed(false);
      setErrorMsg('Vui lòng chọn ngày bán.');
      return;
    }
    if (items.length === 0) {
      setErrorMsg('Vui lòng thêm ít nhất 1 mặt hàng từ tồn kho chuyến xe.');
      return;
    }

    const custObj = CUSTOMERS.find((c) => c.name === customer) || { phone: '' };
    if (mode === 'create') {
      const code = generateNextCode('PBH', date, existingCodes);
      onSaveCreate({
        id: Date.now(),
        code,
        status: 'Chưa thanh toán',
        customer,
        customerSub: custObj.phone,
        date,
        dateLabel: formatDateVN(date),
        note: note.trim(),
        creator: currentUser,
        items: items.map((it) => ({ ...it, note: (it.note || '').trim() })),
      });
    } else if (order) {
      onSaveUpdate(
        {
          ...order,
          customer,
          customerSub: custObj.phone,
          date,
          dateLabel: formatDateVN(date),
          note: note.trim(),
          items: items.map((it) => ({ ...it, note: (it.note || '').trim() })),
        },
        order.items
      );
    }
    onClose();
  };

  const titleText = isView
    ? 'Chi tiết phiếu bán hàng'
    : isEdit
      ? 'Chỉnh sửa phiếu bán hàng'
      : 'Tạo mới phiếu bán hàng';

  return (
    <>
      <div
        className="fixed inset-0 z-[100] bg-slate-900/45 backdrop-blur-[2px] flex items-start lg:items-center justify-center p-2.5 pt-3 sm:p-4 sm:pt-5 lg:pt-4"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="orderModalTitle"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full sm:max-w-[1120px] h-[calc(100dvh-1.5rem)] sm:h-[min(760px,calc(100dvh-2.5rem))] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 sm:px-5 py-3 sm:py-3.5 border-b border-slate-200 flex items-start justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <div className="flex items-center gap-x-2.5 gap-y-0.5 flex-wrap">
                <h2 id="orderModalTitle" className="text-[16px] sm:text-[17px] font-bold text-slate-900">
                  {titleText}
                </h2>
                {order && (
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <span className="font-mono text-[13px] font-semibold text-[#0066CC] tabular-nums">
                      {order.code}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <StatusLabel status={order.status} />
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                Người lập: {order ? order.creator : currentUser}
              </div>
            </div>
            <button
              type="button"
              aria-label="Đóng phiếu bán hàng"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-900 inline-flex items-center justify-center shrink-0 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 min-h-0 overflow-y-auto asa-scroll p-3.5 sm:p-5 space-y-4">
            {errorMsg && (
              <div
                role="alert"
                className="text-[13px] font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
              >
                {errorMsg}
              </div>
            )}

            {/* Order General Info */}
            <section
              className={`bg-slate-50/80 border border-slate-200 rounded-xl transition-all ${
                generalInfoCollapsed ? 'px-3.5 py-2.5 lg:p-4' : 'p-4'
              }`}
            >
              {/* Desktop heading (>= lg, always expanded) */}
              <h3 className="hidden lg:block text-[13px] font-semibold text-slate-800 mb-3">
                Thông tin phiếu bán hàng
              </h3>

              {/* Mobile & Tablet collapsible trigger (< lg): clicking title or button toggles */}
              <button
                type="button"
                data-testid="toggle-order-general-info"
                aria-expanded={!generalInfoCollapsed}
                onClick={() => setGeneralInfoCollapsed((prev) => !prev)}
                className="lg:hidden w-full flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-3 text-left group"
              >
                <span className="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto shrink-0">
                  <span className="text-[13px] font-semibold text-slate-800 group-hover:text-[#0066CC] transition-colors">
                    Thông tin phiếu bán hàng
                  </span>
                  <span className="h-7 px-2 rounded-md border border-slate-200 bg-white text-[11.5px] font-medium text-slate-600 group-hover:bg-slate-100 group-hover:text-slate-900 inline-flex items-center gap-1 transition-colors shrink-0">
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
                  </span>
                </span>
                {generalInfoCollapsed && (
                  <span className="text-[12px] text-slate-500 truncate min-w-0 sm:text-right">
                    {customer || 'Chưa chọn khách hàng'} · {formatDateVN(date)}
                    {order ? ` · ${order.code}` : ''}
                  </span>
                )}
              </button>

              <div className={generalInfoCollapsed ? 'hidden lg:block' : 'mt-3 lg:mt-0'}>
                {isView && order ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-[13.5px]">
                    <div>
                      <div className="text-xs text-slate-500">Mã phiếu</div>
                      <div className="font-mono font-semibold text-[#0066CC] mt-0.5">
                        {order.code}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Trạng thái</div>
                      <div className="mt-0.5">
                        <StatusLabel status={order.status} />
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Khách hàng</div>
                      <div className="font-semibold text-slate-900 mt-0.5">{order.customer}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Ngày bán</div>
                      <div className="font-medium text-slate-800 mt-0.5 tabular-nums">
                        {order.dateLabel}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    className={`grid grid-cols-1 sm:grid-cols-2 gap-3.5 ${
                      isEdit ? 'lg:grid-cols-3' : 'lg:grid-cols-2'
                    }`}
                  >
                    {isEdit && order && (
                      <div className="flex flex-col gap-1">
                        <label htmlFor="orderCodeReadonly" className="text-xs font-semibold text-slate-700">
                          Mã phiếu
                        </label>
                        <input
                          id="orderCodeReadonly"
                          type="text"
                          value={order.code}
                          disabled
                          className="h-10 px-3 rounded-lg border border-slate-200 bg-slate-100 font-mono text-[13px] font-semibold text-[#0066CC] cursor-not-allowed"
                        />
                      </div>
                    )}

                    <div className="flex flex-col gap-1">
                      <label htmlFor="orderCustomerSelect" className="text-xs font-semibold text-slate-700">
                        Tên khách hàng <span className="text-[#0066CC]">*</span>
                      </label>
                      <SearchableSelect
                        id="orderCustomerSelect"
                        ariaLabel="Chọn khách hàng"
                        value={customer}
                        options={customerOptions}
                        placeholder="-- Chọn khách hàng --"
                        onChange={(val) => {
                          setCustomer(val);
                          setErrorMsg('');
                        }}
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label htmlFor="orderDateInput" className="text-xs font-semibold text-slate-700">
                        Ngày bán <span className="text-[#0066CC]">*</span>
                      </label>
                      <input
                        id="orderDateInput"
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-[13.5px] text-slate-900 tabular-nums outline-none focus:border-[#0066CC]"
                      />
                    </div>
                  </div>
                )}

                <div className="mt-3 flex flex-col gap-1">
                  <label htmlFor="orderNoteInput" className="text-xs font-semibold text-slate-700">
                    Ghi chú
                  </label>
                  <input
                    id="orderNoteInput"
                    type="text"
                    disabled={isView}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Nhập ghi chú giao hàng, địa chỉ kho nhận..."
                    className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-[13px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0066CC] disabled:bg-slate-100 disabled:text-slate-600"
                  />
                </div>
              </div>
            </section>

            {/* Split Summary Cards above Danh sách hàng hoá */}
            <div
              data-testid="order-summary-bar"
              className="grid grid-cols-2 gap-3"
            >
              <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 sm:px-4 py-2.5 sm:py-3 min-w-0 text-center">
                <div className="text-[11px] font-medium text-slate-500">Tổng số lượng bán</div>
                <div className="text-[16px] sm:text-[18px] font-bold text-slate-900 tabular-nums mt-0.5 truncate">
                  {formatNumber(totals.totalQty)}
                </div>
              </div>
              <div className="bg-[#EFF6FF]/80 border border-[#BFDBFE] rounded-xl px-3.5 sm:px-4 py-2.5 sm:py-3 min-w-0 text-center">
                <div className="text-[11px] font-semibold text-[#0066CC]">Tổng tiền phiếu bán</div>
                <div className="text-[16px] sm:text-[18px] font-bold text-[#0066CC] tabular-nums mt-0.5 truncate">
                  {formatMoney(totals.totalMoney)}
                </div>
              </div>
            </div>

            {/* Line Items Table */}
            <section data-testid="order-goods-section" className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[14px] font-semibold text-slate-900 whitespace-nowrap">
                  Danh sách hàng hoá{' '}
                  <span className="text-xs font-normal text-slate-500 tabular-nums">
                    ({items.length})
                  </span>
                </h3>
                {!isView && (
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="h-9 sm:h-8 px-3 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-[#0066CC] text-xs font-semibold hover:bg-[#DBEAFE] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span className="sm:hidden">Thêm hàng</span>
                    <span className="hidden sm:inline">Thêm hàng hoá</span>
                  </button>
                )}
              </div>

              <div className="border border-slate-200 rounded-xl overflow-y-auto overflow-x-hidden lg:overflow-auto asa-scroll max-h-[320px] lg:max-h-[290px]">
                {items.length === 0 ? (
                  <div className="px-4 py-9 text-center text-sm text-slate-400">
                    Chưa có hàng hoá nào. Nhấn <strong>&ldquo;Thêm hàng hoá&rdquo;</strong> để lấy từ tồn kho các chuyến xe.
                  </div>
                ) : (
                  <>
                    {/* Mobile & Tablet Calm Accordion List (< lg) */}
                    <div className="lg:hidden divide-y divide-slate-100">
                      {items.map((it, idx) => {
                        const lineTotal = (Number(it.qty) || 0) * (Number(it.price) || 0);
                        const isOpen = expandedItemIdx === idx;

                        return (
                          <div
                            key={`m-${it.tripCode}-${it.itemCode}-${idx}`}
                            className="bg-white"
                          >
                            <button
                              type="button"
                              data-testid={`order-good-row-${idx}`}
                              aria-expanded={isOpen}
                              onClick={() => setExpandedItemIdx(isOpen ? null : idx)}
                              className="w-full min-h-[58px] px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/80 active:bg-slate-100/70 transition-colors"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="text-[13.5px] font-semibold text-slate-900 truncate">
                                  {it.itemName}
                                </div>
                                <div className="text-[12px] text-slate-500 tabular-nums truncate mt-0.5">
                                  <span className="font-mono font-semibold text-[#0066CC]">
                                    {it.itemCode}
                                  </span>
                                  <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                                  <span>
                                    {formatNumber(it.qty)} × {formatMoney(it.price)}
                                  </span>
                                  <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                                  <span className="font-mono">{it.tripCode}</span>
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
                                <div className="text-[12px] text-slate-600 truncate">
                                  <span className="text-slate-400">NCC: </span>
                                  <span>{it.supplierCode} · {it.supplierName}</span>
                                </div>

                                {isView ? (
                                  <>
                                    <div className="grid grid-cols-2 gap-3 text-[12px]">
                                      <div>
                                        <div className="text-[11px] text-slate-500">Số lượng</div>
                                        <div className="font-semibold text-slate-900 tabular-nums mt-0.5">
                                          {formatNumber(it.qty)}
                                        </div>
                                      </div>
                                      <div className="text-right">
                                        <div className="text-[11px] text-slate-500">Đơn giá</div>
                                        <div className="font-semibold text-slate-900 tabular-nums mt-0.5">
                                          {formatMoney(it.price)}
                                        </div>
                                      </div>
                                    </div>
                                    <div>
                                      <div className="text-[11px] text-slate-500">Ghi chú</div>
                                      <div className="text-[12.5px] text-slate-700 mt-0.5">
                                        {it.note || '—'}
                                      </div>
                                    </div>
                                  </>
                                ) : (
                                  <>
                                    <div className="grid grid-cols-2 gap-2.5">
                                      <div>
                                        <label className="block text-[11px] font-medium text-slate-500 mb-1">
                                          Số lượng
                                        </label>
                                        <input
                                          type="number"
                                          min={1}
                                          max={it.maxQty}
                                          aria-label={`Số lượng ${it.itemName}`}
                                          value={it.qty}
                                          onChange={(e) =>
                                            updateLine(idx, 'qty', Number(e.target.value) || 0)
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
                                          aria-label={`Đơn giá ${it.itemName}`}
                                          value={formatDotInput(it.price)}
                                          onChange={(e) =>
                                            updateLine(idx, 'price', parseDotInput(e.target.value))
                                          }
                                          className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-right text-[13px] font-medium tabular-nums outline-none focus:border-[#0066CC]"
                                        />
                                      </div>
                                    </div>

                                    <div>
                                      <label className="block text-[11px] font-medium text-slate-500 mb-1">
                                        Ghi chú
                                      </label>
                                      <input
                                        type="text"
                                        aria-label={`Ghi chú ${it.itemName}`}
                                        value={it.note || ''}
                                        onChange={(e) => updateLineNote(idx, e.target.value)}
                                        placeholder="Nhập ghi chú hàng hoá..."
                                        className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-[13px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0066CC]"
                                      />
                                    </div>

                                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70">
                                      <button
                                        type="button"
                                        aria-label={`Xoá ${it.itemName}`}
                                        onClick={() => removeLine(idx)}
                                        className="h-8 px-2 -ml-2 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 inline-flex items-center gap-1 transition-colors"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        <span>Xoá dòng</span>
                                      </button>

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
                    <table className="hidden lg:table w-full border-collapse min-w-[980px]">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-left text-[11.5px] font-semibold text-slate-500 sticky top-0 z-10">
                          <th className="py-2.5 px-3 w-20">Mã hàng</th>
                          <th className="py-2.5 px-2.5">Tên hàng</th>
                          <th className="py-2.5 px-2.5 w-36">Mã chuyến xe</th>
                          <th className="py-2.5 px-2.5">Nhà cung cấp</th>
                          <th className="py-2.5 px-2.5 w-24 text-right">Số lượng</th>
                          <th className="py-2.5 px-2.5 w-28 text-right">Đơn giá (₫)</th>
                          <th className="py-2.5 px-3 w-32 text-right">Thành tiền</th>
                          <th className="py-2.5 px-2.5 w-44">Ghi chú</th>
                          {!isView && <th className="py-2.5 px-2 w-10 text-center" />}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-[13px]">
                        {items.map((it, idx) => {
                          const lineTotal = (Number(it.qty) || 0) * (Number(it.price) || 0);
                          return (
                            <tr key={`${it.tripCode}-${it.itemCode}-${idx}`} className="hover:bg-slate-50/60">
                              <td className="py-2 px-3 font-mono text-[12.5px] font-semibold text-[#0066CC]">
                                {it.itemCode}
                              </td>
                              <td className="py-2 px-2.5 font-medium text-slate-900">
                                {it.itemName}
                              </td>
                              <td className="py-2 px-2.5 font-mono text-[12.5px] font-medium text-slate-700 whitespace-nowrap">
                                {it.tripCode}
                              </td>
                              <td className="py-2 px-2.5 text-slate-600">
                                {it.supplierCode} · {it.supplierName}
                              </td>
                              <td className="py-2 px-2.5 text-right tabular-nums">
                                {isView ? (
                                  <span className="font-semibold">{formatNumber(it.qty)}</span>
                                ) : (
                                  <input
                                    type="number"
                                    min={1}
                                    max={it.maxQty}
                                    aria-label={`Số lượng ${it.itemName}`}
                                    value={it.qty}
                                    onChange={(e) =>
                                      updateLine(idx, 'qty', Number(e.target.value) || 0)
                                    }
                                    className="w-full h-8 px-2 rounded-md border border-slate-300 bg-white text-right font-semibold tabular-nums outline-none focus:border-[#0066CC]"
                                  />
                                )}
                              </td>
                              <td className="py-2 px-2.5 text-right tabular-nums">
                                {isView ? (
                                  <span>{formatMoney(it.price)}</span>
                                ) : (
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    aria-label={`Đơn giá ${it.itemName}`}
                                    value={formatDotInput(it.price)}
                                    onChange={(e) =>
                                      updateLine(idx, 'price', parseDotInput(e.target.value))
                                    }
                                    className="w-full h-8 px-2 rounded-md border border-slate-300 bg-white text-right font-medium tabular-nums outline-none focus:border-[#0066CC]"
                                  />
                                )}
                              </td>
                              <td className="py-2 px-3 text-right font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                                {formatMoney(lineTotal)}
                              </td>
                              <td className="py-2 px-2.5">
                                {isView ? (
                                  <span className="text-[12.5px] text-slate-600">
                                    {it.note || '—'}
                                  </span>
                                ) : (
                                  <input
                                    type="text"
                                    aria-label={`Ghi chú ${it.itemName}`}
                                    value={it.note || ''}
                                    onChange={(e) => updateLineNote(idx, e.target.value)}
                                    placeholder="Ghi chú..."
                                    className="w-full h-8 px-2 rounded-md border border-slate-300 bg-white text-[12.5px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0066CC]"
                                  />
                                )}
                              </td>
                              {!isView && (
                                <td className="py-2 px-2 text-center">
                                  <button
                                    type="button"
                                    aria-label={`Xoá ${it.itemName}`}
                                    onClick={() => removeLine(idx)}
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
            </section>
          </div>

          {/* Footer */}
          <div className="px-4 sm:px-5 py-3 border-t border-slate-200 bg-slate-50/70 flex items-center justify-end gap-2 shrink-0">
            {isView ? (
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
                  className="shrink-0 h-11 sm:h-9 px-4 rounded-xl sm:rounded-lg border border-slate-300 bg-white text-[13.5px] sm:text-[13px] font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  Huỷ bỏ
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="flex-1 sm:flex-none h-11 sm:h-9 px-4 sm:px-5 rounded-xl sm:rounded-lg bg-[#0066CC] text-white text-[13.5px] sm:text-[13px] font-semibold hover:bg-[#0052A3] transition-colors whitespace-nowrap"
                >
                  {isEdit ? 'Lưu thay đổi' : 'Lưu & Tạo phiếu bán'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <TripInventoryPickerModal
        open={pickerOpen}
        inventory={inventory}
        onClose={() => setPickerOpen(false)}
        onConfirm={(added) => {
          setItems((prev) => [...prev, ...added]);
          setErrorMsg('');
        }}
      />
    </>
  );
};
