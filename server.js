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
mongoose.set('bufferCommands', false); // Mongoose buyruqlari disconnected holatda qolib ketmasligi uchun

const cloudMongoURI = 'mongodb+srv://ozodbekusmonqulov7777_db_user:auKevoO44jU2xnlP@cluster0.zpvm8ls.mongodb.net/tezkor_yukchi?retryWrites=true&w=majority&appName=Cluster0';

mongoose.connect(cloudMongoURI)
  .then(() => console.log('Bulutli (Cloud) MongoDB Atlas bazasiga muvaffaqiyatli ulandi!'))
  .catch(cloudErr => {
    console.error('Cloud MongoDB ulanishida xatolik:', cloudErr);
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

UserSchema.pre('save', function(next) {
  var doc = this;
  if (doc.isNew && doc.role === 'user') {
    Counter.findByIdAndUpdate({_id: 'userid'}, {$inc: { seq: 1 }}, {new: true, upsert: true})
      .then(counter => {
        doc.short_id = counter.seq.toString().padStart(2, '0');
        next();
      })
      .catch(err => next(err));
  } else {
    next();
  }
});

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
const MessageSchema = new mongoose.Schema({
  chatId: { type: String, required: true }, // e.g. 'chat_12345' or 'support'
  senderPhone: { type: String, required: true },
  senderName: { type: String, required: true },
  receiverPhone: { type: String, required: true },
  receiverName: { type: String, required: true },
  text: { type: String, default: '' },
  media: { type: Array, default: [] }, // array of { uri: string, type: 'photo' | 'video' }
  unread: { type: Boolean, default: true }
}, { timestamps: true });

const Message = mongoose.model('Message', MessageSchema);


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

    // Try exact phone + password match (role is flexible)
    const phoneVariants = [cleanPhone, '+' + cleanPhone, '998' + cleanPhone.slice(-9)];

    let user = await User.findOne({
      phone_number: { $in: phoneVariants },
      password: password
    });

    if (!user) {
      // Try with just last 9 digits match
      const last9 = cleanPhone.slice(-9);
      user = await User.findOne({ password: password }).then(users => {
        return null; // will check below
      }).catch(() => null);

      // Second attempt: search all users with that password, match phone suffix
      const candidates = await User.find({ password: password });
      user = candidates.find(u => {
        const uPhone = normalizePhone(u.phone_number);
        return uPhone.endsWith(last9) || uPhone === cleanPhone;
      }) || null;
    }

    if (!user) {
      return res.status(400).json({ error: "Telefon raqami yoki parol noto'g'ri" });
    }

    // If role specified and user has different role, update role in DB
    if (role && user.role !== role) {
      // Allow login but return user data as-is (don't force role change on login)
      console.log(`User ${cleanPhone} logged in via ${role} button but has role ${user.role}`);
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

    // Process Base64 images into Cloudinary URLs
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
            console.error('Cloudinary upload error:', uploadError);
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
    const { chatId, senderPhone, senderName, receiverPhone, receiverName, text, media } = req.body;
    if (!chatId || !senderPhone || !receiverPhone) {
      return res.status(400).json({ error: "Suhbat xonasi va telefon raqamlari talab etiladi" });
    }

    const message = new Message({
      chatId,
      senderPhone: normalizePhone(senderPhone),
      senderName,
      receiverPhone: normalizePhone(receiverPhone),
      receiverName,
      text: text || '',
      media: media || [],
      unread: true
    });

    await message.save();
    res.status(201).json(message);
  } catch (err) {
    console.error('Send message error:', err);
    res.status(500).json({ error: "Xabarni yuborishda xatolik" });
  }
});

// Get all chat messages for a specific user phone number (sender or receiver)
app.get('/api/messages/:phone', async (req, res) => {
  try {
    const cleanPhone = normalizePhone(req.params.phone);
    const possiblePhones = [cleanPhone, '+' + cleanPhone];
    const messages = await Message.find({
      $or: [
        { senderPhone: { $in: possiblePhones } },
        { receiverPhone: { $in: possiblePhones } }
      ]
    }).sort({ createdAt: 1 }); // Sort chronologically ascending
    res.json(messages);
  } catch (err) {
    console.error('Get messages error:', err);
    res.status(500).json({ error: "Xabarlarni yuklashda xatolik" });
  }
});

// Mark all messages in a chat room as read
app.put('/api/messages/read', async (req, res) => {
  try {
    const { chatId, receiverPhone } = req.body;
    if (!chatId || !receiverPhone) {
      return res.status(400).json({ error: "Suhbat xonasi va qabul qiluvchi telefon raqami talab etiladi" });
    }

    const cleanPhone = normalizePhone(receiverPhone);
    await Message.updateMany(
      { chatId, receiverPhone: { $in: [cleanPhone, '+' + cleanPhone] }, unread: true },
      { $set: { unread: false } }
    );
    res.json({ success: true });
  } catch (err) {
    console.error('Mark messages read error:', err);
    res.status(500).json({ error: "Xabarlarni o'qildi qilishda xatolik" });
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

// Start Server
const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server ${PORT}-portda muvaffaqiyatli ishga tushdi!`);
});
