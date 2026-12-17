import React, { useMemo, useState } from 'react';
import { Eye, Pencil, RotateCcw, Search, Truck } from 'lucide-react';
import type { Trip, WasteMode } from '../../types/erp';
import {
  calcTripStats,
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
import { TripModal } from './TripModal';

interface TripsViewProps {
  trips: Trip[];
  currentUser: string;
  onlyMyRecords: boolean;
  wasteMode: WasteMode;
  onAddTrip: (trip: Trip) => void;
  onUpdateTrip: (trip: Trip) => void;
  onNotify: (msg: string) => void;
}

export const TripsView: React.FC<TripsViewProps> = ({
  trips,
  currentUser,
  onlyMyRecords,
  wasteMode,
  onAddTrip,
  onUpdateTrip,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [tabletViewMode, setTabletViewMode] = useState<'cards' | 'table'>('cards');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);

  const filteredTrips = useMemo(() => {
    const q = removeDiacritics(search.trim());
    return trips.filter((t) => {
      if (onlyMyRecords && t.creator !== currentUser) return false;
      const stats = calcTripStats(t);
      if (q) {
        const hay = removeDiacritics(`${t.code} ${t.userCode || ''} ${t.supplier} ${t.plate} ${t.region}`);
        if (!hay.includes(q)) return false;
      }
      if (dateFilter === 'today' && t.date !== '2026-12-07') return false;
      if (dateFilter === '3days' && t.date < '2026-12-05') return false;
      if (statusFilter !== 'all' && stats.status !== statusFilter) return false;
      return true;
    });
  }, [trips, search, dateFilter, statusFilter, onlyMyRecords, currentUser]);

  const activeFilterCount = (dateFilter !== 'all' ? 1 : 0) + (statusFilter !== 'all' ? 1 : 0);

  const totalPages = Math.max(1, Math.ceil(filteredTrips.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const pageItems = filteredTrips.slice((safePage - 1) * pageSize, safePage * pageSize);

  const resetFilters = () => {
    setSearch('');
    setDateFilter('all');
    setStatusFilter('all');
    setCurrentPage(1);
    onNotify('Đã đặt lại bộ lọc chuyến xe');
  };

  const openCreate = () => {
    setModalMode('create');
    setSelectedTrip(null);
    setModalOpen(true);
  };

  const openEdit = (trip: Trip) => {
    setModalMode('edit');
    setSelectedTrip(trip);
    setModalOpen(true);
  };

  const showTableOnTablet = tabletViewMode === 'table';

  return (
    <div className="flex flex-col gap-3 flex-1 min-h-0">
      {/* Page Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap shrink-0">
        <div className="min-w-0">
          <h1 className="text-[19px] md:text-[20px] font-bold tracking-tight text-slate-900">
            Quản lý Chuyến xe
          </h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <TabletViewToggle mode={tabletViewMode} onChange={setTabletViewMode} />
        </div>
      </div>

      {/* Primary Action Bar + Mobile Scroll FAB */}
      <PrimaryActionBarWithMobileFab
        label="Tạo chuyến xe"
        onClick={openCreate}
        hideFloating={modalOpen || filterSheetOpen}
      />

      {/* Mobile & Tablet Compact Search + Filter Drawer Trigger (< lg) */}
      <div className="lg:hidden flex items-center gap-2 shrink-0">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Tìm chuyến xe"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Tìm mã chuyến, NCC, biển số..."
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
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Tìm chuyến xe"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Tìm theo mã chuyến, nhà cung cấp, biển số xe..."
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

        <div className="w-full sm:w-[196px]">
          <SearchableSelect
            compact
            ariaLabel="Lọc theo trạng thái"
            value={statusFilter}
            active={statusFilter !== 'all'}
            onChange={(val) => {
              setStatusFilter(val);
              setCurrentPage(1);
            }}
            options={[
              { value: 'all', label: 'Trạng thái: Tất cả' },
              { value: 'Active', label: 'Active' },
              { value: 'Disable', label: 'Disable' },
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
              Không tìm thấy chuyến xe phù hợp với bộ lọc.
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
            {pageItems.map((t) => {
              const s = calcTripStats(t);
              const isReadOnly = s.status === 'Disable';
              return (
                <article
                  key={t.id}
                  onClick={() => openEdit(t)}
                  className="bg-white border border-slate-200 rounded-2xl p-3.5 flex flex-col gap-2.5 active:scale-[0.995] hover:border-slate-300 transition-all cursor-pointer"
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono text-[13px] font-bold text-[#0066CC] tabular-nums truncate">
                          {t.code}
                        </span>
                        <span className="text-slate-300 shrink-0">·</span>
                        <span className="font-mono text-[12px] font-semibold text-slate-700 inline-flex items-center gap-1 tabular-nums shrink-0">
                          <Truck className="w-3.5 h-3.5 text-slate-400" />
                          {t.plate || '—'}
                        </span>
                      </div>
                      <StatusLabel status={s.status} />
                    </div>
                    <h2 className="text-[14.5px] font-bold text-slate-900 leading-snug truncate">
                      {t.supplier}
                    </h2>
                    <p className="text-[12px] text-slate-500 tabular-nums">{t.dateLabel}</p>
                  </div>

                  {/* Stock & Waste Line */}
                  <div className="bg-slate-50 rounded-xl px-3 py-2.5 border border-slate-100">
                    <div className="flex items-center justify-between gap-2 text-[12px] mb-1.5">
                      <span className="text-slate-600 tabular-nums">
                        Tổng SL: <strong className="text-slate-900">{formatNumber(s.totalWeight)}</strong>{' '}
                        <span className="text-slate-500">(Đã bán {s.soldPct}%)</span>
                      </span>
                      <span className="text-slate-600 tabular-nums">
                        Rác: <strong className="text-slate-800">{formatNumber(s.totalWaste)}</strong>
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          s.soldPct >= 100 ? 'bg-emerald-600' : 'bg-[#0066CC]'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(0, s.soldPct))}%` }}
                      />
                    </div>
                  </div>

                  {/* Footer */}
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
                      onClick={() => openEdit(t)}
                      className={`h-10 px-3.5 rounded-xl text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                        isReadOnly
                          ? 'bg-[#EFF6FF] text-[#0066CC] hover:bg-[#DBEAFE]'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {isReadOnly ? (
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
            totalItems={filteredTrips.length}
            currentPage={safePage}
            pageSize={pageSize}
            unitLabel="chuyến xe"
            onPageChange={setCurrentPage}
            onPageSizeChange={(sz) => {
              setPageSize(sz);
              setCurrentPage(1);
            }}
          />
        </div>
      </section>

      {/* Desktop Data Table (>= lg, or md when tablet toggled to table) */}
      <section
        className={`${
          showTableOnTablet ? 'hidden md:flex' : 'hidden lg:flex'
        } bg-white border border-slate-200 rounded-xl flex-1 min-h-[340px] flex-col overflow-hidden`}
      >
        <div className="flex-1 min-h-0 overflow-auto asa-scroll">
          <table className="w-full border-collapse md:min-w-0 lg:min-w-[900px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-left text-[12px] font-semibold text-slate-500 sticky top-0 z-10 whitespace-nowrap">
                <th className="py-2.5 pl-4 pr-3">Mã chuyến xe</th>
                <th className="py-2.5 px-3">Nhà cung cấp</th>
                <th className="hidden lg:table-cell py-2.5 px-3">Biển số xe</th>
                <th className="py-2.5 px-3 text-right">Tổng số lượng</th>
                <th className="hidden lg:table-cell py-2.5 px-3 text-right">Rác huỷ</th>
                <th className="py-2.5 px-3 text-right">Tổng tiền</th>
                <th className="py-2.5 px-3 text-center">Trạng thái</th>
                <th className="py-2.5 pl-3 pr-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {pageItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-14 text-center">
                    <div className="text-sm font-medium text-slate-500">
                      Không tìm thấy chuyến xe phù hợp với bộ lọc.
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
                pageItems.map((t) => {
                  const s = calcTripStats(t);
                  const goodsCount = (t.items || []).filter(
                    (i) => !i.isWaste && i.catalogCode !== 'RAC'
                  ).length;
                  const isReadOnly = s.status === 'Disable';

                  return (
                    <tr
                      key={t.id}
                      onClick={() => openEdit(t)}
                      className="hover:bg-[#F4F8FF] transition-colors cursor-pointer"
                    >
                      <td className="py-2.5 pl-3.5 lg:pl-4 pr-2.5 lg:pr-3">
                        <div className="font-mono text-[13px] font-semibold text-[#0066CC] tabular-nums whitespace-nowrap">
                          {t.code}
                        </div>
                        <div className="text-[11.5px] text-slate-400 mt-0.5 tabular-nums whitespace-nowrap">
                          {t.dateLabel}
                        </div>
                        <div className="lg:hidden font-mono text-[11px] text-slate-500 mt-0.5 tabular-nums">
                          {t.plate || '—'}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-slate-900">{t.supplier}</div>
                        <div className="text-[11.5px] text-slate-500 mt-0.5">
                          {t.region} · {goodsCount} mặt hàng · {t.creator}
                        </div>
                      </td>
                      <td className="hidden lg:table-cell py-2.5 px-3 font-mono text-[12.5px] font-medium text-slate-700 tabular-nums whitespace-nowrap">
                        {t.plate || '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums whitespace-nowrap">
                        <div className="font-semibold text-slate-900">
                          {formatNumber(s.totalWeight)}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Đã bán {s.soldPct}%
                        </div>
                      </td>
                      <td className="hidden lg:table-cell py-2.5 px-3 text-right tabular-nums whitespace-nowrap">
                        <span
                          className={
                            s.totalWaste > 0 ? 'font-medium text-slate-700' : 'text-slate-400'
                          }
                        >
                          {formatNumber(s.totalWaste)}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatMoney(s.totalMoney)}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <StatusLabel status={s.status} />
                      </td>
                      <td
                        className="py-2.5 pl-3 pr-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => openEdit(t)}
                          aria-label={
                            isReadOnly
                              ? `Xem chi tiết chuyến xe ${t.code}`
                              : `Chỉnh sửa chuyến xe ${t.code}`
                          }
                          className={`w-8 h-8 rounded-lg inline-flex items-center justify-center transition-colors ${
                            isReadOnly
                              ? 'bg-[#EFF6FF] text-[#0066CC] hover:bg-[#DBEAFE]'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                          }`}
                        >
                          {isReadOnly ? (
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
          totalItems={filteredTrips.length}
          currentPage={safePage}
          pageSize={pageSize}
          unitLabel="chuyến xe"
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
        title="Bộ lọc chuyến xe"
        subtitle="Lọc theo khoảng thời gian và trạng thái"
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
              Áp dụng ({filteredTrips.length})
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
            Trạng thái chuyến xe
          </label>
          <SearchableSelect
            ariaLabel="Lọc theo trạng thái"
            value={statusFilter}
            active={statusFilter !== 'all'}
            onChange={(val) => {
              setStatusFilter(val);
              setCurrentPage(1);
            }}
            options={[
              { value: 'all', label: 'Trạng thái: Tất cả' },
              { value: 'Active', label: 'Active' },
              { value: 'Disable', label: 'Disable' },
            ]}
          />
        </div>
      </BottomSheet>

      <TripModal
        open={modalOpen}
        mode={modalMode}
        trip={selectedTrip}
        existingCodes={trips.map((t) => t.code)}
        currentUser={currentUser}
        wasteMode={wasteMode}
        onClose={() => setModalOpen(false)}
        onSaveCreate={(newTrip) => {
          onAddTrip(newTrip);
          onNotify(`Đã tạo mới chuyến xe ${newTrip.code}`);
        }}
        onSaveEdit={(updated) => {
          onUpdateTrip(updated);
          onNotify(`Đã cập nhật chuyến xe ${updated.code}`);
        }}
        onCompleteTrip={(completed) => {
          onUpdateTrip(completed);
          onNotify(`Đã hoàn thành chuyến xe ${completed.code}`);
        }}
      />
    </div>
  );
};
