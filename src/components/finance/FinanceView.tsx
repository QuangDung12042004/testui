import React, { useMemo, useState } from 'react';
import { Eye, Pencil, RotateCcw, Search } from 'lucide-react';
import { CUSTOMERS, SUPPLIERS } from '../../data/seed';
import type {
  SalesOrder,
  Trip,
  Voucher,
  VoucherTypeKey,
  VoucherTypeMeta,
} from '../../types/erp';
import {
  formatMoney,
  getDisplayVoucherStatus,
  isReadOnlyVoucherStatus,
  removeDiacritics,
} from '../../utils/erpLogic';
import {
  BottomSheet,
  FilterSheetButton,
  PrimaryActionBarWithMobileFab,
  TabletViewToggle,
} from '../MobilePrimitives';
import { SearchableSelect } from '../SearchableSelect';
import { PaginationBar, StatusLabel } from '../TablePrimitives';
import { VoucherModal } from './VoucherModal';

interface FinanceViewProps {
  activeTab: VoucherTypeKey;
  onSelectTab: (tab: VoucherTypeKey) => void;
  vouchers: Voucher[];
  orders: SalesOrder[];
  trips: Trip[];
  disbursedTripCodes: string[];
  voucherTypes: Record<string, VoucherTypeMeta>;
  currentUser: string;
  onlyMyRecords: boolean;
  onSetVouchers: (next: Voucher[]) => void;
  onMarkOrdersPaid: (codes: string[]) => void;
  onAddDisbursedTripCodes: (codes: string[]) => void;
  onAddCustomVoucherType: (meta: VoucherTypeMeta) => void;
  onNotify: (msg: string) => void;
}

export const FinanceView: React.FC<FinanceViewProps> = ({
  activeTab,
  onSelectTab,
  vouchers,
  orders,
  trips,
  disbursedTripCodes,
  voucherTypes,
  currentUser,
  onlyMyRecords,
  onSetVouchers,
  onMarkOrdersPaid,
  onAddDisbursedTripCodes,
  onAddCustomVoucherType,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('all');
  const [partnerFilter, setPartnerFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [tabletViewMode, setTabletViewMode] = useState<'cards' | 'table'>('cards');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const [voucherModalOpen, setVoucherModalOpen] = useState(false);
  const [voucherModalMode, setVoucherModalMode] = useState<'create' | 'edit' | 'view'>('create');
  const [selectedVoucher, setSelectedVoucher] = useState<Voucher | null>(null);

  const activeMeta = voucherTypes[activeTab] || voucherTypes.payment;
  const showDiffColumn = activeTab === 'payment' || activeTab === 'disburse';
  void onAddCustomVoucherType;

  const filteredVouchers = useMemo(() => {
    const q = removeDiacritics(search.trim());
    return vouchers.filter((v) => {
      if (v.type !== activeTab) return false;
      if (onlyMyRecords && v.creator !== currentUser) return false;
      if (q) {
        const hay = removeDiacritics(`${v.code} ${v.customer} ${v.note || ''} ${v.reason || ''}`);
        if (!hay.includes(q)) return false;
      }
      if (dateFilter === 'today' && v.date !== '2026-12-07') return false;
      if (dateFilter === '3days' && v.date < '2026-12-05') return false;
      if (partnerFilter !== 'all' && v.customer !== partnerFilter) return false;
      if (statusFilter !== 'all') {
        const displayStatus = getDisplayVoucherStatus(v);
        if (displayStatus !== statusFilter) return false;
      }
      return true;
    });
  }, [
    vouchers,
    activeTab,
    search,
    dateFilter,
    partnerFilter,
    statusFilter,
    onlyMyRecords,
    currentUser,
  ]);

  const activeFilterCount =
    (dateFilter !== 'all' ? 1 : 0) +
    (partnerFilter !== 'all' ? 1 : 0) +
    (statusFilter !== 'all' ? 1 : 0);

  const totalPages = Math.max(1, Math.ceil(filteredVouchers.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const pageItems = filteredVouchers.slice((safePage - 1) * pageSize, safePage * pageSize);

  const partnerFilterOptions = useMemo(() => {
    const base = [{ value: 'all', label: 'Đối tác: Tất cả' }];
    const custs = CUSTOMERS.map((c) => ({ value: c.name, label: c.name }));
    if (activeTab === 'disburse') {
      const supps = SUPPLIERS.map((s) => ({ value: s.name, label: `[NCC] ${s.name}` }));
      return [...base, ...custs, ...supps];
    }
    return [...base, ...custs];
  }, [activeTab]);

  const statusFilterOptions = useMemo(() => {
    if (activeTab === 'payment') {
      return [
        { value: 'all', label: 'Trạng thái: Tất cả' },
        { value: 'Đã thanh toán', label: 'Đã thanh toán' },
        { value: 'Chưa thanh toán', label: 'Chưa thanh toán' },
      ];
    }
    if (activeTab === 'deposit') {
      return [
        { value: 'all', label: 'Trạng thái: Tất cả' },
        { value: 'Đã cọc', label: 'Đã cọc (Khả dụng)' },
        { value: 'Đã sử dụng', label: 'Đã sử dụng' },
        { value: 'Chưa cọc', label: 'Chưa cọc' },
      ];
    }
    if (activeTab === 'receipt') {
      return [
        { value: 'all', label: 'Trạng thái: Tất cả' },
        { value: 'Đã thu', label: 'Đã thu (Khả dụng)' },
        { value: 'Đã sử dụng', label: 'Đã sử dụng' },
      ];
    }
    return [
      { value: 'all', label: 'Trạng thái: Tất cả' },
      { value: 'Hoàn tất', label: 'Hoàn tất' },
      { value: 'Chưa chốt', label: 'Chưa chốt' },
    ];
  }, [activeTab]);

  const resetFilters = () => {
    setSearch('');
    setDateFilter('all');
    setPartnerFilter('all');
    setStatusFilter('all');
    setCurrentPage(1);
    onNotify('Đã đặt lại bộ lọc tài chính');
  };

  const openCreateModal = () => {
    setSelectedVoucher(null);
    setVoucherModalMode('create');
    setVoucherModalOpen(true);
  };

  const openVoucher = (v: Voucher) => {
    const readOnly = isReadOnlyVoucherStatus(v.status);
    setSelectedVoucher(v);
    setVoucherModalMode(readOnly ? 'view' : 'edit');
    setVoucherModalOpen(true);
  };

  const ctaLabel =
    activeTab === 'payment'
      ? 'Tạo phiếu thanh toán'
      : activeTab === 'deposit'
        ? 'Tạo phiếu đặt cọc'
        : activeTab === 'receipt'
          ? 'Tạo phiếu thu tiền'
          : activeTab === 'disburse'
            ? 'Tạo phiếu chi'
            : `Tạo ${activeMeta.label.toLowerCase()}`;

  const showTableOnTablet = tabletViewMode === 'table';

  return (
    <div className="flex flex-col gap-3 flex-1 min-h-0">
      {/* Header */}
      <div className="flex items-center justify-between gap-2.5 shrink-0">
        <div className="min-w-0">
          <h1 className="text-[18px] sm:text-[20px] font-bold tracking-tight text-slate-900 truncate">
            {activeMeta.title}
          </h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <TabletViewToggle mode={tabletViewMode} onChange={setTabletViewMode} />
        </div>
      </div>

      {/* Primary Action Bar + Mobile Scroll FAB */}
      <PrimaryActionBarWithMobileFab
        label={ctaLabel}
        onClick={openCreateModal}
        hideFloating={voucherModalOpen || filterSheetOpen}
      />

      {/* Mobile & Tablet Compact Search + Filter Drawer Trigger (< lg) */}
      <div className="lg:hidden flex items-center gap-2 shrink-0">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Tìm chứng từ tài chính"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Tìm mã phiếu, đối tác, ghi chú..."
            className="w-full h-11 pl-10 pr-3 rounded-xl border border-slate-300 bg-white text-[14px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0066CC] focus:ring-2 focus:ring-[#0066CC]/15"
          />
        </div>
        <FilterSheetButton
          activeCount={activeFilterCount}
          onClick={() => setFilterSheetOpen(true)}
        />
      </div>

      {/* Desktop Filter Toolbar (>= lg) */}
      <section className="hidden lg:flex bg-white border border-slate-200 rounded-xl p-2.5 flex-wrap items-center gap-2 shrink-0">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Tìm chứng từ tài chính"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Tìm theo mã phiếu, đối tác, ghi chú..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-300 bg-white text-[13px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0066CC] focus:ring-2 focus:ring-[#0066CC]/15"
          />
        </div>

        <div className="w-full sm:w-[224px]">
          <SearchableSelect
            compact
            ariaLabel="Lọc theo thời gian"
            value={dateFilter}
            active={dateFilter !== 'all'}
            onChange={(val) => {
              setDateFilter(val);
              setCurrentPage(1);
            }}
            options={[
              { value: 'all', label: '01/12/2026 – 07/12/2026' },
              { value: 'today', label: 'Hôm nay (07/12/2026)' },
              { value: '3days', label: '3 ngày gần nhất' },
            ]}
          />
        </div>

        <div className="w-full sm:w-56">
          <SearchableSelect
            compact
            ariaLabel="Lọc theo đối tác"
            value={partnerFilter}
            active={partnerFilter !== 'all'}
            onChange={(val) => {
              setPartnerFilter(val);
              setCurrentPage(1);
            }}
            options={partnerFilterOptions}
          />
        </div>

        <div className="w-full sm:w-[196px]">
          <SearchableSelect
            compact
            ariaLabel="Lọc theo trạng thái chứng từ"
            value={statusFilter}
            active={statusFilter !== 'all'}
            onChange={(val) => {
              setStatusFilter(val);
              setCurrentPage(1);
            }}
            options={statusFilterOptions}
          />
        </div>

        <button
          type="button"
          onClick={resetFilters}
          className="h-9 px-3 rounded-lg text-[13px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Đặt lại</span>
        </button>
      </section>

      {/* Mobile & Tablet Touch Card Grid */}
      <section className={`${showTableOnTablet ? 'md:hidden' : 'lg:hidden'} flex flex-col gap-3`}>
        {pageItems.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl py-12 px-4 text-center">
            <div className="text-sm font-medium text-slate-500">
              Không có {activeMeta.label.toLowerCase()} nào phù hợp với bộ lọc.
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-3 h-10 px-4 rounded-xl bg-[#EFF6FF] text-[#0066CC] text-xs font-semibold"
            >
              Đặt lại bộ lọc
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pageItems.map((v) => {
              const displayStatus = getDisplayVoucherStatus(v);
              const readOnly = isReadOnlyVoucherStatus(v.status);
              return (
                <article
                  key={v.id}
                  onClick={() => openVoucher(v)}
                  className="bg-white border border-slate-200 rounded-2xl p-3.5 flex flex-col gap-2.5 active:scale-[0.995] hover:border-slate-300 transition-all cursor-pointer"
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono text-[13px] font-bold text-[#0066CC] tabular-nums truncate">
                          {v.code}
                        </span>
                        <span className="text-slate-300 shrink-0">·</span>
                        <span className="text-[12px] text-slate-500 tabular-nums shrink-0">
                          {v.dateLabel}
                        </span>
                      </div>
                      <StatusLabel status={displayStatus} />
                    </div>
                    <h2 className="text-[14.5px] font-bold text-slate-900 leading-snug truncate">
                      {v.customer}
                    </h2>
                  </div>

                  <div
                    className="mt-auto pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] text-slate-500">Số tiền</div>
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span className="text-[15.5px] font-bold text-slate-900 tabular-nums">
                          {formatMoney(v.amount)}
                        </span>
                        {showDiffColumn && v.diff !== 0 && (
                          <span
                            className={`text-[12px] font-semibold tabular-nums ${
                              v.diff > 0 ? 'text-emerald-700' : 'text-red-600'
                            }`}
                          >
                            ({v.diff > 0 ? `+${formatMoney(v.diff)}` : formatMoney(v.diff)})
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openVoucher(v)}
                      className={`h-10 px-3.5 rounded-xl text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                        readOnly
                          ? 'bg-[#EFF6FF] text-[#0066CC] hover:bg-[#DBEAFE]'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {readOnly ? (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span>Chi tiết</span>
                        </>
                      ) : (
                        <>
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Chỉnh sửa</span>
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <PaginationBar
            totalItems={filteredVouchers.length}
            currentPage={safePage}
            pageSize={pageSize}
            unitLabel="chứng từ"
            onPageChange={setCurrentPage}
            onPageSizeChange={(sz) => {
              setPageSize(sz);
              setCurrentPage(1);
            }}
          />
        </div>
      </section>

      {/* Desktop Data Table */}
      <section
        className={`${
          showTableOnTablet ? 'hidden md:flex' : 'hidden lg:flex'
        } bg-white border border-slate-200 rounded-xl flex-1 min-h-[320px] flex-col overflow-hidden`}
      >
        <div className="flex-1 min-h-0 overflow-auto asa-scroll">
          <table className="w-full border-collapse md:min-w-0 lg:min-w-[820px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-left text-[12px] font-semibold text-slate-500 sticky top-0 z-10 whitespace-nowrap">
                <th className="py-2.5 pl-4 pr-3">{activeMeta.codeLabel || 'Mã phiếu'}</th>
                <th className="py-2.5 px-3">
                  {activeTab === 'disburse' ? 'Đối tác nhận chi' : 'Khách hàng'}
                </th>
                <th className="hidden lg:table-cell py-2.5 px-3">Ngày chứng từ</th>
                <th className="py-2.5 px-3 text-right">Số tiền</th>
                {showDiffColumn && <th className="py-2.5 px-3 text-right">Chênh lệch</th>}
                <th className="hidden lg:table-cell py-2.5 px-3">Ghi chú</th>
                <th className="py-2.5 px-3 text-center">Trạng thái</th>
                <th className="py-2.5 pl-3 pr-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {pageItems.length === 0 ? (
                <tr>
                  <td colSpan={showDiffColumn ? 8 : 7} className="py-14 text-center">
                    <div className="text-sm font-medium text-slate-500">
                      Không có {activeMeta.label.toLowerCase()} nào phù hợp với bộ lọc.
                    </div>
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="mt-2.5 text-xs font-semibold text-[#0066CC] hover:underline"
                    >
                      Đặt lại bộ lọc
                    </button>
                  </td>
                </tr>
              ) : (
                pageItems.map((v) => {
                  const displayStatus = getDisplayVoucherStatus(v);
                  const readOnly = isReadOnlyVoucherStatus(v.status);
                  return (
                    <tr
                      key={v.id}
                      onClick={() => openVoucher(v)}
                      className="hover:bg-[#F4F8FF] transition-colors cursor-pointer"
                    >
                      <td className="py-2.5 pl-4 pr-3">
                        <div className="font-mono text-[13px] font-semibold text-[#0066CC] tabular-nums whitespace-nowrap">
                          {v.code}
                        </div>
                        <div className="text-[11.5px] text-slate-400 mt-0.5">
                          {v.creator}
                          <span className="lg:hidden tabular-nums"> · {v.dateLabel}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-900">{v.customer}</td>
                      <td className="hidden lg:table-cell py-2.5 px-3 font-medium text-slate-700 tabular-nums whitespace-nowrap">
                        {v.dateLabel}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatMoney(v.amount)}
                      </td>
                      {showDiffColumn && (
                        <td
                          className={`py-2.5 px-3 text-right font-semibold tabular-nums whitespace-nowrap ${
                            v.diff > 0
                              ? 'text-emerald-700'
                              : v.diff < 0
                                ? 'text-red-600'
                                : 'text-slate-400'
                          }`}
                        >
                          {v.diff > 0 ? `+${formatMoney(v.diff)}` : formatMoney(v.diff)}
                        </td>
                      )}
                      <td className="hidden lg:table-cell py-2.5 px-3 text-slate-500 max-w-[240px] truncate">
                        {v.note || v.reason || '—'}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <StatusLabel status={displayStatus} />
                      </td>
                      <td
                        className="py-2.5 pl-3 pr-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => openVoucher(v)}
                          aria-label={
                            readOnly
                              ? `Xem chi tiết chứng từ ${v.code}`
                              : `Chỉnh sửa chứng từ ${v.code}`
                          }
                          className={`w-8 h-8 rounded-lg inline-flex items-center justify-center transition-colors ${
                            readOnly
                              ? 'bg-[#EFF6FF] text-[#0066CC] hover:bg-[#DBEAFE]'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                          }`}
                        >
                          {readOnly ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <Pencil className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <PaginationBar
          totalItems={filteredVouchers.length}
          currentPage={safePage}
          pageSize={pageSize}
          unitLabel="chứng từ"
          onPageChange={setCurrentPage}
          onPageSizeChange={(sz) => {
            setPageSize(sz);
            setCurrentPage(1);
          }}
        />
      </section>

      {/* Mobile & Tablet Filter Bottom Sheet */}
      <BottomSheet
        open={filterSheetOpen}
        title="Bộ lọc chứng từ"
        subtitle={`Lọc danh sách ${activeMeta.label.toLowerCase()}`}
        onClose={() => setFilterSheetOpen(false)}
        footer={
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                resetFilters();
                setFilterSheetOpen(false);
              }}
              className="h-11 rounded-xl border border-slate-300 bg-white text-[13.5px] font-semibold text-slate-700"
            >
              Đặt lại
            </button>
            <button
              type="button"
              onClick={() => setFilterSheetOpen(false)}
              className="h-11 rounded-xl bg-[#0066CC] text-white text-[13.5px] font-semibold"
            >
              Áp dụng ({filteredVouchers.length})
            </button>
          </div>
        }
      >
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Khoảng thời gian
          </label>
          <SearchableSelect
            ariaLabel="Lọc theo thời gian"
            value={dateFilter}
            active={dateFilter !== 'all'}
            onChange={(val) => {
              setDateFilter(val);
              setCurrentPage(1);
            }}
            options={[
              { value: 'all', label: '01/12/2026 – 07/12/2026' },
              { value: 'today', label: 'Hôm nay (07/12/2026)' },
              { value: '3days', label: '3 ngày gần nhất' },
            ]}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            {activeTab === 'disburse' ? 'Đối tác nhận chi' : 'Khách hàng'}
          </label>
          <SearchableSelect
            ariaLabel="Lọc theo đối tác"
            value={partnerFilter}
            active={partnerFilter !== 'all'}
            onChange={(val) => {
              setPartnerFilter(val);
              setCurrentPage(1);
            }}
            options={partnerFilterOptions}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Trạng thái</label>
          <SearchableSelect
            ariaLabel="Lọc theo trạng thái chứng từ"
            value={statusFilter}
            active={statusFilter !== 'all'}
            onChange={(val) => {
              setStatusFilter(val);
              setCurrentPage(1);
            }}
            options={statusFilterOptions}
          />
        </div>
      </BottomSheet>

      <VoucherModal
        open={voucherModalOpen}
        mode={voucherModalMode}
        initialType={activeTab}
        voucher={selectedVoucher}
        vouchers={vouchers}
        orders={orders}
        trips={trips}
        disbursedTripCodes={disbursedTripCodes}
        voucherTypes={voucherTypes}
        currentUser={currentUser}
        onClose={() => setVoucherModalOpen(false)}
        onCommitChanges={({
          nextVouchers,
          paidOrderCodes,
          newlyDisbursedTripCodes,
          toastMessage,
          focusTab,
        }) => {
          onSetVouchers(nextVouchers);
          if (paidOrderCodes.length > 0) {
            onMarkOrdersPaid(paidOrderCodes);
          }
          if (newlyDisbursedTripCodes.length > 0) {
            onAddDisbursedTripCodes(newlyDisbursedTripCodes);
          }
          if (focusTab && focusTab !== activeTab) {
            onSelectTab(focusTab);
          }
          onNotify(toastMessage);
        }}
      />
    </div>
  );
};
