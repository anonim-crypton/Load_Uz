import React from 'react';
import { View, Text, StyleSheet, Image, SafeAreaView } from 'react-native';

export function MaintenanceScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* 3D Image Generated */}
        <Image 
          source={require('../assets/images/maintenance.jpg')} 
          style={styles.image} 
          resizeMode="contain" 
        />
        
        <Text style={styles.title}>
          Texnik ishlar{"\n"}olib borilayabdi
        </Text>
        
        <Text style={styles.subtitle}>
          Ilovamizda texnik ishlar olib borilmoqda.{"\n"}
          Tez orada yana siz bilan bo'lamiz.
        </Text>
        
        <Text style={styles.footerText}>
          Sabringiz uchun rahmat!
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FC', // Light blue-ish white matching the design
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  image: {
    width: 250,
    height: 250,
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: '#0A0A14',
    textAlign: 'center',
    marginBottom: 16,
    letterSpacing: 0.5,
    lineHeight: 36,
  },
  subtitle: {
    fontSize: 16,
    color: '#6E6E73',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 60,
    fontWeight: '500',
  },
  footerText: {
    fontSize: 15,
    color: '#8E8E93',
    fontWeight: '600',
    position: 'absolute',
    bottom: 40,
  }
});
