import React from 'react';
import { Star, ShieldCheck, Building2, AlertTriangle } from 'lucide-react';
import { Dialog } from './ui/Dialog';
import { Badge } from './ui/Badge';

const VERIFY_TEXT = {
  student_verified: { label: 'SV PTIT đã ở review', Icon: ShieldCheck, variant: 'success' },
  landlord_verified: { label: 'Chính chủ xác thực', Icon: Building2, variant: 'info' },
  unverified: { label: 'Chờ kiểm chứng', Icon: AlertTriangle, variant: 'neutral' },
};

export default function CompareModal({ rooms, isOpen, onClose, onSelectRoom }) {
  if (!isOpen || !rooms || rooms.length === 0) return null;

  const minTotal = Math.min(...rooms.map((r) => r.estimatedTotalMonthly || r.price));
  const minDist = Math.min(...rooms.map((r) => Number(r.distanceMeters || 9999)));

  return (
    <Dialog open={isOpen} onClose={onClose} maxWidth="max-w-4xl">
      <h2 className="text-lg font-bold mb-1 pr-8">So sánh trực tiếp {rooms.length} phòng trọ</h2>
      <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
        Đối chiếu tổng chi phí thực tế, khoảng cách đi bộ tới PTIT Hà Đông và mức độ xác thực.
      </p>

      <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/60">
              <th className="py-3 px-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 w-40">
                Tiêu chí đối chiếu
              </th>
              {rooms.map((r) => (
                <th key={r._id} className="py-3 px-3 text-left font-bold text-zinc-900 dark:text-zinc-100 min-w-[180px]">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectRoom(r);
                    }}
                    className="text-left hover:text-red-700 dark:hover:text-red-400 underline-offset-2 hover:underline cursor-pointer"
                  >
                    {r.title}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
            <tr>
              <td className="py-2.5 px-3 font-semibold text-zinc-600 dark:text-zinc-400">Khu vực &amp; Khoảng cách</td>
              {rooms.map((r) => {
                const isNearest = Number(r.distanceMeters || 9999) === minDist;
                return (
                  <td key={r._id} className="py-2.5 px-3">
                    <span className="font-semibold">{r.area}</span> •{' '}
                    <span className={isNearest ? 'font-bold text-emerald-600 dark:text-emerald-400' : ''}>
                      {r.distanceToPTIT} {isNearest ? '(Gần nhất)' : ''}
                    </span>
                  </td>
                );
              })}
            </tr>
            <tr>
              <td className="py-2.5 px-3 font-semibold text-zinc-600 dark:text-zinc-400">Giá thuê gốc</td>
              {rooms.map((r) => (
                <td key={r._id} className="py-2.5 px-3 font-semibold">
                  {r.price.toLocaleString('vi-VN')} đ/tháng
                </td>
              ))}
            </tr>
            <tr className="bg-red-50/60 dark:bg-red-950/20">
              <td className="py-3 px-3 font-bold text-red-700 dark:text-red-400">Tổng dự kiến / tháng</td>
              {rooms.map((r) => {
                const est = r.estimatedTotalMonthly || r.price;
                const isBest = est === minTotal;
                return (
                  <td key={r._id} className="py-3 px-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-extrabold text-red-700 dark:text-red-400">
                        ~{est.toLocaleString('vi-VN')} đ
                      </span>
                      {isBest && <Badge variant="success">Tiết kiệm nhất</Badge>}
                    </div>
                  </td>
                );
              })}
            </tr>
            <tr>
              <td className="py-2.5 px-3 font-semibold text-zinc-600 dark:text-zinc-400">Đơn giá Điện / Nước / Mạng</td>
              {rooms.map((r) => {
                const u = r.utilityCosts || {};
                return (
                  <td key={r._id} className="py-2.5 px-3 space-y-0.5 text-zinc-700 dark:text-zinc-300">
                    <div>Điện: {(u.electricPerKwh || 3800).toLocaleString('vi-VN')}đ/số</div>
                    <div>Nước: {(u.waterFee || 0).toLocaleString('vi-VN')}đ/tháng</div>
                    <div>
                      Wifi: {(u.internetFee || 0).toLocaleString('vi-VN')}đ • Xe:{' '}
                      {(u.parkingFee || 0).toLocaleString('vi-VN')}đ
                    </div>
                  </td>
                );
              })}
            </tr>
            <tr>
              <td className="py-2.5 px-3 font-semibold text-zinc-600 dark:text-zinc-400">Độ tin cậy xác thực</td>
              {rooms.map((r) => {
                const v = VERIFY_TEXT[r.verificationLevel] || VERIFY_TEXT.unverified;
                const Icon = v.Icon;
                return (
                  <td key={r._id} className="py-2.5 px-3">
                    <Badge variant={v.variant}>
                      <Icon className="w-3.5 h-3.5" />
                      {v.label}
                    </Badge>
                  </td>
                );
              })}
            </tr>
            <tr>
              <td className="py-2.5 px-3 font-semibold text-zinc-600 dark:text-zinc-400">Đánh giá SV PTIT</td>
              {rooms.map((r) => {
                const avg =
                  r.reviews && r.reviews.length
                    ? (r.reviews.reduce((s, x) => s + x.rating, 0) / r.reviews.length).toFixed(1)
                    : 'Chưa có';
                return (
                  <td key={r._id} className="py-2.5 px-3">
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                      <Star className="w-3.5 h-3.5 fill-amber-400" />
                      {avg} ({r.reviews?.length || 0} lượt)
                    </span>
                  </td>
                );
              })}
            </tr>
            <tr>
              <td className="py-2.5 px-3 font-semibold text-zinc-600 dark:text-zinc-400">Tiện ích chính</td>
              {rooms.map((r) => (
                <td key={r._id} className="py-2.5 px-3 text-zinc-700 dark:text-zinc-300">
                  {(r.amenities || []).join(', ') || 'Cơ bản'}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </Dialog>
  );
}
