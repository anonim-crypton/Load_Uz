import React, { useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Animated,
  PermissionsAndroid,
  Platform,
  Alert,
  Linking,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Path, Rect, Circle, G, Defs, ClipPath } from 'react-native-svg';

// Custom SVG Icons provided by the user
const UserSvg = ({ color = '#8E5BDC' }: { color?: string }) => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
    <G clipPath="url(#clip0_3111_32730)">
      <Path d="M12 2C9.38 2 7.25 4.13 7.25 6.75C7.25 9.32 9.26 11.4 11.88 11.49C11.96 11.48 12.04 11.48 12.1 11.49C12.12 11.49 12.13 11.49 12.15 11.49C12.16 11.49 12.16 11.49 12.17 11.49C14.73 11.4 16.74 9.32 16.75 6.75C16.75 4.13 14.62 2 12 2Z" fill={color} />
      <Path d="M17.08 14.1499C14.29 12.2899 9.73996 12.2899 6.92996 14.1499C5.65996 14.9999 4.95996 16.1499 4.95996 17.3799C4.95996 18.6099 5.65996 19.7499 6.91996 20.5899C8.31996 21.5299 10.16 21.9999 12 21.9999C13.84 21.9999 15.68 21.5299 17.08 20.5899C18.34 19.7399 19.04 18.5999 19.04 17.3599C19.03 16.1299 18.34 14.9899 17.08 14.1499Z" fill={color} />
    </G>
    <Defs>
      <ClipPath id="clip0_3111_32730">
        <Rect width={24} height={24} fill="white" />
      </ClipPath>
    </Defs>
  </Svg>
);

const TruckSvg = ({ color = '#007AFF' }: { color?: string }) => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
    <G clipPath="url(#clip0_4418_9385)">
      <Path d="M15.51 2.83008H8.49C6 2.83008 5.45 4.07008 5.13 5.59008L4 11.0001H20L18.87 5.59008C18.55 4.07008 18 2.83008 15.51 2.83008Z" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M21.99 19.82C22.1 20.99 21.16 22 19.96 22H18.08C17 22 16.85 21.54 16.66 20.97L16.46 20.37C16.18 19.55 16 19 14.56 19H9.43998C7.99998 19 7.78998 19.62 7.53998 20.37L7.33998 20.97C7.14998 21.54 6.99998 22 5.91998 22H4.03998C2.83998 22 1.89998 20.99 2.00998 19.82L2.56998 13.73C2.70998 12.23 2.99998 11 5.61998 11H18.38C21 11 21.29 12.23 21.43 13.73L21.99 19.82Z" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M4 8H3" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M21 8H20" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M12 3V5" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M10.5 5H13.5" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M6 15H9" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M15 15H18" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </G>
    <Defs>
      <ClipPath id="clip0_4418_9385">
        <Rect width={24} height={24} fill="white" />
      </ClipPath>
    </Defs>
  </Svg>
);

const RegisterSvg = ({ color = '#ffffff' }: { color?: string }) => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
    <G clipPath="url(#clip0_3111_32734)">
      <Path d="M12 2C9.38 2 7.25 4.13 7.25 6.75C7.25 9.32 9.26 11.4 11.88 11.49C11.96 11.48 12.04 11.48 12.1 11.49C12.12 11.49 12.13 11.49 12.15 11.49C12.16 11.49 12.16 11.49 12.17 11.49C14.73 11.4 16.74 9.32 16.75 6.75C16.75 4.13 14.62 2 12 2Z" fill={color} />
      <Path d="M17.08 14.1499C14.29 12.2899 9.73996 12.2899 6.92996 14.1499C5.65996 14.9999 4.95996 16.1499 4.95996 17.3799C4.95996 18.6099 5.65996 19.7499 6.91996 20.5899C8.31996 21.5299 10.16 21.9999 12 21.9999C13.84 21.9999 15.68 21.5299 17.08 20.5899C18.34 19.7399 19.04 18.5999 19.04 17.3599C19.03 16.1299 18.34 14.9899 17.08 14.1499ZM14 18.1299H12.75V19.3799C12.75 19.7899 12.41 20.1299 12 20.1299C11.59 20.1299 11.25 19.7899 11.25 19.3799V18.1299H9.99996C9.58996 18.1299 9.24996 17.7899 9.24996 17.3799C9.24996 16.9699 9.58996 16.6299 9.99996 16.6299H11.25V15.3799C11.25 14.9699 11.59 14.6299 12 14.6299C12.41 14.6299 12.75 14.9699 12.75 15.3799V16.6299H14C14.41 16.6299 14.75 16.9699 14.75 17.3799C14.75 17.7899 14.41 18.1299 14 18.1299Z" fill={color} />
    </G>
    <Defs>
      <ClipPath id="clip0_3111_32734">
        <Rect width={24} height={24} fill="white" />
      </ClipPath>
    </Defs>
  </Svg>
);

export const WelcomeScreen = ({
  onLoginAsUser,
  onLoginAsDriver,
  onRegister,
}: {
  onLoginAsUser: () => void;
  onLoginAsDriver: () => void;
  onRegister: () => void;
}) => {
  const insets = useSafeAreaInsets();

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideUp = useRef(new Animated.Value(40)).current;
  const [permissionsGranted, setPermissionsGranted] = React.useState(false);

  const checkAndRequestPermissions = async () => {
    if (Platform.OS !== 'android') {
      setPermissionsGranted(true);
      return;
    }

    try {
      const permissionsToRequest = [
        PermissionsAndroid.PERMISSIONS.CAMERA,
        PermissionsAndroid.PERMISSIONS.CALL_PHONE,
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
      ];

      if (Platform.Version >= 33) {
        permissionsToRequest.push(PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES);
        permissionsToRequest.push(PermissionsAndroid.PERMISSIONS.READ_MEDIA_VIDEO);
      } else {
        permissionsToRequest.push(PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE);
        permissionsToRequest.push(PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE);
      }

      const granted = await PermissionsAndroid.requestMultiple(permissionsToRequest);

      let allGranted = true;
      let anyNeverAskAgain = false;

      Object.values(granted).forEach(result => {
        if (result === PermissionsAndroid.RESULTS.DENIED) {
          allGranted = false;
        } else if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
          allGranted = false;
          anyNeverAskAgain = true;
        }
      });

      if (allGranted) {
        setPermissionsGranted(true);
      } else {
        setPermissionsGranted(false);
        if (anyNeverAskAgain) {
          Alert.alert(
            "Ruxsatlar zarur!",
            "Ilovadan to'liq foydalanish uchun barcha ruxsatlar zarur. Iltimos, Sozlamalar bo'limiga kirib ruxsatlarni qo'lda yoqing.",
            [
              { text: "Sozlamalarga o'tish", onPress: () => Linking.openSettings() },
              { text: 'Yopish', style: 'cancel' },
            ],
          );
        } else {
          Alert.alert(
            "Ruxsatlar berilmadi!",
            "Ilova ishlashi uchun barcha so'ralgan ruxsatlarni berishingiz shart.",
            [{ text: 'Qayta urinish', onPress: checkAndRequestPermissions }],
          );
        }
      }
    } catch (err) {
      console.warn('Failed to request permissions', err);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      checkAndRequestPermissions();
    }, 1000);

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(slideUp, {
        toValue: 0,
        tension: 60,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();

    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={[styles.container, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }]}>
      {/* Center content */}
      <Animated.View style={[styles.centerContent, { opacity: fadeAnim, transform: [{ translateY: slideUp }] }]}>
        <Text style={styles.welcomeTitle}>Xush kelibsiz!</Text>
        <Text style={styles.welcomeSubtitle}>Load.uz — Yuk tashish va logistika platformasi</Text>

        {/* Decorative divider */}
        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <View style={styles.dividerDot} />
          <View style={styles.dividerLine} />
        </View>
      </Animated.View>

      {/* Permission block */}
      {!permissionsGranted ? (
        <View style={styles.permBlock}>
          <Text style={styles.permText}>
            Ilovadan to'liq foydalanish uchun barcha ruxsatlarni berishingiz shart!
          </Text>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={checkAndRequestPermissions}
          >
            <LinearGradient
              colors={['#FF3B30', '#FF453A']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.permButton}
            >
              <Text style={styles.buttonText}>Ruxsatlarni berish</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      ) : (
        <Animated.View style={[styles.actionsContainer, { opacity: fadeAnim, transform: [{ translateY: slideUp }] }]}>

          {/* Login buttons group - styled as card */}
          <View style={styles.loginCard}>
            <Text style={styles.loginCardLabel}>Hisobingizga kiring</Text>

            {/* Shaxsiy hisobga kirish */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={onLoginAsUser}
              style={styles.loginButton}
            >
              <View style={[styles.loginGradient, styles.personalLoginOutlineButton]}>
                <View style={styles.loginIconBgOutline}>
                  <UserSvg color="#8E5BDC" />
                </View>
                <Text style={[styles.loginButtonText, { color: '#8E5BDC' }]}>Shaxsiy hisobga kirish</Text>
                <View style={styles.loginArrow}>
                  <Svg width={16} height={16} viewBox="0 0 24 24">
                    <Path d="M9 18l6-6-6-6" stroke="rgba(142, 91, 220, 0.6)" strokeWidth="2.5" strokeLinecap="round" fill="none" />
                  </Svg>
                </View>
              </View>
            </TouchableOpacity>

            {/* Divider between login buttons */}
            <View style={styles.innerDivider} />

            {/* Haydovchi hisobiga kirish */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={onLoginAsDriver}
              style={styles.loginButton}
            >
              <View style={[styles.loginGradient, styles.driverLoginButton]}>
                <View style={[styles.loginIconBg, { backgroundColor: 'rgba(0, 122, 255, 0.15)' }]}>
                  <TruckSvg color="#007AFF" />
                </View>
                <Text style={[styles.loginButtonText, { color: '#007AFF' }]}>Haydovchi hisobiga kirish</Text>
                <View style={styles.loginArrow}>
                  <Svg width={16} height={16} viewBox="0 0 24 24">
                    <Path d="M9 18l6-6-6-6" stroke="rgba(0, 122, 255, 0.6)" strokeWidth="2.5" strokeLinecap="round" fill="none" />
                  </Svg>
                </View>
              </View>
            </TouchableOpacity>
          </View>

          {/* Separator with "yoki" text */}
          <View style={styles.orRow}>
            <View style={styles.orLine} />
            <Text style={styles.orText}>yoki</Text>
            <View style={styles.orLine} />
          </View>

          {/* New account button - clearly separated and styled differently */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onRegister}
            style={styles.registerButton}
          >
            <LinearGradient
              colors={['#8E5BDC', '#6C4AB5']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.registerButtonInner}
            >
              <View style={styles.registerIconBgGradient}>
                <RegisterSvg color="#ffffff" />
              </View>
              <View style={styles.registerTextColumn}>
                <Text style={[styles.registerTitle, { color: '#ffffff' }]}>Yangi hisob yaratish</Text>
                <Text style={[styles.registerSubtitle, { color: 'rgba(255, 255, 255, 0.75)' }]}>Ro'yxatdan o'tish</Text>
              </View>
              <View style={styles.registerBadgeGradient}>
                <Text style={styles.registerBadgeTextGradient}>Bepul</Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>

        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 22,
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 10,
  },
  logoWrapper: {
    marginBottom: 20,
    shadowColor: '#8E5BDC',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 14,
  },
  logoGradient: {
    width: 80,
    height: 80,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  welcomeTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: '#1A1A2E',
    letterSpacing: 0.3,
    marginBottom: 8,
    textAlign: 'center',
  },
  welcomeSubtitle: {
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'center',
    paddingHorizontal: 20,
    lineHeight: 20,
    fontWeight: '400',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
    gap: 8,
    width: '60%',
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(142, 91, 220, 0.2)',
  },
  dividerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#8E5BDC',
    opacity: 0.5,
  },

  // Actions
  actionsContainer: {
    width: '100%',
    paddingBottom: 8,
  },

  // Login Card
  loginCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#8E5BDC',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 6,
    borderWidth: 1,
    borderColor: 'rgba(142, 91, 220, 0.1)',
  },
  loginCardLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#8E8E93',
    textTransform: 'uppercase',
    letterSpacing: 1,
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 10,
  },
  loginButton: {
    marginHorizontal: 12,
    marginBottom: 12,
    borderRadius: 14,
    overflow: 'hidden',
  },
  loginGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    height: 56,
  },
  driverLoginButton: {
    backgroundColor: '#F0F4FF',
  },
  personalLoginOutlineButton: {
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: 'rgba(142, 91, 220, 0.25)',
  },
  loginIconBg: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  loginIconBgOutline: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(142, 91, 220, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  loginButtonText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: 0.2,
  },
  loginArrow: {
    opacity: 0.7,
  },
  innerDivider: {
    height: 1,
    backgroundColor: 'rgba(229, 229, 234, 0.8)',
    marginHorizontal: 12,
    marginBottom: 12,
  },

  // Or separator
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 16,
    gap: 10,
  },
  orLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E5E5EA',
  },
  orText: {
    fontSize: 13,
    color: '#8E8E93',
    fontWeight: '500',
  },

  // Register button
  registerButton: {
    borderRadius: 20,
    shadowColor: '#8E5BDC',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 4,
    overflow: 'hidden',
  },
  registerButtonInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  registerIconBg: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(142, 91, 220, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  registerIconBgGradient: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  registerTextColumn: {
    flex: 1,
  },
  registerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1A1A2E',
    marginBottom: 2,
  },
  registerSubtitle: {
    fontSize: 12,
    color: '#8E8E93',
    fontWeight: '500',
  },
  registerBadge: {
    backgroundColor: '#8E5BDC',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  registerBadgeText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  registerBadgeGradient: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  registerBadgeTextGradient: {
    color: '#8E5BDC',
    fontSize: 11,
    fontWeight: '700',
  },

  // Permission block
  permBlock: {
    padding: 20,
    backgroundColor: '#FFE5E5',
    borderRadius: 18,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#FF3B30',
  },
  permText: {
    color: '#D70015',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 20,
  },
  permButton: {
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
