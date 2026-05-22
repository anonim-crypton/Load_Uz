import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  StatusBar,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';

const { width, height } = Dimensions.get('window');

// Native image from Android drawable
const tezkorYukchiImg = require('../../android/app/src/main/res/drawable/load_uz.png');

export const IntroScreen = ({ onContinue }: { onContinue: () => void }) => {
  const insets = useSafeAreaInsets();
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <View style={[styles.container, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 24 }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      {/* Header section (Mockup-style title and subtitle) */}
      <Animated.View style={[styles.headerContainer, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
        <Text style={styles.title}>Keling, yaqindan tanishamiz!</Text>
        <Text style={styles.subtitle}>
          Sizga yukingizni xavfsiz, tez va eng maqbul narxlarda yetkazib berishda yordam beramiz.
        </Text>
      </Animated.View>

      {/* Central Illustration Area containing the native drawable image */}
      <Animated.View style={[styles.illustrationContainer, { opacity: fadeAnim }]}>
        <Image source={tezkorYukchiImg} style={styles.mainImage} />
      </Animated.View>

      {/* Action Button at the bottom matching global app styling */}
      <Animated.View style={[styles.buttonContainer, { opacity: fadeAnim }]}>
        <TouchableOpacity activeOpacity={0.85} onPress={onContinue} style={styles.continueButton}>
          <LinearGradient
            colors={['#8E5BDC', '#5856D6']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.continueGradient}
          >
            <Text style={styles.continueText}>Davom etish</Text>
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
    justifyContent: 'space-between',
    paddingHorizontal: 28,
  },
  headerContainer: {
    marginTop: 90,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#000000',
    lineHeight: 40,
    marginBottom: 12,
    fontFamily: 'System',
  },
  subtitle: {
    fontSize: 16,
    color: '#4A4A4A',
    lineHeight: 24,
    fontWeight: '400',
    fontFamily: 'System',
  },
  illustrationContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    marginTop: -60,
    marginBottom: 30,
  },
  mainImage: {
    width: width * 0.6,
    height: width * 0.6,
    resizeMode: 'contain',
  },
  buttonContainer: {
    width: '100%',
    marginBottom: 10,
  },
  continueButton: {
    borderRadius: 28,
    overflow: 'hidden',
    shadowColor: '#5856D6',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },
  continueGradient: {
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  continueText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
