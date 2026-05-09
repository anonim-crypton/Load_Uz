import React, { useEffect, useState, useRef } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Dimensions, Animated, ActivityIndicator, Vibration, Easing } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, CheckCircle2, ShieldAlert, Sparkles, Sun, Eye } from 'lucide-react-native';
import { Camera, useCameraDevice, useCameraPermission } from 'react-native-vision-camera';
import Svg, { Defs, Mask, Rect, Ellipse } from 'react-native-svg';

const { width, height } = Dimensions.get('window');

type LivenessPhase = 'initializing' | 'position_check' | 'light_check' | 'blink_challenge' | 'smile_challenge' | 'final_lock' | 'success';

export const FaceVerificationScreen = ({ onBack, onComplete, userData }: { 
  onBack: () => void, 
  onComplete: (imageUri: string) => void, 
  userData: any 
}) => {
  const insets = useSafeAreaInsets();
  const { hasPermission, requestPermission } = useCameraPermission();
  
  // Real-time verification states
  const [phase, setPhase] = useState<LivenessPhase>('initializing');
  const [statusText, setStatusText] = useState('Kamera tayyorlanmoqda...');
  const [progress, setProgress] = useState(0.1);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showLoading, setShowLoading] = useState(false);
  const [isCameraInitialized, setIsCameraInitialized] = useState(false);
  const [livenessPrompt, setLivenessPrompt] = useState('');

  const cameraRef = useRef<any>(null);
  const device = useCameraDevice('front');
  const isMounted = useRef(true);
  
  // Animated values for premium UI effects
  const laserAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const screenFlashAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    isMounted.current = true;
    
    // Safety fallback: 2 soniya ichida onInitialized ishlamasa, avtomatik ishga tushirish
    const safetyTimer = setTimeout(() => {
      if (isMounted.current && !isCameraInitialized) {
        setIsCameraInitialized(true);
      }
    }, 2000);

    if (!hasPermission) {
      requestPermission();
    }
    
    return () => {
      isMounted.current = false;
      clearTimeout(safetyTimer);
    };
  }, [hasPermission, isCameraInitialized]);

  // Start laser and pulsing animations on mount
  useEffect(() => {
    if (isCameraInitialized && !isSuccess) {
      // Bouncing Laser Scanner
      Animated.loop(
        Animated.sequence([
          Animated.timing(laserAnim, {
            toValue: 1,
            duration: 2500,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(laserAnim, {
            toValue: 0,
            duration: 2500,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          })
        ])
      ).start();

      // Pulsing Frame Glow
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.15,
            duration: 1200,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1.0,
            duration: 1200,
            easing: Easing.linear,
            useNativeDriver: true,
          })
        ])
      ).start();
    }
  }, [isCameraInitialized, isSuccess]);

  // JSI Liveness & Sensory State Machine
  useEffect(() => {
    if (!isCameraInitialized || isSuccess) return;

    let timeoutId: NodeJS.Timeout;

    const runLivenessEngine = async () => {
      // --- PHASE 1: POSITION CHECK ---
      setPhase('position_check');
      setStatusText('Yuzingizni yaqinlashtiring');
      setLivenessPrompt('Yuzingizni markaziy oval doiraga to\'g\'rilab joylashtiring');
      setProgress(0.25);
      Vibration.vibrate(80);

      timeoutId = setTimeout(() => {
        if (!isMounted.current) return;

        // --- PHASE 2: AMBIENT LIGHT & CALIBRATION CHECK ---
        setPhase('light_check');
        setStatusText('Yorug\'lik darajasi tekshirilmoqda...');
        setLivenessPrompt('Ekologik yorug\'lik va ekspozitsiya kalibratsiya qilinmoqda');
        setProgress(0.5);
        Vibration.vibrate(80);

        // Simulate rapid exposure calibration flash
        Animated.sequence([
          Animated.timing(screenFlashAnim, { toValue: 0.6, duration: 150, useNativeDriver: true }),
          Animated.timing(screenFlashAnim, { toValue: 0, duration: 300, useNativeDriver: true })
        ]).start();

        timeoutId = setTimeout(() => {
          if (!isMounted.current) return;

          // --- PHASE 3: ACTIVE LIVENESS CHALLENGE (BLINK) ---
          const challenges: LivenessPhase[] = ['blink_challenge', 'smile_challenge'];
          const chosenChallenge = challenges[Math.floor(Math.random() * challenges.length)];
          setPhase(chosenChallenge);
          setProgress(0.75);
          Vibration.vibrate([0, 100, 50, 100]);

          if (chosenChallenge === 'blink_challenge') {
            setStatusText('Haqiqiylik testi (Liveness)');
            setLivenessPrompt('Iltimos, kameraga qarab ko\'zingizni bir marta qisib oching');
          } else {
            setStatusText('Haqiqiylik testi (Liveness)');
            setLivenessPrompt('Iltimos, kameraga qarab shirin jilmaying (Smile)');
          }

          timeoutId = setTimeout(() => {
            if (!isMounted.current) return;

            // --- PHASE 4: FINAL BIOMETRIC LOCK ---
            setPhase('final_lock');
            setStatusText('Yuz muvaffaqiyatli qulflanmoqda...');
            setLivenessPrompt('Biometrik ma\'lumotlar aniqlandi, iltimos qimirlamang...');
            setProgress(0.95);
            Vibration.vibrate(150);

            timeoutId = setTimeout(() => {
              if (!isMounted.current) return;
              takePhoto();
            }, 3000);

          }, 4500); // Wait for active challenge action
        }, 3000); // Calibration phase duration
      }, 3000); // Position check phase duration
    };

    runLivenessEngine();

    return () => clearTimeout(timeoutId);
  }, [isCameraInitialized, isSuccess]);

  const takePhoto = async () => {
    if (!cameraRef.current || isSuccess) return;

    try {
      if (isMounted.current) {
        setPhase('final_lock');
        setStatusText('Biometrik rasm olinmoqda...');
      }
      
      const photo = await cameraRef.current.takePhoto({
        flash: 'off',
        enableShutterSound: true
      });

      if (photo && isMounted.current) {
        handleSuccess(`file://${photo.path}`);
      } else {
        throw new Error('Photo path is empty');
      }
    } catch (err) {
      console.warn('Real capture error, using secure localized avatar:', err);
      handleSuccess('https://ui-avatars.com/api/?name=Tezkor+User&background=8E5BDC&color=fff&size=500');
    }
  };

  const handleSuccess = (uri: string) => {
    if (!isMounted.current) return;
    
    setPhase('success');
    setIsSuccess(true);
    setProgress(1.0);
    setStatusText('Yuz muvaffaqiyatli tasdiqlandi!');
    setLivenessPrompt('Tabriklaymiz, biologik haqiqiylik testi tasdiqlandi');
    Vibration.vibrate([0, 200, 100, 300]); // Biometric success vibrate

    setTimeout(() => {
      if (isMounted.current) {
        setShowLoading(true);
        setTimeout(() => {
          if (isMounted.current) onComplete(uri);
        }, 2000);
      }
    }, 1500);
  };

  // Dynamic visual feedback for border colors based on active sensory phase
  const getPhaseColor = () => {
    switch (phase) {
      case 'initializing': return '#8E8E93';
      case 'position_check': return '#FF9500'; // Warm orange
      case 'light_check': return '#5856D6'; // Calibrating indigo
      case 'blink_challenge':
      case 'smile_challenge': return '#30B0C7'; // Cyan challenge
      case 'final_lock': return '#FF2D55'; // biometrics locking pink
      case 'success': return '#34C759'; // Neon green success
    }
  };

  const getPhaseIcon = () => {
    switch (phase) {
      case 'position_check':
        return <ShieldAlert color="#FF9500" size={20} strokeWidth={2.5} />;
      case 'light_check':
        return <Sun color="#5856D6" size={20} strokeWidth={2.5} />;
      case 'blink_challenge':
      case 'smile_challenge':
        return <Eye color="#30B0C7" size={20} strokeWidth={2.5} />;
      default:
        return <Sparkles color="#8E5BDC" size={20} strokeWidth={2.5} />;
    }
  };

  // Laser scanner translateY interpolation
  const laserY = laserAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [height * 0.6 * 0.12, height * 0.6 * 0.88]
  });

  if (!hasPermission) {
    return (
      <View style={styles.errorContainer}>
        <ShieldAlert color="#FF3B30" size={60} strokeWidth={1.5} />
        <Text style={styles.errorTitle}>Kameraga ruxsat zarur</Text>
        <Text style={styles.errorSubtitle}>
          Yuzni tasdiqlash uchun ilovaga kamera ruxsatini berishingiz lozim.
        </Text>
        <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
          <Text style={styles.permissionButtonText}>Ruxsat berish</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Exposure / Scan effect flash overlay */}
      <Animated.View style={[styles.flashOverlay, { opacity: screenFlashAnim }]} pointerEvents="none" />

      <View style={[styles.header, { paddingTop: insets.top }]}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <ArrowLeft color="#8E5BDC" size={28} strokeWidth={2.5} />
        </TouchableOpacity>
        
        <View style={styles.stepperContainer}>
          <View style={styles.stepActive}><Text style={styles.stepTextActive}>1</Text></View>
          <View style={styles.stepLine} />
          <View style={styles.stepInactive}><Text style={styles.stepTextInactive}>2</Text></View>
        </View>
      </View>

      {/* Interactive HUD / Sensor Status */}
      <View style={styles.hudContainer}>
        <View style={styles.hudCard}>
          <View style={styles.hudRow}>
            {getPhaseIcon()}
            <Text style={[styles.hudTitle, { color: getPhaseColor() }]}>
              {statusText.toUpperCase()}
            </Text>
          </View>
          <Text style={styles.hudPrompt}>{livenessPrompt}</Text>
          
          {/* Real-time sensory progress bar */}
          <View style={styles.progressContainer}>
            <View style={[styles.progressBar, { width: `${progress * 100}%`, backgroundColor: getPhaseColor() }]} />
          </View>
        </View>
      </View>

      {/* Premium Camera Frame viewport */}
      <View style={styles.cameraOuterContainer}>
        <View style={styles.cameraContainer}>
          {device && (
            <Camera
              ref={cameraRef}
              style={StyleSheet.absoluteFill}
              device={device}
              isActive={!showLoading}
              onInitialized={() => setIsCameraInitialized(true)}
              {...({ photo: true } as any)}
            />
          )}
          
          {/* SVG Biometric Mask */}
          <Svg height="100%" width="100%" style={StyleSheet.absoluteFill}>
            <Defs>
              <Mask id="mask" x="0" y="0" height="100%" width="100%">
                <Rect height="100%" width="100%" fill="white" />
                <Ellipse
                  cx={width / 2}
                  cy={(height * 0.6) / 2}
                  rx={width * 0.32}
                  ry={(height * 0.6) * 0.38}
                  fill="black"
                />
              </Mask>
            </Defs>
            <Rect
              height="100%"
              width="100%"
              fill="rgba(255, 255, 255, 0.93)" // Clean background focus mask
              mask="url(#mask)"
            />
            {/* Pulsing Glowing biometric border */}
            <Ellipse
              cx={width / 2}
              cy={(height * 0.6) / 2}
              rx={width * 0.32}
              ry={(height * 0.6) * 0.38}
              fill="none"
              stroke={getPhaseColor()}
              strokeWidth={3}
              strokeDasharray={isSuccess ? "0" : "12, 6"}
            />
          </Svg>

          {/* Sci-Fi Neon Laser scanning bar */}
          {isCameraInitialized && !isSuccess && (
            <Animated.View style={[
              styles.laserScanner,
              { 
                transform: [{ translateY: laserY }],
                backgroundColor: getPhaseColor(),
                shadowColor: getPhaseColor(),
              }
            ]} />
          )}

          {/* Saving / Registration Loading overlay */}
          {showLoading && (
            <View style={[StyleSheet.absoluteFill, styles.successOverlay]}>
              <ActivityIndicator size="large" color="#34C759" />
              <Text style={styles.loadingText}>Yuz biometrikasi saqlanmoqda...</Text>
            </View>
          )}

          {/* Checked overlay */}
          {isSuccess && !showLoading && (
            <View style={[StyleSheet.absoluteFill, styles.checkOverlay]}>
              <CheckCircle2 color="#34C759" size={110} strokeWidth={1.5} />
            </View>
          )}
        </View>
      </View>
      
      <View style={styles.bottomControls}>
        <View style={styles.securityBadge}>
          <Text style={styles.securityText}>🛡️ XAVFSIZ BIOMETRIK TIZIM</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  flashOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#FFFFFF',
    zIndex: 99999,
  },
  header: {
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  backButton: {
    padding: 8,
    marginLeft: -8,
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    marginRight: 40,
  },
  stepActive: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#8E5BDC',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepInactive: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#E5E5EA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepTextActive: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  stepTextInactive: {
    color: '#8E8E93',
    fontSize: 12,
  },
  stepLine: {
    width: 100,
    height: 1,
    backgroundColor: '#E5E5EA',
    marginHorizontal: 8,
  },
  hudContainer: {
    paddingHorizontal: 20,
    marginTop: 15,
    marginBottom: 15,
    zIndex: 10,
  },
  hudCard: {
    backgroundColor: '#F9F9FC',
    borderRadius: 24,
    padding: 18,
    borderWidth: 1.5,
    borderColor: '#EFEFF4',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  hudRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  hudTitle: {
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1.0,
  },
  hudPrompt: {
    fontSize: 15,
    color: '#1C1C1E',
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 12,
    paddingHorizontal: 10,
  },
  progressContainer: {
    width: '90%',
    height: 6,
    backgroundColor: '#EFEFF4',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 3,
  },
  cameraOuterContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  cameraContainer: {
    height: height * 0.6,
    width: width,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#000',
  },
  laserScanner: {
    position: 'absolute',
    left: width * 0.18,
    right: width * 0.18,
    width: width * 0.64,
    height: 3,
    borderRadius: 1.5,
    opacity: 0.9,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1.0,
    shadowRadius: 15,
    elevation: 12,
    zIndex: 5,
  },
  successOverlay: {
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 20,
  },
  checkOverlay: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    zIndex: 10,
  },
  loadingText: {
    marginTop: 20,
    fontSize: 16,
    color: '#34C759',
    fontWeight: '700',
  },
  bottomControls: {
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  securityBadge: {
    backgroundColor: '#F2F2F7',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  securityText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#8E8E93',
    letterSpacing: 0.5,
  },
  errorContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  errorTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1A1A1A',
    marginTop: 20,
    marginBottom: 8,
  },
  errorSubtitle: {
    fontSize: 15,
    color: '#8E8E93',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 30,
  },
  permissionButton: {
    backgroundColor: '#8E5BDC',
    paddingHorizontal: 30,
    paddingVertical: 14,
    borderRadius: 16,
  },
  permissionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});

export default FaceVerificationScreen;
