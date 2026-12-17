import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { VoucherTypeMeta } from '../../types/erp';
import { removeDiacritics } from '../../utils/erpLogic';

interface AddVoucherTypeModalProps {
  open: boolean;
  existingTypes: Record<string, VoucherTypeMeta>;
  currentUser: string;
  onClose: () => void;
  onSave: (meta: VoucherTypeMeta) => void;
}

export const AddVoucherTypeModal: React.FC<AddVoucherTypeModalProps> = ({
  open,
  existingTypes,
  currentUser,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [prefix, setPrefix] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setName('');
      setPrefix('');
      setError('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const cleanedPrefix = removeDiacritics(prefix.trim())
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 6);

    if (!trimmedName) {
      setError('Vui lòng nhập tên loại phiếu.');
      return;
    }
    if (!cleanedPrefix || cleanedPrefix.length < 2) {
      setError('Mã tiền tố phải gồm 2–6 ký tự chữ/số không dấu (VD: PHU, TAM).');
      return;
    }

    const slug = removeDiacritics(trimmedName)
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    const key = `custom_${slug || cleanedPrefix.toLowerCase()}`;

    if (existingTypes[key]) {
      setError('Loại phiếu này đã tồn tại.');
      return;
    }

    const duplicatePrefix = Object.values(existingTypes).some(
      (t) => t.prefix.toUpperCase() === cleanedPrefix
    );
    if (duplicatePrefix) {
      setError(`Mã tiền tố "${cleanedPrefix}" đã được sử dụng.`);
      return;
    }

    onSave({
      key,
      label: trimmedName,
      codeLabel: `Mã ${trimmedName.toLowerCase()}`,
      prefix: cleanedPrefix,
      title: `Quản lý ${trimmedName}`,
      sub: `Theo dõi và đối soát danh sách ${trimmedName.toLowerCase()}`,
      isCustom: true,
      creator: currentUser,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-end md:items-center justify-center md:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-voucher-type-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full md:max-w-md bg-white border-t md:border border-slate-200 rounded-t-3xl md:rounded-2xl shadow-xl overflow-hidden"
      >
        <div className="md:hidden pt-2.5 pb-0.5 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-slate-300" />
        </div>
        <div className="px-5 py-3.5 md:py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 id="add-voucher-type-title" className="text-[16px] font-bold text-slate-900">
              Thêm loại phiếu mới
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tạo phân loại chứng từ bổ sung cho mục Tài chính &amp; Cọc
            </p>
          </div>
          <button
            type="button"
            aria-label="Đóng"
            onClick={onClose}
            className="w-10 h-10 -mr-1.5 rounded-full inline-flex items-center justify-center text-slate-500 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-4">
          {error && (
            <div className="px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="custom-type-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Tên loại phiếu <span className="text-red-500">*</span>
            </label>
            <input
              id="custom-type-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              placeholder="VD: Phiếu tạm ứng, Phiếu phụ phí..."
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-[13px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0066CC] focus:ring-2 focus:ring-[#0066CC]/15"
            />
          </div>

          <div>
            <label htmlFor="custom-type-prefix" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Mã tiền tố (2–6 ký tự) <span className="text-red-500">*</span>
            </label>
            <input
              id="custom-type-prefix"
              type="text"
              value={prefix}
              onChange={(e) => {
                setPrefix(e.target.value.toUpperCase());
                setError('');
              }}
              placeholder="VD: PTU, PPF"
              maxLength={6}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 font-mono text-[13px] uppercase text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0066CC] focus:ring-2 focus:ring-[#0066CC]/15"
            />
            <p className="text-[11.5px] text-slate-500 mt-1">
              Mã phiếu sinh tự động theo định dạng{' '}
              <span className="font-mono font-semibold text-slate-700">
                {(prefix.trim().toUpperCase().replace(/[^A-Z0-9]/g, '') || 'PTU')}-20261207-01
              </span>
            </p>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-lg border border-slate-200 bg-white text-[13px] font-semibold text-slate-700 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-[#0066CC] text-white text-[13px] font-semibold hover:bg-[#0052A3]"
            >
              Tạo loại phiếu
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
