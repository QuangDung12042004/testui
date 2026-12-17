import { useCallback, useEffect, useState } from 'react';
import {
  ASA_USERS,
  DEFAULT_VOUCHER_TYPES,
  INITIAL_ORDERS,
  INITIAL_TRIPS,
  INITIAL_VOUCHERS,
} from '../data/seed';
import type {
  SalesOrder,
  SalesOrderItem,
  Trip,
  Voucher,
  VoucherTypeMeta,
  WasteMode,
} from '../types/erp';

const STORAGE_KEYS = {
  trips: 'asa_erp_v2_trips',
  orders: 'asa_erp_v2_orders',
  vouchers: 'asa_erp_v2_vouchers',
  disbursedTrips: 'asa_erp_v2_disbursed_trips',
  customTypes: 'asa_erp_v2_custom_types',
  currentUser: 'asa_erp_v2_current_user',
  wasteMode: 'asa_erp_v2_waste_mode',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function useErpStore() {
  const [trips, setTrips] = useState<Trip[]>(() => readStorage(STORAGE_KEYS.trips, INITIAL_TRIPS));
  const [orders, setOrders] = useState<SalesOrder[]>(() => readStorage(STORAGE_KEYS.orders, INITIAL_ORDERS));
  const [vouchers, setVouchers] = useState<Voucher[]>(() => readStorage(STORAGE_KEYS.vouchers, INITIAL_VOUCHERS));
  const [disbursedTripCodes, setDisbursedTripCodes] = useState<string[]>(() =>
    readStorage(STORAGE_KEYS.disbursedTrips, [])
  );
  const [customTypes, setCustomTypes] = useState<Record<string, VoucherTypeMeta>>(() =>
    readStorage(STORAGE_KEYS.customTypes, {})
  );
  const [currentUser, setCurrentUserState] = useState<string>(() => {
    const saved = readStorage<string>(STORAGE_KEYS.currentUser, ASA_USERS[0].name);
    return ASA_USERS.some((u) => u.name === saved) ? saved : ASA_USERS[0].name;
  });
  const [onlyMyRecords, setOnlyMyRecords] = useState<boolean>(false);
  const [wasteMode, setWasteModeState] = useState<WasteMode>(() => {
    const saved = readStorage<string>(STORAGE_KEYS.wasteMode, 'shared');
    return saved === 'individual' ? 'individual' : 'shared';
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.trips, JSON.stringify(trips));
    } catch {
      // ignore storage quota errors
    }
  }, [trips]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders));
    } catch {
      // ignore
    }
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.vouchers, JSON.stringify(vouchers));
    } catch {
      // ignore
    }
  }, [vouchers]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.disbursedTrips, JSON.stringify(disbursedTripCodes));
    } catch {
      // ignore
    }
  }, [disbursedTripCodes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.customTypes, JSON.stringify(customTypes));
    } catch {
      // ignore
    }
  }, [customTypes]);

  const setCurrentUser = useCallback((name: string) => {
    if (!ASA_USERS.some((u) => u.name === name)) return;
    setCurrentUserState(name);
    try {
      localStorage.setItem(STORAGE_KEYS.currentUser, JSON.stringify(name));
    } catch {
      // ignore
    }
  }, []);

  const setWasteMode = useCallback((mode: WasteMode) => {
    setWasteModeState(mode);
    try {
      localStorage.setItem(STORAGE_KEYS.wasteMode, JSON.stringify(mode));
    } catch {
      // ignore
    }
  }, []);

  const voucherTypes: Record<string, VoucherTypeMeta> = {
    ...DEFAULT_VOUCHER_TYPES,
    ...customTypes,
  };

  const addTrip = useCallback((trip: Trip) => {
    setTrips((prev) => [trip, ...prev]);
  }, []);

  const updateTrip = useCallback((updated: Trip) => {
    setTrips((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  }, []);

  const addOrder = useCallback((order: SalesOrder) => {
    setOrders((prev) => [order, ...prev]);
    // Deduct sold quantities from corresponding trips
    if (order.items.length > 0) {
      setTrips((prevTrips) =>
        prevTrips.map((tr) => {
          const matching = order.items.filter((it) => it.tripCode === tr.code);
          if (matching.length === 0) return tr;
          return {
            ...tr,
            items: tr.items.map((item) => {
              const delta = matching
                .filter((m) => m.itemCode === item.catalogCode)
                .reduce((s, m) => s + (Number(m.qty) || 0), 0);
              if (delta === 0) return item;
              return { ...item, sold: (Number(item.sold) || 0) + delta };
            }),
          };
        })
      );
    }
  }, []);

  const updateOrder = useCallback((updated: SalesOrder, previousItems: SalesOrderItem[]) => {
    setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    // Reconcile stock delta on trips
    setTrips((prevTrips) =>
      prevTrips.map((tr) => {
        const prevForTrip = previousItems.filter((it) => it.tripCode === tr.code);
        const nextForTrip = updated.items.filter((it) => it.tripCode === tr.code);
        if (prevForTrip.length === 0 && nextForTrip.length === 0) return tr;
        return {
          ...tr,
          items: tr.items.map((item) => {
            const oldQty = prevForTrip
              .filter((m) => m.itemCode === item.catalogCode)
              .reduce((s, m) => s + (Number(m.qty) || 0), 0);
            const newQty = nextForTrip
              .filter((m) => m.itemCode === item.catalogCode)
              .reduce((s, m) => s + (Number(m.qty) || 0), 0);
            const diff = newQty - oldQty;
            if (diff === 0) return item;
            return { ...item, sold: Math.max(0, (Number(item.sold) || 0) + diff) };
          }),
        };
      })
    );
  }, []);

  const markOrdersPaid = useCallback((orderCodes: string[]) => {
    if (orderCodes.length === 0) return;
    const codeSet = new Set(orderCodes);
    setOrders((prev) =>
      prev.map((o) => (codeSet.has(o.code) ? { ...o, status: 'Đã thanh toán' } : o))
    );
  }, []);

  const addCustomVoucherType = useCallback((meta: VoucherTypeMeta) => {
    setCustomTypes((prev) => ({ ...prev, [meta.key]: meta }));
  }, []);

  const resetDemoData = useCallback(() => {
    setTrips(INITIAL_TRIPS);
    setOrders(INITIAL_ORDERS);
    setVouchers(INITIAL_VOUCHERS);
    setDisbursedTripCodes([]);
    setCustomTypes({});
    setOnlyMyRecords(false);
  }, []);

  return {
    trips,
    orders,
    vouchers,
    disbursedTripCodes,
    voucherTypes,
    currentUser,
    onlyMyRecords,
    wasteMode,
    setOnlyMyRecords,
    setCurrentUser,
    setWasteMode,
    setVouchers,
    setDisbursedTripCodes,
    addTrip,
    updateTrip,
    addOrder,
    updateOrder,
    markOrdersPaid,
    addCustomVoucherType,
    resetDemoData,
  };
}
