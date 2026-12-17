import type {
  DisburseSourceRow,
  MoneyEntryRow,
  SalesOrder,
  Trip,
  TripExpense,
  TripInventoryRow,
  TripItem,
  TripStats,
  Voucher,
} from '../types/erp';

export function removeDiacritics(str: string): string {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

export function formatNumber(n: number | undefined | null): string {
  return new Intl.NumberFormat('vi-VN').format(Math.round(Number(n) || 0));
}

export function formatMoney(n: number | undefined | null): string {
  return `${formatNumber(n)} ₫`;
}

export function formatDotInput(n: number | string | undefined | null): string {
  const v = Number(String(n ?? '').replace(/\D/g, '')) || 0;
  return v > 0 ? v.toLocaleString('vi-VN') : '';
}

export function parseDotInput(s: string | number | undefined | null): number {
  return Number(String(s ?? '').replace(/\D/g, '')) || 0;
}

export function formatDateVN(iso: string | undefined | null): string {
  if (!iso) return '';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function compactDate(iso: string | undefined | null): string {
  return iso ? iso.replace(/-/g, '') : '20261207';
}

export function calcTripItemTotals(items: TripItem[], expenses: TripExpense[] = []): TripStats {
  let totalWeight = 0;
  let totalSold = 0;
  let totalWaste = 0;
  let totalGoodsMoney = 0;
  let totalWasteMoney = 0;

  const hasWasteRow = items.some((it) => it.isWaste || it.catalogCode === 'RAC');

  for (const it of items) {
    const isW = Boolean(it.isWaste || it.catalogCode === 'RAC');
    const q = Number(it.qty) || 0;
    const ws = Number(it.waste) || 0;
    const p = Number(it.price) || 0;
    totalWeight += q;
    totalSold += Number(it.sold) || 0;
    totalWaste += isW ? ws : hasWasteRow ? 0 : ws;

    if (isW) {
      totalWasteMoney += p;
    } else {
      totalGoodsMoney += q * p;
      if (!hasWasteRow) {
        totalWasteMoney += ws * p;
      }
    }
  }

  const totalExpense = (expenses || []).reduce(
    (acc, e) => acc + (Number(e.qty ?? 1) || 0) * (Number(e.amount) || 0),
    0
  );
  const totalMoney = totalGoodsMoney + totalWasteMoney + totalExpense;
  const diff = totalWeight - totalSold;
  const soldPct = totalWeight > 0 ? Math.round((totalSold / totalWeight) * 100) : 0;
  const status: 'Active' | 'Disable' = diff <= 0 ? 'Disable' : 'Active';

  return {
    totalWeight,
    totalSold,
    diff,
    soldPct,
    totalWaste,
    totalGoodsMoney,
    totalWasteMoney,
    totalExpense,
    totalMoney,
    status,
  };
}

export function calcTripStats(trip: Trip): TripStats {
  const base = calcTripItemTotals(trip.items || [], trip.expenses || []);
  return {
    ...base,
    status: trip.statusOverride ?? base.status,
  };
}

export function calcOrderTotals(order: Pick<SalesOrder, 'items'>): { totalQty: number; totalMoney: number } {
  let totalQty = 0;
  let totalMoney = 0;
  for (const it of order.items || []) {
    const q = Number(it.qty) || 0;
    const p = Number(it.price) || 0;
    totalQty += q;
    totalMoney += q * p;
  }
  return { totalQty, totalMoney };
}

export function buildTripInventory(trips: Trip[], supplierCodeMap: Record<string, string> = {}): TripInventoryRow[] {
  const rows: TripInventoryRow[] = [];
  for (const t of trips) {
    if (t.statusOverride === 'Disable') continue;
    for (const it of t.items || []) {
      if (it.isWaste || it.catalogCode === 'RAC' || it.catalogCode === 'RAC-HUY') continue;
      const remaining = Math.max(0, (Number(it.qty) || 0) - (Number(it.sold) || 0));
      if (remaining <= 0) continue;
      rows.push({
        key: `${t.code}_${it.catalogCode}`,
        date: t.dateLabel ? t.dateLabel.split(' · ')[0] : formatDateVN(t.date),
        tripCode: t.code,
        supplierCode: supplierCodeMap[t.supplier] || 'NCC',
        supplierName: t.supplier,
        itemCode: it.catalogCode,
        itemName: it.name,
        unit: it.unit || 'kg',
        remaining,
        price: Number(it.price) || 0,
      });
    }
  }
  return rows;
}

export function getDisplayVoucherStatus(v: Voucher): string {
  if (v.type === 'deposit' && v.status === 'Đã cọc' && v.used) return 'Đã sử dụng';
  if (v.type === 'receipt' && v.status === 'Đã thu' && v.used) return 'Đã sử dụng';
  return v.status;
}

export function isReadOnlyVoucherStatus(status: string): boolean {
  return (
    status === 'Đã thanh toán' ||
    status === 'Đã cọc' ||
    status === 'Đã thu' ||
    status === 'Hoàn tất'
  );
}

export function isAvailableDeposit(v: Voucher, customer: string): boolean {
  return v.type === 'deposit' && v.status === 'Đã cọc' && !v.used && v.customer === customer;
}

export function isAvailableReceipt(v: Voucher, customer: string): boolean {
  return v.type === 'receipt' && v.status === 'Đã thu' && !v.used && v.customer === customer;
}

export interface PaymentSummaryResult {
  depSum: number;
  recSum: number;
  appliedCredit: number;
  paySum: number;
  customerPaid: number;
  totalIn: number;
  netBalance: number; // totalIn - paySum; >= 0 means balanced or surplus, < 0 means deficit
  hasSurplus: boolean;
  canSave: boolean;
  validationMessage: string;
}

export function calcPaymentSummary(params: {
  selectedDeposits: { amount: number }[];
  selectedReceipts: { amount: number }[];
  selectedOrders: { totalSell: number }[];
  customerPaidRows: MoneyEntryRow[];
}): PaymentSummaryResult {
  const depSum = params.selectedDeposits.reduce((s, d) => s + (Number(d.amount) || 0), 0);
  const recSum = params.selectedReceipts.reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const appliedCredit = depSum + recSum;
  const paySum = params.selectedOrders.reduce((s, o) => s + (Number(o.totalSell) || 0), 0);
  const customerPaid = params.customerPaidRows.reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const totalIn = appliedCredit + customerPaid;
  const netBalance = totalIn - paySum;

  const hasOrders = params.selectedOrders.length > 0;
  const hasSurplus = hasOrders && netBalance > 0;

  let canSave = true;
  let validationMessage = '';
  if (hasOrders && netBalance < 0) {
    canSave = false;
    validationMessage = `Còn thiếu ${formatMoney(Math.abs(netBalance))}. Chỉ cho phép chốt khi tổng thu bằng hoặc lớn hơn tổng đơn bán.`;
  } else if (!hasOrders && customerPaid <= 0) {
    canSave = false;
    validationMessage = 'Vui lòng nhập số tiền khách đưa hoặc chọn ít nhất 1 phiếu bán hàng.';
  }

  return {
    depSum,
    recSum,
    appliedCredit,
    paySum,
    customerPaid,
    totalIn,
    netBalance,
    hasSurplus,
    canSave,
    validationMessage,
  };
}

export interface DisburseSummaryResult {
  docSum: number;
  disburseTotal: number;
  remain: number; // docSum - disburseTotal
  isValid: boolean;
  validationMessage: string;
}

export function calcDisburseSummary(params: {
  selectedDocs: { amount: number }[];
  disburseRows: MoneyEntryRow[];
}): DisburseSummaryResult {
  const docSum = params.selectedDocs.reduce((s, d) => s + (Number(d.amount) || 0), 0);
  const disburseTotal = params.disburseRows.reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const remain = docSum - disburseTotal;

  let isValid = true;
  let validationMessage = '';
  if (params.selectedDocs.length === 0) {
    isValid = false;
    validationMessage = 'Vui lòng chọn ít nhất 1 chứng từ để chi.';
  } else if (disburseTotal <= 0) {
    isValid = false;
    validationMessage = 'Vui lòng nhập số tiền chi lớn hơn 0.';
  } else if (remain > 0) {
    isValid = false;
    validationMessage = `Số tiền chi đang thiếu ${formatMoney(remain)} so với tổng chứng từ đã chọn.`;
  } else if (remain < 0) {
    isValid = false;
    validationMessage = `Số tiền chi đang vượt ${formatMoney(Math.abs(remain))} so với tổng chứng từ đã chọn.`;
  }

  return {
    docSum,
    disburseTotal,
    remain,
    isValid,
    validationMessage,
  };
}

export function buildDisburseSourcesForPartner(
  partner: string,
  vouchers: Voucher[],
  trips: Trip[],
  disbursedTripCodes: string[]
): DisburseSourceRow[] {
  if (!partner) return [];
  const items: DisburseSourceRow[] = [];

  for (const d of vouchers) {
    if (isAvailableDeposit(d, partner)) {
      items.push({
        key: `dep_${d.id}`,
        refId: d.id,
        sourceType: 'deposit',
        sourceLabel: 'Đặt cọc',
        code: d.code,
        date: d.dateLabel,
        amount: Number(d.amount) || 0,
        note: d.note || '',
      });
    }
  }

  for (const p of vouchers) {
    if (p.type === 'payment' && !p.disbursed && p.customer === partner) {
      items.push({
        key: `pay_${p.id}`,
        refId: p.id,
        sourceType: 'payment',
        sourceLabel: 'Phiếu thanh toán',
        code: p.code,
        date: p.dateLabel,
        amount: Number(p.amount) || 0,
        note: p.note || '',
      });
    }
  }

  for (const t of trips) {
    if (t.supplier === partner && !disbursedTripCodes.includes(t.code)) {
      const stats = calcTripStats(t);
      const goodsCount = (t.items || []).filter((it) => !it.isWaste && it.catalogCode !== 'RAC').length;
      items.push({
        key: `trip_${t.code}`,
        refId: t.code,
        sourceType: 'trip',
        sourceLabel: 'Phiếu mua hàng',
        code: t.code,
        date: formatDateVN(t.date),
        amount: stats.totalMoney,
        note: `Chuyến xe ${t.plate || '—'} · ${goodsCount} mặt hàng`,
      });
    }
  }

  return items;
}

export function generateNextCode(prefix: string, dateIso: string, existingCodes: string[]): string {
  const compact = compactDate(dateIso);
  let seq = existingCodes.filter((c) => c.startsWith(`${prefix}-`)).length + 1;
  let candidate = `${prefix}-${compact}-${String(seq).padStart(2, '0')}`;
  const set = new Set(existingCodes);
  while (set.has(candidate)) {
    seq += 1;
    candidate = `${prefix}-${compact}-${String(seq).padStart(2, '0')}`;
  }
  return candidate;
}
