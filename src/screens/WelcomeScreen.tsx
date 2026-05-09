import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Image, Animated, PermissionsAndroid, Platform, Alert, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';

export const WelcomeScreen = ({ 
  onLoginAsUser, 
  onLoginAsDriver, 
  onRegister 
}: { 
  onLoginAsUser: () => void, 
  onLoginAsDriver: () => void, 
  onRegister: () => void 
}) => {
  const insets = useSafeAreaInsets();
  const [permissionsGranted, setPermissionsGranted] = useState(false);

  const checkAndRequestPermissions = async () => {
    if (Platform.OS !== 'android') {
      setPermissionsGranted(true);
      return;
    }

    try {
      const permissionsToRequest = [
        PermissionsAndroid.PERMISSIONS.CAMERA,
        PermissionsAndroid.PERMISSIONS.READ_SMS,
        PermissionsAndroid.PERMISSIONS.RECEIVE_SMS,
        PermissionsAndroid.PERMISSIONS.CALL_PHONE,
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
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
            "Ilovadan to'liq foydalanish uchun barcha ruxsatlar zarur. Iltimos, Sozlamalar (Settings) bo'limiga kirib ruxsatlarni qo'lda yoqing.",
            [
              { text: "Sozlamalarga o'tish", onPress: () => Linking.openSettings() },
              { text: "Yopish", style: "cancel" }
            ]
          );
        } else {
          Alert.alert(
            "Ruxsatlar berilmadi!",
            "Ilova ishlashi uchun barcha so'ralgan ruxsatlarni berishingiz shart. Aks holda ilova ishlamaydi.",
            [
              { text: "Qayta urinish", onPress: checkAndRequestPermissions }
            ]
          );
        }
      }
    } catch (err) {
      console.warn('Failed to request permissions', err);
    }
  };

  useEffect(() => {
    checkAndRequestPermissions();
  }, []);

  return (
    <View style={[styles.welcomeContainer, { paddingBottom: insets.bottom + 20, paddingTop: insets.top + 30 }]}>
      <View style={styles.welcomeContent}>
        <Image 
          source={{ uri: 'tezkor_yukchi' }} 
          style={styles.logo} 
          resizeMode="contain" 
        />
        <Text style={styles.welcomeText}>Xush kelibsiz</Text>
        <Text style={styles.subtitle}>TezkorYukchi yuk tashish va buyurtmalar tizimi</Text>
      </View>

      <View style={styles.actionsContainer}>
        {!permissionsGranted ? (
          <View style={styles.blockingOverlay}>
            <Text style={styles.blockingText}>
              Ilovadan to'liq foydalanish uchun barcha ruxsatlarni berishingiz shart! Ruxsatsiz ilova ishlamaydi.
            </Text>
            <TouchableOpacity 
              activeOpacity={0.85}
              onPress={checkAndRequestPermissions}
              style={styles.buttonWrapper}
            >
              <LinearGradient
                colors={['#FF3B30', '#FF453A']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.gradientButton}
              >
                <Text style={styles.buttonText}>Ruxsatlarni berish</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* Shaxsiy hisobga kirish */}
            <TouchableOpacity 
              activeOpacity={0.85}
              onPress={onLoginAsUser}
              style={styles.buttonWrapper}
            >
              <LinearGradient
                colors={['#8E5BDC', '#5856D6']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.gradientButton}
              >
                <Text style={styles.buttonText}>Shaxsiy hisobga kirish</Text>
              </LinearGradient>
            </TouchableOpacity>

            {/* Haydovchi hisobiga kirish */}
            <TouchableOpacity 
              activeOpacity={0.85}
              onPress={onLoginAsDriver}
              style={[styles.buttonWrapper, { marginTop: 12 }]}
            >
              <LinearGradient
                colors={['#007AFF', '#0056B3']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.gradientButton}
              >
                <Text style={styles.buttonText}>Haydovchi hisobiga kirish</Text>
              </LinearGradient>
            </TouchableOpacity>

            {/* Ro'yxatdan o'tish */}
            <TouchableOpacity 
              style={styles.registerLink}
              onPress={onRegister}
              activeOpacity={0.7}
            >
              <Text style={styles.registerLinkText}>Yangi hisob yaratish (Ro'yxatdan o'tish)</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  welcomeContainer: {
    flex: 1,
    backgroundColor: '#FAFAFC',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
  },
  welcomeContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 30,
  },
  logo: {
    width: 110,
    height: 110,
    marginBottom: 20,
    borderRadius: 22,
  },
  welcomeText: {
    fontSize: 28,
    color: '#1A1A1A',
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'center',
    paddingHorizontal: 20,
    lineHeight: 20,
  },
  actionsContainer: {
    width: '100%',
    marginBottom: 10,
  },
  buttonWrapper: {
    width: '100%',
  },
  gradientButton: {
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#5856D6',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 4,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  registerLink: {
    alignItems: 'center',
    marginTop: 20,
    paddingVertical: 10,
  },
  registerLinkText: {
    color: '#8E5BDC',
    fontSize: 14,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  blockingOverlay: {
    padding: 20,
    backgroundColor: '#FFE5E5',
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#FF3B30',
  },
  blockingText: {
    color: '#D70015',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 20,
  },
});
