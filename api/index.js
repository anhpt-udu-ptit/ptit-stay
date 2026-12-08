require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const crypto = require('crypto');
const Room = require('./models/Room');
const Expense = require('./models/Expense');
const User = require('./models/User');
const { initialRooms, initialExpenses } = require('./seedData');

const app = express();
app.use(cors());
app.use(express.json());

const STUDENT_ID_REGEX = /^B\d{2}[A-Z]{4}\d{3}$/;
const PHONE_REGEX = /^0\d{9}$/;

function hashPassword(pw) {
  return crypto.createHash('sha256').update(String(pw)).digest('hex');
}

// In-memory fallback store when MONGODB_URI is not configured
let memoryRooms = [...initialRooms];
let memoryExpenses = [...initialExpenses];
let memoryUsers = [
  {
    _id: 'user-demo',
    name: 'Nguyễn Văn An',
    role: 'student',
    studentId: 'B24DCCN001',
    phone: '0912345001',
    passwordHash: hashPassword('123456'),
  },
  {
    _id: 'landlord-demo',
    name: 'Anh Minh (Chủ trọ Ao Sen)',
    role: 'landlord',
    studentId: '0987654321',
    phone: '0987654321',
    passwordHash: hashPassword('123456'),
  },
];
let isMongoConnected = false;

async function connectDB() {
  if (isMongoConnected) return true;
  const uri = process.env.MONGODB_URI;
  if (!uri || uri.includes('<username>')) {
    return false;
  }
  try {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    }
    isMongoConnected = mongoose.connection.readyState === 1;
    if (isMongoConnected) {
      const roomCount = await Room.countDocuments();
      if (roomCount === 0) {
        await Room.insertMany(
          initialRooms.map(({ _id, reviews, ...rest }) => ({
            ...rest,
            reviews: (reviews || []).map(({ _id: revId, ...rev }) => rev),
          }))
        );
      }
      const expCount = await Expense.countDocuments();
      if (expCount === 0) {
        await Expense.insertMany(initialExpenses.map(({ _id, ...rest }) => rest));
      }
      const demoUser = await User.findOne({ studentId: 'B24DCCN001' });
      if (!demoUser) {
        await User.create({
          name: 'Nguyễn Văn An',
          role: 'student',
          studentId: 'B24DCCN001',
          phone: '0912345001',
          passwordHash: hashPassword('123456'),
        });
      }
      const demoLandlord = await User.findOne({ studentId: '0987654321' });
      if (!demoLandlord) {
        await User.create({
          name: 'Anh Minh (Chủ trọ Ao Sen)',
          role: 'landlord',
          studentId: '0987654321',
          phone: '0987654321',
          passwordHash: hashPassword('123456'),
        });
      }
    }
    return isMongoConnected;
  } catch (err) {
    console.warn('MongoDB connection failed, using in-memory fallback:', err.message);
    return false;
  }
}

function calcEstimatedTotal(room) {
  const u = room.utilityCosts || {};
  const electric = (Number(u.electricPerKwh) || 3800) * 80; // uoc tinh 80 kWh/thang
  const water = Number(u.waterFee) || 0;
  const internet = Number(u.internetFee) || 0;
  const parking = Number(u.parkingFee) || 0;
  return Number(room.price || 0) + electric + water + internet + parking;
}

function enrichRooms(rooms) {
  const byGroup = {};
  rooms.forEach((r) => {
    const key = `${r.type}__${r.area}`;
    if (!byGroup[key]) byGroup[key] = [];
    byGroup[key].push(Number(r.price || 0));
  });
  const avgMap = {};
  Object.entries(byGroup).forEach(([k, arr]) => {
    avgMap[k] = arr.reduce((s, v) => s + v, 0) / arr.length;
  });

  return rooms.map((raw) => {
    const r = typeof raw.toObject === 'function' ? raw.toObject() : { ...raw };
    const estimatedTotalMonthly = calcEstimatedTotal(r);
    const groupAvg = avgMap[`${r.type}__${r.area}`] || r.price;
    const diffRatio = groupAvg > 0 ? Math.abs(r.price - groupAvg) / groupAvg : 0;
    const priceWarning = diffRatio > 0.3;
    return {
      ...r,
      estimatedTotalMonthly,
      priceWarning,
      verificationLevel:
        r.verificationLevel || (r.reviews && r.reviews.length > 0 ? 'student_verified' : 'unverified'),
      status: r.status || 'available',
    };
  });
}

app.get('/api/health', async (req, res) => {
  const db = await connectDB();
  res.json({ status: 'ok', database: db ? 'mongodb' : 'in-memory-demo' });
});

// ==================== AUTH (SINH VIÊN PTIT & CHỦ NHÀ TRỌ) ====================

app.post('/api/auth/register', async (req, res) => {
  const { name, studentId, password, role = 'student' } = req.body;
  if (!name || !studentId || !password) {
    return res.status(400).json({ error: 'Vui lòng nhập đầy đủ họ tên, mã định danh và mật khẩu' });
  }
  const normalizedId = studentId.trim().toUpperCase();
  if (role === 'student' && !STUDENT_ID_REGEX.test(normalizedId)) {
    return res.status(400).json({ error: 'Mã sinh viên PTIT không hợp lệ (VD đúng: B24DCCN001)' });
  }
  if (role === 'landlord' && !PHONE_REGEX.test(normalizedId)) {
    return res.status(400).json({ error: 'Số điện thoại chủ trọ phải gồm 10 chữ số bắt đầu bằng 0' });
  }

  const passwordHash = hashPassword(password);
  const useDb = await connectDB();

  if (useDb) {
    const existing = await User.findOne({ studentId: normalizedId });
    if (existing) {
      return res.status(409).json({ error: 'Tài khoản này đã được đăng ký' });
    }
    const user = await User.create({
      name: name.trim(),
      role,
      studentId: normalizedId,
      phone: role === 'landlord' ? normalizedId : '',
      passwordHash,
    });
    return res.status(201).json({
      user: { name: user.name, studentId: user.studentId, role: user.role },
      token: `ptit-${user._id}`,
    });
  }

  if (memoryUsers.some((u) => u.studentId === normalizedId)) {
    return res.status(409).json({ error: 'Tài khoản này đã được đăng ký' });
  }
  const newUser = {
    _id: `user-${Date.now()}`,
    name: name.trim(),
    role,
    studentId: normalizedId,
    phone: role === 'landlord' ? normalizedId : '',
    passwordHash,
  };
  memoryUsers.push(newUser);
  res.status(201).json({
    user: { name: newUser.name, studentId: newUser.studentId, role: newUser.role },
    token: `ptit-${newUser._id}`,
  });
});

app.post('/api/auth/login', async (req, res) => {
  const { studentId, password } = req.body;
  if (!studentId || !password) {
    return res.status(400).json({ error: 'Vui lòng nhập mã định danh và mật khẩu' });
  }
  const normalizedId = studentId.trim().toUpperCase();
  const passwordHash = hashPassword(password);
  const useDb = await connectDB();

  if (useDb) {
    const user = await User.findOne({ studentId: normalizedId, passwordHash });
    if (!user) {
      return res.status(401).json({ error: 'Sai mã sinh viên / SĐT hoặc mật khẩu' });
    }
    return res.json({
      user: { name: user.name, studentId: user.studentId, role: user.role || 'student' },
      token: `ptit-${user._id}`,
    });
  }

  const user = memoryUsers.find((u) => u.studentId === normalizedId && u.passwordHash === passwordHash);
  if (!user) {
    return res.status(401).json({ error: 'Sai mã sinh viên / SĐT hoặc mật khẩu' });
  }
  res.json({
    user: { name: user.name, studentId: user.studentId, role: user.role || 'student' },
    token: `ptit-${user._id}`,
  });
});

// ==================== ROOMS & ROOMMATES ====================

app.get('/api/rooms', async (req, res) => {
  const { type, area, search, maxPrice, maxDistance, amenity, onlyAvailable, sort } = req.query;
  const useDb = await connectDB();

  let rawRooms = [];
  if (useDb) {
    rawRooms = await Room.find({}).sort({ createdAt: -1 });
  } else {
    rawRooms = [...memoryRooms];
  }

  let results = enrichRooms(rawRooms);

  if (type && type !== 'all') results = results.filter((r) => r.type === type);
  if (area && area !== 'all') results = results.filter((r) => r.area === area);
  if (maxPrice) results = results.filter((r) => r.estimatedTotalMonthly <= Number(maxPrice));
  if (maxDistance) results = results.filter((r) => Number(r.distanceMeters || 500) <= Number(maxDistance));
  if (onlyAvailable === 'true') results = results.filter((r) => r.status === 'available');
  if (amenity && amenity !== 'all') {
    results = results.filter((r) => Array.isArray(r.amenities) && r.amenities.includes(amenity));
  }
  if (search) {
    const q = search.toLowerCase();
    results = results.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.address.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q)
    );
  }

  if (sort === 'total_asc') {
    results.sort((a, b) => a.estimatedTotalMonthly - b.estimatedTotalMonthly);
  } else if (sort === 'price_asc') {
    results.sort((a, b) => a.price - b.price);
  } else if (sort === 'distance_asc') {
    results.sort((a, b) => Number(a.distanceMeters || 9999) - Number(b.distanceMeters || 9999));
  } else if (sort === 'rating_desc') {
    const avg = (r) =>
      r.reviews && r.reviews.length
        ? r.reviews.reduce((s, x) => s + x.rating, 0) / r.reviews.length
        : 0;
    results.sort((a, b) => avg(b) - avg(a));
  }

  res.json(results);
});

app.post('/api/rooms', async (req, res) => {
  const {
    title,
    type = 'phong_tro',
    area = 'Ao Sen',
    address,
    price,
    distanceMeters = 500,
    utilityCosts = {},
    amenities = [],
    description = '',
    contactName,
    contactZalo,
    posterRole = 'student',
  } = req.body;

  const u = {
    electricPerKwh: Number(utilityCosts.electricPerKwh ?? 3800),
    waterFee: Number(utilityCosts.waterFee ?? 80000),
    internetFee: Number(utilityCosts.internetFee ?? 100000),
    parkingFee: Number(utilityCosts.parkingFee ?? 0),
  };
  const utilitiesText = `Điện ${(u.electricPerKwh / 1000).toFixed(1)}k/số, Nước ${Math.round(
    u.waterFee / 1000
  )}k/th, Wifi ${Math.round(u.internetFee / 1000)}k${u.parkingFee ? `, Xe ${Math.round(u.parkingFee / 1000)}k` : ', Gửi xe free'}`;
  const meters = Number(distanceMeters) || 500;
  const verificationLevel = posterRole === 'landlord' ? 'landlord_verified' : 'unverified';

  const docPayload = {
    title,
    type,
    area,
    address,
    price: Number(price),
    distanceMeters: meters,
    distanceToPTIT: `${meters}m (~${Math.max(1, Math.round(meters / 75))} phút đi bộ)`,
    utilityCosts: u,
    utilities: req.body.utilities || utilitiesText,
    amenities,
    description,
    contactName,
    contactZalo,
    verificationLevel,
    verifiedByPTIT: false,
    status: 'available',
    reportsCount: 0,
    bookings: [],
    reviews: [],
  };

  const useDb = await connectDB();
  if (useDb) {
    const created = await Room.create(docPayload);
    return res.status(201).json(enrichRooms([created])[0]);
  }
  const newRoom = {
    _id: `room-${Date.now()}`,
    ...docPayload,
    createdAt: new Date().toISOString(),
  };
  memoryRooms.unshift(newRoom);
  res.status(201).json(enrichRooms([newRoom])[0]);
});

app.patch('/api/rooms/:id/status', async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  if (!['available', 'rented'].includes(status)) {
    return res.status(400).json({ error: 'Trạng thái không hợp lệ' });
  }
  const useDb = await connectDB();
  if (useDb) {
    const room = await Room.findByIdAndUpdate(id, { status }, { new: true });
    if (!room) return res.status(404).json({ error: 'Không tìm thấy phòng' });
    return res.json(enrichRooms([room])[0]);
  }
  const room = memoryRooms.find((r) => r._id === id);
  if (!room) return res.status(404).json({ error: 'Không tìm thấy phòng' });
  room.status = status;
  res.json(enrichRooms([room])[0]);
});

app.post('/api/rooms/:id/report', async (req, res) => {
  const { id } = req.params;
  const useDb = await connectDB();
  if (useDb) {
    const room = await Room.findByIdAndUpdate(id, { $inc: { reportsCount: 1 } }, { new: true });
    if (!room) return res.status(404).json({ error: 'Không tìm thấy phòng' });
    return res.json(enrichRooms([room])[0]);
  }
  const room = memoryRooms.find((r) => r._id === id);
  if (!room) return res.status(404).json({ error: 'Không tìm thấy phòng' });
  room.reportsCount = (room.reportsCount || 0) + 1;
  res.json(enrichRooms([room])[0]);
});

app.post('/api/rooms/:id/bookings', async (req, res) => {
  const { id } = req.params;
  const { name, phone, date, note = '' } = req.body;
  if (!name || !phone || !date) {
    return res.status(400).json({ error: 'Vui lòng nhập họ tên, SĐT và thời gian hẹn xem' });
  }
  const useDb = await connectDB();
  if (useDb) {
    const room = await Room.findById(id);
    if (!room) return res.status(404).json({ error: 'Không tìm thấy phòng' });
    room.bookings.unshift({ name, phone, date, note });
    await room.save();
    return res.status(201).json(enrichRooms([room])[0]);
  }
  const room = memoryRooms.find((r) => r._id === id);
  if (!room) return res.status(404).json({ error: 'Không tìm thấy phòng' });
  room.bookings = room.bookings || [];
  room.bookings.unshift({ _id: `bk-${Date.now()}`, name, phone, date, note, createdAt: new Date().toISOString() });
  res.status(201).json(enrichRooms([room])[0]);
});

app.post('/api/rooms/:id/reviews', async (req, res) => {
  const { id } = req.params;
  const { author, studentId, rating, comment } = req.body;
  const useDb = await connectDB();

  if (useDb) {
    const room = await Room.findById(id);
    if (!room) return res.status(404).json({ error: 'Không tìm thấy phòng' });
    room.reviews.unshift({ author, studentId, rating: Number(rating), comment });
    room.verificationLevel = 'student_verified';
    room.verifiedByPTIT = true;
    await room.save();
    return res.status(201).json(enrichRooms([room])[0]);
  }

  const room = memoryRooms.find((r) => r._id === id);
  if (!room) return res.status(404).json({ error: 'Không tìm thấy phòng' });
  room.reviews.unshift({
    _id: `rev-${Date.now()}`,
    author,
    studentId: studentId || 'B24DCCNxxx',
    rating: Number(rating),
    comment,
    createdAt: new Date().toISOString(),
  });
  room.verificationLevel = 'student_verified';
  room.verifiedByPTIT = true;
  res.status(201).json(enrichRooms([room])[0]);
});

// ==================== EXPENSE LEDGER (SỔ THU CHI) ====================

app.get('/api/expenses', async (req, res) => {
  const roomCode = (req.query.roomCode || 'P302-AOSEN').trim().toUpperCase();
  const useDb = await connectDB();

  if (useDb) {
    const expenses = await Expense.find({ roomCode }).sort({ createdAt: -1 });
    return res.json(expenses);
  }

  const results = memoryExpenses.filter((e) => e.roomCode.toUpperCase() === roomCode);
  res.json(results);
});

app.post('/api/expenses', async (req, res) => {
  const payload = {
    ...req.body,
    roomCode: (req.body.roomCode || 'P302-AOSEN').trim().toUpperCase(),
    totalAmount: Number(req.body.totalAmount),
    meterOld: req.body.meterOld !== undefined && req.body.meterOld !== '' ? Number(req.body.meterOld) : null,
    meterNew: req.body.meterNew !== undefined && req.body.meterNew !== '' ? Number(req.body.meterNew) : null,
    unitPrice: req.body.unitPrice !== undefined && req.body.unitPrice !== '' ? Number(req.body.unitPrice) : null,
    settledBy: req.body.settledBy || [req.body.paidBy],
  };
  const useDb = await connectDB();

  if (useDb) {
    const expense = await Expense.create(payload);
    return res.status(201).json(expense);
  }

  const newExp = {
    _id: `exp-${Date.now()}`,
    ...payload,
    createdAt: new Date().toISOString(),
  };
  memoryExpenses.unshift(newExp);
  res.status(201).json(newExp);
});

app.patch('/api/expenses/:id/toggle-settle', async (req, res) => {
  const { id } = req.params;
  const { member } = req.body;
  const useDb = await connectDB();

  if (useDb) {
    const exp = await Expense.findById(id);
    if (!exp) return res.status(404).json({ error: 'Không tìm thấy khoản chi' });
    const exists = exp.settledBy.includes(member);
    exp.settledBy = exists
      ? exp.settledBy.filter((m) => m !== member)
      : [...exp.settledBy, member];
    await exp.save();
    return res.json(exp);
  }

  const exp = memoryExpenses.find((e) => e._id === id);
  if (!exp) return res.status(404).json({ error: 'Không tìm thấy khoản chi' });
  const exists = exp.settledBy.includes(member);
  exp.settledBy = exists
    ? exp.settledBy.filter((m) => m !== member)
    : [...exp.settledBy, member];
  res.json(exp);
});

app.delete('/api/expenses/:id', async (req, res) => {
  const { id } = req.params;
  const useDb = await connectDB();

  if (useDb) {
    await Expense.findByIdAndDelete(id);
    return res.json({ deleted: true });
  }

  memoryExpenses = memoryExpenses.filter((e) => e._id !== id);
  res.json({ deleted: true });
});

if (require.main === module) {
  const PORT = process.env.PORT || 5001;
  app.listen(PORT, () => {
    console.log(`PTIT Stay API running on http://localhost:${PORT}`);
  });
}

module.exports = app;
