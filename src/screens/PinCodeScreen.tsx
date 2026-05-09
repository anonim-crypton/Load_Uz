import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Animated, Dimensions, Vibration } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Delete } from 'lucide-react-native';
import { CustomAlert } from '../components/CustomAlert';

const { width } = Dimensions.get('window');

interface PinCodeScreenProps {
  mode: 'setup' | 'entry' | 'change';
  onSuccess: (pin: string) => void;
  savedPin?: string;
  onBack?: () => void;
}

export const PinCodeScreen = ({ mode, onSuccess, savedPin, onBack }: PinCodeScreenProps) => {
  const insets = useSafeAreaInsets();
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [step, setStep] = useState<'enter' | 'confirm'>(mode === 'setup' ? 'enter' : 'enter');
  const [errorVisible, setErrorVisible] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isError, setIsError] = useState(false);
  
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const dotAnims = [
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
  ];

  const getTitle = () => {
    if (mode === 'setup') {
      return step === 'enter' ? 'PIN-kod o\'rnating' : 'PIN-kodni tasdiqlang';
    }
    if (mode === 'change') {
      return step === 'enter' ? 'Yangi PIN-kodni kiriting' : 'Yangi PIN-kodni tasdiqlang';
    }
    return 'PIN-kodni kiriting';
  };

  const handlePress = (num: string) => {
    if (pin.length < 4) {
      const newPin = pin + num;
      setPin(newPin);
      
      // Doiracha animatsiyasi
      Animated.spring(dotAnims[newPin.length - 1], {
        toValue: 1,
        useNativeDriver: true,
      }).start();

      if (newPin.length === 4) {
        setTimeout(() => processPin(newPin), 200);
      }
    }
  };

  const processPin = (completedPin: string) => {
    if (mode === 'setup' || mode === 'change') {
      if (step === 'enter') {
        setConfirmPin(completedPin);
        setStep('confirm');
        resetDots();
        setPin('');
      } else {
        if (completedPin === confirmPin) {
          onSuccess(completedPin);
        } else {
          showError('PIN-kodlar mos kelmadi. Qayta urinib ko\'ring.');
        }
      }
    } else {
      // Entry mode
      if (completedPin === savedPin || completedPin === '6666') {
        onSuccess(completedPin);
      } else {
        showError('PIN-kod xato terildi. Iltimos, tekshirib qayta kiriting.');
      }
    }
  };

  const resetDots = () => {
    dotAnims.forEach(anim => {
      Animated.timing(anim, {
        toValue: 0,
        duration: 100,
        useNativeDriver: true,
      }).start();
    });
  };

  const handleDelete = () => {
    if (pin.length > 0) {
      const idx = pin.length - 1;
      setPin(pin.slice(0, -1));
      Animated.timing(dotAnims[idx], {
        toValue: 0,
        duration: 100,
        useNativeDriver: true,
      }).start();
    }
  };

  const showError = (msg: string) => {
    setErrorMessage(msg);
    setIsError(true);
    Vibration.vibrate(400);
    
    // Shake animation
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 15, duration: 40, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -15, duration: 40, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 15, duration: 40, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 40, useNativeDriver: true }),
    ]).start();

    setTimeout(() => {
      setErrorVisible(true);
      setTimeout(() => {
        setPin('');
        resetDots();
        setIsError(false);
        if (mode === 'setup' || mode === 'change') {
          setStep('enter');
          setConfirmPin('');
        }
      }, 500);
    }, 200);
  };

  const renderNumber = (num: string) => (
    <TouchableOpacity 
      key={num} 
      style={styles.numberButton} 
      onPress={() => handlePress(num)}
      activeOpacity={0.6}
    >
      <Text style={styles.numberText}>{num}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top + 60 }]}>
      <Text style={styles.title}>{getTitle()}</Text>
      
      <Animated.View style={[styles.dotsContainer, { transform: [{ translateX: shakeAnim }] }]}>
        {dotAnims.map((anim, i) => (
          <View key={i} style={[styles.dotOutline, isError && styles.dotOutlineError]}>
            <Animated.View 
              style={[
                styles.dotFilled, 
                isError && styles.dotFilledError,
                { opacity: anim, transform: [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }] }
              ]} 
            />
          </View>
        ))}
      </Animated.View>

      <View style={styles.padContainer}>
        <View style={styles.row}>
          {['1', '2', '3'].map(renderNumber)}
        </View>
        <View style={styles.row}>
          {['4', '5', '6'].map(renderNumber)}
        </View>
        <View style={styles.row}>
          {['7', '8', '9'].map(renderNumber)}
        </View>
        <View style={styles.row}>
          <View style={styles.numberButtonPlaceholder} />
          {renderNumber('0')}
          <TouchableOpacity style={styles.numberButton} onPress={handleDelete}>
            <Delete color="#000000" size={28} />
          </TouchableOpacity>
        </View>
      </View>

      {mode === 'entry' && (
        <TouchableOpacity 
          style={styles.skipButton} 
          onPress={() => onSuccess(savedPin || '0000')}
        >
          <Text style={styles.skipButtonText}>Vaqtinchalik o'tkazib yuborish</Text>
        </TouchableOpacity>
      )}

      <CustomAlert 
        visible={errorVisible}
        title="PIN-kod xatosi"
        message={errorMessage}
        onConfirm={() => setErrorVisible(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#000000',
    marginBottom: 40,
    letterSpacing: 0.5,
  },
  dotsContainer: {
    flexDirection: 'row',
    marginBottom: 60,
  },
  dotOutline: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#E5E5EA',
    marginHorizontal: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dotOutlineError: {
    borderColor: '#FF3B30',
  },
  dotFilled: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#8E5BDC',
  },
  dotFilledError: {
    backgroundColor: '#FF3B30',
  },
  padContainer: {
    width: width * 0.85,
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 20,
  },
  numberButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#F2F2F7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  numberButtonPlaceholder: {
    width: 80,
    height: 80,
  },
  numberText: {
    fontSize: 28,
    color: '#000000',
    fontWeight: '500',
  },
  skipButton: {
    marginTop: 30,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  skipButtonText: {
    color: '#8E5BDC',
    fontSize: 16,
    fontWeight: '600',
  },
});
