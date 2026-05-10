const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(express.json({ limit: '10mb' })); // support base64 images if needed
app.use(cors());

// MongoDB Connection & Configuration
mongoose.set('bufferCommands', false); // Mongoose buyruqlari disconnected holatda qolib ketmasligi uchun

const localMongoURI = 'mongodb://localhost:27017/tezkor_yukchi';
const cloudMongoURI = 'mongodb+srv://ozodbekusmonqulov7777_db_user:auKevoO44jU2xnlP@cluster0.zpvm8ls.mongodb.net/tezkor_yukchi?retryWrites=true&w=majority&appName=Cluster0';

mongoose.connect(localMongoURI)
  .then(() => console.log('Lokal MongoDB muvaffaqiyatli ulandi!'))
  .catch(err => {
    console.warn('Lokal MongoDB ulanmadi (Ehtimol o\'chiq). Bulutli (Cloud) MongoDB Atlas bazasiga ulanilmoqda...');
    mongoose.connect(cloudMongoURI)
      .then(() => console.log('Bulutli (Cloud) MongoDB Atlas bazasiga muvaffaqiyatli ulandi! (Sizda lokal MongoDB o\'rnatilishi shart emas!)'))
      .catch(cloudErr => {
        console.error('Cloud MongoDB ulanishida xatolik:', cloudErr);
      });
  });

// Helper to normalize phone numbers to clean 12-digit string
function normalizePhone(phone) {
  if (!phone) return '';
  let cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 9) {
    cleaned = '998' + cleaned;
  }
  return cleaned;
}

// ==================== SCHEMAS & MODELS ====================

// User Schema
const UserSchema = new mongoose.Schema({
  phone_number: { type: String, required: true },
  password: { type: String, required: true },
  first_name: { type: String, default: '' },
  last_name: { type: String, default: '' },
  birth_date: { type: String, default: '' },
  passport_number: { type: String, default: '' },
  face_image: { type: String, default: null }, // base64 or URL
  role: { type: String, default: 'user' }, // 'user' yoki 'driver'
  car_number: { type: String, default: null },
  car_owner_name: { type: String, default: null },
  car_owner_phone: { type: String, default: null },
  pin_code: { type: String, default: null }
}, { timestamps: true });

UserSchema.index({ phone_number: 1, role: 1 }, { unique: true });

const User = mongoose.model('User', UserSchema);

// Cargo (Order) Schema
const CargoSchema = new mongoose.Schema({
  from_city: { type: String, required: true },
  to_city: { type: String, required: true },
  cargo_type: { type: String, required: true },
  cargo_weight: { type: String, required: true },
  proposed_price: { type: String, required: true },
  status: { type: String, default: 'pending' }, // 'pending', 'transit', 'completed'
  client_phone: { type: String, required: true },
  driver_name: { type: String, default: null },
  driver_phone: { type: String, default: null }
}, { timestamps: true });

const Cargo = mongoose.model('Cargo', CargoSchema);


// ==================== LOCAL FILESYSTEM SYNC UTILITIES ====================

/**
 * Creates/updates a physical profile folder for the user inside the local server directory.
 * Structure: users / [Haydovchi | Foydalanuvchi] / [Ism Familiya] / profile.json
 */
const saveUserToLocalFolder = (user) => {
  try {
    const baseDir = path.join(__dirname, 'users');
    if (!fs.existsSync(baseDir)) {
      fs.mkdirSync(baseDir, { recursive: true });
    }

    // Role mapping: 'driver' -> 'Haydovchi', 'user' -> 'Foydalanuvchi'
    const roleFolder = user.role === 'driver' ? 'Haydovchi' : 'Foydalanuvchi';
    const roleDir = path.join(baseDir, roleFolder);
    if (!fs.existsSync(roleDir)) {
      fs.mkdirSync(roleDir, { recursive: true });
    }

    // Folder named with First Name + Last Name
    const fullName = `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.phone_number;
    const userDir = path.join(roleDir, fullName);
    if (!fs.existsSync(userDir)) {
      fs.mkdirSync(userDir, { recursive: true });
    }

    // Prepare metadata json file
    const filePath = path.join(userDir, 'profile.json');
    const profileMeta = {
      id: user._id,
      first_name: user.first_name,
      last_name: user.last_name,
      phone_number: user.phone_number,
      birth_date: user.birth_date,
      passport_number: user.passport_number,
      face_image: user.face_image,
      role: user.role,
      car_number: user.car_number,
      car_owner_name: user.car_owner_name,
      car_owner_phone: user.car_owner_phone,
      pin_code: user.pin_code,
      created_at: user.createdAt || new Date().toISOString()
    };

    fs.writeFileSync(filePath, JSON.stringify(profileMeta, null, 2), 'utf8');
    console.log(`[Local Sync] physical folder created/updated: "${roleFolder}/${fullName}"`);
  } catch (err) {
    console.error('[Local Sync] error saving physical folder:', err);
  }
};

/**
 * Deletes the physical profile folder of a user inside the local server directory.
 */
const deleteUserLocalFolder = (user) => {
  try {
    if (!user) return;
    const baseDir = path.join(__dirname, 'users');
    const roleFolder = user.role === 'driver' ? 'Haydovchi' : 'Foydalanuvchi';
    const fullName = `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.phone_number;
    const userDir = path.join(baseDir, roleFolder, fullName);

    if (fs.existsSync(userDir)) {
      fs.rmSync(userDir, { recursive: true, force: true });
      console.log(`[Local Sync] physical folder deleted: "${roleFolder}/${fullName}"`);
    }
  } catch (err) {
    console.error('[Local Sync] error deleting physical folder:', err);
  }
};


// ==================== USER API ENDPOINTS ====================

// Register User
app.post('/api/register', async (req, res) => {
  try {
    const { phone_number, role } = req.body;
    const cleanPhone = normalizePhone(phone_number);
    req.body.phone_number = cleanPhone;

    const existingUser = await User.findOne({ phone_number: cleanPhone, role });
    if (existingUser) {
      return res.status(400).json({ error: "Siz ushbu raqam orqali ushbu rolda allaqachon ro'yxatdan o'tgansiz" });
    }

    const user = new User(req.body);
    await user.save();

    // Mirror to physical folder structure
    saveUserToLocalFolder(user);

    res.status(201).json(user);
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: "Ro'yxatdan o'tishda xatolik yuz berdi" });
  }
});

// Login User
app.post('/api/login', async (req, res) => {
  try {
    const { phone_number, password, role } = req.body;
    const cleanPhone = normalizePhone(phone_number);

    const query = { phone_number: cleanPhone, password };
    if (role) {
      query.role = role;
    }
    const user = await User.findOne(query);
    if (!user) {
      return res.status(400).json({ error: "Telefon raqami yoki parol noto'g'ri" });
    }
    res.json(user);
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: "Tizimga kirishda xatolik yuz berdi" });
  }
});

// Get User by Phone
app.get('/api/users/:phone', async (req, res) => {
  try {
    const cleanPhone = normalizePhone(req.params.phone);
    const user = await User.findOne({ phone_number: cleanPhone });
    if (!user) {
      return res.status(404).json({ error: "Foydalanuvchi topilmadi" });
    }
    res.json(user);
  } catch (err) {
    console.error('Get user error:', err);
    res.status(500).json({ error: "Ma'lumotlarni yuklashda xatolik" });
  }
});

// Get All Users under the Same Phone Number
app.get('/api/users/by-phone/:phone', async (req, res) => {
  try {
    const cleanPhone = normalizePhone(req.params.phone);
    const users = await User.find({ phone_number: cleanPhone });
    res.json(users);
  } catch (err) {
    console.error('Get users by phone error:', err);
    res.status(500).json({ error: "Ma'lumotlarni yuklashda xatolik" });
  }
});

// Update User (Profile fields, PIN, role switch)
app.put('/api/users/:phone', async (req, res) => {
  try {
    const cleanPhone = normalizePhone(req.params.phone);
    if (req.body.phone_number) {
      req.body.phone_number = normalizePhone(req.body.phone_number);
    }

    // Get the previous user state first to see if role is changing
    const oldUser = await User.findOne({ phone_number: cleanPhone });

    const updatedUser = await User.findOneAndUpdate(
      { phone_number: cleanPhone },
      { $set: req.body },
      { new: true }
    );

    if (!updatedUser) {
      return res.status(404).json({ error: "Foydalanuvchi topilmadi" });
    }

    // If role changed or user changed their name, delete the old local folder first to keep it clean
    if (oldUser) {
      const oldFullName = `${oldUser.first_name || ''} ${oldUser.last_name || ''}`.trim() || oldUser.phone_number;
      const newFullName = `${updatedUser.first_name || ''} ${updatedUser.last_name || ''}`.trim() || updatedUser.phone_number;
      
      if (oldUser.role !== updatedUser.role || oldFullName !== newFullName) {
        deleteUserLocalFolder(oldUser);
      }
    }

    // Mirror to physical folder structure
    saveUserToLocalFolder(updatedUser);

    res.json(updatedUser);
  } catch (err) {
    console.error('Update user error:', err);
    res.status(500).json({ error: "Profilni yangilashda xatolik yuz berdi" });
  }
});

// Delete User Account
app.delete('/api/users/:phone', async (req, res) => {
  try {
    const cleanPhone = normalizePhone(req.params.phone);
    const deletedUser = await User.findOneAndDelete({ phone_number: cleanPhone });
    if (!deletedUser) {
      return res.status(404).json({ error: "Foydalanuvchi topilmadi" });
    }

    // Delete mirrored local folder structure
    deleteUserLocalFolder(deletedUser);

    res.json({ message: "Hisob muvaffaqiyatli o'chirildi" });
  } catch (err) {
    console.error('Delete user error:', err);
    res.status(500).json({ error: "Hisobni o'chirishda xatolik yuz berdi" });
  }
});


// ==================== CARGO API ENDPOINTS ====================

// Create Cargo Order
app.post('/api/cargoes', async (req, res) => {
  try {
    const cargo = new Cargo(req.body);
    await cargo.save();
    res.status(201).json(cargo);
  } catch (err) {
    console.error('Create cargo error:', err);
    res.status(500).json({ error: "Buyurtma yaratishda xatolik yuz berdi" });
  }
});

// Get Cargoes (with optional filters: status, client_phone, driver_phone)
app.get('/api/cargoes', async (req, res) => {
  try {
    const { status, client_phone, driver_phone } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (client_phone) filter.client_phone = client_phone;
    if (driver_phone) filter.driver_phone = driver_phone;

    const cargoes = await Cargo.find(filter).sort({ createdAt: -1 });
    res.json(cargoes);
  } catch (err) {
    console.error('Get cargoes error:', err);
    res.status(500).json({ error: "Yuklarni yuklashda xatolik yuz berdi" });
  }
});

// Update Cargo (e.g. status transition, accept cargo, complete trip)
app.put('/api/cargoes/:id', async (req, res) => {
  try {
    const updatedCargo = await Cargo.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true }
    );
    if (!updatedCargo) {
      return res.status(404).json({ error: "Yuk buyurtmasi topilmadi" });
    }
    res.json(updatedCargo);
  } catch (err) {
    console.error('Update cargo error:', err);
    res.status(500).json({ error: "Buyurtmani yangilashda xatolik yuz berdi" });
  }
});


// Start Server
const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server ${PORT}-portda muvaffaqiyatli ishga tushdi!`);
});
