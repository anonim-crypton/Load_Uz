import React, { useState, useRef } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Lock, CheckCircle2, AlertCircle, Eye, EyeOff } from 'lucide-react-native';
import LinearGradient from 'react-native-linear-gradient';

export const CreatePasswordScreen = ({ onBack, onComplete }: { onBack: () => void, onComplete: (password: string) => void }) => {
  const insets = useSafeAreaInsets();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [isFocusedPass, setIsFocusedPass] = useState(false);
  const [isFocusedConf, setIsFocusedConf] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const scaleAnim = useRef(new Animated.Value(1)).current;

  // Validation logic
  const isValidChars = /^[a-zA-Z0-9!@#$%^&*]+$/.test(password);
  const hasMinLength = password.length >= 6;
  
  let passMessage = '';
  let passStatus: 'idle' | 'success' | 'error' = 'idle';

  if (password.length > 0) {
    if (!isValidChars) {
      passMessage = "Faqat harf, son yoki !@#$%^&* ishlatish mumkin";
      passStatus = 'error';
    } else if (!hasMinLength) {
      passMessage = "Kamida 6 ta belgi bo'lishi kerak";
      passStatus = 'error';
    } else {
      passMessage = "Ajoyib parol!";
      passStatus = 'success';
    }
  }

  let confMessage = '';
  let confStatus: 'idle' | 'success' | 'error' = 'idle';

  if (confirmPassword.length > 0) {
    if (confirmPassword === password && passStatus === 'success') {
      confMessage = "Parollar mos keldi!";
      confStatus = 'success';
    } else {
      confMessage = "Parol mos emas!";
      confStatus = 'error';
    }
  }

  const isFormValid = passStatus === 'success' && confStatus === 'success';

  const handlePressIn = () => {
    if (!isFormValid) return;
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

  return (
    <KeyboardAvoidingView 
      style={styles.flex1} 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={[styles.container, { paddingTop: insets.top + 30, paddingBottom: insets.bottom + 20 }]}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={onBack} activeOpacity={0.7}>
              <ArrowLeft color="#8E5BDC" size={26} strokeWidth={2.5} />
            </TouchableOpacity>
          </View>

          <View style={styles.titleArea}>
            <Text style={styles.largeTitle}>Yangi parol{'\n'}yaratish</Text>
            <Text style={styles.subtitle}>
              Hisobingiz xavfsizligi uchun kuchli parol o'rnating. Kamida 6 ta belgi.
            </Text>
          </View>

          {/* Password Input */}
          <View style={styles.inputGroup}>
            {passMessage ? (
              <View style={styles.messageRow}>
                {passStatus === 'success' ? (
                  <CheckCircle2 color="#34C759" size={14} />
                ) : (
                  <AlertCircle color="#FF3B30" size={14} />
                )}
                <Text style={[styles.messageText, passStatus === 'success' ? styles.textSuccess : styles.textError]}>
                  {passMessage}
                </Text>
              </View>
            ) : null}
            <View style={[styles.inputSection, isFocusedPass && styles.inputSectionFocused, passStatus === 'error' && styles.inputSectionError]}>
              <View style={styles.iconContainer}>
                <Lock color={isFocusedPass ? "#8E5BDC" : "#A0A0A0"} size={22} strokeWidth={2.5} />
              </View>
              <TextInput
                style={styles.input}
                placeholder="Yangi parol"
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
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                {showPassword ? (
                  <EyeOff color="#A0A0A0" size={20} />
                ) : (
                  <Eye color="#A0A0A0" size={20} />
                )}
              </TouchableOpacity>
            </View>
          </View>

          {/* Confirm Password Input */}
          <View style={styles.inputGroup}>
            {confMessage ? (
              <View style={styles.messageRow}>
                {confStatus === 'success' ? (
                  <CheckCircle2 color="#34C759" size={14} />
                ) : (
                  <AlertCircle color="#FF3B30" size={14} />
                )}
                <Text style={[styles.messageText, confStatus === 'success' ? styles.textSuccess : styles.textError]}>
                  {confMessage}
                </Text>
              </View>
            ) : null}
            <View style={[styles.inputSection, isFocusedConf && styles.inputSectionFocused, confStatus === 'error' && styles.inputSectionError]}>
              <View style={styles.iconContainer}>
                <Lock color={isFocusedConf ? "#8E5BDC" : "#A0A0A0"} size={22} strokeWidth={2.5} />
              </View>
              <TextInput
                style={styles.input}
                placeholder="Parolni tasdiqlang"
                placeholderTextColor="#C7C7CC"
                secureTextEntry={!showConfirmPassword}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                onFocus={() => setIsFocusedConf(true)}
                onBlur={() => setIsFocusedConf(false)}
              />
              <TouchableOpacity 
                style={styles.eyeIcon} 
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                {showConfirmPassword ? (
                  <EyeOff color="#A0A0A0" size={20} />
                ) : (
                  <Eye color="#A0A0A0" size={20} />
                )}
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.spacer} />

          {/* Gradient Button */}
          <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
            <TouchableOpacity 
              activeOpacity={1}
              disabled={!isFormValid}
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              onPress={() => onComplete(password)}
            >
              <LinearGradient
                colors={isFormValid ? ['#8E5BDC', '#5856D6'] : ['#E5E5EA', '#E5E5EA']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.gradientButton, !isFormValid && styles.gradientButtonDisabled]}
              >
                <Text style={[styles.buttonText, !isFormValid && styles.buttonTextDisabled]}>
                  Davom etish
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
  flex1: { flex: 1, backgroundColor: '#FAFAFC' },
  container: { flex: 1, backgroundColor: '#FAFAFC', paddingHorizontal: 24 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 30, marginLeft: -4 },
  backButton: {
    padding: 8,
    marginLeft: -8,
  },
  titleArea: { marginBottom: 20 },
  largeTitle: { fontSize: 30, fontWeight: '800', color: '#1A1A1A', marginBottom: 8, letterSpacing: 0.5, lineHeight: 36 },
  subtitle: { fontSize: 14, color: '#8E8E93', lineHeight: 20, fontWeight: '400' },
  inputGroup: { marginBottom: 16 },
  messageRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6, marginLeft: 4 },
  messageText: { fontSize: 13, fontWeight: '600', marginLeft: 6 },
  textSuccess: { color: '#34C759' },
  textError: { color: '#FF3B30' },
  inputSection: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF',
    borderRadius: 12, paddingHorizontal: 14, height: 50,
    shadowColor: '#8E5BDC', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.04, shadowRadius: 10, elevation: 2,
    borderWidth: 1.5, borderColor: 'transparent',
  },
  inputSectionFocused: { borderColor: '#8E5BDC', shadowOpacity: 0.12, backgroundColor: '#F8F5FF' },
  inputSectionError: { borderColor: '#FF3B30', backgroundColor: '#FFF5F5' },
  iconContainer: { marginRight: 10 },
  eyeIcon: { padding: 4 },
  input: { flex: 1, fontSize: 15, fontWeight: '600', color: '#1A1A1A', height: '100%', letterSpacing: 1 },
  spacer: { flex: 1 },
  gradientButton: {
    height: 52, borderRadius: 26, justifyContent: 'center', alignItems: 'center',
    shadowColor: '#5856D6', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.25, shadowRadius: 10, elevation: 6,
  },
  gradientButtonDisabled: { shadowOpacity: 0, elevation: 0 },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700', letterSpacing: 0.5 },
  buttonTextDisabled: { color: '#A0A0A0' },
});
