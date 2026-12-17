import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTripInventory,
  calcDisburseSummary,
  calcOrderTotals,
  calcPaymentSummary,
  calcTripItemTotals,
  generateNextCode,
  getDisplayVoucherStatus,
  removeDiacritics,
} from './erpLogic';
import type { Trip, Voucher } from '../types/erp';

test('removeDiacritics handles Vietnamese diacritics and đ/Đ', () => {
  assert.equal(removeDiacritics('Đà Lạt · Phiếu bán hàng'), 'da lat · phieu ban hang');
  assert.equal(removeDiacritics('Nguyễn Văn An'), 'nguyen van an');
});

test('calcTripItemTotals calculates goods, waste, expenses, and Active/Disable status', () => {
  const stats = calcTripItemTotals(
    [
      { catalogCode: 'HH-001', name: 'Bơ sáp', userCode: 'B1', qty: 100, price: 40000, sold: 60, waste: 5 },
      { catalogCode: 'HH-005', name: 'Xoài', userCode: 'X1', qty: 50, price: 50000, sold: 50, waste: 2 },
    ],
    [{ id: 1, category: 'Cước', desc: 'Xe lạnh', amount: 1000000, note: '' }]
  );
  assert.equal(stats.totalWeight, 150);
  assert.equal(stats.totalSold, 110);
  assert.equal(stats.diff, 40);
  assert.equal(stats.totalWaste, 7);
  assert.equal(stats.totalGoodsMoney, 100 * 40000 + 50 * 50000);
  assert.equal(stats.totalWasteMoney, 5 * 40000 + 2 * 50000);
  assert.equal(stats.totalExpense, 1000000);
  assert.equal(stats.totalMoney, 6500000 + 300000 + 1000000);
  assert.equal(stats.status, 'Active');
});

test('calcTripItemTotals prioritizes dedicated RAC waste row over per-item waste', () => {
  const stats = calcTripItemTotals([
    { catalogCode: 'HH-001', name: 'Bơ sáp', userCode: 'B1', qty: 100, price: 40000, sold: 100, waste: 10 },
    { catalogCode: 'RAC', name: 'Rác huỷ', userCode: 'RAC', qty: 0, price: 250000, sold: 0, waste: 30, isWaste: true },
  ]);
  assert.equal(stats.totalWaste, 30);
  assert.equal(stats.totalWasteMoney, 250000);
  assert.equal(stats.status, 'Disable');
});

test('buildTripInventory hides RAC items and items with zero remaining stock', () => {
  const trips: Trip[] = [
    {
      id: 1,
      code: 'CX-1',
      date: '2026-12-07',
      dateLabel: '07/12/2026 · 08:00',
      supplier: 'HTX A',
      region: 'Lâm Đồng',
      plate: '49C-111.11',
      creator: 'An',
      items: [
        { catalogCode: 'HH-001', name: 'Bơ', userCode: '', qty: 100, price: 40000, sold: 40, waste: 0 },
        { catalogCode: 'HH-002', name: 'Hết hàng', userCode: '', qty: 50, price: 20000, sold: 50, waste: 0 },
        { catalogCode: 'RAC', name: 'Rác huỷ', userCode: '', qty: 0, price: 0, sold: 0, waste: 10, isWaste: true },
      ],
      expenses: [],
    },
  ];
  const inv = buildTripInventory(trips, { 'HTX A': 'NCC-01' });
  assert.equal(inv.length, 1);
  assert.equal(inv[0].remaining, 60);
  assert.equal(inv[0].supplierCode, 'NCC-01');
});

test('calcOrderTotals sums qty and line totals accurately', () => {
  const res = calcOrderTotals({
    items: [
      { itemCode: 'HH-001', itemName: 'Bơ', tripCode: 'CX-1', supplierCode: 'NCC-01', supplierName: 'A', qty: 10, price: 50000 },
      { itemCode: 'HH-002', itemName: 'Xoài', tripCode: 'CX-1', supplierCode: 'NCC-01', supplierName: 'A', qty: 20, price: 30000 },
    ],
  });
  assert.equal(res.totalQty, 30);
  assert.equal(res.totalMoney, 1100000);
});

test('calcPaymentSummary blocks deficit payments and detects surplus accurately', () => {
  const deficit = calcPaymentSummary({
    selectedDeposits: [{ amount: 20000000 }],
    selectedReceipts: [],
    selectedOrders: [{ totalSell: 50000000 }],
    customerPaidRows: [{ amount: 10000000, date: '2026-12-07', note: '' }],
  });
  assert.equal(deficit.canSave, false);
  assert.equal(deficit.netBalance, -20000000);
  assert.equal(deficit.hasSurplus, false);

  const surplus = calcPaymentSummary({
    selectedDeposits: [{ amount: 50000000 }],
    selectedReceipts: [{ amount: 15000000 }],
    selectedOrders: [{ totalSell: 50000000 }],
    customerPaidRows: [{ amount: 0, date: '2026-12-07', note: '' }],
  });
  assert.equal(surplus.canSave, true);
  assert.equal(surplus.hasSurplus, true);
  assert.equal(surplus.netBalance, 15000000);
});

test('calcDisburseSummary requires exact match between selected docs and disburse total', () => {
  const mismatch = calcDisburseSummary({
    selectedDocs: [{ amount: 30000000 }],
    disburseRows: [{ amount: 20000000, date: '2026-12-07', note: '' }],
  });
  assert.equal(mismatch.isValid, false);
  assert.equal(mismatch.remain, 10000000);

  const exact = calcDisburseSummary({
    selectedDocs: [{ amount: 30000000 }, { amount: 20000000 }],
    disburseRows: [
      { amount: 25000000, date: '2026-12-07', note: '' },
      { amount: 25000000, date: '2026-12-07', note: '' },
    ],
  });
  assert.equal(exact.isValid, true);
  assert.equal(exact.remain, 0);
});

test('getDisplayVoucherStatus maps used deposits and receipts to Đã sử dụng', () => {
  const dep: Voucher = {
    id: 1,
    type: 'deposit',
    code: 'PDC-1',
    status: 'Đã cọc',
    used: true,
    customer: 'A',
    date: '2026-12-07',
    dateLabel: '07/12/2026',
    amount: 1000000,
    diff: 0,
    note: '',
    creator: 'An',
  };
  assert.equal(getDisplayVoucherStatus(dep), 'Đã sử dụng');
});

test('generateNextCode avoids collisions with existing codes', () => {
  const code = generateNextCode('CX', '2026-12-07', ['CX-20261207-01', 'CX-20261207-02']);
  assert.equal(code, 'CX-20261207-03');
});

test('calcTripItemTotals multiplies expense qty by amount and defaults qty to 1', () => {
  const stats = calcTripItemTotals(
    [{ catalogCode: 'HH-001', name: 'Bơ sáp', userCode: '', qty: 10, price: 40000, sold: 0, waste: 0 }],
    [
      { id: 1, category: 'Bốc xếp', desc: 'Nhân công', qty: 3, amount: 300000, note: '' },
      { id: 2, category: 'Cầu đường', desc: 'Trạm BOT', amount: 150000, note: '' },
    ]
  );
  assert.equal(stats.totalExpense, 3 * 300000 + 150000);
  assert.equal(stats.totalMoney, 400000 + 1050000);
});

test('buildTripInventory excludes manually completed trips (statusOverride Disable)', () => {
  const completedTrip: Trip = {
    id: 99,
    code: 'CX-DONE',
    date: '2026-12-07',
    dateLabel: '07/12/2026',
    supplier: 'HTX A',
    region: 'Lâm Đồng',
    plate: '49C-999.99',
    creator: 'An',
    statusOverride: 'Disable',
    items: [{ catalogCode: 'HH-001', name: 'Bơ', userCode: '', qty: 100, price: 40000, sold: 20, waste: 0 }],
    expenses: [],
  };
  assert.equal(buildTripInventory([completedTrip]).length, 0);
});
