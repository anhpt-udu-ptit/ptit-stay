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
import { Card } from './ui/Card';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';

const AREA_IMAGES = {
  'Ao Sen': '/rooms/ao-sen.png',
  'Mộ Lao': '/rooms/mo-lao.png',
  'Văn Quán': '/rooms/van-quan.png',
  'Chiến Thắng': '/rooms/chien-thang.png',
  'Nguyễn Trãi': '/rooms/nguyen-trai.png',
};

const VERIFY_META = {
  student_verified: { label: 'SV PTIT đã ở review', icon: ShieldCheck, variant: 'success' },
  landlord_verified: { label: 'Chính chủ xác thực', icon: Building2, variant: 'info' },
  unverified: { label: 'Chờ kiểm chứng', icon: AlertTriangle, variant: 'neutral' },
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
  const bannerImg = AREA_IMAGES[room.area] || '/rooms/ao-sen.png';

  return (
    <Card
      onClick={() => onSelect(room)}
      className={`min-w-0 group cursor-pointer overflow-hidden flex flex-col justify-between hover:-translate-y-0.5 hover:shadow-lg hover:border-red-300 dark:hover:border-red-700 ${
        isRented ? 'opacity-85' : ''
      }`}
    >
      <div>
        {/* Area Visual Header (Airbnb-style card cover) */}
        <div className="relative h-28 w-full overflow-hidden border-b border-zinc-100 dark:border-zinc-800">
          <img
            src={bannerImg}
            alt={`Phòng khu vực ${room.area}`}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/10" />

          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
            <Badge variant={room.type === 'o_ghep' ? 'info' : 'success'} className="shadow-xs backdrop-blur-xs">
              {room.type === 'o_ghep' ? <Users className="w-3 h-3" /> : <Home className="w-3 h-3" />}
              {room.type === 'o_ghep' ? 'Ở ghép' : 'Phòng trọ'}
            </Badge>
            <Badge variant={isRented ? 'neutral' : 'success'} className="shadow-xs">
              {isRented ? 'Đã cho thuê' : 'Còn trống'}
            </Badge>
          </div>

          <div className="absolute top-2.5 right-2.5">
            <Badge variant={vMeta.variant} className="shadow-xs">
              <VerifyIcon className="w-3 h-3 shrink-0" />
              {vMeta.label}
            </Badge>
          </div>

          <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-[11px] font-semibold text-white drop-shadow-sm">
            <span>{room.area} • Hà Đông</span>
            <span>Cách PTIT {room.distanceToPTIT}</span>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 pb-3">
          <h3 className="text-[15px] font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-red-700 dark:group-hover:text-red-400 line-clamp-2 mb-1.5 leading-snug">
            {room.title}
          </h3>

          <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 mb-2.5">
            <MapPin className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0" />
            <span className="truncate">{room.address}</span>
          </div>

          {Array.isArray(room.amenities) && room.amenities.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-3">
              {room.amenities.slice(0, 3).map((am) => (
                <span
                  key={am}
                  className="rounded-md bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:text-zinc-300"
                >
                  {am}
                </span>
              ))}
            </div>
          )}

          <div className="rounded-xl bg-zinc-50 dark:bg-zinc-800/75 border border-zinc-200/70 dark:border-zinc-700/70 p-2.5 space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-500 dark:text-zinc-400 flex items-center gap-1 font-medium">
                <Wallet className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                Tổng ước tính/tháng:
              </span>
              <span className="font-extrabold text-red-700 dark:text-red-400 text-sm">
                ~{(estTotal / 1000000).toFixed(2).replace(/\.00$/, '')} tr
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-1">{room.utilities}</p>
            {room.priceWarning && (
              <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3 shrink-0" />
                Giá thuê chênh &gt;30% mặt bằng khu vực
              </p>
            )}
            {room.reportsCount > 0 && (
              <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                Có {room.reportsCount} báo cáo cần kiểm tra từ SV
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2 bg-zinc-50/40 dark:bg-zinc-900/60">
        <div>
          <span className="text-base font-extrabold text-zinc-900 dark:text-white">
            {(room.price / 1000000).toFixed(2).replace(/\.00$/, '')} tr
          </span>
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400">/tháng (gốc)</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200/70 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60 px-2 py-1 rounded-lg">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
            {avgRating} ({room.reviews?.length || 0})
          </span>

          <Button
            size="sm"
            variant={isCompared ? 'default' : 'outline'}
            onClick={(e) => {
              e.stopPropagation();
              onToggleCompare(room);
            }}
            className="h-7 px-2.5 text-xs"
          >
            {isCompared ? <Check className="w-3.5 h-3.5" /> : <GitCompare className="w-3.5 h-3.5" />}
            {isCompared ? 'Đã chọn' : 'So sánh'}
          </Button>
        </div>
      </div>
    </Card>
  );
}
