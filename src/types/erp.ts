export type NavModule = 'trips' | 'orders' | 'finance';

export type BuiltInVoucherType = 'payment' | 'deposit' | 'receipt' | 'disburse';
export type VoucherTypeKey = BuiltInVoucherType | (string & {});

export interface UserAccount {
  name: string;
  initials: string;
  role: string;
}

export interface Supplier {
  name: string;
  region: string;
  code: string;
}

export interface Customer {
  name: string;
  phone: string;
}

export interface GoodsCatalogItem {
  code: string;
  name: string;
  defaultPrice: number;
  isWaste?: boolean;
  unit?: string;
}

export type WasteMode = 'shared' | 'individual';

export interface TripItem {
  catalogCode: string;
  name: string;
  userCode: string;
  qty: number;
  price: number;
  sold: number;
  waste: number;
  note?: string;
  isWaste?: boolean;
  unit?: string;
}

export interface TripExpense {
  id: number;
  category: string;
  desc: string;
  qty?: number;
  amount: number;
  note: string;
}

export interface Trip {
  id: number;
  code: string;
  userCode?: string;
  date: string; // YYYY-MM-DD
  dateLabel: string;
  supplier: string;
  region: string;
  plate: string;
  creator: string;
  statusOverride?: 'Active' | 'Disable';
  items: TripItem[];
  expenses: TripExpense[];
}

export interface TripStats {
  totalWeight: number;
  totalSold: number;
  diff: number;
  soldPct: number;
  totalWaste: number;
  totalGoodsMoney: number;
  totalWasteMoney: number;
  totalExpense: number;
  totalMoney: number;
  status: 'Active' | 'Disable';
}

export interface SalesOrderItem {
  itemCode: string;
  itemName: string;
  tripCode: string;
  supplierCode: string;
  supplierName: string;
  qty: number;
  price: number;
  maxQty?: number;
  note?: string;
}

export interface SalesOrder {
  id: number;
  code: string;
  status: 'Chưa thanh toán' | 'Đã thanh toán';
  customer: string;
  customerSub: string;
  date: string; // YYYY-MM-DD
  dateLabel: string;
  creator: string;
  note?: string;
  items: SalesOrderItem[];
}

export interface TripInventoryRow {
  key: string;
  date: string;
  tripCode: string;
  supplierCode: string;
  supplierName: string;
  itemCode: string;
  itemName: string;
  unit: string;
  remaining: number;
  price: number;
}

export interface MoneyEntryRow {
  amount: number;
  date: string;
  note: string;
}

export interface AppliedDocumentRef {
  sourceType?: 'deposit' | 'payment' | 'trip' | 'receipt';
  sourceLabel?: string;
  code: string;
  date: string;
  amount: number;
  note?: string;
}

export interface PaidOrderRef {
  code: string;
  date: string;
  totalSell: number;
  payAmount: number;
  note?: string;
}

export interface Voucher {
  id: number;
  type: VoucherTypeKey;
  code: string;
  status: string;
  used?: boolean;
  disbursed?: boolean;
  customer: string;
  date: string; // YYYY-MM-DD
  dateLabel: string;
  amount: number;
  depositApplied?: number;
  receiptApplied?: number;
  customerPaidAmount?: number;
  customerPaidAmounts?: MoneyEntryRow[];
  disburseAmounts?: MoneyEntryRow[];
  diff: number;
  surplusAction?: 'none' | 'new_deposit' | 'refund_disburse';
  reason?: string;
  sourceVoucherCode?: string;
  note: string;
  creator: string;
  appliedDeposits?: AppliedDocumentRef[];
  appliedReceipts?: AppliedDocumentRef[];
  appliedOrders?: { code: string; date: string; totalSell: number; note?: string }[];
  paidOrders?: PaidOrderRef[];
}

export interface VoucherTypeMeta {
  key: VoucherTypeKey;
  label: string;
  codeLabel: string;
  prefix: string;
  title: string;
  sub: string;
  isCustom?: boolean;
  creator?: string;
}

export interface DisburseSourceRow {
  key: string;
  refId: number | string;
  sourceType: 'deposit' | 'payment' | 'trip';
  sourceLabel: string;
  code: string;
  date: string;
  amount: number;
  note: string;
}
