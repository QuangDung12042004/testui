import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  CreditCard,
  FileText,
  Menu,
  RotateCcw,
  Settings,
  Truck,
  X,
} from 'lucide-react';
import { ASA_USERS } from '../data/seed';
import type { NavModule, VoucherTypeKey, VoucherTypeMeta, WasteMode } from '../types/erp';

interface AppShellProps {
  activeModule: NavModule;
  activeFinanceTab: VoucherTypeKey;
  voucherTypes: Record<string, VoucherTypeMeta>;
  currentUser: string;
  onlyMyRecords: boolean;
  wasteMode: WasteMode;
  toastMessage: string | null;
  onSelectModule: (mod: NavModule) => void;
  onSelectFinanceTab: (tab: VoucherTypeKey) => void;
  onChangeUser: (name: string) => void;
  onToggleOnlyMyRecords: (val: boolean) => void;
  onChangeWasteMode: (mode: WasteMode) => void;
  onResetDemoData: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  activeModule,
  activeFinanceTab,
  voucherTypes,
  currentUser,
  onlyMyRecords,
  wasteMode,
  toastMessage,
  onSelectModule,
  onSelectFinanceTab,
  onChangeUser,
  onToggleOnlyMyRecords,
  onChangeWasteMode,
  onResetDemoData,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const settingsMenuRef = useRef<HTMLDivElement>(null);

  const userObj = ASA_USERS.find((u) => u.name === currentUser) || ASA_USERS[0];

  useEffect(() => {
    if (!userMenuOpen && !settingsMenuOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (userMenuOpen && !userMenuRef.current?.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
      if (settingsMenuOpen && !settingsMenuRef.current?.contains(e.target as Node)) {
        setSettingsMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setUserMenuOpen(false);
        setSettingsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [userMenuOpen, settingsMenuOpen]);

  const breadcrumb = (() => {
    if (activeModule === 'trips') {
      return { root: 'Chuyến xe', current: 'Danh sách chuyến xe', mobileTitle: 'Chuyến xe' };
    }
    if (activeModule === 'orders') {
      return {
        root: 'Phiếu bán hàng',
        current: 'Danh sách phiếu bán hàng',
        mobileTitle: 'Phiếu bán hàng',
      };
    }
    const meta = voucherTypes[activeFinanceTab];
    const label = meta ? meta.label : 'Thanh toán';
    return { root: 'Tài chính & Cọc', current: label, mobileTitle: label };
  })();

  const financeSubLinks: VoucherTypeKey[] = ['payment', 'deposit', 'receipt', 'disburse'];

  const renderBrandMark = () => (
    <span className="w-9 h-9 rounded-full border border-slate-200 bg-white flex items-center justify-center shrink-0 group-hover:border-[#0066CC] transition-colors">
      <svg width="20" height="20" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path
          d="M5 21.5L10.8 9.5L16.2 21.5"
          stroke="#0066CC"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M16.2 21.5L21.6 9.5L27 21.5"
          stroke="#0F172A"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M8.5 17.5C11.5 15.8 14.5 19.2 17.5 17.5C20.2 16 22 17.2 24 17.5"
          stroke="#0066CC"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );

  const renderSidebarNav = () => (
    <div className="flex flex-col h-full">
      <div className="px-5 pt-5 pb-5 flex items-center justify-between border-b border-slate-100">
        <button
          type="button"
          onClick={() => {
            onSelectModule('trips');
            setMobileMenuOpen(false);
          }}
          className="flex items-center gap-2.5 text-left group"
        >
          {renderBrandMark()}
          <span className="text-[15px] font-bold tracking-tight text-slate-900 whitespace-nowrap">
            ASA Quang Dũng
          </span>
        </button>

        <button
          type="button"
          aria-label="Đóng menu"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden w-10 h-10 -mr-2 rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-slate-100"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 overflow-y-auto asa-scroll" aria-label="Danh mục chính">
        <div className="px-3 pb-2 text-[11px] font-semibold text-slate-400 tracking-wide">
          Danh mục vận hành
        </div>

        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => {
              onSelectModule('trips');
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-3 min-h-[44px] lg:min-h-0 py-2.5 rounded-xl lg:rounded-lg text-[14px] lg:text-[13.5px] font-medium transition-colors whitespace-nowrap ${
              activeModule === 'trips'
                ? 'bg-[#0066CC] text-white font-semibold'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Truck className="w-4 h-4 shrink-0" />
            <span>Chuyến xe</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectModule('orders');
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-3 min-h-[44px] lg:min-h-0 py-2.5 rounded-xl lg:rounded-lg text-[14px] lg:text-[13.5px] font-medium transition-colors whitespace-nowrap ${
              activeModule === 'orders'
                ? 'bg-[#0066CC] text-white font-semibold'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span>Phiếu bán hàng</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectModule('finance');
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-3 min-h-[44px] lg:min-h-0 py-2.5 rounded-xl lg:rounded-lg text-[14px] lg:text-[13.5px] font-medium transition-colors whitespace-nowrap ${
              activeModule === 'finance'
                ? 'bg-[#0066CC] text-white font-semibold'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <CreditCard className="w-4 h-4 shrink-0" />
            <span>Tài chính & Cọc</span>
          </button>

          {/* Hairline sub-tree for Finance */}
          <div className="pl-5 pt-1 pb-2 flex gap-3">
            <div className="w-px bg-slate-200 shrink-0" />
            <div className="flex flex-col gap-1 flex-1">
              {financeSubLinks.map((k) => {
                const isActive = activeModule === 'finance' && activeFinanceTab === k;
                const label = voucherTypes[k]?.label || k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      onSelectModule('finance');
                      onSelectFinanceTab(k);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full text-left px-2.5 min-h-[40px] lg:min-h-0 py-1.5 rounded-lg lg:rounded-md text-[13.5px] lg:text-[13px] transition-colors whitespace-nowrap ${
                      isActive
                        ? 'text-[#0066CC] font-semibold bg-[#EFF6FF]'
                        : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </nav>

      <div className="p-3 border-t border-slate-100">
        <button
          type="button"
          onClick={() => {
            onResetDemoData();
            setMobileMenuOpen(false);
          }}
          className="w-full flex items-center gap-2 px-3 min-h-[44px] lg:min-h-0 py-2 rounded-xl lg:rounded-lg text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
          <span>Khôi phục dữ liệu mẫu</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex bg-[#F6F8FB] text-slate-900">
      {/* Desktop Full Sidebar (>= 1024px) */}
      <aside className="hidden lg:flex w-[228px] shrink-0 bg-white border-r border-slate-200 flex-col h-screen">
        {renderSidebarNav()}
      </aside>

      {/* Tablet Compact Touch Navigation Rail (768px - 1023px) */}
      <aside
        aria-label="Thanh điều hướng máy tính bảng"
        className="hidden md:flex lg:hidden w-[84px] shrink-0 bg-white border-r border-slate-200 flex-col items-center py-3 justify-between sticky top-0 h-screen z-30"
      >
        <div className="flex flex-col items-center gap-3 w-full px-1.5">
          <button
            type="button"
            aria-label="Mở menu đầy đủ"
            onClick={() => setMobileMenuOpen(true)}
            className="w-11 h-11 rounded-xl flex items-center justify-center group"
          >
            {renderBrandMark()}
          </button>

          <div className="w-8 h-px bg-slate-200" />

          <nav className="flex flex-col items-center gap-1.5 w-full" aria-label="Điều hướng tablet">
            <button
              type="button"
              onClick={() => onSelectModule('trips')}
              className={`w-full py-2.5 px-1 rounded-xl flex flex-col items-center justify-center gap-1 text-[10.5px] font-semibold transition-colors ${
                activeModule === 'trips'
                  ? 'bg-[#EFF6FF] text-[#0066CC]'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Truck className="w-5 h-5" />
              <span className="leading-none whitespace-nowrap">Chuyến xe</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectModule('orders')}
              className={`w-full py-2.5 px-1 rounded-xl flex flex-col items-center justify-center gap-1 text-[10.5px] font-semibold transition-colors ${
                activeModule === 'orders'
                  ? 'bg-[#EFF6FF] text-[#0066CC]'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <FileText className="w-5 h-5" />
              <span className="leading-none whitespace-nowrap">Bán hàng</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectModule('finance')}
              className={`w-full py-2.5 px-1 rounded-xl flex flex-col items-center justify-center gap-1 text-[10.5px] font-semibold transition-colors ${
                activeModule === 'finance'
                  ? 'bg-[#EFF6FF] text-[#0066CC]'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <CreditCard className="w-5 h-5" />
              <span className="leading-none whitespace-nowrap">Tài chính</span>
            </button>
          </nav>
        </div>

        <button
          type="button"
          aria-label="Khôi phục dữ liệu mẫu"
          title="Khôi phục dữ liệu mẫu"
          onClick={onResetDemoData}
          className="w-11 h-11 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-100 inline-flex items-center justify-center transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </aside>

      {/* Mobile & Tablet Slide-out Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Mobile & Tablet Slide-out Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[276px] bg-white border-r border-slate-200 transform transition-transform duration-200 ease-out lg:hidden ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {renderSidebarNav()}
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col lg:h-screen lg:overflow-hidden">
        {/* Topbar (48px mobile / 52px tablet+desktop) */}
        <header className="h-12 md:h-[52px] px-3 sm:px-4 lg:px-6 bg-white/95 backdrop-blur-md border-b border-slate-200 flex items-center justify-between gap-3 shrink-0 sticky top-0 z-30">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              aria-label="Mở menu điều hướng"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden w-10 h-10 -ml-1.5 rounded-xl inline-flex items-center justify-center text-slate-700 hover:bg-slate-100 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] min-w-0">
              <span className="text-slate-400 truncate hidden md:inline">{breadcrumb.root}</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0 hidden md:inline" />
              <span className="font-bold md:font-semibold text-[15px] md:text-[13.5px] text-slate-900 truncate">
                <span className="md:hidden">{breadcrumb.mobileTitle}</span>
                <span className="hidden md:inline">{breadcrumb.current}</span>
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <span className="hidden lg:inline text-xs text-slate-500 tabular-nums whitespace-nowrap mr-0.5">
              Thứ Hai, 07/12/2026
            </span>

            {/* Waste Mode Settings Popover */}
            <div className="relative" ref={settingsMenuRef}>
              <button
                type="button"
                aria-label="Cài đặt rác huỷ"
                aria-expanded={settingsMenuOpen}
                title="Cài đặt rác huỷ"
                onClick={() => {
                  setSettingsMenuOpen((prev) => !prev);
                  setUserMenuOpen(false);
                }}
                className={`min-h-[38px] w-[38px] rounded-xl border inline-flex items-center justify-center transition-colors ${
                  settingsMenuOpen
                    ? 'border-[#0066CC] bg-[#EFF6FF] text-[#0066CC]'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Settings className="w-4 h-4" />
              </button>

              {settingsMenuOpen && (
                <div
                  role="dialog"
                  aria-label="Cài đặt rác huỷ"
                  className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-2xl shadow-[0_16px_40px_-10px_rgba(15,23,42,0.18)] p-2 z-50"
                >
                  <div className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-400">
                    Cài đặt rác huỷ chuyến xe
                  </div>
                  <div className="flex flex-col gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        onChangeWasteMode('shared');
                        setSettingsMenuOpen(false);
                      }}
                      className={`w-full flex items-start gap-2.5 px-2.5 py-2.5 rounded-xl text-left border transition-colors ${
                        wasteMode === 'shared'
                          ? 'bg-[#EFF6FF] border-[#BFDBFE]'
                          : 'border-transparent hover:bg-slate-50'
                      }`}
                    >
                      <span className="min-w-0 flex-1">
                        <span
                          className={`block text-[13px] font-semibold ${
                            wasteMode === 'shared' ? 'text-[#0066CC]' : 'text-slate-900'
                          }`}
                        >
                          Rác huỷ chung
                        </span>
                        <span className="block text-[11.5px] text-slate-500 mt-0.5 leading-snug">
                          Hiện dòng RAC · Rác huỷ (chung cả chuyến)
                        </span>
                      </span>
                      {wasteMode === 'shared' ? (
                        <Check className="w-4 h-4 text-[#0066CC] shrink-0 mt-0.5" />
                      ) : null}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onChangeWasteMode('individual');
                        setSettingsMenuOpen(false);
                      }}
                      className={`w-full flex items-start gap-2.5 px-2.5 py-2.5 rounded-xl text-left border transition-colors ${
                        wasteMode === 'individual'
                          ? 'bg-[#EFF6FF] border-[#BFDBFE]'
                          : 'border-transparent hover:bg-slate-50'
                      }`}
                    >
                      <span className="min-w-0 flex-1">
                        <span
                          className={`block text-[13px] font-semibold ${
                            wasteMode === 'individual' ? 'text-[#0066CC]' : 'text-slate-900'
                          }`}
                        >
                          Rác huỷ riêng
                        </span>
                        <span className="block text-[11.5px] text-slate-500 mt-0.5 leading-snug">
                          Nhập rác huỷ riêng từng hàng hoá, ẩn dòng RAC
                        </span>
                      </span>
                      {wasteMode === 'individual' ? (
                        <Check className="w-4 h-4 text-[#0066CC] shrink-0 mt-0.5" />
                      ) : null}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Account Switcher */}
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                aria-label="Đổi tài khoản người dùng"
                aria-expanded={userMenuOpen}
                onClick={() => {
                  setUserMenuOpen((prev) => !prev);
                  setSettingsMenuOpen(false);
                }}
                className="min-h-[38px] flex items-center gap-2 py-1 pl-1 pr-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
              >
                <span className="w-7 h-7 rounded-full bg-slate-900 text-white text-[11px] font-semibold inline-flex items-center justify-center shrink-0">
                  {userObj.initials}
                </span>
                <span className="hidden sm:inline text-[12.5px] font-medium text-slate-800 whitespace-nowrap">
                  {userObj.name}
                </span>
                {onlyMyRecords ? (
                  <span className="text-[11px] font-semibold text-[#0066CC] whitespace-nowrap">
                    · Của tôi
                  </span>
                ) : null}
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-2xl shadow-[0_16px_40px_-10px_rgba(15,23,42,0.18)] p-1.5 z-50">
                  <div className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-400">
                    Tài khoản đang đăng nhập
                  </div>
                  <div className="flex flex-col gap-0.5">
                    {ASA_USERS.map((u) => {
                      const active = u.name === currentUser;
                      return (
                        <button
                          key={u.name}
                          type="button"
                          onClick={() => {
                            onChangeUser(u.name);
                            setUserMenuOpen(false);
                          }}
                          className={`w-full flex items-center gap-2.5 px-2.5 min-h-[44px] py-2 rounded-xl text-left transition-colors ${
                            active ? 'bg-[#EFF6FF]' : 'hover:bg-slate-50'
                          }`}
                        >
                          <span className="w-7 h-7 rounded-full bg-[#0066CC] text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0">
                            {u.initials}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[13px] font-semibold text-slate-900 truncate">
                              {u.name}
                            </span>
                            <span className="block text-[11px] text-slate-500 truncate">
                              {u.role}
                            </span>
                          </span>
                          {active ? <Check className="w-4 h-4 text-[#0066CC] shrink-0" /> : null}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-1.5 pt-1.5 border-t border-slate-100 px-2.5 py-2">
                    <label className="flex items-center justify-between gap-2 cursor-pointer text-xs font-medium text-slate-700">
                      <span>Chỉ hiện phiếu của tôi</span>
                      <input
                        type="checkbox"
                        checked={onlyMyRecords}
                        onChange={(e) => onToggleOnlyMyRecords(e.target.checked)}
                        className="w-4 h-4 accent-[#0066CC] rounded"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 min-h-0 flex flex-col px-3.5 py-3 md:px-5 md:py-4 lg:px-6 lg:py-4 pb-20 md:pb-5 lg:pb-4 lg:overflow-hidden">
          {children}
        </main>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 right-3.5 md:right-6 left-3.5 md:left-auto z-[300] md:max-w-md bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-lg flex items-center gap-2.5 text-[13px] font-medium"
        >
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
