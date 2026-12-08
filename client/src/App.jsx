import React, { useEffect, useState } from 'react';
import {
  Home,
  Users,
  Receipt,
  Search,
  Plus,
  GraduationCap,
  LogIn,
  LogOut,
  Sun,
  Moon,
  GitCompare,
  SlidersHorizontal,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Toaster, toast } from 'sonner';
import RoomCard from './components/RoomCard';
import RoomModal from './components/RoomModal';
import AddRoomModal from './components/AddRoomModal';
import ExpenseLedger from './components/ExpenseLedger';
import AuthModal from './components/AuthModal';
import CompareModal from './components/CompareModal';
import { Button } from './components/ui/Button';
import { Card } from './components/ui/Card';

const AREAS = ['all', 'Ao Sen', 'Mộ Lao', 'Văn Quán', 'Chiến Thắng', 'Nguyễn Trãi'];

export default function App() {
  const [activeTab, setActiveTab] = useState('phong_tro');
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(false);

  const [area, setArea] = useState('all');
  const [search, setSearch] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [maxDistance, setMaxDistance] = useState('');
  const [amenity, setAmenity] = useState('all');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sortBy, setSortBy] = useState('newest');

  const [selectedRoom, setSelectedRoom] = useState(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [compareRooms, setCompareRooms] = useState([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [prefillLedgerRoom, setPrefillLedgerRoom] = useState(null);

  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('ptit_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('ptit_theme') === 'dark');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('ptit_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const handleAuthSuccess = (user) => {
    setCurrentUser(user);
    localStorage.setItem('ptit_user', JSON.stringify(user));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('ptit_user');
    toast.info('Đã đăng xuất.');
  };

  const resetFilters = () => {
    setArea('all');
    setSearch('');
    setMaxPrice('');
    setMaxDistance('');
    setAmenity('all');
    setOnlyAvailable(false);
    setSortBy('newest');
  };

  const fetchRooms = async () => {
    if (activeTab === 'so_thu_chi') return;
    setLoading(true);
    try {
      const params = new URLSearchParams({
        type: activeTab,
        area,
        search,
        sort: sortBy,
      });
      if (maxPrice) params.set('maxPrice', maxPrice);
      if (maxDistance) params.set('maxDistance', maxDistance);
      if (amenity !== 'all') params.set('amenity', amenity);
      if (onlyAvailable) params.set('onlyAvailable', 'true');

      const res = await fetch(`/api/rooms?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setRooms(data);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, [activeTab, area, maxPrice, maxDistance, amenity, onlyAvailable, sortBy]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchRooms();
  };

  const handleRoomUpdated = (updatedRoom) => {
    setSelectedRoom(updatedRoom);
    setRooms((prev) => prev.map((r) => (r._id === updatedRoom._id ? updatedRoom : r)));
    setCompareRooms((prev) => prev.map((r) => (r._id === updatedRoom._id ? updatedRoom : r)));
  };

  const handleRoomCreated = (newRoom) => {
    if (newRoom.type === activeTab) {
      setRooms((prev) => [newRoom, ...prev]);
    } else {
      setActiveTab(newRoom.type);
    }
  };

  const handleToggleCompare = (room) => {
    setCompareRooms((prev) => {
      const exists = prev.some((r) => r._id === room._id);
      if (exists) {
        toast.info(`Đã bỏ "${room.area}" khỏi danh sách so sánh`);
        return prev.filter((r) => r._id !== room._id);
      }
      toast.success(`Đã thêm phòng (${room.area}) vào bảng so sánh`);
      if (prev.length >= 3) return [...prev.slice(1), room];
      return [...prev, room];
    });
  };

  const handleCreateLedgerFromRoom = (room) => {
    setSelectedRoom(null);
    setPrefillLedgerRoom(room);
    setActiveTab('so_thu_chi');
  };

  const hasActiveFilters =
    area !== 'all' || search || maxPrice || maxDistance || amenity !== 'all' || onlyAvailable || sortBy !== 'newest';

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground transition-colors">
      <Toaster position="bottom-right" richColors theme={darkMode ? 'dark' : 'light'} />

      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 py-2.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab('phong_tro');
              resetFilters();
            }}
            className="flex items-center gap-2.5 text-left cursor-pointer hover:opacity-90 transition-opacity shrink-0"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white p-1 border border-zinc-200 dark:border-zinc-700 shadow-xs">
              <img src="/ptit-logo.png" alt="Logo PTIT" className="h-full w-full object-contain" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-zinc-900 dark:text-white leading-none">
                PTIT <span className="text-red-700 dark:text-red-500">Stay</span>
                <span className="ml-1.5 rounded-md bg-red-50 dark:bg-red-950/60 border border-red-200/80 dark:border-red-800 px-1.5 py-0.5 text-[10px] font-bold text-red-700 dark:text-red-300">
                  v2.0
                </span>
              </h1>
              <p className="hidden sm:block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mt-0.5">
                Tìm trọ minh bạch &amp; Sổ thu chi Hà Đông
              </p>
            </div>
          </button>

          <nav className="flex items-center gap-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 p-1 border border-zinc-200/60 dark:border-zinc-800 shrink-0">
            <button
              onClick={() => setActiveTab('phong_tro')}
              className={`whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                activeTab === 'phong_tro'
                  ? 'bg-white text-red-700 shadow-xs dark:bg-zinc-800 dark:text-red-400'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white'
              }`}
            >
              <Home className="w-4 h-4" />
              Tìm trọ
            </button>
            <button
              onClick={() => setActiveTab('o_ghep')}
              className={`whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                activeTab === 'o_ghep'
                  ? 'bg-white text-red-700 shadow-xs dark:bg-zinc-800 dark:text-red-400'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white'
              }`}
            >
              <Users className="w-4 h-4" />
              Ở ghép
            </button>
            <button
              onClick={() => setActiveTab('so_thu_chi')}
              className={`whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                activeTab === 'so_thu_chi'
                  ? 'bg-white text-red-700 shadow-xs dark:bg-zinc-800 dark:text-red-400'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white'
              }`}
            >
              <Receipt className="w-4 h-4" />
              Sổ thu chi
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              size="icon"
              variant="outline"
              onClick={() => setDarkMode((prev) => !prev)}
              title={darkMode ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
              className="text-zinc-600 dark:text-amber-400"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>

            <Button size="md" onClick={() => (currentUser ? setIsAddOpen(true) : setIsAuthOpen(true))}>
              <Plus className="w-4 h-4" />
              Đăng tin
            </Button>

            {currentUser ? (
              <div className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 px-2.5 py-1">
                <div className="text-right">
                  <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 leading-tight max-w-[120px] truncate">
                    {currentUser.name}
                  </p>
                  <p className="text-[10px] font-semibold text-red-700 dark:text-red-400">
                    {currentUser.role === 'landlord' ? 'Chủ trọ' : currentUser.studentId}
                  </p>
                </div>
                <button
                  onClick={handleLogout}
                  title="Đăng xuất"
                  className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Button size="md" variant="outline" onClick={() => setIsAuthOpen(true)}>
                <LogIn className="w-4 h-4" />
                Đăng nhập
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24">
        {activeTab === 'so_thu_chi' ? (
          currentUser ? (
            <ExpenseLedger prefillRoom={prefillLedgerRoom} />
          ) : (
            <Card className="mx-auto max-w-md p-8 text-center my-8">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-400">
                <Receipt className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 mb-1">
                Vui lòng đăng nhập để xem Sổ thu chi
              </h2>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-5">
                Chỉ thành viên đã đăng nhập mới có thể xem và quản lý hóa đơn phòng trọ.
              </p>
              <Button onClick={() => setIsAuthOpen(true)} className="px-5">
                <LogIn className="w-4 h-4" />
                Đăng nhập ngay
              </Button>
            </Card>
          )
        ) : (
          <div className="space-y-5">
            {/* Compact Hero Banner */}
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-gradient-to-r from-zinc-900 via-zinc-900 to-red-950 text-white p-5 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-red-600/25 border border-red-400/30 px-2.5 py-0.5 text-[11px] font-semibold text-red-200">
                  <Sparkles className="w-3 h-3" />
                  Cộng đồng sinh viên PTIT Hà Đông (Km10 Nguyễn Trãi)
                </div>
                <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
                  {activeTab === 'o_ghep'
                    ? 'Tìm bạn ở ghép cùng trường • Chia tiền minh bạch'
                    : 'Tìm trọ quanh PTIT minh bạch 100% tổng chi phí'}
                </h2>
                <p className="text-xs sm:text-sm text-zinc-300">
                  Tự động ước tính tiền phòng + điện, nước, wifi; so sánh 3 phòng cạnh nhau và liên thông Sổ thu chi 1 chạm.
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <div className="rounded-xl bg-white/10 border border-white/10 px-3.5 py-2 text-center">
                  <p className="text-lg font-extrabold">{rooms.length}</p>
                  <p className="text-[10px] text-zinc-300">Tin phù hợp</p>
                </div>
                <div className="rounded-xl bg-white/10 border border-white/10 px-3.5 py-2 text-center">
                  <p className="text-lg font-extrabold flex items-center justify-center gap-1">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />3 cấp
                  </p>
                  <p className="text-[10px] text-zinc-300">Xác thực tin</p>
                </div>
              </div>
            </div>

            {/* Search & Multi-criteria Filter Bar */}
            <Card className="p-4 space-y-3">
              <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
                <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Tìm theo tên đường, ngõ Ao Sen, Mộ Lao..."
                      className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 pl-9 pr-3 py-2 text-sm focus:border-red-600 focus:outline-none"
                    />
                  </div>
                  <Button type="submit" variant="secondary">
                    Tìm
                  </Button>
                </form>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
                  {AREAS.map((a) => (
                    <Button
                      key={a}
                      size="sm"
                      variant={area === a ? 'default' : 'secondary'}
                      onClick={() => setArea(a)}
                      className="h-8 px-3 text-xs"
                    >
                      {a === 'all' ? 'Tất cả Hà Đông' : a}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-zinc-100 dark:border-zinc-800 text-xs">
                <span className="inline-flex items-center gap-1 font-semibold text-zinc-500 dark:text-zinc-400 mr-1">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Lọc thông minh:
                </span>

                <select
                  aria-label="Ngân sách tối đa"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 px-2.5 py-1.5 font-medium"
                >
                  <option value="">Mọi tổng ngân sách</option>
                  <option value="2000000">Tổng phí ≤ 2 triệu</option>
                  <option value="3000000">Tổng phí ≤ 3 triệu</option>
                  <option value="3500000">Tổng phí ≤ 3.5 triệu</option>
                  <option value="4000000">Tổng phí ≤ 4 triệu</option>
                </select>

                <select
                  aria-label="Khoảng cách tới PTIT"
                  value={maxDistance}
                  onChange={(e) => setMaxDistance(e.target.value)}
                  className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 px-2.5 py-1.5 font-medium"
                >
                  <option value="">Mọi khoảng cách PTIT</option>
                  <option value="300">Cách PTIT ≤ 300m</option>
                  <option value="600">Cách PTIT ≤ 600m</option>
                  <option value="1000">Cách PTIT ≤ 1km</option>
                </select>

                <select
                  aria-label="Tiện ích"
                  value={amenity}
                  onChange={(e) => setAmenity(e.target.value)}
                  className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 px-2.5 py-1.5 font-medium"
                >
                  <option value="all">Tất cả tiện ích</option>
                  <option value="Điều hòa">Có điều hòa</option>
                  <option value="Không chung chủ">Không chung chủ</option>
                  <option value="Chỗ để xe">Có chỗ để xe</option>
                  <option value="Máy giặt">Có máy giặt</option>
                </select>

                <button
                  type="button"
                  onClick={() => setOnlyAvailable((v) => !v)}
                  className={`rounded-lg border px-2.5 py-1.5 font-semibold transition-colors cursor-pointer ${
                    onlyAvailable
                      ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                      : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  Chỉ phòng còn trống
                </button>

                {hasActiveFilters && (
                  <Button size="sm" variant="ghost" onClick={resetFilters} className="h-7 px-2 text-xs">
                    <RotateCcw className="w-3 h-3" />
                    Đặt lại
                  </Button>
                )}

                <select
                  aria-label="Sắp xếp"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="ml-auto rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 px-2.5 py-1.5 font-medium"
                >
                  <option value="newest">Sắp xếp: Mặc định</option>
                  <option value="total_asc">Tổng chi phí: Thấp → Cao</option>
                  <option value="distance_asc">Gần PTIT nhất</option>
                  <option value="rating_desc">Review SV cao nhất</option>
                </select>
              </div>
            </Card>

            {/* Room Grid */}
            {loading ? (
              <p className="text-center text-sm text-zinc-500 dark:text-zinc-400 py-12">Đang tải danh sách...</p>
            ) : rooms.length === 0 ? (
              <Card className="border-dashed p-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
                Không tìm thấy phòng phù hợp bộ lọc hiện tại. Hãy thử nới lỏng ngân sách hoặc bấm Đặt lại!
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {rooms.map((room) => (
                  <RoomCard
                    key={room._id}
                    room={room}
                    onSelect={setSelectedRoom}
                    isCompared={compareRooms.some((c) => c._id === room._id)}
                    onToggleCompare={handleToggleCompare}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Floating Compare Bar */}
      {compareRooms.length > 0 && activeTab !== 'so_thu_chi' && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[94%] max-w-2xl rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md px-4 py-3 shadow-2xl flex items-center justify-between gap-3">
          <div className="text-xs">
            <p className="font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
              <GitCompare className="w-4 h-4 text-red-700" />
              Đang chọn so sánh {compareRooms.length}/3 phòng
            </p>
            <p className="text-zinc-500 dark:text-zinc-400 truncate max-w-xs sm:max-w-md">
              {compareRooms.map((r) => r.area).join(' • ')}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button size="sm" variant="ghost" onClick={() => setCompareRooms([])}>
              Xóa
            </Button>
            <Button size="sm" onClick={() => setIsCompareOpen(true)}>
              So sánh ngay
            </Button>
          </div>
        </div>
      )}

      <footer className="border-t border-zinc-200 bg-white py-4 text-center text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
        PTIT Stay v2.0 • Giải pháp hỗ trợ tân sinh viên PTIT Hà Đông tìm trọ minh bạch &amp; quản lý thu chi
      </footer>

      <RoomModal
        room={selectedRoom}
        currentUser={currentUser}
        onRequireAuth={() => {
          setSelectedRoom(null);
          setIsAuthOpen(true);
        }}
        onClose={() => setSelectedRoom(null)}
        onRoomUpdated={handleRoomUpdated}
        onCreateLedger={handleCreateLedgerFromRoom}
      />
      <CompareModal
        rooms={compareRooms}
        isOpen={isCompareOpen}
        onClose={() => setIsCompareOpen(false)}
        onSelectRoom={setSelectedRoom}
      />
      <AddRoomModal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onCreated={handleRoomCreated}
        currentUser={currentUser}
      />
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />
    </div>
  );
}
