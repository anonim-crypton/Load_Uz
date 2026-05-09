import React, { useState, useRef } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Phone } from 'lucide-react-native';
import LinearGradient from 'react-native-linear-gradient';

export const PhoneEntryScreen = ({ onBack, onNext }: { onBack: () => void, onNext: (phone: string) => void }) => {
  const insets = useSafeAreaInsets();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  
  // Animation for the button
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const isValid = phoneNumber.replace(/\D/g, '').length >= 9;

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

    setPhoneNumber(formatted);
  };

  const handlePressIn = () => {
    if (!isValid) return;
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
        <View style={[styles.phoneContainer, { paddingTop: insets.top + 30, paddingBottom: insets.bottom + 20 }]}>
          {/* Clean Header spacer */}
          <View style={{ height: 20 }} />

          {/* Title Area */}
          <View style={styles.titleArea}>
            <Text style={styles.largeTitle}>Raqamingizni{'\n'}kiritish</Text>
            <Text style={styles.subtitle}>
              Ro'yxatdan o'tish yoki tizimga kirish uchun telefon raqamingizni kiriting.
            </Text>
          </View>

          {/* Modern Input Section */}
          <View style={[styles.inputSection, isFocused && styles.inputSectionFocused]}>
            <View style={styles.iconContainer}>
              <Phone color={isFocused ? "#8E5BDC" : "#A0A0A0"} size={22} strokeWidth={2.5} />
            </View>
            <View style={styles.inputWrapper}>
              <Text style={[styles.prefix, isFocused && styles.prefixFocused]}>+998</Text>
              <View style={styles.inputDivider} />
              <TextInput
                style={styles.input}
                placeholder="00 000-00-00"
                placeholderTextColor="#C7C7CC"
                keyboardType="number-pad"
                value={phoneNumber}
                onChangeText={handlePhoneChange}
                maxLength={12}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                autoFocus
              />
            </View>
          </View>
          {phoneNumber.length > 0 && phoneNumber.replace(/\D/g, '').length < 9 && (
            <View style={styles.errorTextRow}>
              <Text style={styles.errorText}>Telefon raqami 9 ta raqam bo'lishi kerak</Text>
            </View>
          )}

          <View style={styles.spacer} />

          {/* Modern Animated Gradient Button */}
          <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
            <TouchableOpacity 
              activeOpacity={1}
              disabled={!isValid}
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              onPress={() => onNext(phoneNumber)}
            >
              <LinearGradient
                colors={isValid ? ['#8E5BDC', '#5856D6'] : ['#E5E5EA', '#E5E5EA']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.gradientButton, !isValid && styles.gradientButtonDisabled]}
              >
                <Text style={[styles.buttonText, !isValid && styles.buttonTextDisabled]}>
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
  flex1: {
    flex: 1,
    backgroundColor: '#FAFAFC', // Very light premium grey
  },
  phoneContainer: {
    flex: 1,
    backgroundColor: '#FAFAFC',
    paddingHorizontal: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 30,
    marginLeft: -4,
  },
  backButton: {
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  titleArea: {
    marginBottom: 25,
  },
  largeTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: '#1A1A1A',
    marginBottom: 8,
    letterSpacing: 0.5,
    lineHeight: 36,
  },
  subtitle: {
    fontSize: 14,
    color: '#8E8E93',
    lineHeight: 20,
    fontWeight: '400',
  },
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
  inputSectionFocused: {
    borderColor: '#8E5BDC',
    shadowOpacity: 0.12,
    backgroundColor: '#F8F5FF',
  },
  iconContainer: {
    marginRight: 12,
  },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  prefix: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  prefixFocused: {
    color: '#8E5BDC',
  },
  inputDivider: {
    width: 1,
    height: 18,
    backgroundColor: '#E5E5EA',
    marginHorizontal: 10,
  },
  input: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
    height: '100%',
    letterSpacing: 1,
  },
  spacer: {
    flex: 1,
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
  errorTextRow: {
    marginTop: 8,
    paddingHorizontal: 6,
  },
  errorText: {
    color: '#FF3B30',
    fontSize: 13,
    fontWeight: '600',
  },
  buttonTextDisabled: {
    color: '#A0A0A0',
  },
});
