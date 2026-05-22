# "Tezkor Yukchi" Loyihasi bo'yicha To'liq Hisobot

Ushbu hisobot "Tezkor Yukchi" mobil ilovasining hozirgi holati, arxitekturasi, ishlatilgan texnologiyalari va funksionalligi haqida batafsil ma'lumot beradi.

## 1. Loyiha haqida umumiy ma'lumot
**Loyiha nomi:** Tezkor Yukchi
**Maqsadi:** Yuk tashuvchilar (haydovchilar) va yuk egalari (mijozlar) o'rtasida logistika xizmatlarini tashkil etish, buyurtmalarni boshqarish va xavfsiz aloqani ta'minlash.

## 2. Texnologiyalar steki (Tech Stack)
Loyiha zamonaviy va yuqori samarali texnologiyalar asosida qurilgan:

*   **Frontend:** React Native (0.85.2) - Android va iOS platformalari uchun.
*   **Dasturlash tili:** TypeScript - kodning xavfsizligi va o'qilishi uchun.
*   **Styling (Dizayn):** NativeWind (Tailwind CSS) va Linear Gradient - zamonaviy va chiroyli interfeys uchun.
*   **Animatsiyalar:** React Native Reanimated - silliq interfeys o'tishlari uchun.
*   **Kamera:** Vision Camera - yuzni tekshirish (Face Verification) tizimi uchun.
*   **Backend:** Node.js + Express.
*   **Ma'lumotlar bazasi:** MongoDB Atlas (Cloud) - barcha ma'lumotlarni saqlash uchun.
*   **Boshqa xizmatlar:** Supabase va Firebase (Auth/App).

## 3. Loyiha strukturasi
Loyiha quyidagi asosiy papkalardan iborat:

*   `src/screens/`: Barcha ekranlar (Login, Registration, OTP, RoleSelection, MainTab va h.k.).
*   `src/components/`: Qayta ishlatiladigan interfeys komponentlari.
*   `src/lib/`: Tashqi xizmatlar bilan ishlash uchun konfiguratsiyalar (Supabase, axios).
*   `server.js`: Asosiy backend server kodi.
*   `EskizService.js`: SMS yuborish (OTP) logikasi.
*   `users/`: Serverda foydalanuvchilarning jismoniy papkalari va profillari saqlanadigan joy.

## 4. Backend va API tizimi
Backend tizimi maxsus Node.js serverida ishlaydi va quyidagi asosiy funksiyalarni bajaradi:

### Ma'lumotlar modellari:
*   **User:** Telefon raqami, parol, rol (Haydovchi/Mijoz), pasport ma'lumotlari, yuz tasviri va PIN-kod.
*   **Cargo (Yuk):** Yuk turi, og'irligi, yo'nalishi (qayerdan-qayerga), narxi va holati.
*   **Message (Xabar):** Haydovchi va mijoz o'rtasidagi chat xabarlari.

### Asosiy API Endpointlar:
*   `/api/register`: Yangi foydalanuvchini ro'yxatdan o'tkazish.
*   `/api/login`: Tizimga kirish.
*   `/api/users/status`: Foydalanuvchining onlayn/oflayn holatini kuzatish.
*   `/api/cargoes`: Yuk buyurtmalarini yaratish va ko'rish.
*   `/api/messages`: Real vaqt rejimida xabarlar almashish.

## 5. Xavfsizlik tizimi
Ilova xavfsizlikka katta e'tibor qaratgan holda ishlab chiqilgan:

1.  **OTP Tasdiqlash:** Ro'yxatdan o'tishda Eskiz.uz orqali telefon raqami tasdiqlanadi.
2.  **Face Verification:** Haydovchilar va foydalanuvchilarning shaxsini tasdiqlash uchun kamera orqali yuzni skanerlash tizimi mavjud.
3.  **PIN Code:** Ilovaga kirishda qo'shimcha PIN-kod himoyasi.
4.  **Parolni shifrlash:** Foydalanuvchi parollari va PIN-kodlari bazada xavfsiz saqlanadi.
5.  **Role-based Access:** Haydovchilar va mijozlar uchun alohida ruxsatnomalar va interfeyslar.

## 6. Hozirgi holat va bajarilgan ishlar
Hozirda loyihaning quyidagi qismlari tayyor:

*   **To'liq ro'yxatdan o'tish jarayoni:** Telefon raqam kiritish -> OTP -> Rol tanlash -> Parol yaratish -> Shaxsiy ma'lumotlar -> Face ID -> Muvaffaqiyatli yakun.
*   **Login va Auth:** Tizimga kirish va seanslarni boshqarish.
*   **Backend integratsiyasi:** MongoDB va Express server to'liq sozlangan.
*   **SMS Xizmati:** Eskiz.uz integratsiyasi ishlamoqda.
*   **Asosiy ekranlar:** `MainTabScreen` (Ilovaning asosiy qismi) yaratilgan va kengaytirilmoqda.

## 7. Keyingi qadamlar
Hozirda biz **LoginScreen** va asosiy foydalanuvchi tajribasini (UX) optimallashtirish bosqichidamiz. Keyingi rejalarda yuklarni boshqarish tizimini (Cargo Management) yanada takomillashtirish va real vaqtda xarita integratsiyasini (GPS) kuchaytirish ko'zda tutilgan.

---
*Hisobot sanasi: 2026-05-15*
*Tayyorladi: Antigravity AI*
