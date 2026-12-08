import React, { useState } from 'react';
import {
  X,
  Star,
  MapPin,
  Phone,
  ShieldCheck,
  Building2,
  AlertTriangle,
  Send,
  Copy,
  Check,
  Calendar,
  Flag,
  Receipt,
  CheckSquare,
  Square,
} from 'lucide-react';

const CHECKLIST_ITEMS = [
  'Kiểm tra đồng hồ điện, nước thực tế và chốt chỉ số đầu vào',
  'Xác minh chính chủ (CCCD/sổ đỏ/hợp đồng gốc) trước khi đặt cọc',
  'Kiểm tra sóng 4G/Wifi, áp lực nước giờ cao điểm và chống ngập',
  'Đọc kỹ điều khoản tăng giá, thời hạn báo trước khi chuyển đi',
  'Kiểm tra khóa cổng, camera, lối thoát hiểm PCCC và chỗ để xe',
  'Chụp ảnh hiện trạng đồ đạc (điều hòa, nóng lạnh) trước khi nhận phòng',
];

export default function RoomModal({
  room,
  currentUser,
  onRequireAuth,
  onClose,
  onRoomUpdated,
  onCreateLedger,
}) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [checkedList, setCheckedList] = useState([]);
  const [showBooking, setShowBooking] = useState(false);
  const [bookingForm, setBookingForm] = useState({ name: '', phone: '', date: '', note: '' });
  const [bookingMsg, setBookingMsg] = useState('');
  const [reportMsg, setReportMsg] = useState('');

  if (!room) return null;

  const u = room.utilityCosts || {};
  const estElectric = (Number(u.electricPerKwh) || 3800) * 80;
  const estTotal = room.estimatedTotalMonthly || room.price + estElectric;

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(room.contactZalo);
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 2000);
    } catch {
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 2000);
    }
  };

  const toggleChecklist = (idx) => {
    setCheckedList((prev) => (prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]));
  };

  const handleToggleStatus = async () => {
    const nextStatus = room.status === 'rented' ? 'available' : 'rented';
    const res = await fetch(`/api/rooms/${room._id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      const updated = await res.json();
      onRoomUpdated(updated);
    }
  };

  const handleReport = async () => {
    const res = await fetch(`/api/rooms/${room._id}/report`, { method: 'POST' });
    if (res.ok) {
      const updated = await res.json();
      onRoomUpdated(updated);
      setReportMsg('Đã ghi nhận phản ánh tin bất thường để cảnh báo cộng đồng PTIT.');
    }
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    const res = await fetch(`/api/rooms/${room._id}/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bookingForm),
    });
    if (res.ok) {
      const updated = await res.json();
      onRoomUpdated(updated);
      setBookingMsg('Đã gửi lịch hẹn xem phòng tới người đăng!');
      setBookingForm({ name: '', phone: '', date: '', note: '' });
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!currentUser || !comment.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/rooms/${room._id}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author: currentUser.name,
          studentId: currentUser.studentId,
          rating,
          comment,
        }),
      });
      if (res.ok) {
        const updated = await res.json();
        onRoomUpdated(updated);
        setComment('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl text-slate-900 dark:text-slate-100">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Badges */}
        <div className="flex flex-wrap items-center gap-2 mb-2 pr-8">
          {room.verificationLevel === 'student_verified' ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="w-3.5 h-3.5" />
              SV PTIT đã ở review
            </span>
          ) : room.verificationLevel === 'landlord_verified' ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 dark:bg-sky-950/50 px-2.5 py-1 text-xs font-semibold text-sky-700 dark:text-sky-300">
              <Building2 className="w-3.5 h-3.5" />
              Chính chủ xác thực
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <AlertTriangle className="w-3.5 h-3.5" />
              Chờ kiểm chứng cộng đồng
            </span>
          )}

          <span
            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
              room.status === 'rented'
                ? 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                : 'bg-green-100 dark:bg-green-950/60 text-green-800 dark:text-green-300'
            }`}
          >
            {room.status === 'rented' ? 'Đã cho thuê' : 'Đang còn trống'}
          </span>

          <span className="text-xs text-slate-500 dark:text-slate-400">Khu vực {room.area}</span>
        </div>

        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2 pr-8">{room.title}</h2>
        <p className="flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300 mb-4">
          <MapPin className="w-4 h-4 text-red-500 shrink-0" />
          {room.address} • <span className="font-medium">Cách PTIT {room.distanceToPTIT}</span>
        </p>

        {/* Structured Cost Breakdown Box */}
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/80 p-4 border border-slate-200 dark:border-slate-700 mb-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Giá thuê gốc / tháng</p>
              <p className="text-lg font-extrabold text-slate-900 dark:text-white">
                {room.price.toLocaleString('vi-VN')} đ
              </p>
              <p className="text-xs font-bold text-red-600 dark:text-red-400 mt-0.5">
                Tổng dự kiến (~80 số điện): ~{estTotal.toLocaleString('vi-VN')} đ/tháng
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Liên hệ (Zalo / SĐT)</p>
              <div className="flex items-center flex-wrap gap-2 mt-0.5">
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Phone className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  {room.contactName} - {room.contactZalo}
                </span>
                <button
                  type="button"
                  onClick={handleCopyPhone}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-600"
                >
                  {copiedPhone ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                  {copiedPhone ? 'Đã chép' : 'Sao chép SĐT'}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-200 dark:border-slate-700 text-xs">
            <div className="rounded-lg bg-white dark:bg-slate-900 p-2 border border-slate-200 dark:border-slate-700">
              <span className="block text-[10px] text-slate-500 dark:text-slate-400">Điện</span>
              <strong className="text-slate-800 dark:text-slate-100">
                {(u.electricPerKwh || 3800).toLocaleString('vi-VN')} đ/số
              </strong>
            </div>
            <div className="rounded-lg bg-white dark:bg-slate-900 p-2 border border-slate-200 dark:border-slate-700">
              <span className="block text-[10px] text-slate-500 dark:text-slate-400">Nước</span>
              <strong className="text-slate-800 dark:text-slate-100">
                {(u.waterFee || 0).toLocaleString('vi-VN')} đ/th
              </strong>
            </div>
            <div className="rounded-lg bg-white dark:bg-slate-900 p-2 border border-slate-200 dark:border-slate-700">
              <span className="block text-[10px] text-slate-500 dark:text-slate-400">Internet / Wifi</span>
              <strong className="text-slate-800 dark:text-slate-100">
                {(u.internetFee || 0).toLocaleString('vi-VN')} đ/th
              </strong>
            </div>
            <div className="rounded-lg bg-white dark:bg-slate-900 p-2 border border-slate-200 dark:border-slate-700">
              <span className="block text-[10px] text-slate-500 dark:text-slate-400">Gửi xe</span>
              <strong className="text-slate-800 dark:text-slate-100">
                {u.parkingFee ? `${u.parkingFee.toLocaleString('vi-VN')} đ` : 'Miễn phí'}
              </strong>
            </div>
          </div>

          {room.description && (
            <p className="text-xs text-slate-700 dark:text-slate-300 pt-1">{room.description}</p>
          )}
        </div>

        {/* Action buttons: Chốt phòng -> Sổ thu chi | Đặt lịch hẹn | Đổi trạng thái | Báo cáo */}
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <button
            type="button"
            onClick={() => onCreateLedger(room)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
          >
            <Receipt className="w-4 h-4" />
            Chốt phòng → Tạo Sổ thu chi
          </button>

          <button
            type="button"
            onClick={() => setShowBooking((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
          >
            <Calendar className="w-4 h-4 text-red-500" />
            Đặt lịch xem phòng ({room.bookings?.length || 0})
          </button>

          {currentUser?.role === 'landlord' && (
            <button
              type="button"
              onClick={handleToggleStatus}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 px-3 py-2 text-xs font-semibold text-sky-700 dark:text-sky-300"
            >
              Đánh dấu: {room.status === 'rented' ? 'Còn trống' : 'Đã cho thuê'}
            </button>
          )}

          <button
            type="button"
            onClick={handleReport}
            className="ml-auto inline-flex items-center gap-1 rounded-xl border border-rose-200 dark:border-rose-900 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
          >
            <Flag className="w-3.5 h-3.5" />
            Báo cáo tin ({room.reportsCount || 0})
          </button>
        </div>

        {reportMsg && (
          <div className="mb-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
            {reportMsg}
          </div>
        )}

        {/* Booking form */}
        {showBooking && (
          <form
            onSubmit={handleBookingSubmit}
            className="mb-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3.5 space-y-2.5"
          >
            <p className="text-xs font-bold text-slate-800 dark:text-slate-100">Hẹn lịch xem phòng trực tiếp</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                required
                placeholder="Họ tên của bạn"
                value={bookingForm.name}
                onChange={(e) => setBookingForm({ ...bookingForm, name: e.target.value })}
                className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                required
                placeholder="SĐT / Zalo"
                value={bookingForm.phone}
                onChange={(e) => setBookingForm({ ...bookingForm, phone: e.target.value })}
                className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                required
                placeholder="VD: 17h chiều mai"
                value={bookingForm.date}
                onChange={(e) => setBookingForm({ ...bookingForm, date: e.target.value })}
                className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 px-2.5 py-1.5 text-xs"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Ghi chú thêm (nếu có)..."
                value={bookingForm.note}
                onChange={(e) => setBookingForm({ ...bookingForm, note: e.target.value })}
                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 px-2.5 py-1.5 text-xs"
              />
              <button
                type="submit"
                className="rounded-lg bg-slate-900 dark:bg-red-600 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Gửi hẹn xem
              </button>
            </div>
            {bookingMsg && <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{bookingMsg}</p>}
          </form>
        )}

        {/* Checklist kiểm tra phòng trọ PTIT */}
        <div className="mb-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5">
          <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2">
            Checklist kiểm tra thực tế cho tân SV PTIT ({checkedList.length}/{CHECKLIST_ITEMS.length})
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {CHECKLIST_ITEMS.map((item, idx) => {
              const checked = checkedList.includes(idx);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => toggleChecklist(idx)}
                  className="flex items-start gap-1.5 text-left text-[11px] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                >
                  {checked ? (
                    <CheckSquare className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <Square className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  )}
                  <span className={checked ? 'line-through opacity-75' : ''}>{item}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Reviews section */}
        <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-3">
            Đánh giá từ sinh viên PTIT ({room.reviews?.length || 0})
          </h3>

          {currentUser ? (
            <form
              onSubmit={handleSubmitReview}
              className="mb-5 rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 bg-slate-50/70 dark:bg-slate-800/70 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-slate-600 dark:text-slate-300">
                  Đánh giá với tư cách: <strong className="text-slate-900 dark:text-white">{currentUser.name}</strong> ({currentUser.studentId})
                </span>
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 px-3 py-1 text-xs font-medium focus:border-red-500 focus:outline-none"
                >
                  <option value={5}>5 sao - Rất uy tín</option>
                  <option value={4}>4 sao - Tốt</option>
                  <option value={3}>3 sao - Bình thường</option>
                  <option value={2}>2 sao - Kém</option>
                  <option value={1}>1 sao - Cần tránh</option>
                </select>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Chia sẻ trải nghiệm thực tế về chủ trọ, điện nước, an ninh..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  required
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 px-3 py-1.5 text-sm focus:border-red-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  Gửi
                </button>
              </div>
            </form>
          ) : (
            <div className="mb-5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-4 text-center">
              <p className="text-xs text-slate-600 dark:text-slate-300 mb-2">
                Bạn cần đăng nhập bằng Mã sinh viên PTIT để gửi đánh giá xác thực.
              </p>
              <button
                type="button"
                onClick={onRequireAuth}
                className="rounded-lg bg-red-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
              >
                Đăng nhập để đánh giá
              </button>
            </div>
          )}

          <div className="space-y-3">
            {(!room.reviews || room.reviews.length === 0) && (
              <p className="text-xs text-slate-500 dark:text-slate-400 italic">
                Chưa có đánh giá nào. Hãy là sinh viên PTIT đầu tiên review phòng này!
              </p>
            )}
            {room.reviews?.map((rev) => (
              <div
                key={rev._id}
                className="rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-800/60 p-3.5"
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">{rev.author}</span>
                    <span className="rounded bg-red-50 dark:bg-red-950/60 px-1.5 py-0.5 text-[11px] font-medium text-red-700 dark:text-red-300">
                      {rev.studentId}
                    </span>
                  </div>
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-amber-400" />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300">{rev.comment}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
