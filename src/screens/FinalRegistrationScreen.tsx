import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard, Animated, ActivityIndicator, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useRef } from 'react';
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

const FinalRegistrationScreen = ({ onBack, onComplete, userData, phoneNumber, role = 'user' }: { 
  onBack: () => void, 
  onComplete: (
    first: string, 
    last: string, 
    birth: string, 
    faceImg: string | null, 
    carNum?: string, 
    carOwner?: string, 
    carPhone?: string,
    pass?: string
  ) => void,
  userData: any,
  phoneNumber: string,
  role?: 'driver' | 'user'
}) => {
  const insets = useSafeAreaInsets();
  
  // Tab control (for drivers)
  const [activeTab, setActiveTab] = useState<'personal' | 'vehicle'>('personal');
  
  // Personal Info States
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [birthDate, setBirthDate] = useState('');

  // Password States
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [otherAccounts, setOtherAccounts] = useState<any[]>([]);

  useEffect(() => {
    const checkOtherAccounts = async () => {
      try {
        const cleanPhone = phoneNumber.replace(/\D/g, '');
        const res = await fetch(`${API_URL}/api/users/by-phone/${cleanPhone}`);
        if (res.ok) {
          const data = await res.json();
          setOtherAccounts(data);
        }
      } catch (err) {
        console.warn('Failed to check other accounts:', err);
      }
    };
    checkOtherAccounts();
  }, [phoneNumber]);

  const oppositeRoleAccount = otherAccounts.find(acc => acc.role !== role);
  const isPasswordSameAsOther = !!(oppositeRoleAccount && password && password === oppositeRoleAccount.password);
  
  // Vehicle Info States (for drivers)
  const [carNumber, setCarNumber] = useState('');
  const [carOwnerName, setCarOwnerName] = useState('');
  const [carOwnerPhone, setCarOwnerPhone] = useState('+998');

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Validation Checks
  const doesBirthDateMatch = birthDate === (userData?.birthDate || '');
  const isPasswordValid = password.length >= 6 && password === confirmPassword && !isPasswordSameAsOther;
  const isPersonalValid = firstName.length > 2 && lastName.length > 2 && birthDate.length === 10 && doesBirthDateMatch && isPasswordValid;
  const isVehicleValid = carNumber.length >= 8 && carOwnerName.length > 2 && carOwnerPhone.length === 19;
  
  // Final validation depends on the role
  const isValid = role === 'driver' ? (isPersonalValid && isVehicleValid) : isPersonalValid;

  const handleBirthDateChange = (text: string) => {
    const cleaned = text.replace(/\D/g, '');
    let formatted = cleaned;

    if (cleaned.length > 2) {
      formatted = `${cleaned.slice(0, 2)}.${cleaned.slice(2)}`;
    }
    if (cleaned.length > 4) {
      formatted = `${formatted.slice(0, 5)}.${cleaned.slice(4, 8)}`;
    }

    setBirthDate(formatted);
  };

  const handleCarNumberChange = (text: string) => {
    // Keep only alphanumeric characters and uppercase them
    const cleaned = text.toUpperCase().replace(/[^A-Z0-9]/g, '');
    let formatted = cleaned;

    if (cleaned.length > 2) {
      formatted = `${cleaned.slice(0, 2)} | ${cleaned.slice(2, 8)}`;
    } else {
      formatted = cleaned;
    }
    
    // Max length is 2 (region) + 3 (separator) + 6 (plate chars) = 11 characters
    setCarNumber(formatted.slice(0, 11));
  };

  const handleCarOwnerPhoneChange = (text: string) => {
    const cleaned = text.replace(/\D/g, '');
    let formatted = cleaned;
    
    // Mask format: +998 (XX) XXX-XX-XX
    if (cleaned.startsWith('998')) {
      const body = cleaned.slice(3);
      if (body.length === 0) formatted = '+998';
      else if (body.length <= 2) formatted = `+998 (${body}`;
      else if (body.length <= 5) formatted = `+998 (${body.slice(0, 2)}) ${body.slice(2)}`;
      else if (body.length <= 7) formatted = `+998 (${body.slice(0, 2)}) ${body.slice(2, 5)}-${body.slice(5)}`;
      else formatted = `+998 (${body.slice(0, 2)}) ${body.slice(2, 5)}-${body.slice(5, 7)}-${body.slice(7, 9)}`;
    } else {
      if (cleaned.length === 0) formatted = '+998';
      else if (cleaned.length <= 2) formatted = `+998 (${cleaned}`;
      else if (cleaned.length <= 5) formatted = `+998 (${cleaned.slice(0, 2)}) ${cleaned.slice(2)}`;
      else if (cleaned.length <= 7) formatted = `+998 (${cleaned.slice(0, 2)}) ${cleaned.slice(2, 5)}-${cleaned.slice(5)}`;
      else formatted = `+998 (${cleaned.slice(0, 2)}) ${cleaned.slice(2, 5)}-${cleaned.slice(5, 7)}-${cleaned.slice(7, 9)}`;
    }
    setCarOwnerPhone(formatted.slice(0, 19));
  };

  const handleFinish = async () => {
    if (!isValid || isSubmitting) return;
    
    setIsSubmitting(true);
    try {
      const imageUrl = userData.faceImage;

      const response = await fetchWithTimeout(`${API_URL}/api/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          phone_number: phoneNumber,
          password: password,
          passport_number: userData.passportNumber,
          first_name: firstName,
          last_name: lastName,
          birth_date: birthDate,
          face_image: imageUrl,
          role: role,
          car_number: role === 'driver' ? carNumber : null,
          car_owner_name: role === 'driver' ? carOwnerName : null,
          car_owner_phone: role === 'driver' ? carOwnerPhone : null
        })
      }, 60000);

      const data = await response.json();

      if (!response.ok) {
        console.error('Registration server error:', data);
        Alert.alert('Xatolik', data.error || 'Ma\'lumotlarni saqlashda xatolik yuz berdi');
      } else {
        onComplete(
          firstName, 
          lastName, 
          birthDate, 
          imageUrl, 
          role === 'driver' ? carNumber : undefined, 
          role === 'driver' ? carOwnerName : undefined, 
          role === 'driver' ? carOwnerPhone : undefined,
          password
        );
      }
    } catch (err) {
      console.error('Unexpected registration error:', err);
      Alert.alert(
        'Tarmoq xatoligi',
        'Serverga ulanib bo\'lmadi (Render.com faollashayotgan bo\'lishi mumkin). Ro\'yxatdan o\'tish ma\'lumotlarini faqat ushbu qurilmada (offlayn) saqlab, davom etishni xohlaysizmi?',
        [
          { text: 'Yo\'q', style: 'cancel' },
          { 
            text: 'Ha (Offlayn)', 
            onPress: () => {
              onComplete(
                firstName, 
                lastName, 
                birthDate, 
                userData.faceImage, 
                role === 'driver' ? carNumber : undefined, 
                role === 'driver' ? carOwnerName : undefined, 
                role === 'driver' ? carOwnerPhone : undefined,
                password
              );
            }
          }
        ]
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      style={styles.flex1} 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={[styles.container, { paddingTop: insets.top + 30, paddingBottom: insets.bottom + 20 }]}>
          
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={onBack}>
              <ArrowLeft color="#8E5BDC" size={28} strokeWidth={2.5} />
            </TouchableOpacity>
          </View>

          <View style={styles.content}>
            <Text style={styles.title}>
              {role === 'driver' ? 'Haydovchi varaqasi' : 'Shaxsiy ma\'lumotlar'}
            </Text>
            <Text style={styles.subtitle}>
              {role === 'driver' ? 'Iltimos, shaxsiy va transport ma\'lumotlarini kiriting' : 'Iltimos, o\'z ism-familiyangizni kiriting'}
            </Text>

            {/* Segmented Tab Switcher (Only for drivers) */}
            {role === 'driver' && (
              <View style={styles.segmentContainer}>
                <TouchableOpacity 
                  style={[styles.segmentButton, activeTab === 'personal' && styles.segmentButtonActive]}
                  activeOpacity={0.8}
                  onPress={() => setActiveTab('personal')}
                >
                  <View style={styles.tabRow}>
                    <Text style={[styles.segmentText, activeTab === 'personal' && styles.segmentTextActive]}>
                      Ma'lumot
                    </Text>
                    {isPersonalValid && <View style={styles.greenDot} />}
                  </View>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.segmentButton, activeTab === 'vehicle' && styles.segmentButtonActive]}
                  activeOpacity={0.8}
                  onPress={() => setActiveTab('vehicle')}
                >
                  <View style={styles.tabRow}>
                    <Text style={[styles.segmentText, activeTab === 'vehicle' && styles.segmentTextActive]}>
                      Transport
                    </Text>
                    {isVehicleValid && <View style={styles.greenDot} />}
                  </View>
                </TouchableOpacity>
              </View>
            )}

            {/* Render Personal Info Tab */}
            {activeTab === 'personal' && (
              <View>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Ismingiz</Text>
                  <TextInput
                    style={styles.iosInput}
                    placeholder="Masalan: Aziz"
                    placeholderTextColor="#C7C7CC"
                    value={firstName}
                    onChangeText={setFirstName}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Familiyangiz</Text>
                  <TextInput
                    style={styles.iosInput}
                    placeholder="Masalan: Rahimov"
                    placeholderTextColor="#C7C7CC"
                    value={lastName}
                    onChangeText={setLastName}
                  />
                </View>

                {/* Password Input Group */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Parol yarating (Kamida 6 ta belgi)</Text>
                  <View style={styles.passwordWrapper}>
                    <TextInput
                      style={[styles.iosInput, { flex: 1, paddingRight: 80 }]}
                      placeholder="Masalan: User123"
                      placeholderTextColor="#C7C7CC"
                      secureTextEntry={!showPassword}
                      value={password}
                      onChangeText={setPassword}
                    />
                    <TouchableOpacity 
                      style={styles.eyeBtn} 
                      onPress={() => setShowPassword(!showPassword)}
                    >
                      <Text style={styles.eyeBtnText}>{showPassword ? "Yashirish" : "Ko'rsatish"}</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Confirm Password Input Group */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Parolni tasdiqlang</Text>
                  <View style={styles.passwordWrapper}>
                    <TextInput
                      style={[styles.iosInput, { flex: 1, paddingRight: 80 }]}
                      placeholder="Parolni qayta kiriting"
                      placeholderTextColor="#C7C7CC"
                      secureTextEntry={!showConfirmPassword}
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                    />
                    <TouchableOpacity 
                      style={styles.eyeBtn} 
                      onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    >
                      <Text style={styles.eyeBtnText}>{showConfirmPassword ? "Yashirish" : "Ko'rsatish"}</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {isPasswordSameAsOther ? (
                  <View style={{ marginBottom: 12, paddingHorizontal: 4 }}>
                    <Text style={{ color: '#FF3B30', fontSize: 12, fontWeight: '600' }}>
                      Xatolik: Ushbu parol ikkinchi hisobingiz paroli bilan bir xil bo'lmasligi kerak!
                    </Text>
                  </View>
                ) : null}

                {password && confirmPassword && password !== confirmPassword ? (
                  <View style={{ marginBottom: 12, paddingHorizontal: 4 }}>
                    <Text style={{ color: '#FF3B30', fontSize: 12, fontWeight: '600' }}>
                      Parollar mos kelmadi!
                    </Text>
                  </View>
                ) : null}

                <View style={styles.inputGroup}>
                  <View style={styles.labelRow}>
                    <Text style={styles.label}>Tug'ilgan kuningiz</Text>
                    <Text style={styles.exampleText}>Masalan: 03.03.2003</Text>
                  </View>
                  <TextInput
                    style={styles.iosInput}
                    placeholder="KK.OO.YYYY"
                    placeholderTextColor="#C7C7CC"
                    value={birthDate}
                    onChangeText={handleBirthDateChange}
                    keyboardType="number-pad"
                    maxLength={10}
                  />
                  {birthDate.length === 10 && !doesBirthDateMatch && (
                    <Text style={styles.errorText}>
                      Kiritilgan sana pasportingizdagi tug'ilgan sana bilan mos kelmadi!
                    </Text>
                  )}
                </View>
              </View>
            )}

            {/* Render Vehicle Info Tab */}
            {activeTab === 'vehicle' && role === 'driver' && (
              <View>
                <View style={styles.inputGroup}>
                  <View style={styles.labelRow}>
                    <Text style={styles.label}>Mashina raqami</Text>
                    <Text style={styles.exampleText}>Format: 10 | A201AE</Text>
                  </View>
                  <TextInput
                    style={[styles.iosInput, styles.carPlateInput]}
                    placeholder="10 | A201AE"
                    placeholderTextColor="#C7C7CC"
                    value={carNumber}
                    onChangeText={handleCarNumberChange}
                    autoCapitalize="characters"
                    maxLength={11}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Mashina egasining ism familiyasi</Text>
                  <TextInput
                    style={styles.iosInput}
                    placeholder="Masalan: Aziz Rahimov"
                    placeholderTextColor="#C7C7CC"
                    value={carOwnerName}
                    onChangeText={setCarOwnerName}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Mashina egasining telefon raqami</Text>
                  <TextInput
                    style={styles.iosInput}
                    placeholder="+998 (90) 123-45-67"
                    placeholderTextColor="#C7C7CC"
                    value={carOwnerPhone}
                    onChangeText={handleCarOwnerPhoneChange}
                    keyboardType="phone-pad"
                    maxLength={19}
                  />
                </View>
              </View>
            )}
          </View>

          <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
            <TouchableOpacity 
              activeOpacity={1}
              disabled={!isValid}
              onPressIn={() => {
                if (!isValid) return;
                Animated.spring(scaleAnim, { toValue: 0.95, useNativeDriver: true }).start();
              }}
              onPressOut={() => Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start()}
              onPress={handleFinish}
            >
              <LinearGradient
                colors={isValid ? ['#8E5BDC', '#5856D6'] : ['#E5E5EA', '#E5E5EA']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.gradientButton, (!isValid || isSubmitting) && styles.gradientButtonDisabled]}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={[styles.buttonText, !isValid && styles.buttonTextDisabled]}>
                    Ro'yxatdan o'tishni yakunlash
                  </Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  flex1: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  container: {
    flex: 1,
    paddingHorizontal: 24,
  },
  header: {
    height: 44,
    justifyContent: 'center',
    marginBottom: 20,
    marginLeft: -8,
  },
  backButton: {
    padding: 8,
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#000000',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: '#8E8E93',
    marginBottom: 16,
  },
  segmentContainer: {
    flexDirection: 'row',
    backgroundColor: '#F2F2F7',
    borderRadius: 12,
    padding: 3,
    marginBottom: 16,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
  },
  segmentButtonActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  tabRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  segmentText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#8E8E93',
  },
  segmentTextActive: {
    color: '#8E5BDC', // premium brand active text color
    fontWeight: '700',
  },
  greenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#34C759',
  },
  inputGroup: {
    marginBottom: 20,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#3A3A3C',
    marginBottom: 4,
  },
  exampleText: {
    fontSize: 12,
    color: '#8E8E93',
    fontWeight: '500',
  },
  iosInput: {
    height: 46,
    backgroundColor: '#F2F2F7',
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 15,
    color: '#000000',
  },
  carPlateInput: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 2,
    color: '#1C1C1E',
  },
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
  gradientButtonDisabled: {
    shadowOpacity: 0,
    elevation: 0,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  buttonTextDisabled: {
    color: '#C7C7CC',
  },
  errorText: {
    color: '#FF3B30',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 6,
    paddingHorizontal: 4,
  },
  passwordWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
    width: '100%',
  },
  eyeBtn: {
    position: 'absolute',
    right: 14,
    height: '100%',
    justifyContent: 'center',
  },
  eyeBtnText: {
    color: '#8E5BDC',
    fontSize: 12,
    fontWeight: '700',
  },
});

export default FinalRegistrationScreen;
