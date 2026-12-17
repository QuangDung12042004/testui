import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileSearch,
  FileText,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { CUSTOMERS, SUPPLIERS } from '../../data/seed';
import type {
  AppliedDocumentRef,
  MoneyEntryRow,
  PaidOrderRef,
  SalesOrder,
  Trip,
  Voucher,
  VoucherTypeKey,
  VoucherTypeMeta,
} from '../../types/erp';
import {
  buildDisburseSourcesForPartner,
  calcDisburseSummary,
  calcOrderTotals,
  calcPaymentSummary,
  formatDateVN,
  formatDotInput,
  formatMoney,
  generateNextCode,
  isAvailableDeposit,
  isAvailableReceipt,
  isReadOnlyVoucherStatus,
  parseDotInput,
} from '../../utils/erpLogic';
import { SearchableSelect } from '../SearchableSelect';
import { StatusLabel } from '../TablePrimitives';
import { PaymentSummaryBoxes, PaymentVoucherSection } from './PaymentVoucherSection';
import { UnifiedVoucherLedgerSection } from './UnifiedVoucherLedgerSection';

interface VoucherModalProps {
  open: boolean;
  mode: 'create' | 'edit' | 'view';
  initialType: VoucherTypeKey;
  voucher: Voucher | null;
  vouchers: Voucher[];
  orders: SalesOrder[];
  trips: Trip[];
  disbursedTripCodes: string[];
  voucherTypes: Record<string, VoucherTypeMeta>;
  currentUser: string;
  onClose: () => void;
  onCommitChanges: (payload: {
    nextVouchers: Voucher[];
    paidOrderCodes: string[];
    newlyDisbursedTripCodes: string[];
    toastMessage: string;
    focusTab?: VoucherTypeKey;
  }) => void;
}

const DEFAULT_DATE = '2026-12-07';

export const VoucherModal: React.FC<VoucherModalProps> = ({
  open,
  mode,
  initialType,
  voucher,
  vouchers,
  orders,
  trips,
  disbursedTripCodes,
  voucherTypes,
  currentUser,
  onClose,
  onCommitChanges,
}) => {
  const isReadOnly =
    mode === 'view' || (voucher !== null && isReadOnlyVoucherStatus(voucher.status));

  const [type, setType] = useState<VoucherTypeKey>(initialType);
  const [partner, setPartner] = useState<string>('');
  const [date, setDate] = useState<string>(DEFAULT_DATE);
  const [note, setNote] = useState<string>('');
  const [singleAmount, setSingleAmount] = useState<number>(0);

  // Payment multi-row customer paid entries
  const [paidRows, setPaidRows] = useState<MoneyEntryRow[]>([
    { date: DEFAULT_DATE, amount: 0, note: '' },
  ]);
  // Disburse multi-row disburse entries
  const [disburseRows, setDisburseRows] = useState<MoneyEntryRow[]>([
    { date: DEFAULT_DATE, amount: 0, note: '' },
  ]);
  const [expandedDisburseIdx, setExpandedDisburseIdx] = useState<number | null>(0);
  const disburseListRef = useRef<HTMLDivElement>(null);

  // Document selection toggles & keys
  const [showDocs, setShowDocs] = useState<boolean>(false);
  const [docsUpdatedAt, setDocsUpdatedAt] = useState<string>('');
  const [selectedDepositIds, setSelectedDepositIds] = useState<number[]>([]);
  const [selectedReceiptIds, setSelectedReceiptIds] = useState<number[]>([]);
  const [selectedOrderCodes, setSelectedOrderCodes] = useState<string[]>([]);
  const [selectedDisburseKeys, setSelectedDisburseKeys] = useState<string[]>([]);

  // Surplus action when totalIn > paySum
  const [surplusAction, setSurplusAction] = useState<'new_deposit' | 'refund_disburse'>(
    'new_deposit'
  );
  const [error, setError] = useState<string>('');

  // Initialize state whenever modal opens
  useEffect(() => {
    if (!open) return;
    setError('');

    if (mode === 'create' || !voucher) {
      setType(initialType);
      setPartner('');
      setDate(DEFAULT_DATE);
      setNote('');
      setSingleAmount(0);
      setPaidRows([{ date: DEFAULT_DATE, amount: 0, note: '' }]);
      setDisburseRows([{ date: DEFAULT_DATE, amount: 0, note: '' }]);
      setExpandedDisburseIdx(0);
      setShowDocs(false);
      setSelectedDepositIds([]);
      setSelectedReceiptIds([]);
      setSelectedOrderCodes([]);
      setSelectedDisburseKeys([]);
      setSurplusAction('new_deposit');
    } else {
      setType(voucher.type);
      setPartner(voucher.customer || '');
      setDate(voucher.date || DEFAULT_DATE);
      setNote(voucher.note || '');
      setSingleAmount(Number(voucher.amount) || 0);
      setPaidRows(
        voucher.customerPaidAmounts && voucher.customerPaidAmounts.length > 0
          ? voucher.customerPaidAmounts.map((r) => ({ ...r }))
          : [{ date: voucher.date || DEFAULT_DATE, amount: voucher.customerPaidAmount || 0, note: '' }]
      );
      setDisburseRows(
        voucher.disburseAmounts && voucher.disburseAmounts.length > 0
          ? voucher.disburseAmounts.map((r) => ({ ...r }))
          : [{ date: voucher.date || DEFAULT_DATE, amount: voucher.amount || 0, note: '' }]
      );
      setExpandedDisburseIdx(null);
      setShowDocs(isReadOnly);

      // Pre-select applied refs if editing a draft
      const depCodes = new Set((voucher.appliedDeposits || []).map((d) => d.code));
      const recCodes = new Set((voucher.appliedReceipts || []).map((r) => r.code));
      const ordCodes = (voucher.paidOrders || voucher.appliedOrders || []).map((o) => o.code);

      setSelectedDepositIds(vouchers.filter((v) => depCodes.has(v.code)).map((v) => v.id));
      setSelectedReceiptIds(vouchers.filter((v) => recCodes.has(v.code)).map((v) => v.id));
      setSelectedOrderCodes(ordCodes);
      setSelectedDisburseKeys([]);
      setSurplusAction(
        voucher.surplusAction === 'refund_disburse' ? 'refund_disburse' : 'new_deposit'
      );
    }
  }, [open, mode, initialType, voucher, isReadOnly, vouchers]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const customerOptions = useMemo(
    () => CUSTOMERS.map((c) => ({ value: c.name, label: c.name, sub: c.phone })),
    []
  );

  const disbursePartnerOptions = useMemo(() => {
    const seen = new Set<string>();
    const list: { value: string; label: string; sub: string }[] = [];
    for (const c of CUSTOMERS) {
      if (seen.has(c.name)) continue;
      seen.add(c.name);
      list.push({ value: c.name, label: c.name, sub: `Khách hàng · ${c.phone}` });
    }
    for (const s of SUPPLIERS) {
      if (seen.has(s.name)) continue;
      seen.add(s.name);
      list.push({ value: s.name, label: `[NCC] ${s.name}`, sub: `Nhà cung cấp · ${s.region}` });
    }
    return list;
  }, []);

  const voucherTypeOptions = useMemo(
    () =>
      Object.values(voucherTypes).map((vt) => ({
        value: vt.key,
        label: vt.label,
        sub: `Tiền tố ${vt.prefix}`,
      })),
    [voucherTypes]
  );

  // Available documents for Payment & Receipt modes
  const availableDeposits = useMemo(
    () => (partner ? vouchers.filter((v) => isAvailableDeposit(v, partner)) : []),
    [partner, vouchers]
  );

  const availableReceipts = useMemo(
    () => (partner ? vouchers.filter((v) => isAvailableReceipt(v, partner)) : []),
    [partner, vouchers]
  );

  const unpaidOrders = useMemo(() => {
    if (!partner) return [];
    return orders
      .filter((o) => o.customer === partner && o.status !== 'Đã thanh toán')
      .map((o) => {
        const totals = calcOrderTotals(o);
        return {
          code: o.code,
          date: o.dateLabel,
          totalSell: totals.totalMoney,
          note: o.note || `${o.items.length} mặt hàng · ${totals.totalQty} kg`,
        };
      });
  }, [partner, orders]);

  // Available documents for Disburse mode
  const disburseSources = useMemo(
    () => buildDisburseSourcesForPartner(partner, vouchers, trips, disbursedTripCodes),
    [partner, vouchers, trips, disbursedTripCodes]
  );

  // Summaries
  const paymentSummary = useMemo(() => {
    const selDeps = availableDeposits.filter((d) => selectedDepositIds.includes(d.id));
    const selRecs = availableReceipts.filter((r) => selectedReceiptIds.includes(r.id));
    const selOrds = unpaidOrders.filter((o) => selectedOrderCodes.includes(o.code));
    return calcPaymentSummary({
      selectedDeposits: selDeps,
      selectedReceipts: selRecs,
      selectedOrders: selOrds,
      customerPaidRows: paidRows,
    });
  }, [
    availableDeposits,
    availableReceipts,
    unpaidOrders,
    selectedDepositIds,
    selectedReceiptIds,
    selectedOrderCodes,
    paidRows,
  ]);

  const disburseSummary = useMemo(() => {
    const selDocs = disburseSources.filter((d) => selectedDisburseKeys.includes(d.key));
    return calcDisburseSummary({
      selectedDocs: selDocs,
      disburseRows,
    });
  }, [disburseSources, selectedDisburseKeys, disburseRows]);

  const receiptSelectedOrdersSum = useMemo(
    () =>
      unpaidOrders
        .filter((o) => selectedOrderCodes.includes(o.code))
        .reduce((s, o) => s + o.totalSell, 0),
    [unpaidOrders, selectedOrderCodes]
  );

  if (!open) return null;

  const meta = voucherTypes[type] || {
    key: type,
    label: 'Chứng từ',
    prefix: 'CT',
    codeLabel: 'Mã phiếu',
    title: 'Quản lý chứng từ',
    sub: '',
  };

  const handlePartnerChange = (nextPartner: string) => {
    setPartner(nextPartner);
    setSelectedDepositIds([]);
    setSelectedReceiptIds([]);
    setSelectedOrderCodes([]);
    setSelectedDisburseKeys([]);
    setShowDocs(false);
    setError('');
  };

  const handleTypeChange = (nextType: VoucherTypeKey) => {
    setType(nextType);
    setPartner('');
    setSelectedDepositIds([]);
    setSelectedReceiptIds([]);
    setSelectedOrderCodes([]);
    setSelectedDisburseKeys([]);
    setShowDocs(false);
    setError('');
  };

  const handleFetchDocs = () => {
    if (!partner) {
      setError(
        type === 'disburse'
          ? 'Vui lòng chọn khách hàng hoặc nhà cung cấp trước khi lấy danh sách chứng từ.'
          : 'Vui lòng chọn khách hàng trước khi lấy danh sách chứng từ.'
      );
      return;
    }
    setError('');
    setShowDocs((prev) => !prev);
  };

  const toggleNumberId = (list: number[], id: number, setter: React.Dispatch<React.SetStateAction<number[]>>) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
    setError('');
  };

  const toggleStringKey = (
    list: string[],
    key: string,
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setter(list.includes(key) ? list.filter((x) => x !== key) : [...list, key]);
    setError('');
  };

  const handleToggleAllDeposits = () => {
    if (selectedDepositIds.length === availableDeposits.length) {
      setSelectedDepositIds([]);
    } else {
      setSelectedDepositIds(availableDeposits.map((d) => d.id));
    }
    setError('');
  };

  const handleToggleAllReceipts = () => {
    if (selectedReceiptIds.length === availableReceipts.length) {
      setSelectedReceiptIds([]);
    } else {
      setSelectedReceiptIds(availableReceipts.map((r) => r.id));
    }
    setError('');
  };

  const handleToggleAllOrders = () => {
    if (selectedOrderCodes.length === unpaidOrders.length) {
      setSelectedOrderCodes([]);
    } else {
      setSelectedOrderCodes(unpaidOrders.map((o) => o.code));
    }
    setError('');
  };

  const handleReloadPaymentDocs = (): boolean => {
    if (!partner) {
      setError(
        type === 'disburse'
          ? 'Vui lòng chọn khách hàng hoặc nhà cung cấp trước khi lấy danh sách chứng từ.'
          : 'Vui lòng chọn khách hàng trước khi lấy danh sách chứng từ.'
      );
      return false;
    }
    setError('');
    setShowDocs(true);
    const now = new Date();
    setDocsUpdatedAt(
      `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    );
    return true;
  };

  const handleSave = () => {
    if (isReadOnly) return;

    if (!partner) {
      setError(
        type === 'disburse'
          ? 'Vui lòng chọn khách hàng / nhà cung cấp.'
          : 'Vui lòng chọn khách hàng.'
      );
      return;
    }

    const existingCodes = vouchers.map((v) => v.code);
    let nextId = vouchers.reduce((m, v) => Math.max(m, v.id), 100) + 1;
    const allocId = () => {
      const id = nextId;
      nextId += 1;
      return id;
    };
    const allocCode = (prefix: string, extraCodes: string[]) => {
      const code = generateNextCode(prefix, date, [...existingCodes, ...extraCodes]);
      extraCodes.push(code);
      return code;
    };

    const createdCodes: string[] = [];
    const dateLabel = formatDateVN(date);

    // 1. PAYMENT VOUCHER
    if (type === 'payment') {
      if (!paymentSummary.canSave) {
        setError(paymentSummary.validationMessage);
        return;
      }

      const selDeps = availableDeposits.filter((d) => selectedDepositIds.includes(d.id));
      const selRecs = availableReceipts.filter((r) => selectedReceiptIds.includes(r.id));
      const selOrds = unpaidOrders.filter((o) => selectedOrderCodes.includes(o.code));
      const positivePaidRows = paidRows.filter((r) => Number(r.amount) > 0);

      // Case A: No orders selected -> create standalone Receipt(s) for customer cash paid
      if (selOrds.length === 0) {
        const newReceipts: Voucher[] = positivePaidRows.map((row) => {
          const rCode = allocCode('PT', createdCodes);
          return {
            id: allocId(),
            type: 'receipt',
            code: rCode,
            status: 'Đã thu',
            used: false,
            customer: partner,
            date: row.date || date,
            dateLabel: formatDateVN(row.date || date),
            amount: Number(row.amount),
            diff: 0,
            note: row.note || note || `Thu tiền từ ${partner}`,
            creator: currentUser,
          };
        });

        onCommitChanges({
          nextVouchers: [...newReceipts, ...vouchers],
          paidOrderCodes: [],
          newlyDisbursedTripCodes: [],
          toastMessage: `Đã tạo ${newReceipts.length} phiếu thu tiền (${newReceipts.map((r) => r.code).join(', ')})`,
          focusTab: 'receipt',
        });
        onClose();
        return;
      }

      // Case B: Orders selected -> settle payment + mark credits used + handle surplus
      const paymentCode =
        mode === 'edit' && voucher ? voucher.code : allocCode('PTT', createdCodes);

      const usedCreditIds = new Set<number>([
        ...selDeps.map((d) => d.id),
        ...selRecs.map((r) => r.id),
      ]);

      let updatedVouchers = vouchers.map((v) =>
        usedCreditIds.has(v.id) ? { ...v, used: true } : v
      );

      const extraVouchers: Voucher[] = [];

      // Auto-create consumed PT receipts for customer cash rows
      for (const row of positivePaidRows) {
        const rCode = allocCode('PT', createdCodes);
        extraVouchers.push({
          id: allocId(),
          type: 'receipt',
          code: rCode,
          status: 'Đã thu',
          used: true,
          customer: partner,
          date: row.date || date,
          dateLabel: formatDateVN(row.date || date),
          amount: Number(row.amount),
          diff: 0,
          sourceVoucherCode: paymentCode,
          note: row.note || `Thu trực tiếp cho phiếu thanh toán ${paymentCode}`,
          creator: currentUser,
        });
      }

      // Handle surplus
      let surplusToast = '';
      if (paymentSummary.hasSurplus) {
        if (surplusAction === 'new_deposit') {
          const depCode = allocCode('PDC', createdCodes);
          extraVouchers.push({
            id: allocId(),
            type: 'deposit',
            code: depCode,
            status: 'Đã cọc',
            used: false,
            customer: partner,
            date,
            dateLabel,
            amount: paymentSummary.netBalance,
            diff: 0,
            sourceVoucherCode: paymentCode,
            note: `Tiền dư chuyển sang đặt cọc từ phiếu ${paymentCode}`,
            creator: currentUser,
          });
          surplusToast = ` · Tạo mới cọc ${depCode}`;
        } else {
          const pcCode = allocCode('PC', createdCodes);
          extraVouchers.push({
            id: allocId(),
            type: 'disburse',
            code: pcCode,
            status: 'Hoàn tất',
            customer: partner,
            date,
            dateLabel,
            amount: paymentSummary.netBalance,
            diff: 0,
            sourceVoucherCode: paymentCode,
            reason: 'Hoàn tiền thừa sau thanh toán',
            note: `Trả tiền thừa cho khách từ phiếu ${paymentCode}`,
            creator: currentUser,
            disburseAmounts: [
              {
                date,
                amount: paymentSummary.netBalance,
                note: `Hoàn tiền dư từ ${paymentCode}`,
              },
            ],
            appliedDeposits: [
              {
                sourceType: 'payment',
                sourceLabel: 'Phiếu thanh toán',
                code: paymentCode,
                date: dateLabel,
                amount: paymentSummary.netBalance,
                note: 'Tiền thừa hoàn khách',
              },
            ],
          });
          surplusToast = ` · Tạo phiếu chi hoàn ${pcCode}`;
        }
      }

      const appliedDeposits: AppliedDocumentRef[] = selDeps.map((d) => ({
        sourceType: 'deposit',
        sourceLabel: 'Đặt cọc',
        code: d.code,
        date: d.dateLabel,
        amount: d.amount,
        note: d.note,
      }));
      const appliedReceipts: AppliedDocumentRef[] = selRecs.map((r) => ({
        sourceType: 'receipt',
        sourceLabel: 'Phiếu thu',
        code: r.code,
        date: r.dateLabel,
        amount: r.amount,
        note: r.note,
      }));
      const paidOrders: PaidOrderRef[] = selOrds.map((o) => ({
        code: o.code,
        date: o.date,
        totalSell: o.totalSell,
        payAmount: o.totalSell,
        note: o.note,
      }));

      const paymentRecord: Voucher = {
        id: mode === 'edit' && voucher ? voucher.id : allocId(),
        type: 'payment',
        code: paymentCode,
        status: 'Đã thanh toán',
        customer: partner,
        date,
        dateLabel,
        amount: paymentSummary.paySum,
        depositApplied: paymentSummary.depSum,
        receiptApplied: paymentSummary.recSum,
        customerPaidAmount: paymentSummary.customerPaid,
        customerPaidAmounts: positivePaidRows,
        diff: paymentSummary.netBalance,
        surplusAction: paymentSummary.hasSurplus ? surplusAction : 'none',
        note: note.trim() || `Thanh toán ${selOrds.length} phiếu bán hàng`,
        creator: mode === 'edit' && voucher ? voucher.creator : currentUser,
        appliedDeposits,
        appliedReceipts,
        paidOrders,
      };

      if (mode === 'edit' && voucher) {
        updatedVouchers = updatedVouchers.map((v) => (v.id === voucher.id ? paymentRecord : v));
        updatedVouchers = [...extraVouchers, ...updatedVouchers];
      } else {
        updatedVouchers = [paymentRecord, ...extraVouchers, ...updatedVouchers];
      }

      onCommitChanges({
        nextVouchers: updatedVouchers,
        paidOrderCodes: selOrds.map((o) => o.code),
        newlyDisbursedTripCodes: [],
        toastMessage: `Đã chốt phiếu thanh toán ${paymentCode}${surplusToast}`,
        focusTab: 'payment',
      });
      onClose();
      return;
    }

    // 2. DISBURSE VOUCHER
    if (type === 'disburse') {
      if (!disburseSummary.isValid) {
        setError(disburseSummary.validationMessage);
        return;
      }

      const selDocs = disburseSources.filter((d) => selectedDisburseKeys.includes(d.key));
      const positiveRows = disburseRows.filter((r) => Number(r.amount) > 0);
      const pcCode = mode === 'edit' && voucher ? voucher.code : allocCode('PC', createdCodes);

      const depIdsToMark = new Set<number>(
        selDocs.filter((d) => d.sourceType === 'deposit').map((d) => Number(d.refId))
      );
      const payIdsToMark = new Set<number>(
        selDocs.filter((d) => d.sourceType === 'payment').map((d) => Number(d.refId))
      );
      const tripCodesToMark = selDocs
        .filter((d) => d.sourceType === 'trip')
        .map((d) => String(d.refId));

      let updatedVouchers = vouchers.map((v) => {
        if (depIdsToMark.has(v.id)) return { ...v, used: true };
        if (payIdsToMark.has(v.id)) return { ...v, disbursed: true };
        return v;
      });

      const disburseRecord: Voucher = {
        id: mode === 'edit' && voucher ? voucher.id : allocId(),
        type: 'disburse',
        code: pcCode,
        status: 'Hoàn tất',
        customer: partner,
        date,
        dateLabel,
        amount: disburseSummary.disburseTotal,
        diff: 0,
        reason: selDocs.some((d) => d.sourceType === 'trip')
          ? 'Thanh toán tiền hàng chuyến xe cho NCC'
          : 'Chi trả / hoàn cọc chứng từ',
        note: note.trim() || `Chi trả ${selDocs.length} chứng từ cho ${partner}`,
        creator: mode === 'edit' && voucher ? voucher.creator : currentUser,
        disburseAmounts: positiveRows,
        appliedDeposits: selDocs.map((d) => ({
          sourceType: d.sourceType,
          sourceLabel: d.sourceLabel,
          code: d.code,
          date: d.date,
          amount: d.amount,
          note: d.note,
        })),
      };

      if (mode === 'edit' && voucher) {
        updatedVouchers = updatedVouchers.map((v) => (v.id === voucher.id ? disburseRecord : v));
      } else {
        updatedVouchers = [disburseRecord, ...updatedVouchers];
      }

      onCommitChanges({
        nextVouchers: updatedVouchers,
        paidOrderCodes: [],
        newlyDisbursedTripCodes: tripCodesToMark,
        toastMessage: `Đã hoàn tất phiếu chi ${pcCode} (${formatMoney(disburseSummary.disburseTotal)})`,
        focusTab: 'disburse',
      });
      onClose();
      return;
    }

    // 3. RECEIPT VOUCHER
    if (type === 'receipt') {
      const receiptTotal = paidRows.reduce((s, r) => s + (Number(r.amount) || 0), 0);
      if (receiptTotal <= 0) {
        setError('Vui lòng nhập số tiền thu lớn hơn 0.');
        return;
      }

      const selOrds = unpaidOrders.filter((o) => selectedOrderCodes.includes(o.code));
      if (selOrds.length > 0 && receiptTotal < receiptSelectedOrdersSum) {
        setError(
          `Số tiền thu đang thiếu ${formatMoney(
            receiptSelectedOrdersSum - receiptTotal
          )} so với tổng phiếu bán hàng đã chọn.`
        );
        return;
      }

      const ptCode = mode === 'edit' && voucher ? voucher.code : allocCode('PT', createdCodes);
      const extraVouchers: Voucher[] = [];
      const surplus = selOrds.length > 0 ? receiptTotal - receiptSelectedOrdersSum : 0;

      if (surplus > 0) {
        const depCode = allocCode('PDC', createdCodes);
        extraVouchers.push({
          id: allocId(),
          type: 'deposit',
          code: depCode,
          status: 'Đã cọc',
          used: false,
          customer: partner,
          date,
          dateLabel,
          amount: surplus,
          diff: 0,
          sourceVoucherCode: ptCode,
          note: `Tiền dư chuyển sang đặt cọc từ phiếu thu ${ptCode}`,
          creator: currentUser,
        });
      }

      const receiptRecord: Voucher = {
        id: mode === 'edit' && voucher ? voucher.id : allocId(),
        type: 'receipt',
        code: ptCode,
        status: 'Đã thu',
        used: selOrds.length > 0,
        customer: partner,
        date,
        dateLabel,
        amount: receiptTotal,
        diff: surplus,
        note: note.trim() || `Thu tiền từ ${partner}`,
        creator: mode === 'edit' && voucher ? voucher.creator : currentUser,
        appliedOrders: selOrds.map((o) => ({
          code: o.code,
          date: o.date,
          totalSell: o.totalSell,
          note: o.note,
        })),
      };

      let updatedVouchers =
        mode === 'edit' && voucher
          ? vouchers.map((v) => (v.id === voucher.id ? receiptRecord : v))
          : [receiptRecord, ...vouchers];
      if (extraVouchers.length > 0) {
        updatedVouchers = [...extraVouchers, ...updatedVouchers];
      }

      onCommitChanges({
        nextVouchers: updatedVouchers,
        paidOrderCodes: selOrds.map((o) => o.code),
        newlyDisbursedTripCodes: [],
        toastMessage:
          surplus > 0
            ? `Đã tạo phiếu thu ${ptCode} và chuyển dư ${formatMoney(surplus)} sang đặt cọc`
            : `Đã tạo phiếu thu tiền ${ptCode}`,
        focusTab: 'receipt',
      });
      onClose();
      return;
    }

    // 4. DEPOSIT & CUSTOM VOUCHERS
    const entryTotal = paidRows.reduce((s, r) => s + (Number(r.amount) || 0), 0);
    if (entryTotal <= 0) {
      setError('Vui lòng nhập số tiền lớn hơn 0.');
      return;
    }

    const code = mode === 'edit' && voucher ? voucher.code : allocCode(meta.prefix, createdCodes);
    const isDeposit = type === 'deposit';

    const record: Voucher = {
      id: mode === 'edit' && voucher ? voucher.id : allocId(),
      type,
      code,
      status: isDeposit ? 'Đã cọc' : 'Hoàn tất',
      used: false,
      customer: partner,
      date,
      dateLabel,
      amount: entryTotal,
      diff: 0,
      note: note.trim() || `${meta.label} · ${partner}`,
      creator: mode === 'edit' && voucher ? voucher.creator : currentUser,
    };

    const extraVouchers: Voucher[] = [];
    if (isDeposit && mode === 'create') {
      const ptCode = allocCode('PT', createdCodes);
      extraVouchers.push({
        id: allocId(),
        type: 'receipt',
        code: ptCode,
        status: 'Đã thu',
        used: true,
        customer: partner,
        date,
        dateLabel,
        amount: entryTotal,
        diff: 0,
        sourceVoucherCode: code,
        note: `Thu tiền đặt cọc theo phiếu ${code}`,
        creator: currentUser,
      });
    }

    let updatedVouchers =
      mode === 'edit' && voucher
        ? vouchers.map((v) => (v.id === voucher.id ? record : v))
        : [record, ...vouchers];
    if (extraVouchers.length > 0) {
      updatedVouchers = [...extraVouchers, ...updatedVouchers];
    }

    onCommitChanges({
      nextVouchers: updatedVouchers,
      paidOrderCodes: [],
      newlyDisbursedTripCodes: [],
      toastMessage: `Đã lưu ${meta.label.toLowerCase()} ${code}`,
      focusTab: type,
    });
    onClose();
  };

  const titlePrefix =
    mode === 'create' ? 'Tạo mới' : isReadOnly ? 'Chi tiết' : 'Cập nhật';

  const isPayment = type === 'payment';
  const isDisburse = type === 'disburse';
  const paidRowsSum = paidRows.reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const disburseRowsSum = disburseRows.reduce((s, r) => s + (Number(r.amount) || 0), 0);

  const paymentGoodsTotal = isPayment
    ? isReadOnly
      ? voucher?.amount || 0
      : paymentSummary.paySum
    : type === 'receipt'
      ? receiptSelectedOrdersSum
      : isDisburse
        ? disburseSummary.docSum
        : 0;
  const paymentSelectedDocsTotal = isPayment
    ? isReadOnly
      ? (voucher?.depositApplied || 0) + (voucher?.receiptApplied || 0)
      : paymentSummary.appliedCredit
    : isDisburse
      ? disburseSummary.docSum
      : 0;
  const paymentAmountToPay = isPayment
    ? Math.max(0, paymentGoodsTotal - paymentSelectedDocsTotal)
    : type === 'receipt'
      ? receiptSelectedOrdersSum
      : isDisburse
        ? disburseSummary.docSum
        : 0;
  const paymentTotalMoney = isPayment
    ? isReadOnly
      ? paymentSelectedDocsTotal + (voucher?.customerPaidAmount || 0)
      : paymentSummary.totalIn
    : isDisburse
      ? isReadOnly
        ? voucher?.amount || 0
        : disburseRowsSum
      : isReadOnly
        ? voucher?.amount || 0
        : paidRowsSum;
  const paymentDiffVal = isPayment
    ? isReadOnly
      ? voucher?.diff || 0
      : paymentSummary.netBalance
    : isDisburse
      ? disburseRowsSum - disburseSummary.docSum
      : type === 'receipt' && receiptSelectedOrdersSum > 0
        ? paidRowsSum - receiptSelectedOrdersSum
        : 0;

  return (
    <div
      className="fixed inset-0 z-[100] bg-slate-900/45 backdrop-blur-[2px] flex items-start lg:items-center justify-center p-2.5 pt-3 sm:p-4 sm:pt-5 lg:pt-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="voucher-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-[1200px] h-[calc(100dvh-1.25rem)] sm:h-[min(900px,calc(100dvh-1.5rem))] border border-slate-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden bg-[#F8FAFC]"
      >
        {/* Modal Header (Original ASA Light Theme) */}
        <div className="px-4 md:px-5 py-3 md:py-3.5 bg-white border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0 flex items-center gap-2.5">
            <div
              className={`w-8 h-8 rounded-lg border inline-flex items-center justify-center shrink-0 ${
                isDisburse
                  ? 'bg-[#FEF2EE] border-[#F5C2B2] text-[#9A3412]'
                  : 'bg-[#EFF6FF] border-[#DBEAFE] text-[#0066CC]'
              }`}
            >
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 id="voucher-modal-title" className="text-[16px] md:text-[17px] font-bold text-slate-900">
                  {titlePrefix} {meta.label}
                </h2>
                {voucher && (
                  <span className="font-mono text-xs font-semibold text-[#0066CC] tabular-nums">
                    {voucher.code}
                  </span>
                )}
                {voucher && <StatusLabel status={voucher.status} />}
              </div>
              {isReadOnly && (
                <p className="text-xs text-slate-500 mt-0.5">
                  Chứng từ đã chốt bởi {voucher?.creator || currentUser} · Chế độ xem chi tiết
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            aria-label="Đóng cửa sổ"
            onClick={onClose}
            className="w-9 h-9 -mr-1 rounded-full inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 2-Column Split Modal Body (Compact Left Sidebar + Wide Right Workspace) */}
        <div className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden asa-scroll px-4 md:px-5 py-3.5 flex flex-col gap-3">
          {error && (
            <div className="px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2 text-xs font-medium text-red-700 shrink-0">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="lg:flex-1 lg:min-h-0 flex flex-col lg:flex-row gap-3.5">
            {/* LEFT COLUMN: Compact width (300px) so right content is spacious */}
            <div className="w-full lg:w-[300px] xl:w-[310px] lg:shrink-0 flex flex-col gap-3 lg:min-h-0">
              <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2.5">
                <div className="text-[11.5px] font-bold uppercase tracking-wide text-slate-500">
                  Thông tin phiếu
                </div>

                {mode === 'create' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Loại phiếu
                    </label>
                    <SearchableSelect
                      ariaLabel="Chọn loại chứng từ"
                      value={type}
                      onChange={(val) => handleTypeChange(val)}
                      options={voucherTypeOptions}
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {type === 'disburse' ? 'Khách hàng / Nhà cung cấp' : 'Khách hàng'}{' '}
                    <span className="text-red-500">*</span>
                  </label>
                  <SearchableSelect
                    ariaLabel={type === 'disburse' ? 'Chọn đối tác nhận chi' : 'Chọn khách hàng'}
                    disabled={isReadOnly}
                    placeholder={
                      type === 'disburse'
                        ? 'Chọn khách hàng hoặc nhà cung cấp...'
                        : 'Chọn khách hàng...'
                    }
                    value={partner}
                    onChange={handlePartnerChange}
                    options={type === 'disburse' ? disbursePartnerOptions : customerOptions}
                  />
                </div>

                <div>
                  <label
                    htmlFor="voucher-date-input"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Ngày lập
                  </label>
                  <input
                    id="voucher-date-input"
                    type="date"
                    disabled={isReadOnly}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-[13px] font-medium text-slate-900 tabular-nums outline-none focus:border-[#0066CC]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="voucher-note-textarea"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Diễn giải
                  </label>
                  <textarea
                    id="voucher-note-textarea"
                    rows={2}
                    disabled={isReadOnly}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Nhập diễn giải..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-[13px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0066CC] disabled:bg-slate-50 resize-none"
                  />
                </div>
              </div>

              {/* Equal-weight Summary Card */}
              <div className="lg:mt-auto">
                <PaymentSummaryBoxes
                  goodsTotal={paymentGoodsTotal}
                  selectedDocsTotal={paymentSelectedDocsTotal}
                  amountToPay={paymentAmountToPay}
                  totalMoney={paymentTotalMoney}
                  diffVal={paymentDiffVal}
                  variant="sidebar"
                  accent={isDisburse ? 'rust' : 'blue'}
                />
              </div>
            </div>

            {/* RIGHT COLUMN: Wide main workspace */}
            <div className="lg:flex-1 lg:min-w-0 flex flex-col lg:min-h-0">
              {isPayment ? (
                <PaymentVoucherSection
                  isReadOnly={isReadOnly}
                  voucher={voucher}
                  partner={partner}
                  date={date}
                  note={note}
                  availableDeposits={availableDeposits}
                  availableReceipts={availableReceipts}
                  unpaidOrders={unpaidOrders}
                  selectedDepositIds={selectedDepositIds}
                  selectedReceiptIds={selectedReceiptIds}
                  selectedOrderCodes={selectedOrderCodes}
                  paidRows={paidRows}
                  docsFetched={showDocs}
                  paymentSummary={paymentSummary}
                  surplusAction={surplusAction}
                  onToggleDeposit={(id) =>
                    toggleNumberId(selectedDepositIds, id, setSelectedDepositIds)
                  }
                  onToggleAllDeposits={handleToggleAllDeposits}
                  onToggleReceipt={(id) =>
                    toggleNumberId(selectedReceiptIds, id, setSelectedReceiptIds)
                  }
                  onToggleAllReceipts={handleToggleAllReceipts}
                  onToggleOrder={(code) =>
                    toggleStringKey(selectedOrderCodes, code, setSelectedOrderCodes)
                  }
                  onToggleAllOrders={handleToggleAllOrders}
                  onReloadDocs={handleReloadPaymentDocs}
                  onChangePaidRows={setPaidRows}
                  onChangeNote={setNote}
                  onChangeSurplusAction={setSurplusAction}
                  onClearError={() => setError('')}
                />
              ) : (
                <UnifiedVoucherLedgerSection
                  type={type}
                  title={
                    type === 'receipt'
                      ? 'Khoản thu tiền'
                      : type === 'deposit'
                        ? 'Khoản đặt cọc'
                        : type === 'disburse'
                          ? 'Khoản chi tiền'
                          : meta.label
                  }
                  addLabel={
                    type === 'receipt'
                      ? 'Thêm thu tiền'
                      : type === 'deposit'
                        ? 'Thêm đặt cọc'
                        : type === 'disburse'
                          ? 'Thêm khoản chi'
                          : 'Thêm dòng'
                  }
                  accent={isDisburse ? 'rust' : 'blue'}
                  isReadOnly={isReadOnly}
                  partner={partner}
                  date={date}
                  note={note}
                  rows={isDisburse ? disburseRows : paidRows}
                  docsFetched={showDocs}
                  availableDeposits={availableDeposits}
                  selectedDepositIds={selectedDepositIds}
                  availableReceipts={availableReceipts}
                  selectedReceiptIds={selectedReceiptIds}
                  unpaidOrders={unpaidOrders}
                  selectedOrderCodes={selectedOrderCodes}
                  disburseSources={disburseSources}
                  selectedDisburseKeys={selectedDisburseKeys}
                  goodsTotal={paymentGoodsTotal}
                  selectedDocsTotal={paymentSelectedDocsTotal}
                  amountToPay={paymentAmountToPay}
                  totalMoney={paymentTotalMoney}
                  diffVal={paymentDiffVal}
                  onChangeRows={isDisburse ? setDisburseRows : setPaidRows}
                  onFetchOrReloadDocs={handleReloadPaymentDocs}
                  onToggleDeposit={(id) =>
                    toggleNumberId(selectedDepositIds, id, setSelectedDepositIds)
                  }
                  onToggleAllDeposits={handleToggleAllDeposits}
                  onToggleReceipt={(id) =>
                    toggleNumberId(selectedReceiptIds, id, setSelectedReceiptIds)
                  }
                  onToggleAllReceipts={handleToggleAllReceipts}
                  onToggleOrder={(code) =>
                    toggleStringKey(selectedOrderCodes, code, setSelectedOrderCodes)
                  }
                  onToggleAllOrders={handleToggleAllOrders}
                  onToggleDisburseKey={(key) =>
                    toggleStringKey(selectedDisburseKeys, key, setSelectedDisburseKeys)
                  }
                  onToggleAllDisburse={() => {
                    if (selectedDisburseKeys.length === disburseSources.length) {
                      setSelectedDisburseKeys([]);
                    } else {
                      setSelectedDisburseKeys(disburseSources.map((d) => d.key));
                    }
                    setError('');
                  }}
                  onChangeNote={setNote}
                  onClearError={() => setError('')}
                />
              )}
            </div>
          </div>
        </div>

        {/* Clean Sticky Footer */}
        <div className="px-4 md:px-5 py-3 border-t border-slate-200 bg-white flex items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500 hidden sm:block">
            Người lập:{' '}
            <span className="font-semibold text-slate-700">
              {voucher?.creator || currentUser}
            </span>
          </div>
          <div className="flex items-center justify-end gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none sm:min-w-[88px] h-10 lg:h-9 px-5 rounded-xl lg:rounded-lg border border-slate-200 bg-white text-[13px] font-semibold text-slate-700 hover:bg-slate-50"
            >
              Đóng
            </button>
            {!isReadOnly && (
              <button
                type="button"
                onClick={handleSave}
                className={`flex-1 sm:flex-none sm:min-w-[96px] h-10 lg:h-9 px-6 rounded-xl lg:rounded-lg text-white text-[13px] font-semibold ${
                  isDisburse
                    ? 'bg-[#9A3412] hover:bg-[#7C2D12]'
                    : 'bg-[#0066CC] hover:bg-[#0052A3]'
                }`}
              >
                Lưu
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};