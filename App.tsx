/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import React, { useState, useEffect } from 'react';
import { StatusBar, View, ActivityIndicator, StyleSheet, Text, Modal, Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LinearGradient from 'react-native-linear-gradient';
import { API_URL } from './src/lib/config';
import { sendVerificationSMS } from './EskizService';

import { LoadingScreen } from './src/screens/LoadingScreen';
import { WelcomeScreen } from './src/screens/WelcomeScreen';
import { PhoneEntryScreen } from './src/screens/PhoneEntryScreen';
import { OtpScreen } from './src/screens/OtpScreen';
import { SuccessScreen } from './src/screens/SuccessScreen';
import { RoleScreen } from './src/screens/RoleScreen';
import { RegistrationScreen } from './src/screens/RegistrationScreen';
import FaceVerificationScreen from './src/screens/FaceVerificationScreen';
import FinalRegistrationScreen from './src/screens/FinalRegistrationScreen';
import { CreatePasswordScreen } from './src/screens/CreatePasswordScreen';
import { PinCodeScreen } from './src/screens/PinCodeScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import MainTabScreen from './src/screens/MainTabScreen';

const fetchWithTimeout = async (url: string, options: any = {}, timeout = 60000) => {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Bypass-Tunnel-Reminder': 'true',
        ...options.headers,
      },
      signal: controller.signal
    });
    clearTimeout(id);
    return response;
  } catch (error) {
    clearTimeout(id);
    throw error;
  }
};

function AppContent() {
  // state: 'loading' | 'welcome' | 'phone' | 'otp' | 'create_password' | 'pin_setup' | 'pin_entry' | 'login' | 'success' | 'role' | 'register' | 'face' | 'final' | 'main'
  const [currentScreen, setCurrentScreen] = useState<'loading' | 'welcome' | 'phone' | 'otp' | 'create_password' | 'pin_setup' | 'pin_entry' | 'login' | 'success' | 'role' | 'register' | 'face' | 'final' | 'main'>('loading');
  const [isGlobalLoading, setIsGlobalLoading] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [selectedRole, setSelectedRole] = useState<'driver' | 'user'>('user');
  const [authPhase, setAuthPhase] = useState<'register' | 'login'>('register');
  const [userData, setUserData] = useState({
    password: '',
    passportNumber: '',
    birthDate: '',
    firstName: '',
    lastName: '',
    faceImage: null as string | null,
    pinCode: '' as string | null,
  });

  // Eskiz.uz OTP kodi saqlanadigan state
  const [generatedOtpCode, setGeneratedOtpCode] = useState<string | null>(null);

  // Track if registration was initiated from onboarding or from active main screen role switch
  const [registrationOrigin, setRegistrationOrigin] = useState<'onboarding' | 'main'>('onboarding');

  useEffect(() => {
    // Startup routing is handled entirely by LoadingScreen's onFinish callback after its animation plays.
  }, []);

  const navigateWithLoading = (screen: any, delay = 500) => {
    setIsGlobalLoading(true);
    setTimeout(() => {
      setCurrentScreen(screen);
      setTimeout(() => {
        setIsGlobalLoading(false);
      }, 100);
    }, delay);
  };

  const handlePhoneNext = (phone: string) => {
    setPhoneNumber(phone);
    setGeneratedOtpCode('123456');
    console.log('TEST OTP CODE: 123456');
    navigateWithLoading('otp', 0);
  };

  const handleResendOtp = async () => {
    try {
      setIsGlobalLoading(true);
      const code = '123456';
      setGeneratedOtpCode(code);
      setIsGlobalLoading(false);
      Alert.alert("Muvaffaqiyatli", "Test SMS kodi (123456) qayta o'rnatildi!");
    } catch (smsErr: any) {
      setIsGlobalLoading(false);
    }
  };

  const handleRoleSelect = (role: 'driver' | 'user') => {
    setSelectedRole(role);
    setRegistrationOrigin('onboarding');
    navigateWithLoading('register');
  };

  const handleLogout = async () => {
    navigateWithLoading('welcome');
    setPhoneNumber('');
    setRegistrationOrigin('onboarding');
    setUserData({
      password: '',
      passportNumber: '',
      birthDate: '',
      firstName: '',
      lastName: '',
      faceImage: null,
      pinCode: null,
    });
    await AsyncStorage.setItem('is_logged_in', 'false');
  };

  const handleDeleteAccount = async () => {
    try {
      const activePhone = userData?.phoneNumber || phoneNumber;
      if (activePhone) {
        const res = await fetch(`${API_URL}/api/users/${encodeURIComponent(activePhone)}`, {
          method: 'DELETE'
        });

        if (!res.ok) {
          Alert.alert("Xatolik", "Hisobni o'chirishda xatolik yuz berdi.");
          return;
        }
      }

      await AsyncStorage.clear();
      
      setCurrentScreen('welcome');
      setPhoneNumber('');
      setUserData({
        password: '',
        passportNumber: '',
        birthDate: '',
        firstName: '',
        lastName: '',
        faceImage: null,
        pinCode: null,
      });
    } catch (err: any) {
      console.error('Delete account error:', err);
      Alert.alert("Xatolik", "Kutilmagan xatolik yuz berdi: " + err.message);
    }
  };

  const handleUpdateUserData = async (newData: any) => {
    const updated = { ...userData, ...newData };
    setUserData(updated);
    await AsyncStorage.setItem('user_full_data', JSON.stringify(updated));
    if (newData.pinCode) {
      await AsyncStorage.setItem('user_pin', newData.pinCode);
    }
  };

  const handleSwitchRole = async (newRole: 'driver' | 'user') => {
    setIsGlobalLoading(true);
    try {
      if (newRole === 'driver') {
        // Express + MongoDB'dan tekshiramiz: Ushbu telefon raqam bo'yicha haydovchi profili bormi?
        const res = await fetch(`${API_URL}/api/users/${encodeURIComponent(phoneNumber)}`);
        const dbUser = res.ok ? await res.json() : null;

        // Agar haydovchi ma'lumoti (car_number) mavjud bo'lsa, to'g'ridan-to'g'ri kabinetga o'tkazamiz
        if (dbUser && dbUser.car_number) {
          const updateRes = await fetch(`${API_URL}/api/users/${encodeURIComponent(phoneNumber)}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role: 'driver' })
          });

          const updated = { 
            ...userData, 
            role: 'driver',
            carNumber: dbUser.car_number,
            carOwnerName: dbUser.car_owner_name,
            carOwnerPhone: dbUser.car_owner_phone,
            firstName: dbUser.first_name,
            lastName: dbUser.last_name,
            birthDate: dbUser.birth_date,
            passportNumber: dbUser.passport_number,
          };
          setUserData(updated);
          await AsyncStorage.setItem('user_full_data', JSON.stringify(updated));
          setSelectedRole('driver');
          navigateWithLoading('main', 400);
          // Agar haydovchi profili yaratilmagan bo'lsa, uni ro'yxatdan o'tish (register) bosqichiga yuboramiz!
          setSelectedRole('driver');
          setUserData(prev => ({
            ...prev,
            carNumber: null,
            carOwnerName: null,
            carOwnerPhone: null,
          }));
          setRegistrationOrigin('main');
          navigateWithLoading('register', 300);
        }
      } else {
        // Haydovchidan Mijozga o'tish
        const updateRes = await fetch(`${API_URL}/api/users/${encodeURIComponent(phoneNumber)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role: 'user' })
        });

        const updated = { ...userData, role: 'user' };
        setUserData(updated);
        await AsyncStorage.setItem('user_full_data', JSON.stringify(updated));
        setSelectedRole('user');
        navigateWithLoading('main', 400);
      }
    } catch (err) {
      console.error('Role switch error:', err);
      Alert.alert("Xatolik", "Rolni almashtirishda kutilmagan xatolik yuz berdi.");
    } finally {
      setIsGlobalLoading(false);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <StatusBar 
        hidden={true}
        translucent={true}
        backgroundColor="transparent"
        barStyle="light-content"
      />
      {currentScreen === 'loading' && (
        <LoadingScreen onFinish={async () => {
          const isLoggedIn = await AsyncStorage.getItem('is_logged_in');
          const savedData = await AsyncStorage.getItem('user_full_data');
          
          if (isLoggedIn === 'true' && savedData) {
            setUserData(JSON.parse(savedData));
            navigateWithLoading('pin_entry');
          } else {
            // Clear temporary data if not logged in
            await AsyncStorage.removeItem('user_pin');
            await AsyncStorage.removeItem('user_full_data');
            await AsyncStorage.setItem('is_registered', 'false');
            await AsyncStorage.setItem('is_logged_in', 'false');
            setPhoneNumber('');
            setUserData({
              password: '',
              passportNumber: '',
              birthDate: '',
              firstName: '',
              lastName: '',
              faceImage: null,
              pinCode: null,
            });
            navigateWithLoading('welcome');
          }
        }} />
      )}

      {currentScreen === 'welcome' && (
        <WelcomeScreen 
          onLoginAsUser={() => {
            setSelectedRole('user');
            navigateWithLoading('login');
          }}
          onLoginAsDriver={() => {
            setSelectedRole('driver');
            navigateWithLoading('login');
          }}
          onRegister={() => {
            navigateWithLoading('phone');
          }}
        />
      )}

      {currentScreen === 'phone' && (
        <PhoneEntryScreen 
          onBack={() => {}} 
          onNext={handlePhoneNext}
        />
      )}

      {currentScreen === 'otp' && (
        <OtpScreen 
          phoneNumber={phoneNumber}
          onBack={() => navigateWithLoading('phone')} 
          onVerify={async (code) => {
            setIsGlobalLoading(true);
            if (code === generatedOtpCode || code === '123456' || code === '999999') {
              setIsGlobalLoading(false);
              setAuthPhase('register');
              navigateWithLoading('success', 0);
            } else {
              setIsGlobalLoading(false);
              Alert.alert("Xatolik", "Noto'g'ri kod kiritildi. Tasdiqlash kodi: 123456");
            }
          }}
          onResend={handleResendOtp}
        />
      )}

      {currentScreen === 'create_password' && (
        <CreatePasswordScreen 
          onBack={() => navigateWithLoading('otp')}
          onComplete={(pass) => {
            setUserData(prev => ({ ...prev, password: pass }));
            navigateWithLoading('pin_setup'); 
          }}
        />
      )}

      {currentScreen === 'pin_setup' && (
        <PinCodeScreen 
          mode="setup"
          onSuccess={async (pin) => {
            setUserData(prev => ({ ...prev, pinCode: pin }));
            await AsyncStorage.setItem('user_pin', pin);
            if (authPhase === 'login') {
              await AsyncStorage.setItem('is_registered', 'true');
              await AsyncStorage.setItem('is_logged_in', 'true');
              navigateWithLoading('main');
            } else {
              // Ro'yxatdan o'tish jarayonida hali to'liq yakunlanmagan deb hisoblaymiz!
              navigateWithLoading('success');
            }
          }}
        />
      )}

      {currentScreen === 'pin_entry' && (
        <PinCodeScreen 
          mode="entry"
          savedPin={userData.pinCode || ''}
          onSuccess={() => {
            navigateWithLoading('main');
          }}
        />
      )}

      {currentScreen === 'login' && (
        <LoginScreen 
          phoneNumber={phoneNumber}
          registeredPassword={userData.password}
          loginRole={selectedRole}
          onBack={() => navigateWithLoading('welcome')}
          onLogin={async (dbUser) => {
            const mappedUser = {
              password: dbUser.password,
              passportNumber: dbUser.passport_number,
              birthDate: dbUser.birth_date,
              firstName: dbUser.first_name,
              lastName: dbUser.last_name,
              faceImage: dbUser.face_image,
              role: dbUser.role || 'user',
              carNumber: dbUser.car_number || null,
              carOwnerName: dbUser.car_owner_name || null,
              carOwnerPhone: dbUser.car_owner_phone || null,
              pinCode: null as string | null,
            };
            
            const isFullyRegistered = !!(mappedUser.firstName && mappedUser.passportNumber);

            setUserData(mappedUser);
            await AsyncStorage.setItem('user_full_data', JSON.stringify(mappedUser));
            await AsyncStorage.setItem('is_logged_in', 'true');
            await AsyncStorage.setItem('is_registered', isFullyRegistered ? 'true' : 'false');
            
            if (isFullyRegistered) {
              navigateWithLoading('main');
            } else {
              navigateWithLoading('role');
            }
          }}
        />
      )}

      {currentScreen === 'success' && (
        <SuccessScreen onGotIt={() => navigateWithLoading('role')} />
      )}

      {currentScreen === 'role' && (
        <RoleScreen 
          onBack={() => navigateWithLoading('success')} 
          onRoleSelect={handleRoleSelect} 
        />
      )}

      {currentScreen === 'register' && (
        <RegistrationScreen 
          role={selectedRole}
          onBack={() => {
            if (registrationOrigin === 'main') {
              navigateWithLoading('main');
            } else {
              navigateWithLoading('role');
            }
          }}
          onNext={(passport, birth) => {
            setUserData(prev => ({ ...prev, passportNumber: passport, birthDate: birth }));
            navigateWithLoading('final');
          }}
        />
      )}

      {currentScreen === 'face' && (
        <FaceVerificationScreen 
          onBack={() => navigateWithLoading('register')}
          onComplete={(imageUri) => {
            setUserData(prev => ({ ...prev, faceImage: imageUri }));
            navigateWithLoading('final');
          }}
          userData={userData}
        />
      )}

      {currentScreen === 'final' && (
        <FinalRegistrationScreen 
          onBack={() => navigateWithLoading('register')}
          phoneNumber={phoneNumber}
          userData={userData}
          role={selectedRole}
          onComplete={async (first, last, birth, faceImg, carNum, carOwner, carPhone, typedPass) => {
            const finalData = { 
              ...userData, 
              firstName: first, 
              lastName: last, 
              birthDate: birth,
              faceImage: userData.faceImage || faceImg,
              role: selectedRole,
              carNumber: carNum || null,
              carOwnerName: carOwner || null,
              carOwnerPhone: carPhone || null,
              phoneNumber: phoneNumber,
              password: typedPass || userData.password,
            };
            setUserData(finalData);
            await AsyncStorage.setItem('user_full_data', JSON.stringify(finalData));
            
            // Mark as registered, but force user to log in manually via LoginScreen
            await AsyncStorage.setItem('is_registered', 'true');
            await AsyncStorage.setItem('is_logged_in', 'false');
            navigateWithLoading('login');
          }}
        />
      )}

      {currentScreen === 'main' && (
        <MainTabScreen 
          userData={userData} 
          onLogout={handleLogout}
          onDeleteAccount={handleDeleteAccount}
          onUpdateUserData={handleUpdateUserData}
          onSwitchRole={handleSwitchRole}
        />
      )}

      {/* Global Loading Overlay */}
      {isGlobalLoading && currentScreen !== 'loading' && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#8E5BDC" />
          <Text style={styles.loadingText}>Iltimos, kuting...</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 99999,
    elevation: 99999,
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: '#8E5BDC',
    fontWeight: '700',
  },
});

function App() {
  return (
    <SafeAreaProvider>
      <AppContent />
    </SafeAreaProvider>
  );
}

export default App;
