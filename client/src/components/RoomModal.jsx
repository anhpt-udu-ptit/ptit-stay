import React, { useState } from 'react';
import {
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
import { toast } from 'sonner';
import { Dialog } from './ui/Dialog';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';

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
    } catch {
      // ignore in headless
    }
    setCopiedPhone(true);
    toast.success(`Đã sao chép SĐT/Zalo: ${room.contactZalo}`);
    setTimeout(() => setCopiedPhone(false), 2000);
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
      toast.success(nextStatus === 'rented' ? 'Đã chuyển sang Đã cho thuê' : 'Đã mở lại trạng thái Còn trống');
    }
  };

  const handleReport = async () => {
    const res = await fetch(`/api/rooms/${room._id}/report`, { method: 'POST' });
    if (res.ok) {
      const updated = await res.json();
      onRoomUpdated(updated);
      setReportMsg('Đã ghi nhận phản ánh tin bất thường để cảnh báo cộng đồng PTIT.');
      toast.warning('Đã gửi phản ánh tin cần kiểm tra.');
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
      toast.success('Đã gửi lịch hẹn xem phòng!');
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
        toast.success('Cảm ơn bạn đã chia sẻ đánh giá xác thực!');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls =
    'rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 px-3 py-1.5 text-xs focus:border-red-600 focus:outline-none focus:ring-1 focus:ring-red-600';

  return (
    <Dialog open={Boolean(room)} onClose={onClose} maxWidth="max-w-2xl">
      {/* Badges */}
      <div className="flex flex-wrap items-center gap-2 mb-2 pr-8">
        {room.verificationLevel === 'student_verified' ? (
          <Badge variant="success">
            <ShieldCheck className="w-3.5 h-3.5" />
            SV PTIT đã ở review
          </Badge>
        ) : room.verificationLevel === 'landlord_verified' ? (
          <Badge variant="info">
            <Building2 className="w-3.5 h-3.5" />
            Chính chủ xác thực
          </Badge>
        ) : (
          <Badge variant="neutral">
            <AlertTriangle className="w-3.5 h-3.5" />
            Chờ kiểm chứng cộng đồng
          </Badge>
        )}

        <Badge variant={room.status === 'rented' ? 'neutral' : 'success'}>
          {room.status === 'rented' ? 'Đã cho thuê' : 'Đang còn trống'}
        </Badge>

        <span className="text-xs text-zinc-500 dark:text-zinc-400">Khu vực {room.area}</span>
      </div>

      <h2 className="text-xl font-bold text-zinc-900 dark:text-white mb-1.5 pr-8">{room.title}</h2>
      <p className="flex items-center gap-1.5 text-sm text-zinc-600 dark:text-zinc-300 mb-4">
        <MapPin className="w-4 h-4 text-red-600 shrink-0" />
        {room.address} • <span className="font-medium">Cách PTIT {room.distanceToPTIT}</span>
      </p>

      {/* Structured Cost Breakdown Box */}
      <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-800/75 p-4 border border-zinc-200 dark:border-zinc-700 mb-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Giá thuê gốc / tháng</p>
            <p className="text-lg font-extrabold text-zinc-900 dark:text-white">
              {room.price.toLocaleString('vi-VN')} đ
            </p>
            <p className="text-xs font-bold text-red-700 dark:text-red-400 mt-0.5">
              Tổng dự kiến (~80 số điện): ~{estTotal.toLocaleString('vi-VN')} đ/tháng
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Liên hệ (Zalo / SĐT)</p>
            <div className="flex items-center flex-wrap gap-2 mt-1">
              <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                {room.contactName} - {room.contactZalo}
              </span>
              <Button size="sm" variant="outline" onClick={handleCopyPhone} className="h-7 px-2.5 text-[11px]">
                {copiedPhone ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                {copiedPhone ? 'Đã chép' : 'Sao chép SĐT'}
              </Button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-700 text-xs">
          <div className="rounded-xl bg-white dark:bg-zinc-900 p-2.5 border border-zinc-200 dark:border-zinc-700">
            <span className="block text-[10px] text-zinc-500 dark:text-zinc-400">Điện</span>
            <strong className="text-zinc-900 dark:text-zinc-100">
              {(u.electricPerKwh || 3800).toLocaleString('vi-VN')} đ/số
            </strong>
          </div>
          <div className="rounded-xl bg-white dark:bg-zinc-900 p-2.5 border border-zinc-200 dark:border-zinc-700">
            <span className="block text-[10px] text-zinc-500 dark:text-zinc-400">Nước</span>
            <strong className="text-zinc-900 dark:text-zinc-100">
              {(u.waterFee || 0).toLocaleString('vi-VN')} đ/th
            </strong>
          </div>
          <div className="rounded-xl bg-white dark:bg-zinc-900 p-2.5 border border-zinc-200 dark:border-zinc-700">
            <span className="block text-[10px] text-zinc-500 dark:text-zinc-400">Internet / Wifi</span>
            <strong className="text-zinc-900 dark:text-zinc-100">
              {(u.internetFee || 0).toLocaleString('vi-VN')} đ/th
            </strong>
          </div>
          <div className="rounded-xl bg-white dark:bg-zinc-900 p-2.5 border border-zinc-200 dark:border-zinc-700">
            <span className="block text-[10px] text-zinc-500 dark:text-zinc-400">Gửi xe</span>
            <strong className="text-zinc-900 dark:text-zinc-100">
              {u.parkingFee ? `${u.parkingFee.toLocaleString('vi-VN')} đ` : 'Miễn phí'}
            </strong>
          </div>
        </div>

        {room.description && (
          <p className="text-xs text-zinc-700 dark:text-zinc-300 pt-1 leading-relaxed">{room.description}</p>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <Button size="sm" onClick={() => onCreateLedger(room)}>
          <Receipt className="w-4 h-4" />
          Chốt phòng → Tạo Sổ thu chi
        </Button>

        <Button size="sm" variant="outline" onClick={() => setShowBooking((v) => !v)}>
          <Calendar className="w-4 h-4 text-red-600" />
          Đặt lịch xem phòng ({room.bookings?.length || 0})
        </Button>

        {currentUser?.role === 'landlord' && (
          <Button size="sm" variant="secondary" onClick={handleToggleStatus}>
            Đánh dấu: {room.status === 'rented' ? 'Còn trống' : 'Đã cho thuê'}
          </Button>
        )}

        <Button size="sm" variant="destructive" onClick={handleReport} className="ml-auto">
          <Flag className="w-3.5 h-3.5" />
          Báo cáo tin ({room.reportsCount || 0})
        </Button>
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
          className="mb-4 rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 p-3.5 space-y-2.5"
        >
          <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">Hẹn lịch xem phòng trực tiếp</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              required
              placeholder="Họ tên của bạn"
              value={bookingForm.name}
              onChange={(e) => setBookingForm({ ...bookingForm, name: e.target.value })}
              className={inputCls}
            />
            <input
              type="text"
              required
              placeholder="SĐT / Zalo"
              value={bookingForm.phone}
              onChange={(e) => setBookingForm({ ...bookingForm, phone: e.target.value })}
              className={inputCls}
            />
            <input
              type="text"
              required
              placeholder="VD: 17h chiều mai"
              value={bookingForm.date}
              onChange={(e) => setBookingForm({ ...bookingForm, date: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Ghi chú thêm (nếu có)..."
              value={bookingForm.note}
              onChange={(e) => setBookingForm({ ...bookingForm, note: e.target.value })}
              className={`flex-1 ${inputCls}`}
            />
            <Button type="submit" size="sm">
              Gửi hẹn xem
            </Button>
          </div>
          {bookingMsg && <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{bookingMsg}</p>}
        </form>
      )}

      {/* Checklist */}
      <div className="mb-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-800/40 p-3.5">
        <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200 mb-2">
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
                className="flex items-start gap-1.5 text-left text-[11px] text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
              >
                {checked ? (
                  <CheckSquare className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-3.5 h-3.5 text-zinc-400 shrink-0 mt-0.5" />
                )}
                <span className={checked ? 'line-through opacity-75' : ''}>{item}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Reviews */}
      <div className="border-t border-zinc-200 dark:border-zinc-800 pt-4">
        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 mb-3">
          Đánh giá từ sinh viên PTIT ({room.reviews?.length || 0})
        </h3>

        {currentUser ? (
          <form
            onSubmit={handleSubmitReview}
            className="mb-5 rounded-2xl border border-zinc-200 dark:border-zinc-700 p-3.5 bg-zinc-50/70 dark:bg-zinc-800/70 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-zinc-600 dark:text-zinc-300">
                Đánh giá với tư cách: <strong className="text-zinc-900 dark:text-white">{currentUser.name}</strong> ({currentUser.studentId})
              </span>
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className={inputCls}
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
                className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 px-3 py-1.5 text-sm focus:border-red-600 focus:outline-none"
              />
              <Button type="submit" size="sm" disabled={submitting}>
                <Send className="w-3.5 h-3.5" />
                Gửi
              </Button>
            </div>
          </form>
        ) : (
          <div className="mb-5 rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/50 p-4 text-center">
            <p className="text-xs text-zinc-600 dark:text-zinc-300 mb-2">
              Bạn cần đăng nhập bằng Mã sinh viên PTIT để gửi đánh giá xác thực.
            </p>
            <Button size="sm" onClick={onRequireAuth}>
              Đăng nhập để đánh giá
            </Button>
          </div>
        )}

        <div className="space-y-3">
          {(!room.reviews || room.reviews.length === 0) && (
            <p className="text-xs text-zinc-500 dark:text-zinc-400 italic">
              Chưa có đánh giá nào. Hãy là sinh viên PTIT đầu tiên review phòng này!
            </p>
          )}
          {room.reviews?.map((rev) => (
            <div
              key={rev._id}
              className="rounded-xl border border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-800/60 p-3.5"
            >
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">{rev.author}</span>
                  <Badge variant="default">{rev.studentId}</Badge>
                </div>
                <div className="flex items-center gap-0.5 text-amber-500">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star key={idx} className="w-3.5 h-3.5 fill-amber-400" />
                  ))}
                </div>
              </div>
              <p className="text-sm text-zinc-700 dark:text-zinc-300">{rev.comment}</p>
            </div>
          ))}
        </div>
      </div>
    </Dialog>
  );
}
