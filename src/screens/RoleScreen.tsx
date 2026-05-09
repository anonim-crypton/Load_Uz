import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Image, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { User, Truck, ChevronRight, ArrowLeft } from 'lucide-react-native';

const { width } = Dimensions.get('window');

export const RoleScreen = ({ onBack, onRoleSelect }: { onBack: () => void, onRoleSelect: (role: 'driver' | 'user') => void }) => {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top + 30, paddingBottom: insets.bottom + 20 }]}>
      <View style={styles.header}>
        <View style={styles.topRow}>
          <TouchableOpacity style={styles.backButton} onPress={onBack}>
            <ArrowLeft color="#8E5BDC" size={24} strokeWidth={2.5} />
          </TouchableOpacity>
        </View>
        <Image 
          source={{ uri: 'tezkor_yukchi' }} 
          style={styles.logo} 
          resizeMode="contain" 
        />
        <Text style={styles.title}>Kim sifatida davom etasiz?</Text>
        <Text style={styles.subtitle}>O'z faoliyat turiga mos keluvchi rolni tanlang</Text>
      </View>

      <View style={styles.rolesContainer}>
        <TouchableOpacity 
          style={styles.roleCard} 
          activeOpacity={0.8}
          onPress={() => onRoleSelect('driver')}
        >
          <View style={styles.cardContent}>
            <View style={[styles.iconCircle, { backgroundColor: '#007AFF' }]}>
              <Truck color="#FFFFFF" size={24} strokeWidth={2.5} />
            </View>
            <View style={styles.textContainer}>
              <Text style={styles.roleTitle}>Haydovchi</Text>
              <Text style={styles.roleDesc}>Yuk tashish xizmatlarini ko'rsatish</Text>
            </View>
            <ChevronRight color="#C7C7CC" size={18} />
          </View>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.roleCard} 
          activeOpacity={0.8}
          onPress={() => onRoleSelect('user')}
        >
          <View style={styles.cardContent}>
            <View style={[styles.iconCircle, { backgroundColor: '#5856D6' }]}>
              <User color="#FFFFFF" size={24} strokeWidth={2.5} />
            </View>
            <View style={styles.textContainer}>
              <Text style={styles.roleTitle}>Foydalanuvchi</Text>
              <Text style={styles.roleDesc}>Yuk yuborish va buyurtma berish</Text>
            </View>
            <ChevronRight color="#C7C7CC" size={18} />
          </View>
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Xavfsiz va tezkor yuk tashish xizmati</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFC', 
    paddingHorizontal: 24,
  },
  header: {
    alignItems: 'center',
    marginTop: 0,
    marginBottom: 20,
  },
  topRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'flex-start',
    marginBottom: 10,
  },
  backButton: {
    padding: 6,
  },
  logo: {
    width: 90,
    height: 90,
    marginBottom: 16,
    borderRadius: 18,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 13,
    color: '#8E8E93',
    textAlign: 'center',
    paddingHorizontal: 15,
    lineHeight: 18,
  },
  rolesContainer: {
    gap: 12,
  },
  roleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    shadowColor: '#8E5BDC',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  roleTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 2,
  },
  roleDesc: {
    fontSize: 12,
    color: '#8E8E93',
  },
  footer: {
    marginTop: 'auto',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 11,
    color: '#C7C7CC',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
});
