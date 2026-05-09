import React, { useState, useRef, useEffect } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard, Switch, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Scan } from 'lucide-react-native';
import LinearGradient from 'react-native-linear-gradient';
import { launchCamera } from 'react-native-image-picker';

export const RegistrationScreen = ({ role, onBack, onNext }: { role: 'driver' | 'user', onBack: () => void, onNext: (passport: string, birth: string) => void }) => {
  const insets = useSafeAreaInsets();
  const [passport, setPassport] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [isAgreed, setIsAgreed] = useState(false);
  
  const birthDateRef = useRef<TextInput>(null);
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handleScan = async () => {
    const result = await launchCamera({
      mediaType: 'photo',
      cameraType: 'back',
      saveToPhotos: false,
    });

    if (result.assets && result.assets.length > 0) {
      console.log('Photo taken:', result.assets[0].uri);
      // Bu yerda kelajakda OCR (matnni aniqlash) qo'shish mumkin
      // Hozircha shunchaki kamerani ochish kifoya
    }
  };

  const handlePassportChange = (text: string) => {
    // Faqat harf va raqamlarni qoldiramiz
    const cleaned = text.replace(/[^a-zA-Z0-9]/g, '');
    let formatted = '';
    
    // Dastlabki 2 ta belgi faqat harf bo'lishi kerak
    const letters = cleaned.slice(0, 2).replace(/[^a-zA-Z]/g, '').toUpperCase();
    const numbers = cleaned.slice(2, 9).replace(/[^0-9]/g, ''); // 7 ta raqam (standart)
    
    formatted = letters + numbers;
    setPassport(formatted);

    // Agar 2 ta harf va 7 ta raqam to'lsa, keyingi inputga o'tish
    if (formatted.length === 9) {
      birthDateRef.current?.focus();
    }
  };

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

  const isValid = passport.length === 9 && birthDate.length === 10 && isAgreed;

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
            <Text style={styles.title}>Ro'yxatdan o'tish</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.labelPurple}>Pasport seriyasi va raqami yoki JSHSHIR</Text>
              <View style={[styles.inputWrapper, styles.inputPurple]}>
                <TextInput
                  style={styles.input}
                  placeholder="AA1234657"
                  placeholderTextColor="#C7C7CC"
                  value={passport}
                  onChangeText={handlePassportChange}
                  autoCapitalize="characters"
                  maxLength={9}
                  // Dinamik keyboardType: dastlabki 2 ta harf uchun default, keyin numeric
                  keyboardType={passport.length >= 2 ? "number-pad" : "default"}
                />
                <TouchableOpacity style={styles.iconButton} onPress={handleScan}>
                  <Scan color="#E67E22" size={24} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.labelGray}>Tug'ilgan kun</Text>
              <View style={[styles.inputWrapper, styles.inputGray]}>
                <TextInput
                  ref={birthDateRef}
                  style={styles.input}
                  placeholder="kk.oo.yyyy"
                  placeholderTextColor="#C7C7CC"
                  value={birthDate}
                  onChangeText={handleBirthDateChange}
                  keyboardType="number-pad"
                  maxLength={10}
                />
              </View>
            </View>

            <View style={styles.agreementRow}>
              <View style={styles.agreementTextContainer}>
                <Text style={styles.agreementText}>
                  Men shartlarni qabul qilaman
                </Text>
                <TouchableOpacity>
                  <Text style={styles.agreementLink}>Foydalanuvchi kelishuvi va</Text>
                </TouchableOpacity>
                <TouchableOpacity>
                  <Text style={styles.agreementLink}>Maxfiylik siyosati</Text>
                </TouchableOpacity>
              </View>
              <Switch
                trackColor={{ false: "#D1D1D6", true: "#34C759" }}
                thumbColor="#FFFFFF"
                ios_backgroundColor="#D1D1D6"
                onValueChange={setIsAgreed}
                value={isAgreed}
              />
            </View>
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
              onPress={() => onNext(passport, birthDate)}
            >
              <LinearGradient
                colors={isValid ? ['#8E5BDC', '#5856D6'] : ['#E5E5EA', '#E5E5EA']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.gradientButton, !isValid && styles.gradientButtonDisabled]}
              >
                <Text style={[styles.buttonText, !isValid && styles.buttonTextDisabled]}>
                  Keyingi
                </Text>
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
    backgroundColor: '#FFFFFF',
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
    textAlign: 'center',
    marginBottom: 25,
  },
  inputGroup: {
    marginBottom: 16,
  },
  labelPurple: {
    fontSize: 14,
    color: '#8E5BDC',
    marginBottom: 6,
    fontWeight: '500',
  },
  labelGray: {
    fontSize: 14,
    color: '#333333',
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 50,
    borderRadius: 12,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    backgroundColor: '#FFFFFF',
  },
  inputPurple: {
    borderColor: '#8E5BDC',
  },
  inputGray: {
    borderColor: '#E5E5EA',
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#000000',
  },
  iconButton: {
    marginLeft: 10,
  },
  agreementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  agreementTextContainer: {
    flex: 1,
    marginRight: 20,
  },
  agreementText: {
    fontSize: 15,
    color: '#000000',
  },
  agreementLink: {
    fontSize: 15,
    color: '#8E5BDC',
    textDecorationLine: 'underline',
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
    color: '#A0A0A0',
  },
});
