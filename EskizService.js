const ESKIZ_EMAIL = 'ozodbekusmonqulov966@gmail.com';
const ESKIZ_PASSWORD = 'fyQW2LYFMCSXBrb5KG01Saa9WtW44TlaLaSfN3qA';

export const sendVerificationSMS = async (phoneNumber, code) => {
  try {
    // 1. Login qilib Token olish
    const loginBody = `email=${encodeURIComponent(ESKIZ_EMAIL)}&password=${encodeURIComponent(ESKIZ_PASSWORD)}`;
    const loginRes = await fetch('https://notify.eskiz.uz/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: loginBody,
    });

    const loginData = await loginRes.json();
    if (!loginData.data || !loginData.data.token) {
      throw new Error('Eskiz login xatosi: Token olinmadi');
    }
    const token = loginData.data.token;

    // 2. Raqamni tozalash (+998 90... -> 99890...)
    const safePhone = phoneNumber.replace(/\D/g, '');

    // 3. MUHIM: Test rejimi uchun ruxsat berilgan matnni ishlatamiz
    // Eskiz rasmda ko'rsatilganidek, matn aynan shunday boshlanishi shart
    const smsMessage = `Bu Eskiz dan test. Kod: ${code}`; 
    
    const smsBody = `mobile_phone=${safePhone}&message=${encodeURIComponent(smsMessage)}&from=4546`;

    console.log('Yuborilayotgan toza raqam:', safePhone);

    // 4. SMS yuborish so'rovi
    const smsRes = await fetch('https://notify.eskiz.uz/api/message/sms/send', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: smsBody,
    });

    const smsData = await smsRes.json();
    console.log('Eskiz Server Javobi:', smsData);

    return smsData;

  } catch (error) {
    console.error('Eskiz Xatolik:', error.message);
    throw error;
  }
};