import { useCallback, useEffect, useRef, useState } from 'react';
import { AppShell } from './components/AppShell';
import { FinanceView } from './components/finance/FinanceView';
import { OrdersView } from './components/orders/OrdersView';
import { TripsView } from './components/trips/TripsView';
import { useErpStore } from './store/useErpStore';
import type { NavModule, VoucherTypeKey } from './types/erp';

export default function App() {
  const store = useErpStore();
  const [activeModule, setActiveModule] = useState<NavModule>('trips');
  const [activeFinanceTab, setActiveFinanceTab] = useState<VoucherTypeKey>('payment');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3400);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  return (
    <AppShell
      activeModule={activeModule}
      activeFinanceTab={activeFinanceTab}
      voucherTypes={store.voucherTypes}
      currentUser={store.currentUser}
      onlyMyRecords={store.onlyMyRecords}
      wasteMode={store.wasteMode}
      toastMessage={toastMessage}
      onSelectModule={setActiveModule}
      onSelectFinanceTab={(tab) => {
        setActiveFinanceTab(tab);
        setActiveModule('finance');
      }}
      onChangeUser={(name) => {
        store.setCurrentUser(name);
        notify(`Đã chuyển sang tài khoản ${name}`);
      }}
      onToggleOnlyMyRecords={(val) => {
        store.setOnlyMyRecords(val);
        notify(
          val
            ? `Đang lọc chứng từ của ${store.currentUser}`
            : 'Đang hiển thị chứng từ của tất cả nhân sự'
        );
      }}
      onChangeWasteMode={(mode) => {
        store.setWasteMode(mode);
        notify(
          mode === 'shared'
            ? 'Đã chọn chế độ Rác huỷ chung cả chuyến'
            : 'Đã chọn chế độ Rác huỷ riêng từng mặt hàng'
        );
      }}
      onResetDemoData={() => {
        store.resetDemoData();
        notify('Đã khôi phục toàn bộ dữ liệu mẫu ban đầu');
      }}
    >
      {activeModule === 'trips' && (
        <TripsView
          trips={store.trips}
          currentUser={store.currentUser}
          onlyMyRecords={store.onlyMyRecords}
          wasteMode={store.wasteMode}
          onAddTrip={store.addTrip}
          onUpdateTrip={store.updateTrip}
          onNotify={notify}
        />
      )}

      {activeModule === 'orders' && (
        <OrdersView
          orders={store.orders}
          trips={store.trips}
          currentUser={store.currentUser}
          onlyMyRecords={store.onlyMyRecords}
          onAddOrder={store.addOrder}
          onUpdateOrder={store.updateOrder}
          onNotify={notify}
        />
      )}

      {activeModule === 'finance' && (
        <FinanceView
          activeTab={activeFinanceTab}
          onSelectTab={setActiveFinanceTab}
          vouchers={store.vouchers}
          orders={store.orders}
          trips={store.trips}
          disbursedTripCodes={store.disbursedTripCodes}
          voucherTypes={store.voucherTypes}
          currentUser={store.currentUser}
          onlyMyRecords={store.onlyMyRecords}
          onSetVouchers={store.setVouchers}
          onMarkOrdersPaid={store.markOrdersPaid}
          onAddDisbursedTripCodes={(codes) =>
            store.setDisbursedTripCodes((prev) => Array.from(new Set([...prev, ...codes])))
          }
          onAddCustomVoucherType={store.addCustomVoucherType}
          onNotify={notify}
        />
      )}
    </AppShell>
  );
}
