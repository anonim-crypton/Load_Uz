import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, Animated, Dimensions, Image } from 'react-native';

const { width: screenWidth } = Dimensions.get('window');

const CustomSpinner = () => {
  const anims = useRef(Array.from({ length: 12 }).map(() => new Animated.Value(0.2))).current;

  useEffect(() => {
    const animations = anims.map((anim, index) => {
      return Animated.sequence([
        Animated.delay(index * 83),
        Animated.loop(
          Animated.sequence([
            Animated.timing(anim, {
              toValue: 1,
              duration: 0,
              useNativeDriver: true,
            }),
            Animated.timing(anim, {
              toValue: 0.2,
              duration: 1000,
              useNativeDriver: true,
            }),
          ])
        )
      ]);
    });
    const parallelAnim = Animated.parallel(animations);
    parallelAnim.start();

    return () => {
      parallelAnim.stop();
    };
  }, []);

  return (
    <View style={styles.spinnerContainer}>
      {anims.map((anim, index) => (
        <Animated.View
          key={index}
          style={[
            styles.blade,
            {
              transform: [
                { rotate: `${index * 30}deg` },
                { translateY: -18 }
              ],
              opacity: anim,
            }
          ]}
        />
      ))}
    </View>
  );
};

export const LoadingScreen = ({ onFinish }: { onFinish: () => void }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();

    // Doimiy aylanish animatsiyasi
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 1500,
        useNativeDriver: false,
      })
    ).start();

    const timer = setTimeout(() => {
      onFinish();
    }, 3500);

    return () => clearTimeout(timer);
  }, []);

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg']
  });

  return (
    <View style={styles.loadingContainer}>
      <Animated.View style={[styles.imageContainer, { opacity: fadeAnim }]}>
        <Image 
          source={{ uri: 'tezkor_yukchi' }} 
          style={styles.logo} 
          resizeMode="contain" 
        />
      </Animated.View>
      <Animated.View style={[styles.spinnerWrapper, { transform: [{ scale: 0.8 }, { rotate: spin }] }]}>
        <CustomSpinner />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF', // Oq fon
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageContainer: {
    marginBottom: 40, // Sal teparoqqa chiqarish uchun margin
  },
  logo: {
    width: 140, // Ixcham o'lcham
    height: 140,
    borderRadius: 20,
  },
  spinnerWrapper: {
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  spinnerContainer: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  blade: {
    position: 'absolute',
    width: 3.5,
    height: 12,
    backgroundColor: '#000000', // Qora animatsiya
    borderRadius: 2,
  },
});
