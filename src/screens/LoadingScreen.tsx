import React, { useEffect } from 'react';
import { StyleSheet, ImageBackground, View, ActivityIndicator, Text } from 'react-native';

export const LoadingScreen = ({ onFinish }: { onFinish: () => void }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onFinish();
    }, 3000); // 3 soniya davomida ko'rsatiladi

    return () => clearTimeout(timer);
  }, []);

  return (
    <ImageBackground 
      source={{ uri: 'load_dashboard' }} 
      style={styles.loadingContainer}
      resizeMode="cover"
    >
      <View style={styles.overlay}>
        <ActivityIndicator size="large" color="#8b5cf6" />
        <Text style={styles.loadingText}>Ilova yuklanmoqda...</Text>
      </View>
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: '#000000', // Qora fon (zaxira uchun)
  },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  loadingText: {
    color: '#ffffff',
    marginTop: 16,
    fontSize: 16,
    fontWeight: 'bold',
    fontFamily: 'Outfit',
  }
});
