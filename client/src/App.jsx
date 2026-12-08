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
} from 'lucide-react';
import RoomCard from './components/RoomCard';
import RoomModal from './components/RoomModal';
import AddRoomModal from './components/AddRoomModal';
import ExpenseLedger from './components/ExpenseLedger';
import AuthModal from './components/AuthModal';
import CompareModal from './components/CompareModal';

const AREAS = ['all', 'Ao Sen', 'Mộ Lao', 'Văn Quán', 'Chiến Thắng', 'Nguyễn Trãi'];

export default function App() {
  const [activeTab, setActiveTab] = useState('phong_tro'); // 'phong_tro' | 'o_ghep' | 'so_thu_chi'
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(false);

  // Filters v2.0
  const [area, setArea] = useState('all');
  const [search, setSearch] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [maxDistance, setMaxDistance] = useState('');
  const [amenity, setAmenity] = useState('all');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sortBy, setSortBy] = useState('newest');

  // Modals & Cross-module state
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
      if (exists) return prev.filter((r) => r._id !== room._id);
      if (prev.length >= 3) return [...prev.slice(1), room];
      return [...prev, room];
    });
  };

  const handleCreateLedgerFromRoom = (room) => {
    setSelectedRoom(null);
    setPrefillLedgerRoom(room);
    setActiveTab('so_thu_chi');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors">
      {/* Top Navbar - compact single row on 1280px+ */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 dark:border-slate-800 dark:bg-slate-900/95 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 py-2.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab('phong_tro');
              setArea('all');
              setSearch('');
              setMaxPrice('');
              setMaxDistance('');
              setAmenity('all');
              setOnlyAvailable(false);
            }}
            className="flex items-center gap-2 text-left cursor-pointer hover:opacity-90 transition-opacity shrink-0"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-600 text-white shadow-xs">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white leading-none">
                PTIT <span className="text-red-600 dark:text-red-500">Stay</span>
                <span className="ml-1.5 rounded bg-red-50 dark:bg-red-950/60 px-1.5 py-0.5 text-[10px] font-bold text-red-700 dark:text-red-300">
                  v2.0
                </span>
              </h1>
              <p className="hidden sm:block text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                Tìm trọ minh bạch &amp; Sổ thu chi Hà Đông
              </p>
            </div>
          </button>

          <nav className="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 p-1 shrink-0">
            <button
              onClick={() => setActiveTab('phong_tro')}
              className={`whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-semibold transition-all ${
                activeTab === 'phong_tro'
                  ? 'bg-white text-red-600 shadow-2xs dark:bg-slate-900 dark:text-red-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <Home className="w-4 h-4" />
              Tìm trọ
            </button>
            <button
              onClick={() => setActiveTab('o_ghep')}
              className={`whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-semibold transition-all ${
                activeTab === 'o_ghep'
                  ? 'bg-white text-red-600 shadow-2xs dark:bg-slate-900 dark:text-red-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <Users className="w-4 h-4" />
              Ở ghép
            </button>
            <button
              onClick={() => setActiveTab('so_thu_chi')}
              className={`whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-semibold transition-all ${
                activeTab === 'so_thu_chi'
                  ? 'bg-white text-red-600 shadow-2xs dark:bg-slate-900 dark:text-red-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <Receipt className="w-4 h-4" />
              Sổ thu chi
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              title={darkMode ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-400 dark:hover:bg-slate-700"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              onClick={() => (currentUser ? setIsAddOpen(true) : setIsAuthOpen(true))}
              className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-red-700"
            >
              <Plus className="w-4 h-4" />
              Đăng tin
            </button>

            {currentUser ? (
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800 px-2.5 py-1">
                <div className="text-right">
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-tight max-w-[120px] truncate">
                    {currentUser.name}
                  </p>
                  <p className="text-[10px] font-medium text-red-600 dark:text-red-400">
                    {currentUser.role === 'landlord' ? 'Chủ trọ' : currentUser.studentId}
                  </p>
                </div>
                <button
                  onClick={handleLogout}
                  title="Đăng xuất"
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setIsAuthOpen(true)}
                className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-800 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
              >
                <LogIn className="w-4 h-4" />
                Đăng nhập
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-20">
        {activeTab === 'so_thu_chi' ? (
          currentUser ? (
            <ExpenseLedger prefillRoom={prefillLedgerRoom} />
          ) : (
            <div className="mx-auto max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center shadow-xs my-8">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400">
                <Receipt className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-1">
                Vui lòng đăng nhập để xem Sổ thu chi
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
                Chỉ thành viên đã đăng nhập mới có thể xem và quản lý hóa đơn phòng trọ.
              </p>
              <button
                onClick={() => setIsAuthOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
              >
                <LogIn className="w-4 h-4" />
                Đăng nhập ngay
              </button>
            </div>
          )
        ) : (
          <div className="space-y-5">
            {/* Search & Multi-criteria Filter Bar v2.0 */}
            <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-3">
              <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
                <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Tìm theo tên đường, ngõ Ao Sen, Mộ Lao..."
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 pl-9 pr-3 py-2 text-sm focus:border-red-500 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-xl bg-slate-900 dark:bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 dark:hover:bg-red-700"
                  >
                    Tìm
                  </button>
                </form>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
                  {AREAS.map((a) => (
                    <button
                      key={a}
                      onClick={() => setArea(a)}
                      className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        area === a
                          ? 'bg-red-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                      }`}
                    >
                      {a === 'all' ? 'Tất cả Hà Đông' : a}
                    </button>
                  ))}
                </div>
              </div>

              {/* Advanced v2.0 Filters */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                <span className="inline-flex items-center gap-1 font-semibold text-slate-500 dark:text-slate-400 mr-1">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Lọc thông minh:
                </span>

                <select
                  aria-label="Ngân sách tối đa"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 py-1.5 font-medium"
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
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 py-1.5 font-medium"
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
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 py-1.5 font-medium"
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
                  className={`rounded-lg border px-2.5 py-1.5 font-semibold transition-colors ${
                    onlyAvailable
                      ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                      : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Chỉ phòng còn trống
                </button>

                <select
                  aria-label="Sắp xếp"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="ml-auto rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 py-1.5 font-medium"
                >
                  <option value="newest">Sắp xếp: Mặc định</option>
                  <option value="total_asc">Tổng chi phí: Thấp → Cao</option>
                  <option value="distance_asc">Gần PTIT nhất</option>
                  <option value="rating_desc">Review SV cao nhất</option>
                </select>
              </div>
            </div>

            {/* Room Grid - consistent 3 columns */}
            {loading ? (
              <p className="text-center text-sm text-slate-500 dark:text-slate-400 py-12">Đang tải danh sách...</p>
            ) : rooms.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
                Không tìm thấy phòng phù hợp bộ lọc hiện tại. Hãy thử nới lỏng ngân sách hoặc khu vực!
              </div>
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
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[94%] max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-4 py-3 shadow-lg flex items-center justify-between gap-3">
          <div className="text-xs">
            <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <GitCompare className="w-4 h-4 text-red-600" />
              Đang chọn so sánh {compareRooms.length}/3 phòng
            </p>
            <p className="text-slate-500 dark:text-slate-400 truncate max-w-xs sm:max-w-md">
              {compareRooms.map((r) => r.area).join(' • ')}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCompareRooms([])}
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Xóa
            </button>
            <button
              type="button"
              onClick={() => setIsCompareOpen(true)}
              className="rounded-xl bg-red-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
            >
              So sánh ngay
            </button>
          </div>
        </div>
      )}

      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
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
