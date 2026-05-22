import React, { useState, useRef } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard, Animated, ActivityIndicator, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Lock, Eye, EyeOff, Phone } from 'lucide-react-native';
import LinearGradient from 'react-native-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../lib/config';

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

export const LoginScreen = ({ 
  onBack, 
  onLogin, 
  phoneNumber, 
  registeredPassword,
  loginRole
}: { 
  onBack: () => void, 
  onLogin: (user: any) => void, 
  phoneNumber: string,
  registeredPassword?: string,
  loginRole: 'driver' | 'user'
}) => {
  const insets = useSafeAreaInsets();
  const [typedPhone, setTypedPhone] = useState('');
  const [password, setPassword] = useState('');
  const [isFocusedPhone, setIsFocusedPhone] = useState(false);
  const [isFocusedPass, setIsFocusedPass] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loginError, setLoginError] = useState('');
  
  const scaleAnim = useRef(new Animated.Value(1)).current;

  // Phone input formatting (90 123-45-67)
  const handlePhoneChange = (text: string) => {
    const cleaned = text.replace(/\D/g, '');
    let formatted = cleaned;

    if (cleaned.length > 2) {
      formatted = `${cleaned.slice(0, 2)} ${cleaned.slice(2)}`;
    }
    if (cleaned.length > 5) {
      formatted = `${formatted.slice(0, 6)}-${cleaned.slice(5)}`;
    }
    if (cleaned.length > 7) {
      formatted = `${formatted.slice(0, 9)}-${cleaned.slice(7)}`;
    }

    setTypedPhone(formatted);
  };

  const isPhoneValid = typedPhone.replace(/\D/g, '').length >= 9;
  const isPassValid = password.length >= 6;
  const isFormValid = isPhoneValid && isPassValid;

  const handlePressIn = () => {
    if (!isFormValid || isSubmitting) return;
    Animated.spring(scaleAnim, {
      toValue: 0.95,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  const handleLoginPress = async () => {
    if (!isFormValid || isSubmitting) return;

    setIsSubmitting(true);
    setLoginError('');

    const cleanTypedPhone = typedPhone.replace(/\D/g, '');

    try {
      // First try authenticating with the backend - timeout increased to 30s to allow Render instance to wake up
      const res = await fetchWithTimeout(`${API_URL}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          phone_number: cleanTypedPhone, 
          password: password, 
          role: loginRole 
        })
      }, 30000);

      if (res.ok) {
        const data = await res.json();
        const mappedUser = {
          phoneNumber: data.phone_number,
          firstName: data.first_name,
          lastName: data.last_name,
          birthDate: data.birth_date,
          passportNumber: data.passport_number,
          faceImage: data.face_image,
          role: data.role,
          carNumber: data.car_number,
          carOwnerName: data.car_owner_name,
          carOwnerPhone: data.car_owner_phone,
          pinCode: null
        };
        onLogin(mappedUser);
        return;
      } else {
        const errorData = await res.json();
        setLoginError(errorData.error || "Tizimga kirishda xatolik yuz berdi");
        setIsSubmitting(false);
        return; // Stop here, do not fallback to test mode if server explicitly rejected credentials
      }
    } catch (err) {
      console.warn('Backend login network error/timeout, attempting local fallback:', err);
    }

    // Attempt local fallback if backend failed or returned error
    try {
      const savedData = await AsyncStorage.getItem('user_full_data');
      if (savedData) {
        const parsed = JSON.parse(savedData);
        const storedPhone = (parsed.phoneNumber || '').replace(/\D/g, '');
        const storedPass = parsed.password || registeredPassword || '';
        
        if (storedPhone.endsWith(cleanTypedPhone) && storedPass === password) {
          onLogin(parsed);
          setIsSubmitting(false);
          return;
        }
      }
    } catch (fallbackErr) {
      console.warn('Local AsyncStorage query failed:', fallbackErr);
    }

    // If local fallback did not match or did not exist, prompt for offline test login
    Alert.alert(
      'Tarmoq xatoligi',
      'Serverga ulanib bo\'lmadi (Render.com faollashayotgan bo\'lishi mumkin). Sinov (Test) rejimi orqali kirishni xohlaysizmi?',
      [
        { 
          text: 'Yo\'q', 
          onPress: () => {
            setLoginError("Telefon raqami yoki parol noto'g'ri yoki tarmoq xatosi.");
            setIsSubmitting(false);
          },
          style: 'cancel' 
        },
        {
          text: 'Ha (Test rejimi)',
          onPress: () => {
            const dummyUser = {
              phoneNumber: cleanTypedPhone,
              firstName: 'Test',
              lastName: 'Foydalanuvchi',
              birthDate: '01.01.2000',
              passportNumber: 'AA1234567',
              faceImage: null,
              role: loginRole,
              carNumber: loginRole === 'driver' ? '10 | A777AA' : null,
              carOwnerName: loginRole === 'driver' ? 'Test Haydovchi' : null,
              carOwnerPhone: loginRole === 'driver' ? '+998 (90) 111-22-33' : null,
              pinCode: null
            };
            onLogin(dummyUser);
            setIsSubmitting(false);
          }
        }
      ]
    );
  };

  return (
    <View style={styles.flex1}>
      <KeyboardAvoidingView 
        style={styles.flex1} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={[styles.container, { paddingTop: insets.top + 30, paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.header}>
              <TouchableOpacity style={styles.backButton} onPress={onBack} activeOpacity={0.7}>
                <ArrowLeft color="#8E5BDC" size={24} strokeWidth={2.5} />
              </TouchableOpacity>
            </View>

            <View style={styles.titleArea}>
              <Text style={styles.largeTitle}>Kirish</Text>
              <Text style={styles.subtitle}>
                Tizimga kirish uchun telefon raqamingiz va parolingizni kiriting.
              </Text>
            </View>

            {/* Phone Input Field */}
            <View style={[styles.inputSection, isFocusedPhone && styles.inputSectionFocused]}>
              <View style={styles.iconContainer}>
                <Phone color={isFocusedPhone ? "#8E5BDC" : "#A0A0A0"} size={20} strokeWidth={2.5} />
              </View>
              <View style={styles.inputWrapper}>
                <Text style={[styles.prefix, isFocusedPhone && styles.prefixFocused]}>+998</Text>
                <View style={styles.inputDivider} />
                <TextInput
                  style={styles.input}
                  placeholder="00 000-00-00"
                  placeholderTextColor="#C7C7CC"
                  keyboardType="number-pad"
                  value={typedPhone}
                  onChangeText={handlePhoneChange}
                  maxLength={12}
                  onFocus={() => setIsFocusedPhone(true)}
                  onBlur={() => setIsFocusedPhone(false)}
                  autoFocus
                />
              </View>
            </View>

            {/* Password Input Field */}
            <View style={[styles.inputSection, isFocusedPass && styles.inputSectionFocused, { marginTop: 14 }]}>
              <View style={styles.iconContainer}>
                <Lock color={isFocusedPass ? "#8E5BDC" : "#A0A0A0"} size={20} strokeWidth={2.5} />
              </View>
              <TextInput
                style={styles.input}
                placeholder="Parol"
                placeholderTextColor="#C7C7CC"
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
                onFocus={() => setIsFocusedPass(true)}
                onBlur={() => setIsFocusedPass(false)}
              />
              <TouchableOpacity 
                style={styles.eyeIcon} 
                onPress={() => setShowPassword(!showPassword)}
              >
                {showPassword ? (
                  <EyeOff color="#A0A0A0" size={18} />
                ) : (
                  <Eye color="#A0A0A0" size={18} />
                )}
              </TouchableOpacity>
            </View>

            {loginError ? (
              <View style={styles.errorTextRow}>
                <Text style={styles.errorText}>{loginError}</Text>
              </View>
            ) : null}

            <TouchableOpacity style={styles.forgotPassword}>
              <Text style={styles.forgotPasswordText}>Parolni unutdingizmi?</Text>
            </TouchableOpacity>

            <View style={styles.spacer} />

            <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
              <TouchableOpacity 
                activeOpacity={1}
                disabled={!isFormValid || isSubmitting}
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
                onPress={handleLoginPress}
              >
                <LinearGradient
                  colors={isFormValid && !isSubmitting ? ['#8E5BDC', '#5856D6'] : ['#E5E5EA', '#E5E5EA']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.gradientButton, (!isFormValid || isSubmitting) && styles.gradientButtonDisabled]}
                >
                  {isSubmitting ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text style={[styles.buttonText, !isFormValid && styles.buttonTextDisabled]}>
                      Kirish
                    </Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  flex1: { flex: 1, backgroundColor: '#FAFAFC' },
  container: { flex: 1, backgroundColor: '#FAFAFC', paddingHorizontal: 24 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 15, marginLeft: -4 },
  backButton: {
    padding: 8,
    marginLeft: -8,
  },
  titleArea: { marginBottom: 25 },
  largeTitle: { fontSize: 30, fontWeight: '800', color: '#1A1A1A', marginBottom: 8, letterSpacing: 0.5 },
  subtitle: { fontSize: 14, color: '#8E8E93', lineHeight: 20, fontWeight: '400' },
  inputSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 50,
    shadowColor: '#8E5BDC',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  inputSectionFocused: { borderColor: '#8E5BDC', shadowOpacity: 0.12, backgroundColor: '#F8F5FF' },
  iconContainer: { marginRight: 10 },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: '100%',
  },
  prefix: {
    fontSize: 15,
    fontWeight: '700',
    color: '#8E8E93',
    marginRight: 8,
  },
  prefixFocused: {
    color: '#8E5BDC',
  },
  inputDivider: {
    width: 1,
    height: 18,
    backgroundColor: '#E5E5EA',
    marginRight: 10,
  },
  eyeIcon: { padding: 4 },
  input: { flex: 1, fontSize: 15, fontWeight: '600', color: '#1A1A1A', height: '100%' },
  forgotPassword: { alignSelf: 'flex-end', marginTop: 12 },
  forgotPasswordText: { color: '#8E5BDC', fontSize: 13, fontWeight: '600' },
  spacer: { flex: 1 },
  gradientButton: {
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#5856D6',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 6,
  },
  gradientButtonDisabled: { shadowOpacity: 0, elevation: 0 },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700', letterSpacing: 0.5 },
  buttonTextDisabled: { color: '#A0A0A0' },
  errorTextRow: {
    marginTop: 8,
    paddingHorizontal: 6,
  },
  errorText: {
    color: '#FF3B30',
    fontSize: 12,
    fontWeight: '600',
  },
});
