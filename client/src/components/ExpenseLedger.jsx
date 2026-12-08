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
  Wallet,
  CheckCheck,
  Clock,
} from 'lucide-react';
import { toast } from 'sonner';
import { Card } from './ui/Card';
import { Button } from './ui/Button';

const CATEGORY_META = {
  dien: { label: 'Tiền điện', icon: Zap, color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/50 dark:text-amber-400' },
  nuoc: { label: 'Tiền nước', icon: Droplets, color: 'text-sky-600 bg-sky-50 dark:bg-sky-950/50 dark:text-sky-400' },
  internet: { label: 'Internet', icon: Wifi, color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 dark:text-indigo-400' },
  rac: { label: 'Vệ sinh / Rác', icon: Sparkles, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 dark:text-emerald-400' },
  khac: { label: 'Chi phí khác', icon: Receipt, color: 'text-zinc-600 bg-zinc-100 dark:bg-zinc-800 dark:text-zinc-300' },
};

export default function ExpenseLedger({ prefillRoom }) {
  const [roomCode, setRoomCode] = useState('P302-AOSEN');
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(false);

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
      toast.success('Đã lưu hóa đơn và chia đều cho các thành viên!');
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
      toast.info('Đã xóa hóa đơn.');
    }
  };

  const totalMonth = expenses.reduce((sum, e) => sum + e.totalAmount, 0);
  const settledTotal = expenses.reduce((sum, e) => {
    const count = e.participants?.length || 1;
    const paidCount = (e.settledBy || []).filter((m) => e.participants.includes(m)).length;
    return sum + Math.round((e.totalAmount * paidCount) / count);
  }, 0);
  const remainingTotal = Math.max(0, totalMonth - settledTotal);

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
      // ignore in headless
    }
    setCopiedBill(true);
    toast.success('Đã sao chép bảng chia tiền gửi Zalo!');
    setTimeout(() => setCopiedBill(false), 2500);
  };

  const inputCls =
    'w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 px-3 py-2 text-sm focus:border-red-600 focus:outline-none';

  return (
    <div className="space-y-5">
      {/* Header & Room Code selector */}
      <Card className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Receipt className="w-5 h-5 text-red-700 dark:text-red-500" />
            Sổ thu chi phòng trọ minh bạch (v2.0)
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Tính tự động theo chỉ số công-tơ điện/nước, theo dõi quyết toán &amp; xuất bill gửi Zalo.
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
            className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-3 py-2 text-sm font-semibold uppercase w-44 focus:border-red-600 focus:outline-none"
          />
          <Button type="submit" variant="secondary" className="whitespace-nowrap">
            Xem sổ
          </Button>
        </form>
      </Card>

      {prefillRoom && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-2.5 text-xs text-emerald-800 dark:text-emerald-200">
          Đã liên thông từ phòng <strong>{prefillRoom.title}</strong> • Đơn giá điện mặc định:{' '}
          <strong>{(prefillRoom.utilityCosts?.electricPerKwh || 3800).toLocaleString('vi-VN')} đ/số</strong>
        </div>
      )}

      {/* Quick room code chips */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-zinc-500 dark:text-zinc-400 font-semibold">Phòng mẫu:</span>
        {['P302-AOSEN', 'P205-MOLAO', 'P401-VANQUAN'].map((code) => (
          <Button
            key={code}
            size="sm"
            variant={roomCode === code ? 'default' : 'outline'}
            onClick={() => {
              setRoomCode(code);
              fetchExpenses(code);
            }}
            className="h-7 px-2.5 text-xs"
          >
            {code}
          </Button>
        ))}
      </div>

      {/* Fintech-style 3 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4 bg-gradient-to-br from-red-700 to-rose-700 text-white border-0 shadow-sm">
          <div className="flex items-center justify-between text-xs text-red-100 font-semibold">
            <span>TỔNG CHI PHÍ {roomCode}</span>
            <Wallet className="w-4 h-4" />
          </div>
          <p className="text-2xl font-extrabold mt-1.5">{totalMonth.toLocaleString('vi-VN')} đ</p>
          <p className="text-[11px] text-red-100 mt-1">{expenses.length} hóa đơn trong sổ</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 font-semibold">
            <span>ĐÃ QUYẾT TOÁN</span>
            <CheckCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1.5">
            {settledTotal.toLocaleString('vi-VN')} đ
          </p>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
            {totalMonth > 0 ? `${Math.round((settledTotal / totalMonth) * 100)}% tổng giá trị` : 'Chưa có dữ liệu'}
          </p>
        </Card>

        <Card className="p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 font-semibold">
              <span>CÒN CẦN THU</span>
              <Clock className="w-4 h-4 text-amber-500" />
            </div>
            <p className="text-2xl font-extrabold text-zinc-900 dark:text-white mt-1.5">
              {remainingTotal.toLocaleString('vi-VN')} đ
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={handleCopyBillSummary} className="mt-2 w-full">
            {copiedBill ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedBill ? 'Đã sao chép!' : 'Copy bill gửi Zalo'}
          </Button>
        </Card>
      </div>

      {/* Add Form & Expense List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-5 h-fit">
          <form onSubmit={handleAddExpense} className="space-y-3">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-red-700 dark:text-red-500" />
              Thêm hóa đơn mới
            </h3>

            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">Khoản chi *</label>
              <input
                type="text"
                required
                placeholder="VD: Tiền điện tháng 12"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={inputCls}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">Loại</label>
                <select
                  value={category}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCategory(val);
                    if (val === 'dien' || val === 'nuoc') {
                      setUseMeter(true);
                      setUnitPrice(val === 'nuoc' ? '25000' : '3800');
                    } else {
                      setUseMeter(false);
                    }
                  }}
                  className={inputCls}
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
                  className={`w-full h-[38px] rounded-xl border px-2.5 text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                    useMeter
                      ? 'border-red-600 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300'
                      : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
                  }`}
                >
                  <Calculator className="w-3.5 h-3.5" />
                  {useMeter ? 'Tính công-tơ' : 'Nhập tổng tiền'}
                </button>
              </div>
            </div>

            {useMeter ? (
              <div className="rounded-xl bg-zinc-50 dark:bg-zinc-800/70 p-3 border border-zinc-200 dark:border-zinc-700 space-y-2">
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] text-zinc-500 dark:text-zinc-400 mb-0.5">Số cũ</label>
                    <input
                      type="number"
                      required
                      placeholder="1200"
                      value={meterOld}
                      onChange={(e) => setMeterOld(e.target.value)}
                      className="w-full rounded-lg border border-zinc-200 dark:border-zinc-600 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 px-2 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-500 dark:text-zinc-400 mb-0.5">Số mới</label>
                    <input
                      type="number"
                      required
                      placeholder="1350"
                      value={meterNew}
                      onChange={(e) => setMeterNew(e.target.value)}
                      className="w-full rounded-lg border border-zinc-200 dark:border-zinc-600 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 px-2 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-500 dark:text-zinc-400 mb-0.5">Đơn giá</label>
                    <input
                      type="number"
                      required
                      value={unitPrice}
                      onChange={(e) => setUnitPrice(e.target.value)}
                      className="w-full rounded-lg border border-zinc-200 dark:border-zinc-600 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 px-2 py-1.5 text-xs"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-zinc-500 dark:text-zinc-400">
                    Tiêu thụ: <strong>{meterUsage !== null ? `${meterUsage} số` : '--'}</strong>
                  </span>
                  <span className="font-bold text-red-700 dark:text-red-400">
                    Thành tiền: {computedMeterAmount !== null ? `${computedMeterAmount.toLocaleString('vi-VN')} đ` : '--'}
                  </span>
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">Tổng tiền (đ) *</label>
                <input
                  type="number"
                  required
                  placeholder="900000"
                  value={totalAmount}
                  onChange={(e) => setTotalAmount(e.target.value)}
                  className={inputCls}
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">Người đã trả trước</label>
              <input type="text" required value={paidBy} onChange={(e) => setPaidBy(e.target.value)} className={inputCls} />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                Thành viên chia tiền (cách nhau dấu phẩy)
              </label>
              <input
                type="text"
                required
                value={participantsText}
                onChange={(e) => setParticipantsText(e.target.value)}
                className={inputCls}
              />
            </div>

            <Button type="submit" className="w-full h-10">
              Lưu &amp; Chia đều tự động
            </Button>
          </form>
        </Card>

        {/* Expense list */}
        <div className="lg:col-span-2 space-y-3">
          {loading ? (
            <p className="text-center text-sm text-zinc-500 dark:text-zinc-400 py-8">Đang tải sổ thu chi...</p>
          ) : expenses.length === 0 ? (
            <Card className="border-dashed p-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
              Chưa có hóa đơn nào cho mã phòng <strong>{roomCode}</strong>. Hãy thêm hóa đơn đầu tiên bên trái!
            </Card>
          ) : (
            expenses.map((exp) => {
              const meta = CATEGORY_META[exp.category] || CATEGORY_META.khac;
              const Icon = meta.icon;
              const perPerson = Math.round(exp.totalAmount / (exp.participants.length || 1));
              const paidCount = (exp.settledBy || []).filter((m) => exp.participants.includes(m)).length;
              const pct = Math.round((paidCount / (exp.participants.length || 1)) * 100);

              return (
                <Card key={exp._id} className="p-4">
                  <div className="flex items-start justify-between gap-3 mb-2.5">
                    <div className="flex items-center gap-3">
                      <div className={`rounded-xl p-2.5 ${meta.color}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-zinc-900 dark:text-zinc-100 text-sm">{exp.title}</h4>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          <strong className="text-zinc-700 dark:text-zinc-200">{exp.paidBy}</strong> đã trả trước • Chia đều{' '}
                          <strong className="text-red-700 dark:text-red-400">
                            {perPerson.toLocaleString('vi-VN')} đ/người
                          </strong>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span className="font-extrabold text-zinc-900 dark:text-zinc-100 text-sm">
                        {exp.totalAmount.toLocaleString('vi-VN')} đ
                      </span>
                      <button
                        onClick={() => deleteExpense(exp._id)}
                        className="text-zinc-400 hover:text-red-600 p-1 cursor-pointer"
                        title="Xóa hóa đơn"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="mb-3">
                    <div className="h-1.5 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {exp.participants.map((member) => {
                      const isSettled = exp.settledBy?.includes(member);
                      return (
                        <button
                          key={member}
                          onClick={() => toggleSettle(exp._id, member)}
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                            isSettled
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                              : 'bg-zinc-100 text-zinc-600 border border-zinc-200 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 dark:hover:bg-zinc-700'
                          }`}
                        >
                          {isSettled ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Circle className="w-3.5 h-3.5 text-zinc-400" />
                          )}
                          {member}: {isSettled ? 'Đã đóng' : 'Chưa đóng'}
                        </button>
                      );
                    })}
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
