import React, { useEffect, useState } from 'react';
import {
  Receipt,
  Plus,
  CheckCircle2,
  Circle,
  Trash2,
  Zap,
  Droplets,
  Wifi,
  Sparkles,
  Calculator,
  Copy,
  Check,
} from 'lucide-react';

const CATEGORY_META = {
  dien: { label: 'Tiền điện', icon: Zap, color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/50 dark:text-amber-400' },
  nuoc: { label: 'Tiền nước', icon: Droplets, color: 'text-sky-600 bg-sky-50 dark:bg-sky-950/50 dark:text-sky-400' },
  internet: { label: 'Internet', icon: Wifi, color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 dark:text-indigo-400' },
  rac: { label: 'Vệ sinh / Rác', icon: Sparkles, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 dark:text-emerald-400' },
  khac: { label: 'Chi phí khác', icon: Receipt, color: 'text-slate-600 bg-slate-100 dark:bg-slate-800 dark:text-slate-300' },
};

export default function ExpenseLedger({ prefillRoom }) {
  const [roomCode, setRoomCode] = useState('P302-AOSEN');
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(false);

  // New expense form
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('dien');
  const [useMeter, setUseMeter] = useState(true);
  const [meterOld, setMeterOld] = useState('');
  const [meterNew, setMeterNew] = useState('');
  const [unitPrice, setUnitPrice] = useState('3800');
  const [totalAmount, setTotalAmount] = useState('');
  const [paidBy, setPaidBy] = useState('An');
  const [participantsText, setParticipantsText] = useState('An, Bình, Cường');
  const [copiedBill, setCopiedBill] = useState(false);

  const fetchExpenses = async (code) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/expenses?roomCode=${encodeURIComponent(code)}`);
      if (res.ok) {
        const data = await res.json();
        setExpenses(data);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (prefillRoom) {
      const areaSlug = (prefillRoom.area || 'PTIT')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, '')
        .toUpperCase();
      const generatedCode = `${prefillRoom._id.toUpperCase().replace('ROOM-', 'P')}-${areaSlug}`;
      setRoomCode(generatedCode);
      setTitle(`Tiền điện tháng 12 (${prefillRoom.title.slice(0, 28)})`);
      setCategory('dien');
      setUseMeter(true);
      setUnitPrice(String(prefillRoom.utilityCosts?.electricPerKwh || 3800));
      fetchExpenses(generatedCode);
    } else {
      fetchExpenses(roomCode);
    }
  }, [prefillRoom]);

  // Auto calculate totalAmount from meter values when useMeter is active
  const meterUsage =
    meterOld !== '' && meterNew !== '' && Number(meterNew) >= Number(meterOld)
      ? Number(meterNew) - Number(meterOld)
      : null;
  const computedMeterAmount =
    useMeter && meterUsage !== null ? Math.round(meterUsage * (Number(unitPrice) || 0)) : null;

  const effectiveTotalAmount = useMeter && computedMeterAmount !== null ? computedMeterAmount : Number(totalAmount);

  const handleAddExpense = async (e) => {
    e.preventDefault();
    const participants = participantsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!title.trim() || !effectiveTotalAmount || participants.length === 0) return;

    const fullTitle =
      useMeter && meterUsage !== null
        ? `${title.trim()} (${meterUsage} số × ${Number(unitPrice).toLocaleString('vi-VN')}đ)`
        : title.trim();

    const res = await fetch('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        roomCode,
        title: fullTitle,
        category,
        totalAmount: effectiveTotalAmount,
        meterOld: useMeter ? meterOld : null,
        meterNew: useMeter ? meterNew : null,
        unitPrice: useMeter ? unitPrice : null,
        paidBy: paidBy.trim() || participants[0],
        participants,
        settledBy: [paidBy.trim() || participants[0]],
      }),
    });

    if (res.ok) {
      const created = await res.json();
      setExpenses((prev) => [created, ...prev]);
      setTitle('');
      setTotalAmount('');
      setMeterOld('');
      setMeterNew('');
    }
  };

  const toggleSettle = async (expenseId, member) => {
    const res = await fetch(`/api/expenses/${expenseId}/toggle-settle`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ member }),
    });
    if (res.ok) {
      const updated = await res.json();
      setExpenses((prev) => prev.map((e) => (e._id === expenseId ? updated : e)));
    }
  };

  const deleteExpense = async (expenseId) => {
    const res = await fetch(`/api/expenses/${expenseId}`, { method: 'DELETE' });
    if (res.ok) {
      setExpenses((prev) => prev.filter((e) => e._id !== expenseId));
    }
  };

  const totalMonth = expenses.reduce((sum, e) => sum + e.totalAmount, 0);

  const handleCopyBillSummary = async () => {
    const lines = [
      `[PTIT Stay] TỔNG KẾT SỔ THU CHI PHÒNG ${roomCode}`,
      `Tổng chi: ${totalMonth.toLocaleString('vi-VN')} đ (${expenses.length} hóa đơn)`,
      ...expenses.map((e) => {
        const per = Math.round(e.totalAmount / (e.participants.length || 1));
        const unpaid = e.participants.filter((m) => !e.settledBy?.includes(m));
        return `- ${e.title}: ${e.totalAmount.toLocaleString('vi-VN')}đ (${per.toLocaleString('vi-VN')}đ/người) | Chưa đóng: ${
          unpaid.length ? unpaid.join(', ') : 'Đủ'
        }`;
      }),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
    } catch {
      // Fallback ignored in headless environments without clipboard permission
    }
    setCopiedBill(true);
    setTimeout(() => setCopiedBill(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Header & Room Code selector */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Receipt className="w-5 h-5 text-red-600 dark:text-red-500" />
            Sổ thu chi phòng trọ minh bạch (v2.0)
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Tính tự động theo chỉ số công-tơ điện/nước, chia đều minh bạch & xuất bill gửi nhóm Zalo.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchExpenses(roomCode);
          }}
          className="flex items-center gap-2 shrink-0"
        >
          <input
            type="text"
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
            placeholder="Mã phòng (VD: P302-AOSEN)"
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-3 py-2 text-sm font-semibold uppercase w-44 focus:border-red-500 focus:outline-none"
          />
          <button
            type="submit"
            className="whitespace-nowrap rounded-xl bg-slate-900 dark:bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 dark:hover:bg-red-700"
          >
            Xem sổ
          </button>
        </form>
      </div>

      {prefillRoom && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-2.5 text-xs text-emerald-800 dark:text-emerald-200">
          Đã liên thông từ phòng <strong>{prefillRoom.title}</strong> • Đơn giá điện mặc định:{' '}
          <strong>{(prefillRoom.utilityCosts?.electricPerKwh || 3800).toLocaleString('vi-VN')} đ/số</strong>
        </div>
      )}

      {/* Quick room code chips */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-slate-500 dark:text-slate-400 font-medium">Phòng mẫu:</span>
        {['P302-AOSEN', 'P205-MOLAO', 'P401-VANQUAN'].map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => {
              setRoomCode(code);
              fetchExpenses(code);
            }}
            className={`rounded-lg px-2.5 py-1 font-semibold transition-colors ${
              roomCode === code
                ? 'bg-red-600 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            {code}
          </button>
        ))}
      </div>

      {/* Summary & Add Form */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Add new bill */}
        <form
          onSubmit={handleAddExpense}
          className="rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3 h-fit"
        >
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-red-600 dark:text-red-500" />
            Thêm hóa đơn mới
          </h3>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Khoản chi *</label>
            <input
              type="text"
              required
              placeholder="VD: Tiền điện tháng 12"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Loại</label>
              <select
                value={category}
                onChange={(e) => {
                  const val = e.target.value;
                  setCategory(val);
                  if (val === 'dien' || val === 'nuoc') {
                    setUseMeter(true);
                    if (val === 'nuoc') setUnitPrice('25000');
                    else setUnitPrice('3800');
                  } else {
                    setUseMeter(false);
                  }
                }}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-2.5 py-2 text-sm"
              >
                <option value="dien">Tiền điện</option>
                <option value="nuoc">Tiền nước</option>
                <option value="internet">Internet</option>
                <option value="rac">Vệ sinh / Rác</option>
                <option value="khac">Khác</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={() => setUseMeter((v) => !v)}
                className={`w-full rounded-lg border px-2.5 py-2 text-xs font-semibold flex items-center justify-center gap-1 ${
                  useMeter
                    ? 'border-red-500 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300'
                    : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Calculator className="w-3.5 h-3.5" />
                {useMeter ? 'Tính công-tơ' : 'Nhập tổng tiền'}
              </button>
            </div>
          </div>

          {useMeter ? (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-0.5">Số cũ</label>
                  <input
                    type="number"
                    required
                    placeholder="1200"
                    value={meterOld}
                    onChange={(e) => setMeterOld(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 px-2 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-0.5">Số mới</label>
                  <input
                    type="number"
                    required
                    placeholder="1350"
                    value={meterNew}
                    onChange={(e) => setMeterNew(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 px-2 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-0.5">Đơn giá</label>
                  <input
                    type="number"
                    required
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 px-2 py-1.5 text-xs"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-slate-500 dark:text-slate-400">
                  Tiêu thụ: <strong>{meterUsage !== null ? `${meterUsage} số` : '--'}</strong>
                </span>
                <span className="font-bold text-red-600 dark:text-red-400">
                  Thành tiền: {computedMeterAmount !== null ? `${computedMeterAmount.toLocaleString('vi-VN')} đ` : '--'}
                </span>
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Tổng tiền (đ) *</label>
              <input
                type="number"
                required
                placeholder="900000"
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 px-3 py-2 text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Người đã trả trước</label>
            <input
              type="text"
              required
              value={paidBy}
              onChange={(e) => setPaidBy(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Thành viên chia tiền (cách nhau dấu phẩy)
            </label>
            <input
              type="text"
              required
              value={participantsText}
              onChange={(e) => setParticipantsText(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
          >
            Lưu & Chia đều tự động
          </button>
        </form>

        {/* Expense list */}
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 p-5 text-white shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-wider text-red-100 font-semibold">
                Tổng chi phí phòng {roomCode}
              </p>
              <p className="text-2xl font-extrabold mt-1">
                {totalMonth.toLocaleString('vi-VN')} đ
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-xs text-red-100">Số hóa đơn</p>
                <p className="text-xl font-bold">{expenses.length}</p>
              </div>
              <button
                type="button"
                onClick={handleCopyBillSummary}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-xs transition-colors"
              >
                {copiedBill ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copiedBill ? 'Đã sao chép!' : 'Copy bill gửi Zalo'}
              </button>
            </div>
          </div>

          {loading ? (
            <p className="text-center text-sm text-slate-500 dark:text-slate-400 py-8">Đang tải sổ thu chi...</p>
          ) : expenses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Chưa có hóa đơn nào cho mã phòng <strong>{roomCode}</strong>. Hãy thêm hóa đơn đầu tiên bên trái!
            </div>
          ) : (
            <div className="space-y-3">
              {expenses.map((exp) => {
                const meta = CATEGORY_META[exp.category] || CATEGORY_META.khac;
                const Icon = meta.icon;
                const perPerson = Math.round(exp.totalAmount / (exp.participants.length || 1));

                return (
                  <div
                    key={exp._id}
                    className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-800 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3">
                        <div className={`rounded-xl p-2.5 ${meta.color}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm">{exp.title}</h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            <strong className="text-slate-700 dark:text-slate-200">{exp.paidBy}</strong> đã trả trước • Chia đều{' '}
                            <strong className="text-red-600 dark:text-red-400">
                              {perPerson.toLocaleString('vi-VN')} đ/người
                            </strong>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="font-extrabold text-slate-900 dark:text-slate-100 text-sm">
                          {exp.totalAmount.toLocaleString('vi-VN')} đ
                        </span>
                        <button
                          onClick={() => deleteExpense(exp._id)}
                          className="text-slate-400 hover:text-red-600 p-1"
                          title="Xóa hóa đơn"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      {exp.participants.map((member) => {
                        const isSettled = exp.settledBy?.includes(member);
                        return (
                          <button
                            key={member}
                            onClick={() => toggleSettle(exp._id, member)}
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                              isSettled
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                                : 'bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-700'
                            }`}
                          >
                            {isSettled ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Circle className="w-3.5 h-3.5 text-slate-400" />
                            )}
                            {member}: {isSettled ? 'Đã đóng' : 'Chưa đóng'}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
