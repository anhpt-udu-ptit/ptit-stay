import React from 'react';
import { X, Star, ShieldCheck, Building2, AlertTriangle } from 'lucide-react';

const VERIFY_TEXT = {
  student_verified: { label: 'SV PTIT đã ở review', Icon: ShieldCheck, cls: 'text-emerald-600 dark:text-emerald-400' },
  landlord_verified: { label: 'Chính chủ xác thực', Icon: Building2, cls: 'text-sky-600 dark:text-sky-400' },
  unverified: { label: 'Chờ kiểm chứng', Icon: AlertTriangle, cls: 'text-slate-500 dark:text-slate-400' },
};

export default function CompareModal({ rooms, isOpen, onClose, onSelectRoom }) {
  if (!isOpen || !rooms || rooms.length === 0) return null;

  const minTotal = Math.min(...rooms.map((r) => r.estimatedTotalMonthly || r.price));
  const minDist = Math.min(...rooms.map((r) => Number(r.distanceMeters || 9999)));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl text-slate-900 dark:text-slate-100">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="text-lg font-bold mb-1">So sánh trực tiếp {rooms.length} phòng trọ</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Đối chiếu tổng chi phí thực tế, khoảng cách đi bộ tới PTIT Hà Đông và mức độ xác thực.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800">
                <th className="py-2.5 px-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 w-40">
                  Tiêu chí đối chiếu
                </th>
                {rooms.map((r) => (
                  <th key={r._id} className="py-2.5 px-3 text-left font-bold text-slate-900 dark:text-slate-100 min-w-[180px]">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectRoom(r);
                      }}
                      className="text-left hover:text-red-600 dark:hover:text-red-400 underline-offset-2 hover:underline"
                    >
                      {r.title}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              <tr>
                <td className="py-2.5 px-3 font-semibold text-slate-600 dark:text-slate-400">Khu vực & Khoảng cách</td>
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
                <td className="py-2.5 px-3 font-semibold text-slate-600 dark:text-slate-400">Giá thuê gốc</td>
                {rooms.map((r) => (
                  <td key={r._id} className="py-2.5 px-3 font-semibold">
                    {r.price.toLocaleString('vi-VN')} đ/tháng
                  </td>
                ))}
              </tr>
              <tr className="bg-red-50/50 dark:bg-red-950/20">
                <td className="py-2.5 px-3 font-bold text-red-700 dark:text-red-400">Tổng dự kiến / tháng</td>
                {rooms.map((r) => {
                  const est = r.estimatedTotalMonthly || r.price;
                  const isBest = est === minTotal;
                  return (
                    <td key={r._id} className="py-2.5 px-3">
                      <span className="text-sm font-extrabold text-red-600 dark:text-red-400">
                        ~{est.toLocaleString('vi-VN')} đ
                      </span>
                      {isBest && (
                        <span className="ml-1.5 inline-block rounded bg-emerald-100 dark:bg-emerald-900/60 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                          Tiết kiệm nhất
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold text-slate-600 dark:text-slate-400">Đơn giá Điện / Nước / Mạng</td>
                {rooms.map((r) => {
                  const u = r.utilityCosts || {};
                  return (
                    <td key={r._id} className="py-2.5 px-3 space-y-0.5">
                      <div>Điện: {(u.electricPerKwh || 3800).toLocaleString('vi-VN')}đ/số</div>
                      <div>Nước: {(u.waterFee || 0).toLocaleString('vi-VN')}đ/tháng</div>
                      <div>Wifi: {(u.internetFee || 0).toLocaleString('vi-VN')}đ • Xe: {(u.parkingFee || 0).toLocaleString('vi-VN')}đ</div>
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold text-slate-600 dark:text-slate-400">Độ tin cậy xác thực</td>
                {rooms.map((r) => {
                  const v = VERIFY_TEXT[r.verificationLevel] || VERIFY_TEXT.unverified;
                  const Icon = v.Icon;
                  return (
                    <td key={r._id} className="py-2.5 px-3">
                      <span className={`inline-flex items-center gap-1 font-semibold ${v.cls}`}>
                        <Icon className="w-3.5 h-3.5" />
                        {v.label}
                      </span>
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold text-slate-600 dark:text-slate-400">Đánh giá SV PTIT</td>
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
                <td className="py-2.5 px-3 font-semibold text-slate-600 dark:text-slate-400">Tiện ích chính</td>
                {rooms.map((r) => (
                  <td key={r._id} className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                    {(r.amenities || []).join(', ') || 'Cơ bản'}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
