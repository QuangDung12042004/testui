import React, { useMemo, useState } from 'react';
import { Eye, Pencil, RotateCcw, Search } from 'lucide-react';
import { CUSTOMERS, SUPPLIERS } from '../../data/seed';
import type { SalesOrder, SalesOrderItem, Trip } from '../../types/erp';
import {
  buildTripInventory,
  calcOrderTotals,
  formatMoney,
  formatNumber,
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
import { OrderModal } from './OrderModal';

interface OrdersViewProps {
  orders: SalesOrder[];
  trips: Trip[];
  currentUser: string;
  onlyMyRecords: boolean;
  onAddOrder: (order: SalesOrder) => void;
  onUpdateOrder: (updated: SalesOrder, previousItems: SalesOrderItem[]) => void;
  onNotify: (msg: string) => void;
}

export const OrdersView: React.FC<OrdersViewProps> = ({
  orders,
  trips,
  currentUser,
  onlyMyRecords,
  onAddOrder,
  onUpdateOrder,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('all');
  const [customerFilter, setCustomerFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [tabletViewMode, setTabletViewMode] = useState<'cards' | 'table'>('cards');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'update' | 'view'>('create');
  const [selectedOrder, setSelectedOrder] = useState<SalesOrder | null>(null);

  const supplierCodeMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const s of SUPPLIERS) map[s.name] = s.code;
    return map;
  }, []);

  const inventory = useMemo(
    () => buildTripInventory(trips, supplierCodeMap),
    [trips, supplierCodeMap]
  );

  const filteredOrders = useMemo(() => {
    const q = removeDiacritics(search.trim());
    return orders.filter((o) => {
      if (onlyMyRecords && o.creator !== currentUser) return false;
      if (q) {
        const hay = removeDiacritics(`${o.code} ${o.customer} ${o.customerSub}`);
        if (!hay.includes(q)) return false;
      }
      if (dateFilter === 'today' && o.date !== '2026-12-07') return false;
      if (dateFilter === '3days' && o.date < '2026-12-05') return false;
      if (customerFilter !== 'all' && o.customer !== customerFilter) return false;
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      return true;
    });
  }, [orders, search, dateFilter, customerFilter, statusFilter, onlyMyRecords, currentUser]);

  const activeFilterCount =
    (dateFilter !== 'all' ? 1 : 0) +
    (customerFilter !== 'all' ? 1 : 0) +
    (statusFilter !== 'all' ? 1 : 0);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const pageItems = filteredOrders.slice((safePage - 1) * pageSize, safePage * pageSize);

  const customerFilterOptions = useMemo(
    () => [
      { value: 'all', label: 'Khách hàng: Tất cả' },
      ...CUSTOMERS.map((c) => ({ value: c.name, label: c.name })),
    ],
    []
  );

  const resetFilters = () => {
    setSearch('');
    setDateFilter('all');
    setCustomerFilter('all');
    setStatusFilter('all');
    setCurrentPage(1);
    onNotify('Đã đặt lại bộ lọc phiếu bán hàng');
  };

  const openModal = (mode: 'create' | 'update' | 'view', order: SalesOrder | null = null) => {
    setModalMode(mode);
    setSelectedOrder(order);
    setModalOpen(true);
  };

  const showTableOnTablet = tabletViewMode === 'table';

  return (
    <div className="flex flex-col gap-3 flex-1 min-h-0">
      {/* Header */}
      <div className="flex items-center justify-between gap-2.5 shrink-0">
        <div className="min-w-0">
          <h1 className="text-[18px] sm:text-[20px] font-bold tracking-tight text-slate-900 truncate">
            Quản lý Phiếu bán hàng
          </h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <TabletViewToggle mode={tabletViewMode} onChange={setTabletViewMode} />
        </div>
      </div>

      {/* Primary Action Bar + Mobile Scroll FAB */}
      <PrimaryActionBarWithMobileFab
        label="Tạo phiếu bán hàng"
        onClick={() => openModal('create')}
        hideFloating={modalOpen || filterSheetOpen}
      />

      {/* Mobile & Tablet Compact Search + Filter Drawer Trigger (< lg) */}
      <div className="lg:hidden flex items-center gap-2 shrink-0">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Tìm phiếu bán hàng"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Tìm mã phiếu, tên khách hàng..."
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
        <div className="relative flex-1 min-w-[210px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Tìm phiếu bán hàng"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Tìm theo mã phiếu, tên khách hàng..."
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
            ariaLabel="Lọc theo khách hàng"
            value={customerFilter}
            active={customerFilter !== 'all'}
            onChange={(val) => {
              setCustomerFilter(val);
              setCurrentPage(1);
            }}
            options={customerFilterOptions}
          />
        </div>

        <div className="w-full sm:w-[196px]">
          <SearchableSelect
            compact
            ariaLabel="Lọc theo trạng thái phiếu"
            value={statusFilter}
            active={statusFilter !== 'all'}
            onChange={(val) => {
              setStatusFilter(val);
              setCurrentPage(1);
            }}
            options={[
              { value: 'all', label: 'Trạng thái: Tất cả' },
              { value: 'Chưa thanh toán', label: 'Chưa thanh toán' },
              { value: 'Đã thanh toán', label: 'Đã thanh toán' },
            ]}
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
              Không tìm thấy phiếu bán hàng phù hợp.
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
            {pageItems.map((o) => {
              const s = calcOrderTotals(o);
              const isPaid = o.status === 'Đã thanh toán';
              return (
                <article
                  key={o.id}
                  onClick={() => openModal(isPaid ? 'view' : 'update', o)}
                  className="bg-white border border-slate-200 rounded-2xl p-3.5 flex flex-col gap-2.5 active:scale-[0.995] hover:border-slate-300 transition-all cursor-pointer"
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono text-[13px] font-bold text-[#0066CC] tabular-nums truncate">
                          {o.code}
                        </span>
                        <span className="text-slate-300 shrink-0">·</span>
                        <span className="text-[12px] text-slate-500 tabular-nums shrink-0">
                          {o.dateLabel}
                        </span>
                      </div>
                      <StatusLabel status={o.status} />
                    </div>
                    <h2 className="text-[14.5px] font-bold text-slate-900 leading-snug truncate">
                      {o.customer}
                    </h2>
                  </div>

                  <div className="bg-slate-50 rounded-xl px-3 py-1.5 border border-slate-100 flex items-center justify-between gap-2 text-[12px]">
                    <span className="text-slate-500">{o.items.length} mặt hàng</span>
                    <span className="font-semibold text-slate-800 tabular-nums">
                      SL: {formatNumber(s.totalQty)}
                    </span>
                  </div>

                  <div
                    className="mt-auto pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div>
                      <div className="text-[11px] text-slate-500">Tổng tiền</div>
                      <div className="text-[15.5px] font-bold text-slate-900 tabular-nums">
                        {formatMoney(s.totalMoney)}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openModal(isPaid ? 'view' : 'update', o)}
                      className={`h-10 px-3.5 rounded-xl text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                        isPaid
                          ? 'bg-[#EFF6FF] text-[#0066CC] hover:bg-[#DBEAFE]'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {isPaid ? (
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
            totalItems={filteredOrders.length}
            currentPage={safePage}
            pageSize={pageSize}
            unitLabel="phiếu bán hàng"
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
        } bg-white border border-slate-200 rounded-xl flex-1 min-h-[340px] flex-col overflow-hidden`}
      >
        <div className="flex-1 min-h-0 overflow-auto asa-scroll">
          <table className="w-full border-collapse md:min-w-0 lg:min-w-[840px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-left text-[12px] font-semibold text-slate-500 sticky top-0 z-10 whitespace-nowrap">
                <th className="py-2.5 pl-4 pr-3">Mã phiếu</th>
                <th className="py-2.5 px-3">Khách hàng</th>
                <th className="hidden lg:table-cell py-2.5 px-3">Ngày bán</th>
                <th className="py-2.5 px-3 text-right">Tổng số lượng</th>
                <th className="py-2.5 px-3 text-right">Tổng tiền</th>
                <th className="py-2.5 px-3 text-center">Trạng thái</th>
                <th className="py-2.5 pl-3 pr-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {pageItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-14 text-center">
                    <div className="text-sm font-medium text-slate-500">
                      Không tìm thấy phiếu bán hàng phù hợp.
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
                pageItems.map((o) => {
                  const s = calcOrderTotals(o);
                  const isPaid = o.status === 'Đã thanh toán';
                  return (
                    <tr
                      key={o.id}
                      onClick={() => openModal(isPaid ? 'view' : 'update', o)}
                      className="hover:bg-[#F4F8FF] transition-colors cursor-pointer"
                    >
                      <td className="py-2.5 pl-4 pr-3">
                        <div className="font-mono text-[13px] font-semibold text-[#0066CC] tabular-nums whitespace-nowrap">
                          {o.code}
                        </div>
                        <div className="text-[11.5px] text-slate-400 mt-0.5">
                          {o.creator}
                          <span className="lg:hidden tabular-nums"> · {o.dateLabel}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-slate-900">{o.customer}</div>
                        <div className="text-[11.5px] text-slate-500 mt-0.5">{o.customerSub}</div>
                      </td>
                      <td className="hidden lg:table-cell py-2.5 px-3 font-medium text-slate-700 tabular-nums whitespace-nowrap">
                        {o.dateLabel}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatNumber(s.totalQty)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatMoney(s.totalMoney)}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <StatusLabel status={o.status} />
                      </td>
                      <td
                        className="py-2.5 pl-3 pr-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => openModal(isPaid ? 'view' : 'update', o)}
                          aria-label={
                            isPaid
                              ? `Xem chi tiết phiếu bán ${o.code}`
                              : `Chỉnh sửa phiếu bán ${o.code}`
                          }
                          className={`w-8 h-8 rounded-lg inline-flex items-center justify-center transition-colors ${
                            isPaid
                              ? 'bg-[#EFF6FF] text-[#0066CC] hover:bg-[#DBEAFE]'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                          }`}
                        >
                          {isPaid ? (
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
          totalItems={filteredOrders.length}
          currentPage={safePage}
          pageSize={pageSize}
          unitLabel="phiếu bán hàng"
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
        title="Bộ lọc phiếu bán hàng"
        subtitle="Lọc theo ngày bán, khách hàng hoặc trạng thái"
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
              Áp dụng ({filteredOrders.length})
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
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Khách hàng</label>
          <SearchableSelect
            ariaLabel="Lọc theo khách hàng"
            value={customerFilter}
            active={customerFilter !== 'all'}
            onChange={(val) => {
              setCustomerFilter(val);
              setCurrentPage(1);
            }}
            options={customerFilterOptions}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Trạng thái thanh toán
          </label>
          <SearchableSelect
            ariaLabel="Lọc theo trạng thái phiếu"
            value={statusFilter}
            active={statusFilter !== 'all'}
            onChange={(val) => {
              setStatusFilter(val);
              setCurrentPage(1);
            }}
            options={[
              { value: 'all', label: 'Trạng thái: Tất cả' },
              { value: 'Chưa thanh toán', label: 'Chưa thanh toán' },
              { value: 'Đã thanh toán', label: 'Đã thanh toán' },
            ]}
          />
        </div>
      </BottomSheet>

      <OrderModal
        open={modalOpen}
        mode={modalMode}
        order={selectedOrder}
        inventory={inventory}
        existingCodes={orders.map((o) => o.code)}
        currentUser={currentUser}
        onClose={() => setModalOpen(false)}
        onSaveCreate={(newOrder) => {
          onAddOrder(newOrder);
          onNotify(`Đã tạo mới phiếu bán hàng ${newOrder.code}`);
        }}
        onSaveUpdate={(updated, prevItems) => {
          onUpdateOrder(updated, prevItems);
          onNotify(`Đã cập nhật phiếu bán hàng ${updated.code}`);
        }}
      />
    </div>
  );
};
