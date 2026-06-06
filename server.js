const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: 'dnyohpsic',
  api_key: '953343216725391',
  api_secret: 'iF4hHlfBaYj-3Ntk34ke0iK0ScI'
});
const app = express();
app.use(express.json({ limit: '50mb' })); // support base64 images if needed
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(cors());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// MongoDB Connection & Configuration
// BufferCommands default holatida qoldiriladi, ulanishgacha kelgan xabarlar asrab turiladi
mongoose.set('bufferCommands', true);

const cloudMongoURI = 'mongodb+srv://ozodbekusmonqulov7777_db_user:auKevoO44jU2xnlP@cluster0.zpvm8ls.mongodb.net/tezkor_yukchi?retryWrites=true&w=majority&appName=Cluster0';

mongoose.connect(cloudMongoURI)
  .then(() => console.log('Bulutli (Cloud) MongoDB Atlas bazasiga muvaffaqiyatli ulandi!'))
  .catch(cloudErr => {
    console.error('Cloud MongoDB ulanishida xatolik:', cloudErr);
  });

// Helper to normalize phone numbers to clean 12-digit string
function normalizePhone(phone) {
  if (!phone) return '';
  if (phone === 'support') return 'support';
  let cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 9) {
    cleaned = '998' + cleaned;
  }
  return cleaned;
}

// ==================== SCHEMAS & MODELS ====================

// Counter Schema for Sequential IDs
const CounterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 }
});
const Counter = mongoose.model('Counter', CounterSchema);

// User Schema
const UserSchema = new mongoose.Schema({
  short_id: { type: String, default: null }, // e.g. "01", "02"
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
  pin_code: { type: String, default: null },
  is_online: { type: Boolean, default: false },
  last_seen: { type: Date, default: Date.now }
}, { timestamps: true });

UserSchema.pre('save', async function() {
  if (this.isNew && this.role === 'user') {
    try {
      const counter = await Counter.findByIdAndUpdate(
        {_id: 'userid'}, 
        {$inc: { seq: 1 }}, 
        {new: true, upsert: true}
      );
      this.short_id = counter.seq.toString().padStart(2, '0');
    } catch (err) {
      console.error('Error generating short_id:', err);
    }
  }
});

UserSchema.index({ phone_number: 1, role: 1 }, { unique: true });

// Auto-drop the old unique index on phone_number if it exists
mongoose.connection.once('open', async () => {
  try {
    await mongoose.connection.db.collection('users').dropIndex('phone_number_1');
    console.log('Dropped old phone_number_1 index');
  } catch (err) {
    // Ignore if it doesn't exist
  }
});

const User = mongoose.model('User', UserSchema);

// Admin Schema for Support App authentication
const AdminSchema = new mongoose.Schema({
  phone_number: { type: String, required: true },
  password: { type: String, required: true },
  name: { type: String, default: 'Support Admin' },
  role: { type: String, default: 'support_admin' }
});
const Admin = mongoose.model('Admin', AdminSchema, 'admins');

// Cargo (Order) Schema
const CargoSchema = new mongoose.Schema({
  from_city: { type: String, required: true },
  to_city: { type: String, required: true },
  cargo_type: { type: String, required: true },
  cargo_weight: { type: String, required: true },
  proposed_price: { type: String, required: true },
  status: { type: String, default: 'pending' }, // 'pending', 'transit', 'completed'
  client_phone: { type: String, required: true },
  recipient_phone: { type: String, default: null },
  client_name: { type: String, default: null },
  client_first_name: { type: String, default: null },
  client_last_name: { type: String, default: null },
  driver_name: { type: String, default: null },
  driver_phone: { type: String, default: null },
  driver_first_name: { type: String, default: null },
  driver_last_name: { type: String, default: null },
  driver_car_number: { type: String, default: null },
  driver_car_model: { type: String, default: null },
  driver_car_type: { type: String, default: null },
  images: { type: [String], default: [] },
  review_rating: { type: Number, default: null },
  review_text: { type: String, default: null },
  review_is_anonymous: { type: Boolean, default: false },
  is_deleted: { type: Boolean, default: false }
}, { timestamps: true });


const Cargo = mongoose.model('Cargo', CargoSchema);

// Message Schema for dynamic, persistent chat syncing
const UserMessageSchema = new mongoose.Schema({
  chatId: { type: String, required: true },
  senderPhone: { type: String, required: true },
  senderName: { type: String, required: true },
  receiverPhone: { type: String, required: true },
  receiverName: { type: String, required: true },
  text: { type: String, default: '' },
  media: { type: Array, default: [] },
  unread: { type: Boolean, default: true },
  language: { type: String, default: '' }
}, { timestamps: true });

const UserMessage = mongoose.model('UserMessage', UserMessageSchema, 'usersmessages');

const SupportMessageSchema = new mongoose.Schema({
  chatId: { type: String, required: true },
  senderPhone: { type: String, required: true },
  senderName: { type: String, required: true },
  receiverPhone: { type: String, required: true },
  receiverName: { type: String, required: true },
  text: { type: String, default: '' },
  media: { type: Array, default: [] },
  unread: { type: Boolean, default: true },
  language: { type: String, default: '' }
}, { timestamps: true });

const SupportMessage = mongoose.model('SupportMessage', SupportMessageSchema, 'supportmessages');

// UserDevice Schema for tracking active sessions and device eviction/block
const UserDeviceSchema = new mongoose.Schema({
  phone_number: { type: String, required: true },
  deviceId: { type: String, required: true },
  device_name: { type: String, default: '' },
  os_version: { type: String, default: '' },
  ip_address: { type: String, default: '' },
  location: { type: String, default: '' },
  is_blocked: { type: Boolean, default: false },
  is_logged_out: { type: Boolean, default: false },
  is_frozen: { type: Boolean, default: false },
  last_login: { type: Date, default: Date.now }
}, { timestamps: true });

UserDeviceSchema.index({ phone_number: 1, deviceId: 1 }, { unique: true });
const UserDevice = mongoose.model('UserDevice', UserDeviceSchema);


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
    res.status(500).json({ error: "Ro'yxatdan o'tishda xatolik yuz berdi: " + err.message });
  }
});

// Login User
app.post('/api/login', async (req, res) => {
  try {
    const { phone_number, password, role } = req.body;
    const cleanPhone = normalizePhone(phone_number);

    const phoneVariants = [cleanPhone, '+' + cleanPhone, '998' + cleanPhone.slice(-9)];

    // First, try to find the user with the EXACT role requested
    let user = await User.findOne({
      phone_number: { $in: phoneVariants },
      password: password,
      role: role
    });

    if (!user) {
      // Check if they exist under the other role to give a better error message
      const otherRoleUser = await User.findOne({
        phone_number: { $in: phoneVariants },
        password: password
      });

      if (otherRoleUser) {
        return res.status(400).json({ error: "Siz bu raqam orqali ushbu rolda ro'yxatdan o'tmagansiz" });
      } else {
        return res.status(400).json({ error: "Telefon raqami yoki parol noto'g'ri" });
      }
    }

    res.json(user);
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: "Tizimga kirishda xatolik yuz berdi" });
  }
});

// Admin Login Route for Support App
app.post('/api/admin/login', async (req, res) => {
  try {
    const { phone_number, password } = req.body;
    const cleanPhone = normalizePhone(phone_number);
    const phoneVariants = [cleanPhone, '+' + cleanPhone, '998' + cleanPhone.slice(-9)];
    
    const adminUser = await Admin.findOne({
      phone_number: { $in: phoneVariants },
      password: password
    });

    if (!adminUser) {
      return res.status(400).json({ error: "Siz bu rolda mavjud emassiz yoki parol noto'g'ri!" });
    }
    
    res.json({
      success: true,
      _id: adminUser._id,
      phone_number: adminUser.phone_number,
      name: adminUser.name,
      role: adminUser.role,
      access: adminUser._id // backward compatibility with JWT expectation
    });
  } catch (err) {
    console.error('Admin Login error:', err);
    res.status(500).json({ error: "Admin tizimiga kirishda xatolik yuz berdi" });
  }
});


// Get User by Phone
app.get('/api/users/:phone', async (req, res) => {
  try {
    const cleanPhone = normalizePhone(req.params.phone);
    const user = await User.findOne({ phone_number: { $in: [cleanPhone, '+' + cleanPhone] } });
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
    const users = await User.find({ phone_number: { $in: [cleanPhone, '+' + cleanPhone] } });
    res.json(users);
  } catch (err) {
    console.error('Get users by phone error:', err);
    res.status(500).json({ error: "Ma'lumotlarni yuklashda xatolik" });
  }
});

// Get All Users (Admin view for Django sync)
app.get('/api/admin/users', async (req, res) => {
  try {
    const users = await User.find({}).sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    console.error('Get all users error:', err);
    res.status(500).json({ error: "Foydalanuvchilarni yuklashda xatolik" });
  }
});

// Admin update cargo status (Django integration)
app.post('/api/admin/cargoes/update-status', async (req, res) => {
  try {
    const { client_phone, proposed_price, from_city, to_city, status, driver_name, driver_phone } = req.body;
    const cleanPhone = normalizePhone(client_phone);
    
    const cargo = await Cargo.findOneAndUpdate(
      { 
        client_phone: { $in: [cleanPhone, '+' + cleanPhone] },
        proposed_price,
        from_city,
        to_city
      },
      { 
        $set: { 
          status,
          driver_name: driver_name || null,
          driver_phone: driver_phone || null
        } 
      },
      { new: true }
    );
    if (!cargo) {
      return res.status(404).json({ error: "Yuk buyurtmasi topilmadi" });
    }
    res.json({ success: true, cargo });
  } catch (err) {
    console.error('Admin update status error:', err);
    res.status(500).json({ error: err.message });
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
    const oldUser = await User.findOne({ phone_number: { $in: [cleanPhone, '+' + cleanPhone] } });

    const updatedUser = await User.findOneAndUpdate(
      { phone_number: { $in: [cleanPhone, '+' + cleanPhone] } },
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
    const deletedUser = await User.findOneAndDelete({ phone_number: { $in: [cleanPhone, '+' + cleanPhone] } });
    if (!deletedUser) {
      return res.status(404).json({ error: "Foydalanuvchi topilmadi" });
    }

    // Delete mirrored local folder structure
    deleteUserLocalFolder(deletedUser);

    // Also delete any associated user devices
    await UserDevice.deleteMany({ phone_number: { $in: [cleanPhone, '+' + cleanPhone] } });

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
    const cargoData = { ...req.body };
    
    // Automatically retrieve and save the client's up-to-date registered name from User profile
    if (cargoData.client_phone) {
      const cleanPhone = normalizePhone(cargoData.client_phone);
      const clientUser = await User.findOne({ phone_number: { $in: [cleanPhone, '+' + cleanPhone] }, role: 'user' }).lean();
      if (clientUser) {
        cargoData.client_name = `${clientUser.first_name || ''} ${clientUser.last_name || ''}`.trim() || cargoData.client_name;
        cargoData.client_first_name = clientUser.first_name || cargoData.client_first_name;
        cargoData.client_last_name = clientUser.last_name || cargoData.client_last_name;
      }
    }

    // Process Base64 images into Cloudinary URLs or Local Fallback
    if (cargoData.images && Array.isArray(cargoData.images)) {
      const processedImages = [];
      for (let i = 0; i < cargoData.images.length; i++) {
        let img = cargoData.images[i];
        if (img && typeof img === 'string' && img.startsWith('data:image')) {
          try {
            const result = await cloudinary.uploader.upload(img, {
              folder: 'tezkor_yukchi/cargoes',
              resource_type: 'image'
            });
            processedImages.push(result.secure_url);
          } catch (uploadError) {
            console.error('Cloudinary upload error, falling back to local storage:', uploadError);
            try {
              const base64Data = img.replace(/^data:image\/\w+;base64,/, "");
              const buffer = Buffer.from(base64Data, 'base64');
              const fileName = `cargo_${Date.now()}_${i}.jpg`;
              const filePath = path.join(__dirname, 'uploads', fileName);
              if (!fs.existsSync(path.join(__dirname, 'uploads'))) {
                fs.mkdirSync(path.join(__dirname, 'uploads'), { recursive: true });
              }
              fs.writeFileSync(filePath, buffer);
              processedImages.push(`/uploads/${fileName}`);
            } catch (fsError) {
              console.error('Local fallback error:', fsError);
              processedImages.push(img); // Last resort: keep raw base64 string
            }
          }
        } else if (img) {
          processedImages.push(img); // Keep untouched if it's already a URL
        }
      }
      cargoData.images = processedImages;
    }

    const cargo = new Cargo(cargoData);
    await cargo.save();
    res.status(201).json(cargo);
  } catch (err) {
    console.error('Create cargo error:', err);
    res.status(500).json({ error: "Buyurtma yaratishda xatolik yuz berdi" });
  }
});

// Get Cargoes (with optional filters: status, client_phone, driver_phone, all)
app.get('/api/cargoes', async (req, res) => {
  try {
    const { status, client_phone, driver_phone, all } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (client_phone) filter.client_phone = client_phone;
    if (driver_phone) filter.driver_phone = driver_phone;
    if (all !== 'true') filter.is_deleted = false;

    const cargoes = await Cargo.find(filter).sort({ createdAt: -1 });

    // Dynamically look up the client's and driver's actual up-to-date names from User profiles
    const populatedCargoes = await Promise.all(cargoes.map(async (cargo) => {
      try {
        const cargoObj = typeof cargo.toObject === 'function' ? cargo.toObject() : cargo;
        
        // Look up client profile
        if (cargoObj.client_phone) {
          const cleanPhone = normalizePhone(cargoObj.client_phone);
          const clientUser = await User.findOne({ phone_number: { $in: [cleanPhone, '+' + cleanPhone] }, role: 'user' }).lean();
          if (clientUser) {
            cargoObj.client_name = `${clientUser.first_name || ''} ${clientUser.last_name || ''}`.trim() || cargoObj.client_name;
            cargoObj.client_first_name = clientUser.first_name || '';
            cargoObj.client_last_name = clientUser.last_name || '';
          } else {
            cargoObj.client_first_name = cargoObj.client_name || 'Mijoz';
            cargoObj.client_last_name = '';
          }
        } else {
          cargoObj.client_first_name = cargoObj.client_name || 'Mijoz';
          cargoObj.client_last_name = '';
        }

        // Look up driver profile
        if (cargoObj.driver_phone) {
          const cleanPhone = normalizePhone(cargoObj.driver_phone);
          const driverUser = await User.findOne({ phone_number: { $in: [cleanPhone, '+' + cleanPhone] }, role: 'driver' }).lean();
          if (driverUser) {
            cargoObj.driver_name = `${driverUser.first_name || ''} ${driverUser.last_name || ''}`.trim() || cargoObj.driver_name;
            cargoObj.driver_first_name = driverUser.first_name || '';
            cargoObj.driver_last_name = driverUser.last_name || '';
          } else {
            cargoObj.driver_first_name = cargoObj.driver_name || 'Haydovchi';
            cargoObj.driver_last_name = '';
          }
        } else {
          cargoObj.driver_first_name = cargoObj.driver_name || 'Haydovchi';
          cargoObj.driver_last_name = '';
        }

        return cargoObj;
      } catch (mapErr) {
        console.error('Error populating single cargo:', mapErr);
        return typeof cargo.toObject === 'function' ? cargo.toObject() : cargo;
      }
    }));

    res.json(populatedCargoes);
  } catch (err) {
    console.error('Get cargoes error:', err);
    res.status(500).json({ error: "Yuklarni yuklashda xatolik yuz berdi" });
  }
});

// Update Cargo (e.g. status transition, accept cargo, complete trip)
app.put('/api/cargoes/:id', async (req, res) => {
  try {
    const updateData = { ...req.body };

    // Automatically fill up-to-date driver name from User profile
    if (updateData.driver_phone) {
      const cleanPhone = normalizePhone(updateData.driver_phone);
      const driverUser = await User.findOne({ phone_number: { $in: [cleanPhone, '+' + cleanPhone] }, role: 'driver' }).lean();
      if (driverUser) {
        updateData.driver_name = `${driverUser.first_name || ''} ${driverUser.last_name || ''}`.trim() || updateData.driver_name;
        updateData.driver_first_name = driverUser.first_name || updateData.driver_first_name;
        updateData.driver_last_name = driverUser.last_name || updateData.driver_last_name;
        updateData.driver_car_number = driverUser.car_number || "01 B 888 BB";
        updateData.driver_car_model = driverUser.car_owner_name || "Chevrolet Damas";
        updateData.driver_car_type = "Yengil / O'rta (Damas)";
      }
    }

    const updatedCargo = await Cargo.findByIdAndUpdate(
      req.params.id,
      { $set: updateData },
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


// ==================== USER REAL-TIME STATUS & PRESENCE TRACKING ====================

// Update user presence status (Online/Offline status)
app.post('/api/users/status', async (req, res) => {
  try {
    const { phone_number, is_online } = req.body;
    if (!phone_number) {
      return res.status(400).json({ error: "Telefon raqam taqdim etilmadi" });
    }
    const cleanPhone = normalizePhone(phone_number);
    const updatedUser = await User.findOneAndUpdate(
      { phone_number: { $in: [cleanPhone, '+' + cleanPhone] } },
      { $set: { is_online: !!is_online, last_seen: new Date() } },
      { new: true }
    );
    if (!updatedUser) {
      return res.status(404).json({ error: "Foydalanuvchi topilmadi" });
    }
    res.json({ success: true, is_online: updatedUser.is_online, last_seen: updatedUser.last_seen });
  } catch (err) {
    console.error('Update user status error:', err);
    res.status(500).json({ error: "Statusni yangilashda xatolik" });
  }
});


// ==================== CHAT & REAL-TIME MESSAGING ENDPOINTS ====================

// Send a chat message
app.post('/api/messages', async (req, res) => {
  try {
    console.log('--- YOKI XABAR KELDI ---');
    console.log('Incoming Payload:', req.body);
    
    const { chatId, senderPhone, senderName, receiverPhone, receiverName, text, media, language } = req.body;
    if (!chatId || !senderPhone || !receiverPhone) {
      console.log('ERROR: Yetersiz malumot', req.body);
      return res.status(400).json({ error: "Suhbat xonasi va telefon raqamlari talab etiladi" });
    }

    // Process Base64 images in media array
    let processedMedia = [];
    if (media && Array.isArray(media)) {
      for (let i = 0; i < media.length; i++) {
        let item = media[i];
        if (item && item.uri && typeof item.uri === 'string' && item.uri.startsWith('data:image')) {
          try {
            const result = await cloudinary.uploader.upload(item.uri, {
              folder: 'tezkor_yukchi/chat_messages',
              resource_type: 'image'
            });
            processedMedia.push({ uri: result.secure_url, type: item.type || 'photo' });
          } catch (uploadError) {
            console.error('Cloudinary upload error in chat, falling back to local:', uploadError);
            try {
              const base64Data = item.uri.replace(/^data:image\/\w+;base64,/, "");
              const buffer = Buffer.from(base64Data, 'base64');
              const fileName = `chat_${Date.now()}_${i}.jpg`;
              const filePath = path.join(__dirname, 'uploads', fileName);
              if (!fs.existsSync(path.join(__dirname, 'uploads'))) {
                fs.mkdirSync(path.join(__dirname, 'uploads'), { recursive: true });
              }
              fs.writeFileSync(filePath, buffer);
              processedMedia.push({ uri: `/uploads/${fileName}`, type: item.type || 'photo' });
            } catch (fsError) {
              console.error('Local fallback error in chat:', fsError);
              processedMedia.push(item);
            }
          }
        } else if (item) {
          processedMedia.push(item);
        }
      }
    }

    const messageData = {
      chatId,
      senderPhone: normalizePhone(senderPhone),
      senderName,
      receiverPhone: normalizePhone(receiverPhone),
      receiverName,
      text: text || '',
      media: processedMedia,
      unread: true,
      language: language || ''
    };

    let message;
    if (senderPhone === 'support') {
      message = new SupportMessage(messageData);
    } else {
      message = new UserMessage(messageData);
    }

    console.log('Normalized Message Data:', message.toObject());

    await message.save();
    console.log('XABAR MUVAFFAQIYATLI SAQLANDI:', message._id);
    res.status(201).json(message);
  } catch (err) {
    console.error('---- XABAR SAQLASHDA XATOLIK ----');
    console.error('Error Details:', err);
    res.status(500).json({ error: 'Server xatosi', details: err.message });
  }
});

// Admin Push Notification API (Sends FCM Push + Saves to Django DB logic or MongoDB)
const adminFCM = require('firebase-admin');
try {
  // If user has firebase-admin.json, they should place it in the root directory
  // Example: adminFCM.initializeApp({ credential: adminFCM.credential.cert(require('./firebase-admin.json')) });
  // Below we try to initialize with default credentials if available
  if (!adminFCM.apps.length) {
    adminFCM.initializeApp();
  }
} catch (e) {
  console.log("Firebase Admin topilmadi, iltimos ulab qo'ying.");
}

app.post('/api/admin/push-notification', async (req, res) => {
  try {
    const { title, message, imageUrl, targetGroup } = req.body;
    
    if (!title || !message) {
      return res.status(400).json({ error: "Sarlavha va matn kiritilishi shart!" });
    }

    // Determine FCM Topic based on targetGroup
    let topic = 'all';
    if (targetGroup === 'drivers') topic = 'drivers';
    if (targetGroup === 'clients') topic = 'clients';

    // Firebase Push Message Payload
    const messagePayload = {
      notification: {
        title: title,
        body: message,
      },
      topic: topic,
    };
    
    if (imageUrl) {
      messagePayload.notification.imageUrl = imageUrl;
      messagePayload.android = {
        notification: {
          imageUrl: imageUrl
        }
      };
      messagePayload.apns = {
        payload: {
          aps: {
            'mutable-content': 1
          }
        },
        fcm_options: {
          image: imageUrl
        }
      };
    }

    let fcmResult = "Firebase topilmadi yoki ulanmagan.";
    try {
      if (adminFCM.apps.length) {
        const response = await adminFCM.messaging().send(messagePayload);
        fcmResult = response;
        console.log('FCM Success:', response);
      }
    } catch (fcmErr) {
      console.warn("FCM yuborishda xatolik:", fcmErr);
      fcmResult = fcmErr.message;
    }

    // Since we also want this in Django DB (Notification Logs), we can trigger Django API or just save here if using same DB.
    // For now, since Node.js mainly handles MongoDB, we assume Django will pull this or we can create a Notification model in Node.
    // But since the user wants it in Django admin, we should make an HTTP request to Django's API to save the log, 
    // or just rely on the existing sqlite3 direct access (which is hard).
    // Let's create an HTTP call to Django backend to save it.
    try {
      const axios = require('axios');
      await axios.post('http://127.0.0.1:8000/api/v1/users/admin-notification-log/', {
        title, content: message, image_url: imageUrl, target_group: targetGroup, notification_type: 'app'
      });
    } catch (djangoErr) {
      console.log("Django'ga saqlashda ulanish xatosi (muhim emas):", djangoErr.message);
    }

    res.json({ success: true, message: "Bildirishnoma tarmoqqa uzatildi!", fcm_log: fcmResult });
  } catch (err) {
    console.error('Push Notification API error:', err);
    res.status(500).json({ error: "Bildirishnoma yuborishda xatolik yuz berdi" });
  }
});

// Get all support messages for Inbox
app.get('/api/messages/all/support_inbox', async (req, res) => {
  try {
    const uMsgs = await UserMessage.find({ chatId: 'support' });
    const sMsgs = await SupportMessage.find({ chatId: 'support' });
    const messages = [...uMsgs, ...sMsgs].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    res.json(messages);
  } catch (err) {
    console.error('Support inbox error:', err);
    res.status(500).json({ error: "Inbox yuklashda xatolik" });
  }
});

// Get all chat messages for a specific user phone number (sender or receiver)
app.get('/api/messages/:phone', async (req, res) => {
  try {
    const cleanPhone = normalizePhone(req.params.phone);
    const possiblePhones = [cleanPhone, '+' + cleanPhone];
    const uMsgs = await UserMessage.find({
      $or: [
        { senderPhone: { $in: possiblePhones } },
        { receiverPhone: { $in: possiblePhones } }
      ]
    });
    const sMsgs = await SupportMessage.find({
      $or: [
        { senderPhone: { $in: possiblePhones } },
        { receiverPhone: { $in: possiblePhones } }
      ]
    });
    const messages = [...uMsgs, ...sMsgs].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    res.json(messages);
  } catch (err) {
    console.error('Get messages error:', err);
    res.status(500).json({ error: "Xabarlarni yuklashda xatolik" });
  }
});

// Admin endpoint to get all messages for sync
app.get('/api/admin/messages', async (req, res) => {
  try {
    const uMsgs = await UserMessage.find({});
    const sMsgs = await SupportMessage.find({});
    const messages = [...uMsgs, ...sMsgs].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json(messages);
  } catch (err) {
    console.error('Get admin messages error:', err);
    res.status(500).json({ error: "Xabarlarni yuklashda xatolik" });
  }
});

// Mark all messages in a chat room as read
app.put('/api/messages/read', async (req, res) => {
  try {
    const { chatId, receiverPhone, senderPhone } = req.body;
    if (!chatId || !receiverPhone) {
      return res.status(400).json({ error: "Suhbat xonasi va qabul qiluvchi telefon raqami talab etiladi" });
    }

    const cleanPhone = normalizePhone(receiverPhone);
    
    // If senderPhone is provided, only mark messages from that sender to this receiver as read
    const filter: any = { chatId, receiverPhone: { $in: [cleanPhone, '+' + cleanPhone] }, unread: true };
    if (senderPhone) {
      const cleanSender = normalizePhone(senderPhone);
      filter.senderPhone = { $in: [cleanSender, '+' + cleanSender] };
    }

    await UserMessage.updateMany(
      filter,
      { $set: { unread: false } }
    );
    await SupportMessage.updateMany(
      filter,
      { $set: { unread: false } }
    );
    res.json({ success: true });
  } catch (err) {
    console.error('Mark messages read error:', err);
    res.status(500).json({ error: "Xabarlarni o'qildi qilishda xatolik" });
  }
});


// Helper function to resolve IP address to location
async function getIPLocation(ip) {
  if (!ip) return 'Noma\'lum';
  // Normalize ipv6-mapped ipv4 loopback/private IPs
  const cleanIp = ip.replace(/^::ffff:/, '');
  if (cleanIp === '::1' || cleanIp === '127.0.0.1' || cleanIp.startsWith('192.168.') || cleanIp.startsWith('10.')) {
    return 'Toshkent, O\'zbekiston (Lokal)';
  }
  try {
    const res = await fetch(`http://ip-api.com/json/${cleanIp}`);
    if (res.ok) {
      const data = await res.json();
      if (data && data.status === 'success') {
        const city = data.city || '';
        const country = data.country || '';
        return city && country ? `${city}, ${country}` : city || country || 'O\'zbekiston';
      }
    }
  } catch (err) {
    console.error('GeoIP lookup error:', err);
  }
  return 'O\'zbekiston';
}

// Global variables for operator status and typing indicator
let last_admin_ping = 0;
const operator_typing_states = {};

// Register and/or check status of a device session
app.post('/api/devices/check-status', async (req, res) => {
  try {
    const { phone_number, deviceId, device_name, os_version } = req.body;
    if (!deviceId) {
      return res.status(400).json({ error: "deviceId talab etiladi" });
    }

    const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
    let is_blocked = false;
    let is_logged_out = false;
    let is_frozen = false;

    if (phone_number && phone_number.toLowerCase() !== 'support') {
      const cleanPhone = normalizePhone(phone_number);

      // Verify that the user actually exists in the MongoDB User collection.
      // If deleted, evict the user immediately.
      const userExists = await User.findOne({ phone_number: { $in: [cleanPhone, '+' + cleanPhone] } });
      if (!userExists) {
        return res.json({
          is_blocked: false,
          is_logged_out: true,
          is_frozen: false,
          is_operator_online: (Date.now() - last_admin_ping) < 10000,
          is_operator_typing: cleanPhone ? (operator_typing_states[cleanPhone] || false) : false
        });
      }

      // Lookup IP geo-location
      const resolvedLocation = await getIPLocation(clientIp);
      let device = await UserDevice.findOne({ phone_number: cleanPhone, deviceId });
      
      if (!device) {
        device = new UserDevice({
          phone_number: cleanPhone,
          deviceId,
          device_name: device_name || 'Noma\'lum',
          os_version: os_version || 'Noma\'lum',
          ip_address: clientIp,
          location: resolvedLocation,
          last_login: new Date()
        });
      } else {
        device.device_name = device_name || device.device_name;
        device.os_version = os_version || device.os_version;
        device.ip_address = clientIp;
        device.location = resolvedLocation;
        device.last_login = new Date();
      }
      await device.save();

      is_blocked = device.is_blocked;
      is_logged_out = device.is_logged_out;
      is_frozen = device.is_frozen;
    }

    const cleanPhoneKey = phone_number ? normalizePhone(phone_number) : '';
    const is_operator_typing = cleanPhoneKey ? (operator_typing_states[cleanPhoneKey] || false) : false;
    const is_operator_online = (Date.now() - last_admin_ping) < 10000;

    res.json({
      is_blocked,
      is_logged_out,
      is_frozen,
      is_operator_online,
      is_operator_typing
    });
  } catch (err) {
    console.error('Device check-status error:', err);
    res.status(500).json({ error: "Holatni tekshirishda xatolik" });
  }
});

// Admin endpoint to get all devices
app.get('/api/admin/devices', async (req, res) => {
  try {
    const devices = await UserDevice.find({}).sort({ updatedAt: -1 });
    res.json(devices);
  } catch (err) {
    console.error('Get admin devices error:', err);
    res.status(500).json({ error: "Qurilmalarni yuklashda xatolik" });
  }
});

// Admin endpoint to update device action (logout/block/unblock/freeze/unfreeze)
app.post('/api/admin/devices/action', async (req, res) => {
  try {
    const { phone_number, deviceId, action } = req.body;
    if (!phone_number || !deviceId || !action) {
      return res.status(400).json({ error: "phone_number, deviceId va action talab etiladi" });
    }

    const cleanPhone = normalizePhone(phone_number);
    const device = await UserDevice.findOne({ phone_number: cleanPhone, deviceId });
    if (!device) {
      return res.status(404).json({ error: "Qurilma topilmadi" });
    }

    if (action === 'logout') {
      device.is_logged_out = true;
    } else if (action === 'block') {
      device.is_blocked = true;
    } else if (action === 'unblock') {
      device.is_blocked = false;
      device.is_logged_out = false;
    } else if (action === 'reset_logout') {
      device.is_logged_out = false;
    } else if (action === 'freeze') {
      device.is_frozen = true;
    } else if (action === 'unfreeze') {
      device.is_frozen = false;
    }

    await device.save();
    res.json({ success: true, device });
  } catch (err) {
    console.error('Device action error:', err);
    res.status(500).json({ error: "Qurilma amalini bajarishda xatolik" });
  }
});

// Admin ping endpoint to report online status
app.post('/api/admin/ping', (req, res) => {
  last_admin_ping = Date.now();
  res.json({ success: true });
});

// Admin typing endpoint to report operator typing status
app.post('/api/admin/typing', (req, res) => {
  const { phone_number, typing } = req.body;
  if (phone_number) {
    const cleanPhone = normalizePhone(phone_number);
    operator_typing_states[cleanPhone] = !!typing;
  }
  res.json({ success: true });
});

// Admin endpoint to fetch support messages
app.get('/api/admin/messages', async (req, res) => {
  try {
    const uMsgs = await UserMessage.find({
      $or: [
        { senderPhone: 'support' },
        { receiverPhone: 'support' }
      ]
    });
    const sMsgs = await SupportMessage.find({
      $or: [
        { senderPhone: 'support' },
        { receiverPhone: 'support' }
      ]
    });
    const messages = [...uMsgs, ...sMsgs].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json(messages);
  } catch (err) {
    console.error('Get admin messages error:', err);
    res.status(500).json({ error: "Xabarlarni yuklashda xatolik" });
  }
});


// Soft Delete Cargo
app.delete('/api/cargoes/:id', async (req, res) => {
  try {
    const cargo = await Cargo.findByIdAndUpdate(
      req.params.id,
      { is_deleted: true },
      { new: true }
    );
    if (!cargo) return res.status(404).json({ error: "Yuk topilmadi" });
    res.json({ success: true, message: "Yuk muvaffaqiyatli o'chirildi" });
  } catch (err) {
    console.error('Delete cargo error:', err);
    res.status(500).json({ error: "Yukni o'chirishda xatolik" });
  }
});

// Hard Delete / Purge Cargo
app.delete('/api/cargoes/:id/purge', async (req, res) => {
  try {
    const cargo = await Cargo.findByIdAndDelete(req.params.id);
    if (!cargo) return res.status(404).json({ error: "Yuk topilmadi" });
    res.json({ success: true, message: "Yuk butunlay o'chirildi" });
  } catch (err) {
    console.error('Purge cargo error:', err);
    res.status(500).json({ error: "Yukni butunlay o'chirishda xatolik" });
  }
});

// Start Server
const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server ${PORT}-portda muvaffaqiyatli ishga tushdi!`);
});
