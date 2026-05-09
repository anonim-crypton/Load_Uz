import React, { useState, useRef, useEffect } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import LinearGradient from 'react-native-linear-gradient';

export const OtpScreen = ({ phoneNumber, onBack, onVerify, onResend }: { phoneNumber: string, onBack: () => void, onVerify: (code: string) => void, onResend?: () => void }) => {
  const insets = useSafeAreaInsets();
  const [code, setCode] = useState('');
  const [countdown, setCountdown] = useState(29);
  const inputRef = useRef<TextInput>(null);
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const CODE_LENGTH = 6;
  const isComplete = code.length === CODE_LENGTH;

  const handleBoxPress = () => {
    inputRef.current?.focus();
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
            <Text style={styles.largeTitle}>SMS kodni kiriting</Text>
            <Text style={styles.subtitle}>
              +998 {phoneNumber} raqamiga tasdiqlash kodi yuborildi.
            </Text>
          </View>

          <View style={styles.codeSection}>
            <TouchableWithoutFeedback onPress={handleBoxPress}>
              <View style={styles.boxesContainer}>
                {Array(CODE_LENGTH).fill(0).map((_, i) => {
                  const digit = code[i] || '';
                  const isFocused = i === code.length || (i === CODE_LENGTH - 1 && code.length === CODE_LENGTH);
                  return (
                    <View key={i} style={[styles.box, isFocused && styles.boxFocused]}>
                      <Text style={styles.boxText}>{digit}</Text>
                      {isFocused && !digit && <View style={styles.cursor} />}
                    </View>
                  );
                })}
              </View>
            </TouchableWithoutFeedback>
            <TextInput
              ref={inputRef}
              style={styles.hiddenInput}
              value={code}
              onChangeText={setCode}
              maxLength={CODE_LENGTH}
              keyboardType="number-pad"
              autoFocus
            />
          </View>

          <View style={styles.retrySection}>
            {countdown > 0 ? (
              <Text style={styles.retryText}>
                Kodni olmadingizmi? Qayta yuborish <Text style={styles.retryBold}>{countdown}</Text> soniya
              </Text>
            ) : (
              <TouchableOpacity onPress={() => {
                setCountdown(29);
                if (onResend) onResend();
              }}>
                <Text style={[styles.retryText, { color: '#8E5BDC', fontWeight: '600' }]}>
                  Kodni qayta yuborish
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.spacer} />

          <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
            <TouchableOpacity 
              activeOpacity={1}
              disabled={!isComplete}
              onPressIn={() => {
                if (!isComplete) return;
                Animated.spring(scaleAnim, { toValue: 0.95, useNativeDriver: true }).start();
              }}
              onPressOut={() => Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start()}
              onPress={() => onVerify(code)}
            >
              <LinearGradient
                colors={isComplete ? ['#8E5BDC', '#5856D6'] : ['#E5E5EA', '#E5E5EA']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.gradientButton, !isComplete && styles.gradientButtonDisabled]}
              >
                <Text style={[styles.buttonText, !isComplete && styles.buttonTextDisabled]}>
                  Tasdiqlash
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
    backgroundColor: '#FAFAFC',
  },
  container: {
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
    padding: 8,
    marginLeft: -8,
  },
  titleArea: {
    marginBottom: 32,
  },
  largeTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#000000',
    marginBottom: 12,
    lineHeight: 34,
  },
  subtitle: {
    fontSize: 15,
    color: '#666666',
    lineHeight: 20,
  },
  codeSection: {
    marginBottom: 32,
  },
  boxesContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  box: {
    width: 44,
    height: 48,
    backgroundColor: '#F5F5F5',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  boxFocused: {
    borderWidth: 1.5,
    borderColor: '#8E5BDC',
    backgroundColor: '#F8F5FF',
  },
  boxText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#000000',
  },
  cursor: {
    width: 2,
    height: 24,
    backgroundColor: '#8E5BDC',
    position: 'absolute',
  },
  hiddenInput: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
  retrySection: {
    marginBottom: 20,
  },
  retryText: {
    fontSize: 14,
    color: '#666666',
  },
  retryBold: {
    fontWeight: '700',
    color: '#000000',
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
  buttonTextDisabled: {
    color: '#A0A0A0',
  },
});
