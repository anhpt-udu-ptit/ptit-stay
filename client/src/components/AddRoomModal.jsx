import React, { useState } from 'react';
import { X } from 'lucide-react';

const AMENITY_OPTIONS = ['Điều hòa', 'Nóng lạnh', 'Không chung chủ', 'Chỗ để xe', 'Máy giặt', 'Ban công'];

export default function AddRoomModal({ isOpen, onClose, onCreated, currentUser }) {
  const [form, setForm] = useState({
    title: '',
    type: 'phong_tro',
    area: 'Ao Sen',
    address: '',
    price: 2500000,
    distanceMeters: 400,
    electricPerKwh: 3800,
    waterFee: 80000,
    internetFee: 100000,
    parkingFee: 0,
    amenities: ['Điều hòa', 'Nóng lạnh'],
    description: '',
    contactName: '',
    contactZalo: '',
  });
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const toggleAmenity = (item) => {
    setForm((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(item)
        ? prev.amenities.filter((a) => a !== item)
        : [...prev.amenities, item],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        title: form.title,
        type: form.type,
        area: form.area,
        address: form.address,
        price: Number(form.price),
        distanceMeters: Number(form.distanceMeters),
        utilityCosts: {
          electricPerKwh: Number(form.electricPerKwh),
          waterFee: Number(form.waterFee),
          internetFee: Number(form.internetFee),
          parkingFee: Number(form.parkingFee),
        },
        amenities: form.amenities,
        description: form.description,
        contactName: form.contactName,
        contactZalo: form.contactZalo,
        posterRole: currentUser?.role || 'student',
      };
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const created = await res.json();
        onCreated(created);
        setForm({
          title: '',
          type: 'phong_tro',
          area: 'Ao Sen',
          address: '',
          price: 2500000,
          distanceMeters: 400,
          electricPerKwh: 3800,
          waterFee: 80000,
          internetFee: 100000,
          parkingFee: 0,
          amenities: ['Điều hòa', 'Nóng lạnh'],
          description: '',
          contactName: '',
          contactZalo: '',
        });
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls =
    'w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 px-3 py-2 text-sm focus:border-red-500 focus:outline-none';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl text-slate-900 dark:text-slate-100">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-1">Đăng tin trọ / Tìm bạn ở ghép</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Công khai minh bạch từng khoản phí điện, nước, dịch vụ giúp sinh viên PTIT ước tính tổng chi phí.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Loại tin</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className={inputCls}
              >
                <option value="phong_tro">Cho thuê phòng trọ</option>
                <option value="o_ghep">Tìm bạn ở ghép</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Khu vực Hà Đông</label>
              <select
                value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
                className={inputCls}
              >
                <option value="Ao Sen">Ao Sen</option>
                <option value="Mộ Lao">Mộ Lao</option>
                <option value="Văn Quán">Văn Quán</option>
                <option value="Chiến Thắng">Chiến Thắng</option>
                <option value="Nguyễn Trãi">Nguyễn Trãi</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Tiêu đề *</label>
            <input
              type="text"
              required
              placeholder="VD: Phòng khép kín ngõ 36 Ao Sen..."
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Địa chỉ cụ thể *</label>
            <input
              type="text"
              required
              placeholder="Số nhà, ngõ, đường..."
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Giá thuê (đ/tháng) *</label>
              <input
                type="number"
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Cách PTIT (mét) *</label>
              <input
                type="number"
                required
                value={form.distanceMeters}
                onChange={(e) => setForm({ ...form, distanceMeters: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">Điện (đ/số)</label>
              <input
                type="number"
                value={form.electricPerKwh}
                onChange={(e) => setForm({ ...form, electricPerKwh: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">Nước (đ/tháng)</label>
              <input
                type="number"
                value={form.waterFee}
                onChange={(e) => setForm({ ...form, waterFee: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">Wifi (đ/tháng)</label>
              <input
                type="number"
                value={form.internetFee}
                onChange={(e) => setForm({ ...form, internetFee: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">Gửi xe (đ/tháng)</label>
              <input
                type="number"
                value={form.parkingFee}
                onChange={(e) => setForm({ ...form, parkingFee: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Tiện ích sẵn có</label>
            <div className="flex flex-wrap gap-1.5">
              {AMENITY_OPTIONS.map((item) => {
                const active = form.amenities.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleAmenity(item)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-red-600 border-red-600 text-white'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Tên liên hệ *</label>
              <input
                type="text"
                required
                placeholder="VD: Minh (B23DCCN)"
                value={form.contactName}
                onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">SĐT / Zalo *</label>
              <input
                type="text"
                required
                placeholder="09xxxxxxxx"
                value={form.contactZalo}
                onChange={(e) => setForm({ ...form, contactZalo: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Mô tả thêm</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className={inputCls}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
          >
            {submitting ? 'Đang đăng tin...' : 'Đăng tin ngay'}
          </button>
        </form>
      </div>
    </div>
  );
}
