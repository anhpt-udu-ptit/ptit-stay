import React, { useEffect, useState } from 'react';
import { GraduationCap, Building2 } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog } from './ui/Dialog';
import { Button } from './ui/Button';

const STUDENT_ID_REGEX = /^B\d{2}[A-Z]{4}\d{3}$/;
const PHONE_REGEX = /^0\d{9}$/;

export default function AuthModal({ isOpen, onClose, onAuthSuccess }) {
  const [role, setRole] = useState('student');
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setName('');
      setStudentId('');
      setPassword('');
      setError('');
    }
  }, [isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const normalized = studentId.trim().toUpperCase();
    if (mode === 'register' && role === 'student' && !STUDENT_ID_REGEX.test(normalized)) {
      setError('Mã sinh viên PTIT phải theo định dạng VD: B24DCCN001');
      return;
    }
    if (mode === 'register' && role === 'landlord' && !PHONE_REGEX.test(normalized)) {
      setError('Số điện thoại chủ trọ phải gồm 10 chữ số bắt đầu bằng 0');
      return;
    }

    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'login'
          ? { studentId: normalized, password }
          : { name, studentId: normalized, password, role };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Có lỗi xảy ra');
        return;
      }
      onAuthSuccess(data.user);
      toast.success(`Xin chào ${data.user.name}!`);
      onClose();
    } catch {
      setError('Không thể kết nối máy chủ');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoStudent = () => {
    setRole('student');
    setMode('login');
    setStudentId('B24DCCN001');
    setPassword('123456');
    setError('');
  };

  const fillDemoLandlord = () => {
    setRole('landlord');
    setMode('login');
    setStudentId('0987654321');
    setPassword('123456');
    setError('');
  };

  const inputCls =
    'w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 px-3 py-2 text-sm focus:border-red-600 focus:outline-none focus:ring-1 focus:ring-red-600';

  return (
    <Dialog open={isOpen} onClose={onClose} maxWidth="max-w-md">
      <div className="flex items-center gap-2.5 mb-4 pr-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-700 text-white shadow-xs">
          {role === 'landlord' ? <Building2 className="h-5 w-5" /> : <GraduationCap className="h-5 w-5" />}
        </div>
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
            {mode === 'login' ? 'Đăng nhập PTIT Stay' : 'Đăng ký tài khoản PTIT Stay'}
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {role === 'landlord' ? 'Tài khoản Chủ nhà trọ (Hà Đông)' : 'Xác thực bằng Mã sinh viên PTIT'}
          </p>
        </div>
      </div>

      {/* Role switch */}
      <div className="grid grid-cols-2 gap-1.5 mb-3">
        <button
          type="button"
          onClick={() => {
            setRole('student');
            setStudentId('');
            setError('');
          }}
          className={`rounded-xl border py-2 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
            role === 'student'
              ? 'border-red-600 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300'
              : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          Sinh viên PTIT
        </button>
        <button
          type="button"
          onClick={() => {
            setRole('landlord');
            setStudentId('');
            setError('');
          }}
          className={`rounded-xl border py-2 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
            role === 'landlord'
              ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300'
              : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
          }`}
        >
          <Building2 className="w-4 h-4" />
          Chủ nhà trọ
        </button>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-xl bg-zinc-100 dark:bg-zinc-800 p-1 mb-4">
        <button
          type="button"
          onClick={() => {
            setMode('login');
            setError('');
          }}
          className={`rounded-lg py-1.5 text-sm font-semibold cursor-pointer ${
            mode === 'login'
              ? 'bg-white dark:bg-zinc-900 text-red-700 dark:text-red-400 shadow-2xs'
              : 'text-zinc-600 dark:text-zinc-300'
          }`}
        >
          Đăng nhập
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('register');
            setError('');
          }}
          className={`rounded-lg py-1.5 text-sm font-semibold cursor-pointer ${
            mode === 'register'
              ? 'bg-white dark:bg-zinc-900 text-red-700 dark:text-red-400 shadow-2xs'
              : 'text-zinc-600 dark:text-zinc-300'
          }`}
        >
          Đăng ký
        </button>
      </div>

      {error && (
        <div className="mb-3 rounded-xl bg-red-50 dark:bg-red-950/50 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        {mode === 'register' && (
          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Họ và tên *</label>
            <input
              type="text"
              required
              placeholder={role === 'landlord' ? 'VD: Bác Nguyễn Thị Hoa' : 'VD: Nguyễn Văn An'}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputCls}
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
            {role === 'landlord' ? 'Số điện thoại chủ trọ *' : 'Mã sinh viên PTIT *'}
          </label>
          <input
            type="text"
            required
            placeholder={role === 'landlord' ? 'VD: 0987654321' : 'VD: B24DCCN001'}
            value={studentId}
            onChange={(e) => setStudentId(e.target.value.toUpperCase())}
            className={`${inputCls} uppercase`}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Mật khẩu *</label>
          <input
            type="password"
            required
            placeholder="••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputCls}
          />
        </div>

        <Button type="submit" disabled={loading} className="w-full h-10">
          {loading ? 'Đang xử lý...' : mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}
        </Button>
      </form>

      {mode === 'login' && (
        <div className="mt-3 grid grid-cols-1 gap-1.5">
          <Button type="button" variant="outline" size="sm" onClick={fillDemoStudent} className="w-full">
            Điền nhanh SV demo (B24DCCN001 / 123456)
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={fillDemoLandlord} className="w-full">
            Điền nhanh Chủ trọ demo (0987654321 / 123456)
          </Button>
        </div>
      )}
    </Dialog>
  );
}
