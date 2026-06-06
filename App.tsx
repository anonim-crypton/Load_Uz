/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import React, { useState, useEffect } from 'react';
import { StatusBar, View, ActivityIndicator, StyleSheet, Text, Modal, Alert, Platform, TouchableOpacity, AppState, AppStateStatus } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import messaging from '@react-native-firebase/messaging';
import LinearGradient from 'react-native-linear-gradient';
import { ShieldAlert } from 'lucide-react-native';
import { API_URL } from './src/lib/config';
import { sendVerificationSMS } from './EskizService';
import { SupportChatScreen } from './src/screens/SupportChatScreen';

import { LoadingScreen } from './src/screens/LoadingScreen';
import { IntroScreen } from './src/screens/IntroScreen';
import { WelcomeScreen } from './src/screens/WelcomeScreen';
import { PhoneEntryScreen } from './src/screens/PhoneEntryScreen';
import { OtpScreen } from './src/screens/OtpScreen';
import { SuccessScreen } from './src/screens/SuccessScreen';
import { RoleScreen } from './src/screens/RoleScreen';
import { RegistrationScreen } from './src/screens/RegistrationScreen';
import FinalRegistrationScreen from './src/screens/FinalRegistrationScreen';
import { CreatePasswordScreen } from './src/screens/CreatePasswordScreen';
import { PinCodeScreen } from './src/screens/PinCodeScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import MainTabScreen from './src/screens/MainTabScreen';
import { MaintenanceScreen } from './src/screens/MaintenanceScreen';

// Global font override
interface TextWithDefaultProps extends React.FC<TextProps> {
  defaultProps?: TextProps;
}
const CustomText = Text as unknown as TextWithDefaultProps;
if (!CustomText.defaultProps) {
  CustomText.defaultProps = {};
}
CustomText.defaultProps.style = [
  { fontFamily: 'SF-Pro-Display-Semibold' }
];

const { width } = Dimensions.get('window');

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
  // state: 'loading' | 'intro' | 'welcome' | 'phone' | 'otp' | 'create_password' | 'pin_setup' | 'pin_entry' | 'login' | 'success' | 'role' | 'register' | 'final' | 'main'
  const [currentScreen, setCurrentScreen] = useState<'loading' | 'intro' | 'welcome' | 'phone' | 'otp' | 'create_password' | 'pin_setup' | 'pin_entry' | 'login' | 'success' | 'role' | 'register' | 'final' | 'main'>('loading');

  // Sync Firebase Topics
  useEffect(() => {
    const syncFCM = async () => {
      try {
        await messaging().requestPermission();
        if (userData?.role === 'driver') {
          await messaging().subscribeToTopic('drivers');
          await messaging().unsubscribeFromTopic('clients');
        } else if (userData?.role === 'user') {
          await messaging().subscribeToTopic('clients');
          await messaging().unsubscribeFromTopic('drivers');
        } else {
          await messaging().subscribeToTopic('all');
        }
      } catch (err) {
        console.warn('FCM ulanishda xato (bu normal):', err);
      }
    };
    syncFCM();
  }, [userData?.role]);

  const [isGlobalLoading, setIsGlobalLoading] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [selectedRole, setSelectedRole] = useState<'driver' | 'user'>('user');
  const [authPhase, setAuthPhase] = useState<'register' | 'login'>('register');
  const [userData, setUserData] = useState<any>({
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

  // Device management states
  const [deviceId, setDeviceId] = useState('');
  const [isBlocked, setIsBlocked] = useState(false);
  const [isFrozen, setIsFrozen] = useState(false);
  const [showBlockedSupport, setShowBlockedSupport] = useState(false);

  useEffect(() => {
    const initDevice = async () => {
      let devId = await AsyncStorage.getItem('device_id');
      if (!devId) {
        devId = 'dev_' + Math.random().toString(36).substring(2, 15) + '_' + Date.now();
        await AsyncStorage.setItem('device_id', devId);
      }
      setDeviceId(devId);
    };
    initDevice();
  }, []);

  useEffect(() => {
    if (!deviceId) return;

    const checkStatus = async () => {
      try {
        const activePhone = userData?.phoneNumber || phoneNumber || (await AsyncStorage.getItem('last_logged_in_phone')) || '';
        
        const deviceName = Platform.OS === 'ios' ? 'iPhone' : 'Android Device';
        const osVer = Platform.Version ? Platform.Version.toString() : 'Unknown';

        const response = await fetch(`${API_URL}/api/devices/check-status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone_number: activePhone,
            deviceId: deviceId,
            device_name: deviceName,
            os_version: osVer
          })
        });

        if (response.ok) {
          const data = await response.json();
          if (data.is_blocked) {
            setIsBlocked(true);
          } else {
            setIsBlocked(false);
          }
          if (data.is_frozen) {
            setIsFrozen(true);
          } else {
            setIsFrozen(false);
          }
          
          if (data.is_logged_out) {
            // Only force logout if the user is actually logged into an account
            if (userData?.phoneNumber) {
              // Reset is_logged_out status on server so they can login again
              await fetch(`${API_URL}/api/admin/devices/action`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  phone_number: activePhone,
                  deviceId: deviceId,
                  action: 'reset_logout'
                })
              });
              handleLogout();
            }
          }
        }
      } catch (err) {
        console.warn('Status check loop error:', err);
      }
    };

    // run initially
    checkStatus();

    const interval = setInterval(checkStatus, 5000);
    return () => clearInterval(interval);
  }, [deviceId, userData?.phoneNumber, phoneNumber]);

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
    AsyncStorage.setItem('last_logged_in_phone', phone).catch(console.warn);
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
            phoneNumber: phoneNumber || userData.phoneNumber,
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
          setUserData((prev: any) => ({
            ...prev,
            phoneNumber: phoneNumber || userData.phoneNumber,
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

        const updated = { 
          ...userData, 
          role: 'user',
          phoneNumber: phoneNumber || userData.phoneNumber
        };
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
            const parsed = JSON.parse(savedData);
            setUserData(parsed);
            if (parsed.phoneNumber) {
              setPhoneNumber(parsed.phoneNumber);
              AsyncStorage.setItem('last_logged_in_phone', parsed.phoneNumber).catch(console.warn);
            }
            navigateWithLoading('main');
          } else {
            // Clear temporary data if not logged in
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
            navigateWithLoading('intro');
          }
        }} />
      )}

      {currentScreen === 'intro' && (
        <IntroScreen onContinue={() => navigateWithLoading('welcome')} />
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
              navigateWithLoading('role', 0);
            } else {
              setIsGlobalLoading(false);
              Alert.alert("Xatolik", "Noto'g'ri kod kiritildi. Tasdiqlash kodi: 123456");
            }
          }}
          onResend={handleResendOtp}
        />
      )}


      {currentScreen === 'login' && (
        <LoginScreen 
          phoneNumber={phoneNumber}
          registeredPassword={userData.password}
          loginRole={selectedRole}
          onBack={() => navigateWithLoading('welcome')}
          onLogin={async (userObj) => {
            setUserData(userObj);
            if (userObj.phoneNumber) {
              setPhoneNumber(userObj.phoneNumber);
            }
            await AsyncStorage.setItem('user_full_data', JSON.stringify(userObj));
            await AsyncStorage.setItem('is_logged_in', 'true');
            await AsyncStorage.setItem('is_registered', 'true');
            
            navigateWithLoading('main');
          }}
        />
      )}

      {currentScreen === 'role' && (
        <RoleScreen 
          onBack={() => navigateWithLoading('welcome')} 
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
            setUserData((prev: any) => ({ ...prev, passportNumber: passport, birthDate: birth }));
            navigateWithLoading('final');
          }}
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
            
            // Mark as completely unregistered until they properly login
            await AsyncStorage.removeItem('is_logged_in');
            await AsyncStorage.removeItem('is_registered');
            navigateWithLoading('welcome');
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

      {/* Blocked Device Overlay */}
      {isBlocked && (
        <View style={styles.blockedOverlay}>
          <ShieldAlert color="#FF3B30" size={80} strokeWidth={1.5} />
          <Text style={styles.blockedTitle}>OGOHLANTIRISH!</Text>
          <Text style={styles.blockedText}>
            Sizning qurilmangiz bloklandi! Tizimga kirish cheklangan.
          </Text>
          
          <TouchableOpacity 
            style={styles.blockedButton}
            onPress={() => setShowBlockedSupport(true)}
            activeOpacity={0.8}
          >
            <Text style={styles.blockedButtonText}>Yordam bo'limiga yozish</Text>
          </TouchableOpacity>

          <Modal
            visible={showBlockedSupport}
            animationType="slide"
            onRequestClose={() => setShowBlockedSupport(false)}
          >
            <SupportChatScreen 
              userPhone={userData?.phoneNumber || phoneNumber}
              userName={`${userData?.firstName || ''} ${userData?.lastName || ''}`.trim()}
              deviceId={deviceId}
              onClose={() => setShowBlockedSupport(false)}
            />
          </Modal>
        </View>
      )}

      {/* Frozen Device Overlay */}
      {isFrozen && !isBlocked && (
        <View style={styles.frozenOverlayAbsolute}>
          <MaintenanceScreen />
        </View>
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
  blockedOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#000000',
    zIndex: 99998,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  frozenOverlayAbsolute: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#F8F9FC',
    zIndex: 99998,
  },
  blockedTitle: {
    color: '#FF3B30',
    fontSize: 24,
    fontWeight: '900',
    marginTop: 24,
    textAlign: 'center',
    letterSpacing: 1.5,
  },
  blockedText: {
    color: '#E5E5EA',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 24,
    paddingHorizontal: 20,
    fontWeight: '600',
  },
  blockedButton: {
    position: 'absolute',
    bottom: 60,
    left: 24,
    right: 24,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FF3B30',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#FF3B30',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 6,
  },
  blockedButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.5,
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
