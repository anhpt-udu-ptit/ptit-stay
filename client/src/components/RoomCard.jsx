import React from 'react';
import {
  MapPin,
  Star,
  ShieldCheck,
  Building2,
  AlertTriangle,
  Users,
  Home,
  GitCompare,
  Check,
  Wallet,
} from 'lucide-react';

const VERIFY_META = {
  student_verified: {
    label: 'SV PTIT đã ở review',
    icon: ShieldCheck,
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  },
  landlord_verified: {
    label: 'Chính chủ xác thực',
    icon: Building2,
    cls: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800',
  },
  unverified: {
    label: 'Chờ kiểm chứng',
    icon: AlertTriangle,
    cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  },
};

export default function RoomCard({ room, onSelect, isCompared, onToggleCompare }) {
  const avgRating =
    room.reviews && room.reviews.length > 0
      ? (room.reviews.reduce((sum, r) => sum + r.rating, 0) / room.reviews.length).toFixed(1)
      : 'Mới';

  const vMeta = VERIFY_META[room.verificationLevel] || VERIFY_META.unverified;
  const VerifyIcon = vMeta.icon;
  const estTotal = room.estimatedTotalMonthly || room.price;
  const isRented = room.status === 'rented';

  return (
    <div
      onClick={() => onSelect(room)}
      className={`min-w-0 group cursor-pointer rounded-2xl border bg-white dark:bg-slate-900 p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md flex flex-col justify-between ${
        isRented
          ? 'border-slate-200 dark:border-slate-800 opacity-85'
          : 'border-slate-200 dark:border-slate-800 hover:border-red-300 dark:hover:border-red-700'
      }`}
    >
      <div>
        {/* Top badges */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 mb-3">
          <div className="flex items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                room.type === 'o_ghep'
                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'
                  : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
              }`}
            >
              {room.type === 'o_ghep' ? <Users className="w-3 h-3" /> : <Home className="w-3 h-3" />}
              {room.type === 'o_ghep' ? 'Ở ghép' : 'Phòng trọ'}
            </span>
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                isRented
                  ? 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  : 'bg-green-100 text-green-800 dark:bg-green-950/60 dark:text-green-300'
              }`}
            >
              {isRented ? 'Đã cho thuê' : 'Còn trống'}
            </span>
          </div>

          <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${vMeta.cls}`}>
            <VerifyIcon className="w-3 h-3 shrink-0" />
            {vMeta.label}
          </span>
        </div>

        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 group-hover:text-red-700 dark:group-hover:text-red-400 line-clamp-2 mb-2">
          {room.title}
        </h3>

        <div className="flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300 mb-1">
          <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
          <span className="truncate">{room.address}</span>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 mb-2.5">
          Khu vực: <strong className="text-slate-700 dark:text-slate-200">{room.area}</strong> • Cách PTIT:{' '}
          <strong className="text-red-600 dark:text-red-400">{room.distanceToPTIT}</strong>
        </p>

        {/* Amenities pills */}
        {Array.isArray(room.amenities) && room.amenities.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2.5">
            {room.amenities.slice(0, 3).map((am) => (
              <span
                key={am}
                className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] text-slate-600 dark:text-slate-300"
              >
                {am}
              </span>
            ))}
          </div>
        )}

        {/* Cost breakdown highlight */}
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/70 p-2.5 mb-3 space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Wallet className="w-3.5 h-3.5 text-red-500" />
              Tổng ước tính/tháng:
            </span>
            <span className="font-extrabold text-red-600 dark:text-red-400">
              ~{(estTotal / 1000000).toFixed(2).replace(/\.00$/, '')} tr
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
            {room.utilities}
          </p>
          {room.priceWarning && (
            <p className="text-[11px] font-medium text-amber-600 dark:text-amber-400 flex items-center gap-1">
              <AlertTriangle className="w-3 h-3 shrink-0" />
              Giá thuê chênh &gt;30% mặt bằng khu vực
            </p>
          )}
          {room.reportsCount > 0 && (
            <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
              Có {room.reportsCount} báo cáo cần kiểm tra từ SV
            </p>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
        <div>
          <span className="text-base font-extrabold text-slate-900 dark:text-white">
            {(room.price / 1000000).toFixed(2).replace(/\.00$/, '')} tr
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">/tháng (gốc)</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 bg-amber-50 dark:bg-amber-950/50 dark:text-amber-400 px-2 py-1 rounded-md">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
            {avgRating} ({room.reviews?.length || 0})
          </span>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleCompare(room);
            }}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
              isCompared
                ? 'bg-red-600 text-white'
                : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-red-400'
            }`}
          >
            {isCompared ? <Check className="w-3.5 h-3.5" /> : <GitCompare className="w-3.5 h-3.5" />}
            {isCompared ? 'Đã chọn' : 'So sánh'}
          </button>
        </div>
      </div>
    </div>
  );
}
