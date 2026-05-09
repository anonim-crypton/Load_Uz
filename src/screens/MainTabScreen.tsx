import React, { useState, useRef, useEffect } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Animated, Dimensions, Modal, ScrollView, StatusBar, Image, TextInput, ActivityIndicator, KeyboardAvoidingView, Platform, Keyboard, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { 
  Home, ClipboardList, MessageCircle, Car, Settings, User, FileText, 
  Package, HelpCircle, LogOut, ChevronRight, ArrowLeft, UserX, Lock, ChevronDown,
  TrendingUp, Star, MapPin, PlusCircle, Navigation, Send, CheckCircle2, Phone,
  Calendar, ShieldCheck, Gift, Coins, Users, Percent
} from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PinCodeScreen } from './PinCodeScreen';
import LinearGradient from 'react-native-linear-gradient';
import { CustomAlert } from '../components/CustomAlert';
import { API_URL } from '../lib/config';

const { width, height } = Dimensions.get('window');

const formatPhoneNumber = (phone: string | null | undefined): string => {
  if (!phone) return '+998 (90) 123-45-67';
  
  // Keep only digits
  const cleaned = phone.replace(/\D/g, '');
  
  // If it starts with 998 and has 12 digits (e.g. 998901234567)
  if (cleaned.startsWith('998') && cleaned.length === 12) {
    const code = cleaned.slice(3, 5); // 90
    const part1 = cleaned.slice(5, 8); // 123
    const part2 = cleaned.slice(8, 10); // 45
    const part3 = cleaned.slice(10, 12); // 67
    return `+998 (${code}) ${part1}-${part2}-${part3}`;
  }
  
  // If it's a 9 digit number (e.g. 901234567)
  if (cleaned.length === 9) {
    const code = cleaned.slice(0, 2);
    const part1 = cleaned.slice(2, 5);
    const part2 = cleaned.slice(5, 7);
    const part3 = cleaned.slice(7, 9);
    return `+998 (${code}) ${part1}-${part2}-${part3}`;
  }
  
  // If it is already formatted like "+998 (90) 123-45-67", just return it
  if (phone.includes('(') && phone.includes(')')) {
    return phone;
  }
  
  // Fallback: if it starts with +998 and has other characters, return it
  return phone;
};

interface UserData {
  firstName: string;
  lastName: string;
  faceImage: string | null;
  role?: 'driver' | 'user';
  carNumber?: string | null;
  carOwnerName?: string | null;
  carOwnerPhone?: string | null;
  phoneNumber?: string | null;
}

export const MainTabScreen = ({ userData, onLogout, onDeleteAccount, onUpdateUserData, onSwitchRole }: { 
  userData?: UserData, 
  onLogout?: () => void, 
  onDeleteAccount?: () => void, 
  onUpdateUserData?: (data: any) => void,
  onSwitchRole?: (role: 'driver' | 'user') => void
}) => {
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState('Home');
  const [showSettings, setShowSettings] = useState(false);
  const [showDeleteAlert, setShowDeleteAlert] = useState(false);
  const [showSuccessAlert, setShowSuccessAlert] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [showPinChange, setShowPinChange] = useState(false);
  const [showProfileDetails, setShowProfileDetails] = useState(false);
  const [showEarningsModal, setShowEarningsModal] = useState(false);
  const [showTripsModal, setShowTripsModal] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const slideAnim = useRef(new Animated.Value(height)).current;
  const orderFormScrollRef = useRef<ScrollView>(null);
  const [myCargoesFilter, setMyCargoesFilter] = useState<'all' | 'accepted' | 'pending'>('all');
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);

  // Active status for drivers
  const [isOnline, setIsOnline] = useState(true);

  const [cargoes, setCargoes] = useState<any[]>([]);
  const [acceptedCargoes, setAcceptedCargoes] = useState<any[]>([]);
  const [myCreatedCargoes, setMyCreatedCargoes] = useState<any[]>([]);
  const [isLoadingCargoes, setIsLoadingCargoes] = useState(false);

  // Oferta Agreement States
  const [ofertaModalVisible, setOfertaModalVisible] = useState(false);
  const [selectedCargoForOffer, setSelectedCargoForOffer] = useState<any | null>(null);
  const [isOfertaChecked, setIsOfertaChecked] = useState(false);

  // User Order Form States
  const [fromCity, setFromCity] = useState('');
  const [toCity, setToCity] = useState('');
  const [cargoType, setCargoType] = useState('');
  const [cargoWeight, setCargoWeight] = useState('');
  const [proposedPrice, setProposedPrice] = useState('');

  // Interactive Chat Mockups
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [chatMessageText, setChatMessageText] = useState('');
  const [chats, setChats] = useState([
    {
      id: 'support',
      name: 'Tezkor Qo\'llab-quvvatlash',
      avatar: '🛡️',
      lastMessage: 'Savollaringiz bo\'lsa, bemalol yozing!',
      time: '12:45',
      unread: 1,
      messages: [
        { id: '1', text: 'Assalomu alaykum! Tezkor Yukchi tizimiga xush kelibsiz!', isSender: false, time: '12:40' },
        { id: '2', text: 'Savollaringiz bo\'lsa, bemalol yozing!', isSender: false, time: '12:41' },
      ]
    },
    {
      id: 'client_aziz',
      name: 'Aziz Rahimov (Mijoz)',
      avatar: '👤',
      lastMessage: 'Akajon, yuk qayerga yetib keldi?',
      time: 'Kecha',
      unread: 0,
      messages: [
        { id: '1', text: 'Salom, yuklarimni bugun yuklab olishingiz mumkinmi?', isSender: false, time: 'Kecha, 15:30' },
        { id: '2', text: 'Albatta, yo\'lga chiqyapman!', isSender: true, time: 'Kecha, 15:35' },
        { id: '3', text: 'Akajon, yuk qayerga yetib keldi?', isSender: false, time: 'Kecha, 16:10' },
      ]
    }
  ]);

  // Determine user role dynamically
  const isDriver = userData?.role === 'driver';

  // Advertising Carousel Slider States
  const [adIndex, setAdIndex] = useState(0);
  const adSliderRef = useRef<ScrollView>(null);
  const adWidth = width - 24; // Full horizontal width minus 2x12 padding (golden standard iOS-style screen edge spacing)

  const adSlides = [
    { 
      id: '1', 
      title: "DUNYONING ISTALGAN", 
      subtitle: "nuqtasiga jo'natma", 
      phone: "🎧 1230", 
      colors: ['#0A192F', '#0D305C', '#0E4985'] 
    },
    { 
      id: '2', 
      title: "TEZKOR VA XAVFSIZ", 
      subtitle: "ishonchli haydovchilar guruhi", 
      phone: "🛡️ 100% Shaffof", 
      colors: ['#2E0854', '#4B108B', '#6719C2'] 
    },
    { 
      id: '3', 
      title: "ENG ARZON TARIFLAR", 
      subtitle: "har qanday turdagi transport", 
      phone: "📈 Doimiy aloqa", 
      colors: ['#1C1C1E', '#2C2C2E', '#3A3A3C'] 
    },
  ];

  useEffect(() => {
    let interval: any;
    if (activeTab === 'Home' && !isDriver) {
      interval = setInterval(() => {
        setAdIndex((prevIndex) => {
          const nextIndex = (prevIndex + 1) % adSlides.length;
          adSliderRef.current?.scrollTo({ x: nextIndex * adWidth, animated: true });
          return nextIndex;
        });
      }, 3000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [activeTab, isDriver, adWidth]);

  const handleAdScroll = (event: any) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / adWidth);
    if (index >= 0 && index < adSlides.length) {
      setAdIndex(index);
    }
  };

  // Automatically sync tabs on role switch to prevent navigation errors
  useEffect(() => {
    setActiveTab('Home');
  }, [userData?.role]);

  // Fetch cargoes from Express + MongoDB dynamically
  const fetchCargoesFromSupabase = async () => {
    setIsLoadingCargoes(true);
    try {
      const res = await fetch(`${API_URL}/api/cargoes`);
      if (!res.ok) {
        console.warn('Express fetch cargoes error');
        return;
      }
      const data = await res.json();

      if (data) {
        // Map database columns to app keys
        const mapped = data.map((item: any) => ({
          id: item._id,
          type: item.cargo_type,
          weight: item.cargo_weight,
          routeFrom: item.from_city,
          routeTo: item.to_city,
          price: item.proposed_price,
          date: 'Bugun',
          icon: '📦',
          owner: 'Mijoz',
          ownerPhone: item.client_phone,
          status: item.status || 'pending',
          driverName: item.driver_name,
          driverPhone: item.driver_phone,
        }));

        // Update list for drivers (available/pending cargoes)
        setCargoes(mapped.filter((c: any) => c.status === 'pending'));

        // Update list for clients (only their cargoes)
        const myPhone = userData?.carOwnerPhone || userData?.phoneNumber || '';
        const myName = `${userData?.firstName || ''} ${userData?.lastName || ''}`.trim();
        
        setMyCreatedCargoes(mapped.filter((c: any) => 
          c.ownerPhone === myPhone || c.owner === myName
        ));

        // Update list for driver accepted cargoes
        setAcceptedCargoes(mapped.filter((c: any) => 
          (c.status === 'transit' || c.status === 'accepted' || c.status === 'delivered') && 
          (c.driverPhone === myPhone)
        ));
      }
    } catch (err) {
      console.error('Fetch cargoes exception:', err);
    } finally {
      setIsLoadingCargoes(false);
    }
  };

  // Automatically fetch cargoes on start or when active tab changes
  useEffect(() => {
    fetchCargoesFromSupabase();
  }, [activeTab]);

  // Tab definitions for each role
  const tabs = isDriver ? [
    { name: 'Home', label: 'Asosiy', icon: Home },
    { name: 'Cargoes', label: 'Yuklar', icon: ClipboardList },
    { name: 'MyCargoes', label: 'Qabul qilganlarim', icon: Package },
    { name: 'Chat', label: 'Chat', icon: MessageCircle },
    { name: 'Settings', label: 'Sozlamalar', icon: Settings },
  ] : [
    { name: 'Home', label: 'Bosh menyu', icon: Home },
    { name: 'Order', label: 'Buyurtma', icon: ClipboardList },
    { name: 'Chat', label: 'Chat', icon: MessageCircle },
    { name: 'Driver', label: 'Haydovchi', icon: Car },
    { name: 'Settings', label: 'Sozlamalar', icon: Settings },
  ];

  const toggleSettings = (show: boolean) => {
    if (show) {
      setShowSettings(true);
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 350,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: height,
        duration: 300,
        useNativeDriver: true,
      }).start(() => setShowSettings(false));
    }
  };

  const tabScale = useRef(new Animated.Value(1)).current;

  const handleTabPress = (tabName: string) => {
    if (tabName === 'Settings') {
      toggleSettings(true);
    } else {
      setActiveTab(tabName);
      tabScale.setValue(0.75);
      Animated.spring(tabScale, {
        toValue: 1,
        friction: 4,
        tension: 50,
        useNativeDriver: true,
      }).start();
    }
  };

  // Driver action: Accept an available cargo
  const handleAcceptCargo = async (cargo: any) => {
    setIsLoadingCargoes(true);
    try {
      const myPhone = userData?.carOwnerPhone || userData?.phoneNumber || '';
      const myName = `${userData?.firstName || 'Mehmon'} ${userData?.lastName || ''}`.trim();

      const response = await fetch(`${API_URL}/api/cargoes/${cargo.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'transit',
          driver_name: myName,
          driver_phone: myPhone
        })
      });

      if (!response.ok) {
        Alert.alert('Xatolik', 'Yukni qabul qilishda xatolik yuz berdi.');
        return;
      }

      await fetchCargoesFromSupabase();

      setSuccessMessage(`"${cargo.type}" yuki muvaffaqiyatli qabul qilindi!\nYo'nalish: ${cargo.routeFrom} ➡️ ${cargo.routeTo}\n\nMijoz bilan bog'lanib yo'lga chiqing!`);
      setShowSuccessAlert(true);
    } catch (err) {
      console.error('Accept cargo error:', err);
    } finally {
      setIsLoadingCargoes(false);
    }
  };

  // Driver action: Complete a cargo delivery
  const handleDeliverCargo = async (id: string) => {
    setIsLoadingCargoes(true);
    try {
      const response = await fetch(`${API_URL}/api/cargoes/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'delivered' })
      });

      if (!response.ok) {
        Alert.alert('Xatolik', 'Yetkazib berishni tasdiqlashda xatolik yuz berdi.');
        return;
      }

      await fetchCargoesFromSupabase();

      setSuccessMessage('Yuk muvaffaqiyatli yetkazib berildi! Tabriklaymiz, bugungi daromadingiz hisobga qo\'shildi!');
      setShowSuccessAlert(true);
    } catch (err) {
      console.error('Deliver cargo error:', err);
    } finally {
      setIsLoadingCargoes(false);
    }
  };

  // User action: Post a new cargo order
  const handleCreateOrder = async () => {
    if (!fromCity || !toCity || !cargoType || !cargoWeight || !proposedPrice) {
      Alert.alert('Ogohlantirish', 'Iltimos, barcha maydonlarni to\'ldiring!');
      return;
    }

    setIsLoadingCargoes(true);
    try {
      const myPhone = userData?.carOwnerPhone || userData?.phoneNumber || '+998 (90) 000-00-00';
      const myName = `${userData?.firstName || 'Mehmon'} ${userData?.lastName || ''}`.trim();

      const response = await fetch(`${API_URL}/api/cargoes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from_city: fromCity,
          to_city: toCity,
          cargo_type: cargoType,
          cargo_weight: cargoWeight,
          proposed_price: `${proposedPrice} so'm`,
          client_phone: myPhone,
          status: 'pending'
        })
      });

      if (!response.ok) {
        Alert.alert('Xatolik', 'Yukni qo\'shishda xatolik yuz berdi.');
        return;
      }

      // Clear inputs
      setFromCity('');
      setToCity('');
      setCargoType('');
      setCargoWeight('');
      setProposedPrice('');

      await fetchCargoesFromSupabase();

      setSuccessMessage(`Sizning "${cargoType}" yukingiz tizimga joylandi!\nTez orada haydovchilarimiz yukingizni qabul qilishadi.`);
      setShowSuccessAlert(true);
    } catch (err) {
      console.error('Create cargo order error:', err);
    } finally {
      setIsLoadingCargoes(false);
    }
  };

  // Helper calculations for spending and weekly analytics
  const calculateTotalSpent = () => {
    return myCreatedCargoes.reduce((sum, c) => {
      const num = parseInt(c.price.replace(/[^0-9]/g, ''), 10) || 0;
      return sum + num;
    }, 0);
  };

  const getWeeklySpentData = () => {
    const todaySpent = myCreatedCargoes.reduce((sum, c) => {
      const num = parseInt(c.price.replace(/[^0-9]/g, ''), 10) || 0;
      return sum + num;
    }, 0);

    return [
      { day: 'Du', spent: 0 },
      { day: 'Se', spent: 0 },
      { day: 'Ch', spent: 0 },
      { day: 'Pa', spent: 0 },
      { day: 'Ju', spent: 0 },
      { day: 'Sh', spent: 0 },
      { day: 'Ya', spent: todaySpent },
    ];
  };

  const formatPriceInput = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '');
    if (!cleaned) return '';
    return cleaned.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };



  // Shared action: Send message in chat
  const handleSendMessage = () => {
    if (!chatMessageText.trim() || !activeChatId) return;

    setChats(prev => prev.map(c => {
      if (c.id === activeChatId) {
        const updatedMessages = [
          ...c.messages,
          { id: Date.now().toString(), text: chatMessageText.trim(), isSender: true, time: 'Hozir' }
        ];
        return {
          ...c,
          lastMessage: chatMessageText.trim(),
          time: 'Hozir',
          messages: updatedMessages
        };
      }
      return c;
    }));

    setChatMessageText('');
    Keyboard.dismiss();

    // Auto support response after 1.5 seconds
    if (activeChatId === 'support') {
      setTimeout(() => {
        setChats(prev => prev.map(c => {
          if (c.id === 'support') {
            return {
              ...c,
              lastMessage: 'Sizning xabaringiz qabul qilindi. Tez orada operator javob beradi!',
              messages: [
                ...c.messages,
                { id: (Date.now() + 1).toString(), text: 'Sizning xabaringiz qabul qilindi. Tez orada operator javob beradi!', isSender: false, time: 'Hozir' }
              ]
            };
          }
          return c;
        }));
      }, 1500);
    }
  };

  const settingsItems = [
    { label: 'Profil', icon: User, color: '#8E5BDC' },
    { label: 'Ariza ma\'lumotlari', icon: FileText, color: '#32D74B' },
    { label: isDriver ? 'Mening safarlarim' : 'Buyurtmalarim', icon: Package, color: '#FF9500' },
    { label: 'PIN-kodni almashtirish', icon: Lock, color: '#FF2D55' },
    { label: 'Yordam Telegram bot', icon: HelpCircle, color: '#5AC8FA' },
  ];

  return (
    <View style={styles.container}>
      <CustomAlert 
        visible={showDeleteAlert}
        title="Hisobni o'chirish"
        message="Haqiqatdan ham hisobingizni o'chirishni xohlaysizmi? Barcha ma'lumotlaringiz bazadan butunlay o'chirib tashlanadi."
        onCancel={() => setShowDeleteAlert(false)}
        onConfirm={() => {
          setShowDeleteAlert(false);
          setShowSettings(false); // To'g'ridan to'g'ri animatsiyasiz yopamiz
          setTimeout(() => {
            if (onDeleteAccount) onDeleteAccount();
          }, 300); // Native modal to'liq yopilishi uchun biroz kutamiz (qora ekranni oldini olish)
        }}
        confirmText="Hisobni o'chirish"
        isDestructive={true}
      />

      <CustomAlert 
        visible={showSuccessAlert}
        title="Muvaffaqiyatli"
        message={successMessage}
        onConfirm={() => setShowSuccessAlert(false)}
      />

      <StatusBar barStyle="dark-content" />

      {/* ==================== ACTIVE VIEWPORTS ==================== */}
      <View style={styles.tabContentArea}>
        {/* TAB 1: HOME (Dual role) */}
        {activeTab === 'Home' && (
          <ScrollView 
            contentContainerStyle={{ paddingTop: 0, paddingBottom: 140 }} 
            showsVerticalScrollIndicator={false}
            stickyHeaderIndices={!isDriver ? [0] : undefined}
          >
            {!isDriver && (
              <View style={[styles.clientStickyHeader, { paddingTop: insets.top + 10 }]}>
                <View style={styles.clientAvatarBlockRow}>
                  {/* Circular Avatar */}
                  <View style={styles.clientAvatarCircle}>
                    <User color="#8E5BDC" size={18} strokeWidth={2.5} />
                  </View>
                  <View style={styles.clientInfoColumn}>
                    <Text style={styles.clientPhoneText}>
                      {formatPhoneNumber(userData?.phoneNumber)}
                    </Text>
                    <View style={styles.clientActiveStatusRow}>
                      <View style={styles.clientActiveStatusDot} />
                      <Text style={styles.clientActiveStatusText}>Foydalanuvchi • Faol</Text>
                    </View>
                  </View>
                </View>
              </View>
            )}

            {/* DRIVER SPECIAL DASHBOARD */}
            {isDriver ? (
              <View style={{ paddingHorizontal: 24, paddingTop: 19 }}>
                {/* Header profile welcome block */}
                <View style={styles.welcomeBlock}>
                  <View>
                    <Text style={styles.welcomeSubtitle}>Xush kelibsiz 👋</Text>
                    <Text style={styles.welcomeTitle}>{userData?.firstName || 'Mehmon'} {userData?.lastName || ''}</Text>
                  </View>
                  <View style={styles.welcomeBadge}>
                    <Text style={styles.badgeText}>HAYDOVCHI</Text>
                  </View>
                </View>

                {/* Online Offline status picker */}
                <TouchableOpacity 
                  style={[styles.statusCard, isOnline ? styles.statusCardOnline : styles.statusCardOffline]}
                  activeOpacity={0.8}
                  onPress={() => setIsOnline(!isOnline)}
                >
                  <View style={styles.statusRow}>
                    <View style={[styles.statusDot, { backgroundColor: isOnline ? '#34C759' : '#FF3B30' }]} />
                    <Text style={styles.statusLabel}>
                      Holatingiz: {isOnline ? 'Tizimda onlayn (FAOL)' : 'Oflayn (DAM OLISH)'}
                    </Text>
                  </View>
                  <Text style={styles.statusHelper}>O'zgartirish uchun bosing</Text>
                </TouchableOpacity>

                {/* Grid stats summary cards */}
                <View style={styles.statsGrid}>
                  <TouchableOpacity 
                    style={styles.statsCard} 
                    activeOpacity={0.7}
                    onPress={() => setShowEarningsModal(true)}
                  >
                    <View style={[styles.statsIconBox, { backgroundColor: '#FFF9E6' }]}>
                      <TrendingUp color="#FF9500" size={24} />
                    </View>
                    <Text style={styles.statsValue}>0 UZS</Text>
                    <Text style={styles.statsLabelMini}>Bugungi daromad</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={styles.statsCard} 
                    activeOpacity={0.7}
                    onPress={() => setShowTripsModal(true)}
                  >
                    <View style={[styles.statsIconBox, { backgroundColor: '#EFEFF4' }]}>
                      <Package color="#8E5BDC" size={24} />
                    </View>
                    <Text style={styles.statsValue}>0 ta</Text>
                    <Text style={styles.statsLabelMini}>Jami safarlar</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={styles.statsCard} 
                    activeOpacity={0.7}
                    onPress={() => setShowRatingModal(true)}
                  >
                    <View style={[styles.statsIconBox, { backgroundColor: '#E1F5FE' }]}>
                      <Star color="#0288D1" size={24} />
                    </View>
                    <Text style={styles.statsValue}>0.0 ⭐</Text>
                    <Text style={styles.statsLabelMini}>Haydovchi reytingi</Text>
                  </TouchableOpacity>
                </View>

                {/* Driver information card */}
                <View style={styles.premiumCard}>
                  <LinearGradient colors={['#8E5BDC', '#5856D6']} style={StyleSheet.absoluteFill} />
                  <Text style={styles.premiumCardTitle}>Transport Ma'lumotlari</Text>
                  <View style={styles.plateContainer}>
                    <Text style={styles.plateLabel}>Davlat raqami:</Text>
                    <View style={styles.plateBox}>
                      <Text style={styles.plateValue}>{userData?.carNumber || '10 | A201AE'}</Text>
                    </View>
                  </View>
                  <Text style={styles.premiumCardDesc}>
                    Ega: {userData?.carOwnerName || 'Siz o\'zingiz'}{'\n'}
                    Telefon: {userData?.carOwnerPhone || userData?.firstName || 'Mavjud emas'}
                  </Text>
                </View>
                
                {/* Active orders hot zones */}
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Talab yuqori hududlar</Text>
                </View>
                <View style={styles.zoneCard}>
                  <Text style={styles.zoneText}>📍 Chilonzor tumani — <Text style={styles.zoneTextHighlight}>12 ta faol yuk</Text></Text>
                  <View style={styles.divider} />
                  <Text style={styles.zoneText}>📍 Yunusobod tumani — <Text style={styles.zoneTextHighlight}>8 ta faol yuk</Text></Text>
                  <View style={styles.divider} />
                  <Text style={styles.zoneText}>📍 Sergeli tumani — <Text style={styles.zoneTextHighlight}>15 ta faol yuk</Text></Text>
                </View>
              </View>
            ) : (
              /* USER SPECIAL DASHBOARD - COMPACT iOS PREMIUM HEADER & BONUS CENTER */
              <View style={{ flex: 1, paddingHorizontal: 12, paddingTop: 12 }}>

                {/* 1. ADVERTISING CAROUSEL BANNER SLIDER (Auto-rotating & Hand-swipeable) */}
                <View style={styles.adSliderContainer}>
                  <ScrollView
                    ref={adSliderRef}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    onScroll={handleAdScroll}
                    scrollEventThrottle={16}
                    snapToInterval={adWidth}
                    decelerationRate="fast"
                    style={{ width: adWidth }}
                  >
                    {adSlides.map((slide) => (
                      <View key={slide.id} style={[styles.adSlide, { width: adWidth }]}>
                        <LinearGradient
                          colors={slide.colors}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={StyleSheet.absoluteFillObject}
                        />
                        <View style={styles.adSlideContent}>
                          <Text style={styles.adSlideTitle}>{slide.title}</Text>
                          <Text style={styles.adSlideSubtitle}>{slide.subtitle}</Text>
                          
                          <View style={styles.adSlideFooter}>
                            <View style={styles.adPhoneBadge}>
                              <Phone color="#FFFFFF" size={10} style={{ marginRight: 4 }} />
                              <Text style={styles.adPhoneText}>{slide.phone}</Text>
                            </View>
                          </View>
                        </View>
                      </View>
                    ))}
                  </ScrollView>

                  {/* Centered Pagination Dots Indicators */}
                  <View style={styles.adPagination}>
                    {adSlides.map((_, index) => (
                      <View
                        key={index}
                        style={[
                          styles.adDot,
                          adIndex === index ? styles.adDotActive : styles.adDotInactive
                        ]}
                      />
                    ))}
                  </View>
                </View>

                {/* 2. ACTIVE CARGO SHIPMENT STATUS TRACKER (Hidden for now, preserved for future integration) */}
                {false && (
                  <View>
                    <Text style={styles.dashboardSectionTitle}>Faol yukingiz holati</Text>
                    <View style={styles.activeCargoTrackerCard}>
                      <View style={styles.trackerHeaderRow}>
                        <View style={styles.trackerCargoBadge}>
                          <Package color="#007AFF" size={14} />
                          <Text style={styles.trackerCargoBadgeText}>ID: TY-9204</Text>
                        </View>
                        <View style={styles.trackerTransitBadge}>
                          <Text style={styles.trackerTransitBadgeText}>YO'LDA</Text>
                        </View>
                      </View>

                      <Text style={styles.trackerCargoName}>Qurilish mollari (Sement)</Text>
                      <Text style={styles.trackerRouteText}>Toshkent ➔ Samarqand</Text>

                      {/* Horizontal Timeline Steps */}
                      <View style={styles.timelineContainer}>
                        <View style={styles.timelineStep}>
                          <View style={[styles.timelineNode, styles.nodeCompleted]}>
                            <CheckCircle2 color="#FFFFFF" size={8} />
                          </View>
                          <Text style={styles.timelineLabel}>Qabul qilindi</Text>
                        </View>
                        <View style={styles.timelineBar} />

                        <View style={styles.timelineStep}>
                          <View style={[styles.timelineNode, styles.nodeCompleted]}>
                            <CheckCircle2 color="#FFFFFF" size={8} />
                          </View>
                          <Text style={styles.timelineLabel}>Ortildi</Text>
                        </View>
                        <View style={styles.timelineBar} />

                        <View style={styles.timelineStep}>
                          <View style={[styles.timelineNode, styles.nodeActive]}>
                            <View style={styles.nodeActiveInner} />
                          </View>
                          <Text style={[styles.timelineLabel, styles.labelActive]}>Yo'lda</Text>
                        </View>
                        <View style={styles.timelineBar} />

                        <View style={styles.timelineStep}>
                          <View style={[styles.timelineNode, styles.nodePending]} />
                          <Text style={styles.timelineLabel}>Yetkazildi</Text>
                        </View>
                      </View>

                      <View style={styles.trackerDivider} />

                      {/* Driver Contact Info Block */}
                      <View style={styles.trackerDriverBlock}>
                        <View style={styles.trackerDriverAvatar}>
                          <Car color="#5856D6" size={16} />
                        </View>
                        <View style={styles.trackerDriverInfo}>
                          <Text style={styles.trackerDriverName}>Sardorbek Rahimov</Text>
                          <Text style={styles.trackerDriverPlate}>Chevrolet Labo (01 A 777 BA)</Text>
                        </View>
                        <TouchableOpacity 
                          style={styles.trackerCallBtn}
                          activeOpacity={0.8}
                          onPress={() => alert("Haydovchiga qo'ng'iroq qilish: +998 (90) 123-45-67")}
                        >
                          <Phone color="#007AFF" size={14} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                )}

                {/* 2.5 WEEKLY SPENDING & LOGISTICS ANALYTICS */}
                <Text style={styles.dashboardSectionTitle}>Xarajatlar tahlili</Text>
                <View style={styles.analyticsCard}>
                  <View style={styles.analyticsHeader}>
                    <View>
                      <Text style={styles.analyticsSub}>Jami yuk xarajatlari</Text>
                      <Text style={styles.analyticsMainVal}>
                        {calculateTotalSpent().toLocaleString('uz-UZ').replace(/,/g, ' ')} UZS
                      </Text>
                    </View>
                    <View style={styles.analyticsBadge}>
                      <Text style={styles.analyticsBadgeText}>
                        {myCreatedCargoes.length} ta buyurtma
                      </Text>
                    </View>
                  </View>

                  {/* 7-Day Diagram */}
                  <View style={styles.chartContainer}>
                    {getWeeklySpentData().map((d, index) => {
                      const maxSpentInWeek = Math.max(...getWeeklySpentData().map(wd => wd.spent), 1000000);
                      const heightPercent = maxSpentInWeek > 0 ? (d.spent / maxSpentInWeek) * 100 : 0;
                      return (
                        <View key={index} style={styles.chartColumn}>
                          <View style={styles.chartBarTrack}>
                            {d.spent > 0 ? (
                              <LinearGradient
                                colors={['#8E5BDC', '#5856D6']}
                                style={[styles.chartBarFill, { height: `${Math.max(heightPercent, 8)}%` }]}
                              />
                            ) : (
                              <View style={[styles.chartBarFillEmpty, { height: '8%' }]} />
                            )}
                          </View>
                          <Text style={styles.chartDayLabel}>{d.day}</Text>
                        </View>
                      );
                    })}
                  </View>
                  <Text style={styles.chartDisclaimer}>💡 Diagramma har 7 kunda avtomatik ravishda yangilanadi.</Text>
                </View>

                {/* 3. INSTANT LOGISTICS WORKFLOW CARDS (Quick action triggers - stacked full-width) */}
                <Text style={styles.dashboardSectionTitle}>Xizmatlar</Text>
                
                <View style={styles.quickActionsVerticalContainer}>
                  <TouchableOpacity 
                    style={styles.quickActionFullCard}
                    activeOpacity={0.85}
                    onPress={() => setActiveTab('Order')}
                  >
                    <LinearGradient 
                      colors={['#E5F1FF', '#F0F7FF']} 
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={StyleSheet.absoluteFill} 
                    />
                    <View style={styles.quickActionCardRow}>
                      <View style={[styles.quickIconCircle, { backgroundColor: '#007AFF15' }]}>
                        <PlusCircle color="#007AFF" size={20} />
                      </View>
                      <View style={styles.quickActionCardTextContent}>
                        <Text style={styles.quickActionTitle}>Yukga e'lon berish</Text>
                        <Text style={styles.quickActionDesc}>Tezkor yuk yuborish uchun ariza berish</Text>
                      </View>
                      <ChevronRight color="#007AFF" size={19} />
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={styles.quickActionFullCard}
                    activeOpacity={0.85}
                    onPress={() => setActiveTab('MyCargoes')}
                  >
                    <LinearGradient 
                      colors={['#EAF9F0', '#F2FBF5']} 
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={StyleSheet.absoluteFill} 
                    />
                    <View style={styles.quickActionCardRow}>
                      <View style={[styles.quickIconCircle, { backgroundColor: '#34C75915' }]}>
                        <ClipboardList color="#34C759" size={20} />
                      </View>
                      <View style={styles.quickActionCardTextContent}>
                        <Text style={styles.quickActionTitle}>Mening yuklarim</Text>
                        <Text style={styles.quickActionDesc}>Yuklangan va yakunlangan buyurtmalar</Text>
                      </View>
                      <ChevronRight color="#34C759" size={18} />
                    </View>
                  </TouchableOpacity>
                </View>

                {/* 3. PROMO CODE ADVERTISING SECTION OR MY LIVE CARGOES */}
                {myCreatedCargoes.length > 0 ? (
                  <View style={{ marginBottom: 24 }}>
                    <Text style={styles.dashboardSectionTitle}>Yuklangan buyurtmalarim</Text>
                    <View style={{ gap: 12 }}>
                      {myCreatedCargoes.map((cargo) => (
                        <View key={cargo.id} style={styles.clientLiveCargoCard}>
                          {/* Corner Status Tag */}
                          <View style={[
                            styles.cargoCornerTag,
                            { backgroundColor: cargo.status === 'accepted' ? '#E8F5E9' : '#FFF3E0' }
                          ]}>
                            <Text style={[
                              styles.cargoCornerTagText,
                              { color: cargo.status === 'accepted' ? '#2E7D32' : '#E65100' }
                            ]}>
                              {cargo.status === 'accepted' ? 'Tayyor' : 'Kutilmoqda'}
                            </Text>
                          </View>

                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                            <View style={styles.liveCargoIconBox}>
                              <Text style={{ fontSize: 22 }}>📦</Text>
                            </View>
                            <View style={{ flex: 1, paddingRight: 80 }}>
                              <Text style={styles.liveCargoType} numberOfLines={1}>{cargo.type}</Text>
                              <Text style={styles.liveCargoRoute} numberOfLines={1}>{cargo.routeFrom} ➔ {cargo.routeTo}</Text>
                              <Text style={styles.liveCargoDetail}>{cargo.weight} • Taklif: <Text style={{ color: '#8E5BDC', fontWeight: 'bold' }}>{cargo.price}</Text></Text>
                            </View>
                          </View>
                        </View>
                      ))}
                    </View>
                  </View>
                ) : (
                  <View style={{ marginBottom: 24 }}>
                    <Text style={styles.dashboardSectionTitle}>Faol Aksiyalar</Text>
                    <View style={styles.promoBanner}>
                      <View style={styles.promoTextContainer}>
                        <Text style={styles.promoBadge}>AKSIYA</Text>
                        <Text style={styles.promoTitle}>Birinchi buyurtmaga chegirma!</Text>
                        <Text style={styles.promoDesc}>
                          Dastlabki yukingizni yuborishda promo-kodni kiriting va 15% chegirmaga ega bo'ling.
                        </Text>
                        <View style={styles.promoCodeBox}>
                          <Text style={styles.promoCodeText}>TEZKOR15</Text>
                        </View>
                      </View>
                    </View>
                  </View>
                )}

                {/* 4. TEZKOR YUKCHI APP ADVANTAGES GRID */}
                <Text style={styles.dashboardSectionTitle}>Bizning imkoniyatlarimiz</Text>
                <View style={styles.advantagesGrid}>
                  {/* Card 1: Verified Drivers */}
                  <View style={styles.advantageCard}>
                    <View style={styles.cardLeftAccentBar} />
                    <View style={styles.advantageIconBox}>
                      <ShieldCheck color="#8E5BDC" size={20} strokeWidth={2.5} />
                    </View>
                    <Text style={styles.advantageTitle}>Ishonchli haydovchilar</Text>
                    <Text style={styles.advantageDesc}>Barcha haydovchilarimiz shaxsini tasdiqlovchi to'liq tekshiruvdan o'tgan.</Text>
                  </View>

                  {/* Card 2: Cargo Safety */}
                  <View style={styles.advantageCard}>
                    <View style={styles.cardLeftAccentBar} />
                    <View style={styles.advantageIconBox}>
                      <Coins color="#8E5BDC" size={20} strokeWidth={2.5} />
                    </View>
                    <Text style={styles.advantageTitle}>Yuklar xavfsizligi</Text>
                    <Text style={styles.advantageDesc}>Yukingiz yetkazilguncha to'liq kafolatlangan va xavfsiz holatda bo'ladi.</Text>
                  </View>

                  {/* Card 3: Live Map Tracking */}
                  <View style={styles.advantageCard}>
                    <View style={styles.cardLeftAccentBar} />
                    <View style={styles.advantageIconBox}>
                      <Navigation color="#8E5BDC" size={20} strokeWidth={2.5} />
                    </View>
                    <Text style={styles.advantageTitle}>Jonli xarita kuzatuv</Text>
                    <Text style={styles.advantageDesc}>Yukingiz qayerda ketayotganini xaritada real vaqtda jonli ko'ring.</Text>
                  </View>

                  {/* Card 4: Agreed Prices */}
                  <View style={styles.advantageCard}>
                    <View style={styles.cardLeftAccentBar} />
                    <View style={styles.advantageIconBox}>
                      <Percent color="#8E5BDC" size={20} strokeWidth={2.5} />
                    </View>
                    <Text style={styles.advantageTitle}>Hamyonbop kelishuv</Text>
                    <Text style={styles.advantageDesc}>Yuk tashish narxlarini to'g'ridan-to'g'ri haydovchilar bilan kelishing.</Text>
                  </View>
                </View>
              </View>
            )}
            
            {/* Safe visual bottom spacing */}
            <View style={{ height: 100 }} />
          </ScrollView>
        )}

        {/* TAB 2: ORDER / AVAILABLE CARGOES (Role dependent) */}
        {activeTab === 'Order' && !isDriver && (
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
            keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 20}
            style={{ flex: 1, backgroundColor: '#F8F9FC' }}
          >
            <ScrollView 
              ref={orderFormScrollRef}
              scrollEnabled={false}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 16, paddingTop: insets.top + 16, paddingBottom: 100 }}
            >
              {/* Header with Back Button (Top aligned) */}
              <View style={{ marginBottom: 8, alignItems: 'flex-start' }}>
                <TouchableOpacity style={styles.headerBackBtnIconOnly} activeOpacity={0.7} onPress={() => setActiveTab('Home')}>
                  <ArrowLeft color="#8E5BDC" size={24} />
                </TouchableOpacity>
              </View>

              <View style={{ marginBottom: 16 }}>
                <Text style={styles.pageTitle}>Yangi yuk buyurtmasi</Text>
                <Text style={styles.pageSubtitle}>Yuk tafsilotlari va yo'nalishini kiriting</Text>
              </View>

              <View style={styles.formContainer}>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Qayerdan (Shahar, tuman)</Text>
                  <TextInput 
                    style={styles.formInput}
                    placeholder="Masalan: Toshkent shahar"
                    placeholderTextColor="#C7C7CC"
                    value={fromCity}
                    onChangeText={setFromCity}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Qayerga (Shahar, tuman)</Text>
                  <TextInput 
                    style={styles.formInput}
                    placeholder="Masalan: Samarqand shahar"
                    placeholderTextColor="#C7C7CC"
                    value={toCity}
                    onChangeText={setToCity}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Yuk turi (Nima yuklanadi?)</Text>
                  <TextInput 
                    style={styles.formInput}
                    placeholder="Masalan: Uy jihozlari, Mevalar va h.k."
                    placeholderTextColor="#C7C7CC"
                    value={cargoType}
                    onChangeText={setCargoType}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Yuk og'irligi / hajmi</Text>
                  <TextInput 
                    style={styles.formInput}
                    placeholder="Masalan: 2 tonna / 10 m³"
                    placeholderTextColor="#C7C7CC"
                    value={cargoWeight}
                    onChangeText={setCargoWeight}
                    onFocus={() => orderFormScrollRef.current?.scrollTo({ y: 150, animated: true })}
                    onBlur={() => orderFormScrollRef.current?.scrollTo({ y: 0, animated: true })}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Taklif qilinayotgan narx (UZS)</Text>
                  <TextInput 
                    style={styles.formInput}
                    placeholder="Masalan: 1 200 000"
                    placeholderTextColor="#C7C7CC"
                    value={proposedPrice}
                    onChangeText={(text) => setProposedPrice(formatPriceInput(text))}
                    keyboardType="numeric"
                    onFocus={() => orderFormScrollRef.current?.scrollTo({ y: 220, animated: true })}
                    onBlur={() => orderFormScrollRef.current?.scrollTo({ y: 0, animated: true })}
                  />
                </View>

                <TouchableOpacity style={styles.iosPremiumSubmitBtn} onPress={handleCreateOrder} activeOpacity={0.8}>
                  <LinearGradient 
                    colors={['#8E5BDC', '#5856D6']} 
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={{ borderRadius: 16, position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} 
                  />
                  <PlusCircle color="#FFFFFF" size={22} style={{ marginRight: 8 }} />
                  <Text style={styles.iosPremiumSubmitText}>Yuk buyurtmasini yaratish</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        )}

        {activeTab === 'Cargoes' && isDriver && (
          <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
            <Text style={styles.pageTitle}>Faol yuklar tasmasi</Text>
            <Text style={styles.pageSubtitle}>O'zingizga mos yukni tanlab, qabul qiling</Text>

            {cargoes.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Package color="#C7C7CC" size={70} strokeWidth={1} />
                <Text style={styles.emptyTitle}>Hozircha bo'sh yuklar yo'q</Text>
                <Text style={styles.emptySubtitle}>Yangi yuk e'lon qilinishini kuting.</Text>
              </View>
            ) : (
              cargoes.map((cargo) => (
                <View key={cargo.id} style={styles.cargoCard}>
                  <View style={styles.cargoHeader}>
                    <View style={styles.cargoIconBox}>
                      <Text style={{ fontSize: 24 }}>{cargo.icon}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cargoType}>{cargo.type}</Text>
                      <Text style={styles.cargoDate}>{cargo.date}</Text>
                    </View>
                    <View style={styles.weightBadge}>
                      <Text style={styles.weightText}>{cargo.weight}</Text>
                    </View>
                  </View>

                  <View style={styles.routeContainer}>
                    <View style={styles.routeDotContainer}>
                      <View style={[styles.routeDot, { backgroundColor: '#8E5BDC' }]} />
                      <View style={styles.routeLine} />
                      <View style={[styles.routeDot, { backgroundColor: '#FF9500' }]} />
                    </View>
                    <View style={styles.routeTextContainer}>
                      <Text style={styles.routeLabel}>Qayerdan: <Text style={styles.routeVal}>{cargo.routeFrom}</Text></Text>
                      <Text style={[styles.routeLabel, { marginTop: 12 }]}>Qayerga: <Text style={styles.routeVal}>{cargo.routeTo}</Text></Text>
                    </View>
                  </View>

                  <View style={styles.cargoFooter}>
                    <View>
                      <Text style={styles.priceLabel}>Taklif narxi:</Text>
                      <Text style={styles.priceValue}>{cargo.price}</Text>
                    </View>
                    <TouchableOpacity 
                      style={styles.acceptBtn} 
                      onPress={() => {
                        setSelectedCargoForOffer(cargo);
                        setIsOfertaChecked(false);
                        setOfertaModalVisible(true);
                      }}
                      activeOpacity={0.8}
                    >
                      <LinearGradient colors={['#32D74B', '#28B446']} style={StyleSheet.absoluteFill} />
                      <Text style={styles.acceptBtnText}>Qabul qilish</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}

            <View style={{ height: 120 }} />
          </ScrollView>
        )}

        {/* TAB 3: ACCEPTED CARGOES (Drivers only) */}
        {activeTab === 'MyCargoes' && isDriver && (
          <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
            <Text style={styles.pageTitle}>Qabul qilingan yuklarim</Text>
            <Text style={styles.pageSubtitle}>Yo'ldagi faol yuklaringizni kuzatib boring</Text>

            {acceptedCargoes.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Navigation color="#C7C7CC" size={70} strokeWidth={1} />
                <Text style={styles.emptyTitle}>Faol safarlar yo'q</Text>
                <Text style={styles.emptySubtitle}>Yuklar tasmasidan yangi yuk qabul qiling.</Text>
              </View>
            ) : (
              acceptedCargoes.map((cargo) => (
                <View key={cargo.id} style={styles.acceptedCard}>
                  <View style={styles.acceptedHeader}>
                    <Text style={styles.acceptedType}>{cargo.type}</Text>
                    <View style={[
                      styles.statusBadge, 
                      { backgroundColor: cargo.status === 'delivered' ? '#E8F5E9' : '#FFF3E0' }
                    ]}>
                      <Text style={[
                        styles.statusBadgeText, 
                        { color: cargo.status === 'delivered' ? '#2E7D32' : '#E65100' }
                      ]}>
                        {cargo.status === 'delivered' ? 'YETKAZILDI' : 'YO\'LDA 🚚'}
                      </Text>
                    </View>
                  </View>
                  
                  <Text style={styles.routeTextLabel}>
                    Yo'nalish: <Text style={{ color: '#1C1C1E', fontWeight: 'bold' }}>{cargo.routeFrom} ➡️ {cargo.routeTo}</Text>
                  </Text>

                  {/* Customer details card block */}
                  <View style={styles.customerBox}>
                    <Text style={styles.customerTitle}>Mijoz ma'lumotlari:</Text>
                    <Text style={styles.customerDetail}>Ism: {cargo.owner}</Text>
                    <Text style={styles.customerDetail}>Tel: {cargo.ownerPhone}</Text>
                  </View>

                  {cargo.status === 'transit' ? (
                    <View style={styles.actionRow}>
                      <TouchableOpacity style={styles.callClientBtn} onPress={() => Alert.alert('Qo\'ng\'iroq', `Mijozga qo'ng'iroq qilinmoqda: ${cargo.ownerPhone}`)}>
                        <Phone color="#8E5BDC" size={18} style={{ marginRight: 6 }} />
                        <Text style={styles.callClientText}>Qo'ng'iroq</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.deliveredBtn} onPress={() => handleDeliverCargo(cargo.id)}>
                        <CheckCircle2 color="#FFFFFF" size={18} style={{ marginRight: 6 }} />
                        <Text style={styles.deliveredText}>Yetkazildi</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View style={styles.completedTransitBadge}>
                      <Text style={styles.completedTransitText}>✓ Safar muvaffaqiyatli yakunlandi</Text>
                    </View>
                  )}
                </View>
              ))
            )}

            <View style={{ height: 120 }} />
          </ScrollView>
        )}

        {/* TAB 3: MY CARGOES (Client view) */}
        {activeTab === 'MyCargoes' && !isDriver && (
          <ScrollView 
            contentContainerStyle={{ paddingTop: 0, paddingBottom: 140 }} 
            showsVerticalScrollIndicator={false}
            stickyHeaderIndices={[0]}
          >
            {/* Sticky Header Page Title Block with Back Button */}
            <View style={[styles.clientStickyHeader, { paddingTop: insets.top + 16, flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
              <TouchableOpacity style={styles.headerBackBtnIconOnly} activeOpacity={0.7} onPress={() => setActiveTab('Home')}>
                <ArrowLeft color="#8E5BDC" size={22} />
              </TouchableOpacity>
              <View style={{ flex: 1 }}>
                <Text style={styles.pageTitle}>Mening yuklarim</Text>
                <Text style={styles.pageSubtitle}>E'lon qilingan va yetkazilgan yuklaringiz</Text>
              </View>
            </View>

            {/* Filter Selector Row */}
            <View style={{ paddingHorizontal: 12, paddingTop: 12, zIndex: 1000, elevation: 1000 }}>
              <View style={styles.filterSectionRow}>
                <Text style={styles.filterSectionLabel}>Saralash:</Text>
                <View style={styles.dropdownWrapper}>
                  <TouchableOpacity 
                    style={styles.dropdownButton}
                    activeOpacity={0.8}
                    onPress={() => setIsFilterDropdownOpen(!isFilterDropdownOpen)}
                  >
                    <Text style={styles.dropdownButtonText}>
                      {myCargoesFilter === 'all' && 'Hamma yuklar'}
                      {myCargoesFilter === 'accepted' && 'Qabul qilinganlar'}
                      {myCargoesFilter === 'pending' && 'Rad etilganlar'}
                    </Text>
                    <ChevronDown color="#8E5BDC" size={16} />
                  </TouchableOpacity>

                  {isFilterDropdownOpen && (
                    <View style={styles.dropdownMenu}>
                      <TouchableOpacity 
                        style={[styles.dropdownMenuItem, myCargoesFilter === 'all' && styles.dropdownMenuItemActive]}
                        onPress={() => {
                          setMyCargoesFilter('all');
                          setIsFilterDropdownOpen(false);
                        }}
                      >
                        <Text style={[styles.dropdownMenuItemText, myCargoesFilter === 'all' && styles.dropdownMenuItemTextActive]}>Hamma yuklar</Text>
                      </TouchableOpacity>

                      <TouchableOpacity 
                        style={[styles.dropdownMenuItem, myCargoesFilter === 'accepted' && styles.dropdownMenuItemActive]}
                        onPress={() => {
                          setMyCargoesFilter('accepted');
                          setIsFilterDropdownOpen(false);
                        }}
                      >
                        <Text style={[styles.dropdownMenuItemText, myCargoesFilter === 'accepted' && styles.dropdownMenuItemTextActive]}>Qabul qilinganlar</Text>
                      </TouchableOpacity>

                      <TouchableOpacity 
                        style={[styles.dropdownMenuItem, myCargoesFilter === 'pending' && styles.dropdownMenuItemActive]}
                        onPress={() => {
                          setMyCargoesFilter('pending');
                          setIsFilterDropdownOpen(false);
                        }}
                      >
                        <Text style={[styles.dropdownMenuItemText, myCargoesFilter === 'pending' && styles.dropdownMenuItemTextActive]}>Rad etilganlar</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              </View>
            </View>

            <View style={{ flex: 1, paddingHorizontal: 12, paddingTop: 12 }}>
              {myCreatedCargoes.length === 0 ? (
                <View style={styles.emptyContainer}>
                  {/* Layered iOS-style Package Illustration */}
                  <View style={styles.iosPackageIllustrationContainer}>
                    <View style={styles.iosPackageOuterRing}>
                      <View style={styles.iosPackageMiddleRing}>
                        <LinearGradient 
                          colors={['#8E5BDC', '#5856D6']} 
                          style={styles.iosPackageCentralPlate}
                        >
                          <Package color="#FFFFFF" size={28} strokeWidth={2.0} />
                        </LinearGradient>
                      </View>
                    </View>
                  </View>
                  <Text style={styles.emptyTitle}>Yuklar mavjud emas</Text>
                  <Text style={styles.emptySubtitle}>Siz tomoningizdan hali birorta ham yuk buyurtma berilmagan.</Text>
                </View>
              ) : (
                <View style={{ gap: 12 }}>
                  {myCreatedCargoes
                    .filter(c => {
                      if (myCargoesFilter === 'accepted') return c.status === 'accepted';
                      if (myCargoesFilter === 'pending') return c.status === 'pending';
                      return true;
                    })
                    .map((cargo) => (
                      <View key={cargo.id} style={styles.clientLiveCargoCard}>
                        {/* Corner Status Tag */}
                        <View style={[
                          styles.cargoCornerTag,
                          { backgroundColor: cargo.status === 'accepted' ? '#E8F5E9' : '#FFF3E0' }
                        ]}>
                          <Text style={[
                            styles.cargoCornerTagText,
                            { color: cargo.status === 'accepted' ? '#2E7D32' : '#E65100' }
                          ]}>
                            {cargo.status === 'accepted' ? 'Tayyor' : 'Kutilmoqda'}
                          </Text>
                        </View>

                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                          <View style={styles.liveCargoIconBox}>
                            <Text style={{ fontSize: 22 }}>📦</Text>
                          </View>
                          <View style={{ flex: 1, paddingRight: 80 }}>
                            <Text style={styles.liveCargoType} numberOfLines={1}>{cargo.type}</Text>
                            <Text style={styles.liveCargoRoute} numberOfLines={1}>{cargo.routeFrom} ➔ {cargo.routeTo}</Text>
                            <Text style={styles.liveCargoDetail}>{cargo.weight} • Taklif: <Text style={{ color: '#8E5BDC', fontWeight: 'bold' }}>{cargo.price}</Text></Text>
                          </View>
                        </View>
                      </View>
                    ))}
                  
                  {myCreatedCargoes.filter(c => {
                    if (myCargoesFilter === 'accepted') return c.status === 'accepted';
                    if (myCargoesFilter === 'pending') return c.status === 'pending';
                    return true;
                  }).length === 0 && (
                    <View style={[styles.emptyContainer, { paddingTop: 40 }]}>
                      <Text style={styles.emptyTitle}>Yuk topilmadi</Text>
                      <Text style={styles.emptySubtitle}>Ushbu turkumda hech qanday yuk mavjud emas.</Text>
                    </View>
                  )}
                </View>
              )}
            </View>

            <View style={{ height: 120 }} />
          </ScrollView>
        )}

        {/* TAB 4 / 3: MESSAGES (Both roles) */}
        {activeTab === 'Chat' && (
          <View style={styles.chatContainer}>
            {!activeChatId ? (
              // Conversations list view
              <ScrollView contentContainerStyle={[styles.scrollContainer, { paddingTop: insets.top + 10 }]} showsVerticalScrollIndicator={false}>
                {/* Header with Back Button */}
                <View style={styles.pageHeaderWithBack}>
                  <TouchableOpacity style={styles.headerBackBtn} activeOpacity={0.8} onPress={() => setActiveTab('Home')}>
                    <ArrowLeft color="#8E5BDC" size={18} />
                    <Text style={styles.headerBackText}>Orqaga</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.pageTitle}>Xabarlar</Text>
                <Text style={styles.pageSubtitle}>Yuk e'lonlari bo'yicha suhbatlar ro'yxati</Text>

                <View style={styles.chatsList}>
                  {chats.map((chat) => (
                    <TouchableOpacity 
                      key={chat.id} 
                      style={styles.chatRow}
                      onPress={() => setActiveChatId(chat.id)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.chatAvatar}>
                        <Text style={{ fontSize: 22 }}>{chat.avatar}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                          <Text style={styles.chatName}>{chat.name}</Text>
                          <Text style={styles.chatTime}>{chat.time}</Text>
                        </View>
                        <Text style={styles.chatLastMsg} numberOfLines={1}>{chat.lastMessage}</Text>
                      </View>
                      {chat.unread > 0 && (
                        <View style={styles.unreadBadge}>
                          <Text style={styles.unreadText}>{chat.unread}</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            ) : (
              // Active chat message thread view (Direct messaging overlay)
              <KeyboardAvoidingView 
                style={styles.flex1} 
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 44 : 0}
              >
                <View style={[styles.threadHeader, { paddingTop: insets.top + 10 }]}>
                  <TouchableOpacity style={styles.threadBackBtn} onPress={() => setActiveChatId(null)}>
                    <ArrowLeft color="#8E5BDC" size={24} />
                  </TouchableOpacity>
                  <Text style={styles.threadName}>{chats.find(c => c.id === activeChatId)?.name}</Text>
                  <View style={{ width: 40 }} />
                </View>

                <ScrollView 
                  style={styles.threadScroll}
                  contentContainerStyle={styles.threadScrollContent}
                  showsVerticalScrollIndicator={false}
                  ref={(ref) => setTimeout(() => ref?.scrollToEnd({ animated: true }), 100)}
                >
                  {chats.find(c => c.id === activeChatId)?.messages.map((msg) => (
                    <View 
                      key={msg.id} 
                      style={[
                        styles.msgBubble, 
                        msg.isSender ? styles.msgBubbleSender : styles.msgBubbleReceiver
                      ]}
                    >
                      <Text style={[styles.msgText, msg.isSender ? styles.msgTextSender : styles.msgTextReceiver]}>
                        {msg.text}
                      </Text>
                      <Text style={[styles.msgTime, msg.isSender ? styles.msgTimeSender : styles.msgTimeReceiver]}>
                        {msg.time}
                      </Text>
                    </View>
                  ))}
                </ScrollView>

                <View style={[styles.threadInputRow, { paddingBottom: insets.bottom + 10 }]}>
                  <TextInput 
                    style={styles.threadInput}
                    placeholder="Xabar yozing..."
                    placeholderTextColor="#8E8E93"
                    value={chatMessageText}
                    onChangeText={setChatMessageText}
                    multiline={true}
                  />
                  <TouchableOpacity style={styles.threadSendBtn} onPress={handleSendMessage}>
                    <Send color="#FFFFFF" size={20} />
                  </TouchableOpacity>
                </View>
              </KeyboardAvoidingView>
            )}
          </View>
        )}
      </View>

      {/* ==================== FLOATING NAVIGATION MENU BAR ==================== */}
      {(!activeChatId || activeTab !== 'Chat') && (
        <View style={[styles.menuBarContainer, { bottom: insets.bottom + 15 }]}>
          <View style={styles.menuBar}>
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.name;

              return (
                <TouchableOpacity 
                  key={tab.name} 
                  style={styles.tabItem}
                  onPress={() => handleTabPress(tab.name)}
                  activeOpacity={0.7}
                >
                  <Animated.View style={[styles.iconWrapper, isActive && { transform: [{ scale: tabScale }] }]}>
                    <Icon color={isActive ? "#8E5BDC" : "#8E8E93"} size={22} strokeWidth={isActive ? 2.5 : 2} />
                  </Animated.View>
                  <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]} numberOfLines={1}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {/* ==================== SHARED PROFILE SETTINGS DRAWER ==================== */}
      <Modal
        visible={showSettings}
        transparent={true}
        animationType="none"
        statusBarTranslucent={true}
        onRequestClose={() => toggleSettings(false)}
      >
        <Animated.View 
          style={[
            styles.fullScreenSettings, 
            { transform: [{ translateY: slideAnim }] }
          ]}
        >
          <ScrollView 
            contentContainerStyle={[styles.settingsContent, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 40 }]} 
            showsVerticalScrollIndicator={false}
          >
            {/* Back Button and Profile Section Together */}
            <View style={styles.topSection}>
              <View style={styles.headerAction}>
                <TouchableOpacity 
                  style={styles.standardBackButton} 
                  onPress={() => toggleSettings(false)}
                  activeOpacity={0.7}
                >
                  <ArrowLeft color="#8E5BDC" size={26} strokeWidth={2.5} />
                </TouchableOpacity>
              </View>

              <View style={styles.profileSection}>
                <View style={styles.avatarWrapper}>
                  <View style={[styles.avatar, styles.avatarPlaceholder]}>
                    <LinearGradient
                      colors={['#8E5BDC', '#5856D6']}
                      style={StyleSheet.absoluteFill}
                    />
                    <User color="#FFFFFF" size={52} strokeWidth={2.0} />
                  </View>
                  <LinearGradient
                    colors={['#32D74B', '#28B446']}
                    style={styles.onlineBadge}
                  />
                </View>
                <Text style={styles.profileName}>
                  {userData?.firstName || 'Mehmon'} {userData?.lastName || ''}
                </Text>
                <Text style={styles.profileRole}>
                  {isDriver ? `Haydovchi (${userData?.carNumber || 'Faol'})` : 'Tezkor Yukchi foydalanuvchisi'}
                </Text>
              </View>
              
              <TouchableOpacity 
                style={styles.switchRoleBtn}
                activeOpacity={0.8}
                onPress={() => {
                  toggleSettings(false);
                  if (onSwitchRole) {
                    onSwitchRole(isDriver ? 'user' : 'driver');
                  }
                }}
              >
                <LinearGradient
                  colors={isDriver ? ['#FF9500', '#FF5E00'] : ['#8E5BDC', '#5856D6']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.switchRoleGradient}
                />
                <ShieldCheck color="#FFFFFF" size={20} strokeWidth={2.5} />
                <Text style={styles.switchRoleText}>
                  {isDriver ? "Mijoz rejimiga o'tish" : "Haydovchi rejimiga o'tish"}
                </Text>
                <ChevronRight color="#FFFFFF" size={18} />
              </TouchableOpacity>
            </View>

            <View style={styles.settingsGroup}>
              {settingsItems.map((item, index) => (
                <View key={index}>
                  <TouchableOpacity 
                    style={styles.settingsItem} 
                    activeOpacity={0.7}
                    onPress={() => {
                      if (item.label === 'Profil') {
                        setShowProfileDetails(true);
                      } else if (item.label === 'PIN-kodni almashtirish') {
                        setShowPinChange(true);
                      } else if (item.label === 'Ma\'lumotlar Bazasi (Real-time DB)') {
                        setShowDbExplorer(true);
                      } else {
                        Alert.alert(item.label, `${item.label} bo'limi hozircha tayyorlanmoqda...`);
                      }
                    }}
                  >
                    <View style={[styles.itemIconContainer, { backgroundColor: item.color + '15' }]}>
                      <item.icon color={item.color} size={20} strokeWidth={2} />
                    </View>
                    <Text style={styles.itemLabel}>{item.label}</Text>
                    <ChevronRight color="#C7C7CC" size={18} />
                  </TouchableOpacity>
                  {index < settingsItems.length - 1 && <View style={styles.itemSeparator} />}
                </View>
              ))}
            </View>

            <View style={styles.dangerZone}>
              <TouchableOpacity 
                style={styles.dangerItem} 
                activeOpacity={0.7}
                onPress={() => {
                  toggleSettings(false);
                  if (onLogout) onLogout();
                }}
              >
                <View style={[styles.itemIconContainer, { backgroundColor: '#FFF0F0' }]}>
                  <LogOut color="#FF3B30" size={20} strokeWidth={2} />
                </View>
                <Text style={styles.dangerLabel}>Hisobdan chiqish</Text>
              </TouchableOpacity>
              
              <View style={styles.dangerSeparator} />

              <TouchableOpacity 
                style={styles.dangerItem} 
                activeOpacity={0.7}
                onPress={() => setShowDeleteAlert(true)}
              >
                <View style={[styles.itemIconContainer, { backgroundColor: '#F2F2F7' }]}>
                  <UserX color="#1A1A1A" size={20} strokeWidth={2} />
                </View>
                <Text style={[styles.dangerLabel, { color: '#1A1A1A' }]}>Hisobni o'chirish</Text>
              </TouchableOpacity>
            </View>
            
            <View style={styles.footerInfo}>
              <Text style={styles.versionText}>Tezkor Yukchi v1.0.0</Text>
            </View>
          </ScrollView>
        </Animated.View>
      </Modal>

      {/* PIN Change Modal */}
      <Modal
        visible={showPinChange}
        animationType="slide"
        statusBarTranslucent={true}
      >
        <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
          <View style={{ paddingTop: insets.top + 20, paddingHorizontal: 20 }}>
            <TouchableOpacity onPress={() => setShowPinChange(false)} style={{ padding: 8, marginLeft: -8 }}>
              <ArrowLeft color="#8E5BDC" size={28} />
            </TouchableOpacity>
          </View>
          <PinCodeScreen 
            mode="change"
            onSuccess={async (newPin) => {
              if (onUpdateUserData) {
                onUpdateUserData({ pinCode: newPin });
              } else {
                await AsyncStorage.setItem('user_pin', newPin);
              }
              setShowPinChange(false);
              setSuccessMessage('PIN-kod muvaffaqiyatli almashtirildi!');
              setTimeout(() => setShowSuccessAlert(true), 500);
            }}
          />
        </View>
      </Modal>



      {/* Profile Details Modal */}
      <Modal
        visible={showProfileDetails}
        animationType="slide"
        statusBarTranslucent={true}
        onRequestClose={() => setShowProfileDetails(false)}
      >
        <View style={{ flex: 1, backgroundColor: '#F8F9FC' }}>
          {/* Header */}
          <View style={[styles.profileHeaderCustom, { paddingTop: insets.top + 10 }]}>
            <TouchableOpacity 
              style={styles.backBtnCustom} 
              onPress={() => setShowProfileDetails(false)}
              activeOpacity={0.7}
            >
              <ArrowLeft color="#8E5BDC" size={26} strokeWidth={2.5} />
            </TouchableOpacity>
            <Text style={styles.profileHeaderTitleCustom}>Profil ma'lumotlari</Text>
            <View style={{ width: 44 }} />
          </View>

          <ScrollView 
            contentContainerStyle={[styles.profileScrollContentCustom, { paddingBottom: insets.bottom + 40 }]}
            showsVerticalScrollIndicator={false}
          >
            {/* User Info Header Badge */}
            <View style={styles.profileHeaderBadgeCard}>
              <View style={styles.profileModalAvatar}>
                <LinearGradient
                  colors={['#8E5BDC', '#5856D6']}
                  style={StyleSheet.absoluteFill}
                />
                <User color="#FFFFFF" size={44} />
              </View>
              <Text style={styles.profileModalName}>{userData?.firstName} {userData?.lastName}</Text>
              <Text style={styles.profileModalRole}>
                {isDriver ? "Haydovchi" : "Mijoz (Foydalanuvchi)"}
              </Text>
            </View>

            {/* Profile Fields Group */}
            <View style={styles.detailsGroupCustom}>
              {/* Field 1: Ism familiya */}
              <View style={styles.detailItemCustom}>
                <View style={[styles.detailIconBox, { backgroundColor: '#8E5BDC1A' }]}>
                  <User color="#8E5BDC" size={22} strokeWidth={2} />
                </View>
                <View style={styles.detailTextBox}>
                  <Text style={styles.detailLabelCustom}>Ism va Familiya</Text>
                  <Text style={styles.detailValueCustom}>{userData?.firstName} {userData?.lastName}</Text>
                </View>
              </View>
              <View style={styles.detailItemSeparatorCustom} />

              {/* Field 2: Pasport ma'lumotlari */}
              <View style={styles.detailItemCustom}>
                <View style={[styles.detailIconBox, { backgroundColor: '#FF95001A' }]}>
                  <FileText color="#FF9500" size={22} strokeWidth={2} />
                </View>
                <View style={styles.detailTextBox}>
                  <Text style={styles.detailLabelCustom}>Pasport seriyasi va raqami</Text>
                  <Text style={styles.detailValueCustom}>{userData?.passportNumber || 'Kiritilmagan'}</Text>
                </View>
              </View>
              <View style={styles.detailItemSeparatorCustom} />

              {/* Field 3: Tug'ilgan sana */}
              <View style={styles.detailItemCustom}>
                <View style={[styles.detailIconBox, { backgroundColor: '#34C7591A' }]}>
                  <Calendar color="#34C759" size={22} strokeWidth={2} />
                </View>
                <View style={styles.detailTextBox}>
                  <Text style={styles.detailLabelCustom}>Tug'ilgan sana</Text>
                  <Text style={styles.detailValueCustom}>{userData?.birthDate || 'Kiritilmagan'}</Text>
                </View>
              </View>
              <View style={styles.detailItemSeparatorCustom} />

              {/* Field 4: Ro'yxatdan o'tgan telefon raqami (SMS) */}
              <View style={styles.detailItemCustom}>
                <View style={[styles.detailIconBox, { backgroundColor: '#5856D61A' }]}>
                  <Phone color="#5856D6" size={22} strokeWidth={2} />
                </View>
                <View style={styles.detailTextBox}>
                  <Text style={styles.detailLabelCustom}>Ro'yxatdan o'tgan telefon raqami (SMS)</Text>
                  <Text style={styles.detailValueCustom}>{userData?.phoneNumber || 'Kiritilmagan'}</Text>
                </View>
              </View>

              {/* Driver-only details section */}
              {isDriver && (
                <View>
                  <View style={styles.detailItemSeparatorCustom} />
                  
                  {/* Field 5: Mashina raqami */}
                  <View style={styles.detailItemCustom}>
                    <View style={[styles.detailIconBox, { backgroundColor: '#AF52DE1A' }]}>
                      <Car color="#AF52DE" size={22} strokeWidth={2} />
                    </View>
                    <View style={styles.detailTextBox}>
                      <Text style={styles.detailLabelCustom}>Mashina davlat raqami</Text>
                      <Text style={styles.detailValueCustom}>{userData?.carNumber || '10 | A201AE'}</Text>
                    </View>
                  </View>
                  <View style={styles.detailItemSeparatorCustom} />

                  {/* Field 6: Mashina egasi */}
                  <View style={styles.detailItemCustom}>
                    <View style={[styles.detailIconBox, { backgroundColor: '#FF2D551A' }]}>
                      <User color="#FF2D55" size={22} strokeWidth={2} />
                    </View>
                    <View style={styles.detailTextBox}>
                      <Text style={styles.detailLabelCustom}>Mashina egasining ismi familiyasi</Text>
                      <Text style={styles.detailValueCustom}>{userData?.carOwnerName || 'Kiritilmagan'}</Text>
                    </View>
                  </View>
                  <View style={styles.detailItemSeparatorCustom} />

                  {/* Field 7: Mashina egasi telefoni */}
                  <View style={styles.detailItemCustom}>
                    <View style={[styles.detailIconBox, { backgroundColor: '#5AC8FA1A' }]}>
                      <Phone color="#5AC8FA" size={22} strokeWidth={2} />
                    </View>
                    <View style={styles.detailTextBox}>
                      <Text style={styles.detailLabelCustom}>Mashina egasining telefon raqami</Text>
                      <Text style={styles.detailValueCustom}>{userData?.carOwnerPhone || 'Kiritilmagan'}</Text>
                    </View>
                  </View>
                </View>
              )}
            </View>

            {/* Safe zone verification card */}
            <View style={styles.verificationBadgeCard}>
              <ShieldCheck color="#34C759" size={28} strokeWidth={2.5} />
              <View style={{ flex: 1 }}>
                <Text style={styles.verificationBadgeTitle}>Shaxs tasdiqlangan</Text>
                <Text style={styles.verificationBadgeDesc}>Ushbu profil foydalanuvchisi biometric yuz skanerlash tekshiruvidan muvaffaqiyatli o'tgan.</Text>
              </View>
            </View>

          </ScrollView>
        </View>
      </Modal>

      {/* Oferta Shartnomasi Modal */}
      <Modal
        visible={ofertaModalVisible}
        animationType="slide"
        statusBarTranslucent={true}
        transparent={true}
        onRequestClose={() => setOfertaModalVisible(false)}
      >
        <View style={styles.ofertaModalOverlay}>
          <View style={[styles.ofertaModalContent, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.ofertaHeader}>
              <Text style={styles.ofertaTitle}>Oferta shartnomasi</Text>
              <Text style={styles.ofertaSubtitle}>Yukni qabul qilishdan oldin quyidagi oferta shartlari bilan to'liq tanishib chiqing.</Text>
            </View>

            <ScrollView 
              style={styles.ofertaScrollView} 
              contentContainerStyle={styles.ofertaScrollContent}
              showsVerticalScrollIndicator={true}
            >
              <Text style={styles.ofertaTextSectionTitle}>1. UMUMIY QOIDALAR</Text>
              <Text style={styles.ofertaText}>
                1.1. Ushbu shartnoma yuk tashish xizmatlarini amalga oshiruvchi haydovchi (keyingi o'rinlarda "Tashuvchi") va yuk egasi (keyingi o'rinlarda "Buyurtmachi") o'rtasidagi munosabatlarni tartibga soladi.
              </Text>
              <Text style={styles.ofertaText}>
                1.2. Tashuvchi yukni qabul qilib olgan vaqtdan boshlab uning saqlanishi va xavfsiz yetkazilishi uchun to'liq moddiy javobgarlikni o'z zimmasiga oladi.
              </Text>

              <Text style={styles.ofertaTextSectionTitle}>2. YUK ETKAZIB BERISH SHARTLARI</Text>
              <Text style={styles.ofertaText}>
                2.1. Tashuvchi yukni belgilangan manzilga kechiktirmasdan, buyurtmada ko'rsatilgan muddatda yetkazib berish majburiyatini oladi.
              </Text>
              <Text style={styles.ofertaText}>
                2.2. Favqulodda vaziyatlar yuzaga kelganda (texnik nosozlik, ob-havo sharoiti) Tashuvchi darhol ilova orqali yoki telefon orqali Buyurtmachini xabardor qilishi shart.
              </Text>

              <Text style={styles.ofertaTextSectionTitle}>3. JAVOBGARLIK VA SANKSIYALAR</Text>
              <Text style={styles.ofertaText}>
                3.1. Yukka yetkazilgan har qanday zarar yoki yo'qotish Tashuvchi tomonidan to'liq qoplanadi.
              </Text>
              <Text style={styles.ofertaText}>
                3.2. Agar Tashuvchi asossiz ravishda yukni yetkazishdan bosh tortsa, uning hisobi vaqtincha bloklanishi yoki jarimaga tortilishi mumkin.
              </Text>
            </ScrollView>

            <View style={styles.ofertaCheckboxRow}>
              <TouchableOpacity 
                style={[styles.checkboxContainer, isOfertaChecked && styles.checkboxActive]}
                onPress={() => setIsOfertaChecked(!isOfertaChecked)}
                activeOpacity={0.7}
              >
                {isOfertaChecked && <View style={styles.checkboxInner} />}
              </TouchableOpacity>
              <TouchableOpacity 
                activeOpacity={0.9} 
                onPress={() => setIsOfertaChecked(!isOfertaChecked)}
              >
                <Text style={styles.ofertaCheckboxLabel}>Men barcha oferta shartlarini qabul qilaman</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.ofertaActionsRow}>
              <TouchableOpacity 
                style={styles.ofertaCancelBtn} 
                onPress={() => setOfertaModalVisible(false)}
              >
                <Text style={styles.ofertaCancelBtnText}>Rad etish</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.ofertaConfirmBtn, !isOfertaChecked && styles.ofertaConfirmBtnDisabled]} 
                disabled={!isOfertaChecked}
                onPress={() => {
                  setOfertaModalVisible(false);
                  if (selectedCargoForOffer) {
                    handleAcceptCargo(selectedCargoForOffer);
                  }
                }}
              >
                <Text style={[styles.ofertaConfirmBtnText, !isOfertaChecked && styles.ofertaConfirmBtnTextDisabled]}>
                  Tasdiqlash
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Earnings (Daromadlar) Modal */}
      <Modal
        visible={showEarningsModal}
        animationType="slide"
        statusBarTranslucent={true}
        onRequestClose={() => setShowEarningsModal(false)}
      >
        <View style={{ flex: 1, backgroundColor: '#F8F9FC' }}>
          <View style={[styles.profileHeaderCustom, { paddingTop: insets.top + 10 }]}>
            <TouchableOpacity 
              style={styles.backBtnCustom} 
              onPress={() => setShowEarningsModal(false)}
              activeOpacity={0.7}
            >
              <ArrowLeft color="#8E5BDC" size={26} strokeWidth={2.5} />
            </TouchableOpacity>
            <Text style={styles.profileHeaderTitleCustom}>Daromadlar bo'limi</Text>
            <View style={{ width: 44 }} />
          </View>

          <ScrollView 
            contentContainerStyle={[styles.profileScrollContentCustom, { paddingBottom: insets.bottom + 40 }]}
            showsVerticalScrollIndicator={false}
          >
            {/* Total balance display */}
            <View style={styles.profileHeaderBadgeCard}>
              <Text style={{ fontSize: 14, color: '#8E8E93', fontWeight: '600', marginBottom: 4 }}>
                Joriy hafta balansi
              </Text>
              <Text style={{ fontSize: 28, fontWeight: '900', color: '#1A1A1A' }}>0 UZS</Text>
            </View>

            {/* Simulated 7-day Bar Chart */}
            <View style={styles.detailsGroupCustom}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: '#1C1C1E', marginBottom: 16 }}>
                Oxirgi 7 kunlik statistika
              </Text>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', height: 120, alignItems: 'flex-end', paddingTop: 10 }}>
                {['Dush', 'Sesh', 'Chor', 'Pay', 'Jum', 'Shan', 'Yak'].map((day) => (
                  <View key={day} style={{ alignItems: 'center', width: '12%' }}>
                    {/* Simulated zero bar */}
                    <View style={{ width: 8, height: 4, borderRadius: 4, backgroundColor: '#E5E5EA', marginBottom: 8 }} />
                    <Text style={{ fontSize: 10, color: '#8E8E93', fontWeight: '700' }}>{day}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Empty state list of transactions */}
            <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 40 }}>
              <TrendingUp color="#C7C7CC" size={54} strokeWidth={1.5} />
              <Text style={{ fontSize: 16, fontWeight: '800', color: '#1C1C1E', marginTop: 16, marginBottom: 6 }}>
                Hozircha daromadlar mavjud emas
              </Text>
              <Text style={{ fontSize: 13, color: '#8E8E93', textAlign: 'center', paddingHorizontal: 24, lineHeight: 18, fontWeight: '500' }}>
                Buyurtmalarni muvaffaqiyatli qabul qiling va yakunlab daromad olishni boshlang!
              </Text>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* Trips History (Safarlar) Modal */}
      <Modal
        visible={showTripsModal}
        animationType="slide"
        statusBarTranslucent={true}
        onRequestClose={() => setShowTripsModal(false)}
      >
        <View style={{ flex: 1, backgroundColor: '#F8F9FC' }}>
          <View style={[styles.profileHeaderCustom, { paddingTop: insets.top + 10 }]}>
            <TouchableOpacity 
              style={styles.backBtnCustom} 
              onPress={() => setShowTripsModal(false)}
              activeOpacity={0.7}
            >
              <ArrowLeft color="#8E5BDC" size={26} strokeWidth={2.5} />
            </TouchableOpacity>
            <Text style={styles.profileHeaderTitleCustom}>Safarlar tarixi</Text>
            <View style={{ width: 44 }} />
          </View>

          <ScrollView 
            contentContainerStyle={[styles.profileScrollContentCustom, { paddingBottom: insets.bottom + 40 }]}
            showsVerticalScrollIndicator={false}
          >
            {/* Quick summary cards */}
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 24 }}>
              <View style={[styles.profileHeaderBadgeCard, { flex: 1, marginBottom: 0 }]}>
                <Text style={{ fontSize: 12, color: '#8E8E93', fontWeight: '700', marginBottom: 4 }}>JAMI SAFARLAR</Text>
                <Text style={{ fontSize: 20, fontWeight: '900', color: '#1A1A1A' }}>0 ta</Text>
              </View>
              <View style={[styles.profileHeaderBadgeCard, { flex: 1, marginBottom: 0 }]}>
                <Text style={{ fontSize: 12, color: '#8E8E93', fontWeight: '700', marginBottom: 4 }}>JAMI MASOFA</Text>
                <Text style={{ fontSize: 20, fontWeight: '900', color: '#1A1A1A' }}>0 km</Text>
              </View>
            </View>

            {/* Empty state list of trips */}
            <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 60 }}>
              <Package color="#C7C7CC" size={54} strokeWidth={1.5} />
              <Text style={{ fontSize: 16, fontWeight: '800', color: '#1C1C1E', marginTop: 16, marginBottom: 6 }}>
                Hozircha safarlar mavjud emas
              </Text>
              <Text style={{ fontSize: 13, color: '#8E8E93', textAlign: 'center', paddingHorizontal: 24, lineHeight: 18, fontWeight: '500' }}>
                Mavjud bo'limlardan foydali yuk takliflarini toping va birinchi safaringizni boshlang!
              </Text>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* Driver Rating & Reviews (Reyting) Modal */}
      <Modal
        visible={showRatingModal}
        animationType="slide"
        statusBarTranslucent={true}
        onRequestClose={() => setShowRatingModal(false)}
      >
        <View style={{ flex: 1, backgroundColor: '#F8F9FC' }}>
          <View style={[styles.profileHeaderCustom, { paddingTop: insets.top + 10 }]}>
            <TouchableOpacity 
              style={styles.backBtnCustom} 
              onPress={() => setShowRatingModal(false)}
              activeOpacity={0.7}
            >
              <ArrowLeft color="#8E5BDC" size={26} strokeWidth={2.5} />
            </TouchableOpacity>
            <Text style={styles.profileHeaderTitleCustom}>Reyting va Sharhlar</Text>
            <View style={{ width: 44 }} />
          </View>

          <ScrollView 
            contentContainerStyle={[styles.profileScrollContentCustom, { paddingBottom: insets.bottom + 40 }]}
            showsVerticalScrollIndicator={false}
          >
            {/* Giant Rating Badge */}
            <View style={styles.profileHeaderBadgeCard}>
              <Text style={{ fontSize: 14, color: '#8E8E93', fontWeight: '600', marginBottom: 6 }}>
                Sizning reytingingiz
              </Text>
              <Text style={{ fontSize: 44, fontWeight: '900', color: '#FFCC00', textShadowColor: 'rgba(0,0,0,0.05)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 4 }}>
                0.0 ⭐
              </Text>
              <Text style={{ fontSize: 13, color: '#8E8E93', fontWeight: '600', marginTop: 6 }}>
                Hali baholar mavjud emas
              </Text>
            </View>

            {/* Empty state list of reviews */}
            <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 40 }}>
              <Star color="#C7C7CC" size={54} strokeWidth={1.5} />
              <Text style={{ fontSize: 16, fontWeight: '800', color: '#1C1C1E', marginTop: 16, marginBottom: 6 }}>
                Hozircha sharhlar mavjud emas
              </Text>
              <Text style={{ fontSize: 13, color: '#8E8E93', textAlign: 'center', paddingHorizontal: 24, lineHeight: 18, fontWeight: '500' }}>
                Mijozlar buyurtma tugagach sizga baholar qo'yishadi va izohlar yozishadi.
              </Text>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  ofertaModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  ofertaModalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  ofertaHeader: {
    marginBottom: 16,
  },
  ofertaTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#000000',
    marginBottom: 6,
  },
  ofertaSubtitle: {
    fontSize: 13,
    color: '#8E8E93',
    lineHeight: 18,
  },
  ofertaScrollView: {
    maxHeight: 220,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 12,
    padding: 12,
    backgroundColor: '#F8F9FC',
    marginBottom: 16,
  },
  ofertaScrollContent: {
    paddingBottom: 12,
  },
  ofertaTextSectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1C1C1E',
    marginTop: 10,
    marginBottom: 4,
  },
  ofertaText: {
    fontSize: 12,
    color: '#3E3E42',
    lineHeight: 18,
    marginBottom: 8,
  },
  ofertaCheckboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  checkboxContainer: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#8E5BDC',
    marginRight: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxActive: {
    backgroundColor: '#8E5BDC',
  },
  checkboxInner: {
    width: 10,
    height: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
  },
  ofertaCheckboxLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1C1C1E',
  },
  ofertaActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  ofertaCancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: '#E5E5EA',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  ofertaCancelBtnText: {
    color: '#8E8E93',
    fontSize: 14,
    fontWeight: '700',
  },
  ofertaConfirmBtn: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#8E5BDC',
    justifyContent: 'center',
    alignItems: 'center',
  },
  ofertaConfirmBtnDisabled: {
    backgroundColor: '#E5E5EA',
  },
  ofertaConfirmBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  ofertaConfirmBtnTextDisabled: {
    color: '#C7C7CC',
  },
  flex1: { flex: 1 },
  container: { flex: 1, backgroundColor: '#F8F9FC' },
  tabContentArea: { flex: 1 },
  scrollContainer: {
    paddingHorizontal: 24,
    paddingTop: 30,
    paddingBottom: 150,
  },
  
  // Header profile welcome block
  welcomeBlock: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 28,
    paddingTop: 10,
  },
  welcomeSubtitle: {
    fontSize: 15,
    color: '#8E8E93',
    fontWeight: '500',
    marginBottom: 4,
  },
  welcomeTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#1C1C1E',
  },
  welcomeBadge: {
    backgroundColor: '#8E5BDC1A',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 11,
    color: '#8E5BDC',
    fontWeight: '800',
    letterSpacing: 0.5,
  },

  // Online Offline Selector (Drivers)
  statusCard: {
    borderRadius: 20,
    padding: 18,
    marginBottom: 24,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  statusCardOnline: {
    backgroundColor: '#E8F5E9',
    borderColor: '#C8E6C9',
  },
  statusCardOffline: {
    backgroundColor: '#FFEBEE',
    borderColor: '#FFCDD2',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 4,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  statusLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1C1C1E',
  },
  statusHelper: {
    fontSize: 12,
    color: '#8E8E93',
    fontWeight: '500',
    marginLeft: 20,
  },

  // Stats summary cards grid
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  statsCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: '#EFEFF4',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  statsIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  statsValue: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1C1C1E',
    marginBottom: 4,
    textAlign: 'center',
  },
  statsLabelMini: {
    fontSize: 11,
    color: '#8E8E93',
    fontWeight: '600',
    textAlign: 'center',
  },

  // Driver Plate view
  premiumCard: {
    borderRadius: 24,
    padding: 24,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 24,
    shadowColor: '#8E5BDC',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 15,
    elevation: 6,
  },
  premiumCardTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 14,
  },
  plateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  plateLabel: {
    color: '#E5E5EA',
    fontSize: 14,
    fontWeight: '500',
  },
  plateBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#1C1C1E',
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  plateValue: {
    color: '#1C1C1E',
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  premiumCardDesc: {
    color: '#E5E5EA',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },

  // Demand hot zones
  sectionHeader: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1C1C1E',
  },
  zoneCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EFEFF4',
  },
  zoneText: {
    fontSize: 14,
    color: '#1C1C1E',
    fontWeight: '600',
    paddingVertical: 6,
  },
  zoneTextHighlight: {
    color: '#8E5BDC',
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: '#F2F2F7',
    marginVertical: 4,
  },

  // User banner
  bannerContainer: {
    borderRadius: 24,
    padding: 24,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 24,
    shadowColor: '#8E5BDC',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 5,
  },
  bannerTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
    marginBottom: 8,
  },
  bannerDesc: {
    color: '#E5E5EA',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 20,
    fontWeight: '500',
  },
  bannerBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    alignSelf: 'flex-start',
  },
  bannerBtnText: {
    color: '#8E5BDC',
    fontWeight: '800',
    fontSize: 14,
  },
  statsRowUser: {
    flexDirection: 'row',
    gap: 12,
  },
  userStatCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#EFEFF4',
    alignItems: 'center',
  },
  userStatNum: {
    fontSize: 20,
    fontWeight: '900',
    color: '#1C1C1E',
    marginBottom: 4,
  },
  userStatLabel: {
    fontSize: 13,
    color: '#8E8E93',
    fontWeight: '500',
  },

  // Order placing form
  pageTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#1C1C1E',
    marginBottom: 4,
  },
  pageSubtitle: {
    fontSize: 15,
    color: '#8E8E93',
    fontWeight: '500',
    marginBottom: 24,
  },
  formContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#EFEFF4',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.02,
    shadowRadius: 8,
    elevation: 2,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#3A3A3C',
    marginBottom: 8,
  },
  formInput: {
    height: 48,
    backgroundColor: '#F2F2F7',
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 15,
    color: '#000000',
  },
  submitOrderBtn: {
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    overflow: 'hidden',
    position: 'relative',
    marginTop: 12,
    shadowColor: '#8E5BDC',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },
  submitOrderText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },

  // Available Cargo feed list
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1C1C1E',
    marginTop: 16,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'center',
  },
  cargoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#EFEFF4',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.02,
    shadowRadius: 8,
    elevation: 2,
  },
  cargoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  cargoIconBox: {
    width: 48,
    height: 48,
    backgroundColor: '#F2F2F7',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cargoType: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1C1C1E',
    marginBottom: 2,
  },
  cargoDate: {
    fontSize: 12,
    color: '#8E8E93',
    fontWeight: '500',
  },
  weightBadge: {
    backgroundColor: '#F2F2F7',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  weightText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1C1C1E',
  },
  routeContainer: {
    flexDirection: 'row',
    backgroundColor: '#F8F9FC',
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  routeDotContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 12,
    marginRight: 12,
  },
  routeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  routeLine: {
    width: 1.5,
    height: 24,
    backgroundColor: '#E5E5EA',
    marginVertical: 4,
  },
  routeTextContainer: {
    flex: 1,
  },
  routeLabel: {
    fontSize: 13,
    color: '#8E8E93',
    fontWeight: '500',
  },
  routeVal: {
    color: '#1C1C1E',
    fontWeight: '800',
  },
  cargoFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderColor: '#F2F2F7',
    paddingTop: 14,
  },
  priceLabel: {
    fontSize: 11,
    color: '#8E8E93',
    fontWeight: '500',
    marginBottom: 2,
  },
  priceValue: {
    fontSize: 17,
    fontWeight: '900',
    color: '#8E5BDC',
  },
  acceptBtn: {
    height: 40,
    paddingHorizontal: 20,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#32D74B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  acceptBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },

  // My Accepted Cargoes Layout
  acceptedCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#EFEFF4',
  },
  acceptedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  acceptedType: {
    fontSize: 17,
    fontWeight: '900',
    color: '#1C1C1E',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  routeTextLabel: {
    fontSize: 14,
    color: '#8E8E93',
    marginBottom: 14,
  },
  customerBox: {
    backgroundColor: '#F8F9FC',
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  customerTitle: {
    fontSize: 12,
    color: '#8E8E93',
    fontWeight: '600',
    marginBottom: 6,
  },
  customerDetail: {
    fontSize: 14,
    color: '#1C1C1E',
    fontWeight: '700',
    lineHeight: 20,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  callClientBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#8E5BDC',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  callClientText: {
    color: '#8E5BDC',
    fontSize: 14,
    fontWeight: '800',
  },
  deliveredBtn: {
    flex: 1,
    height: 44,
    backgroundColor: '#34C759',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  deliveredText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  completedTransitBadge: {
    backgroundColor: '#E8F5E9',
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  completedTransitText: {
    color: '#2E7D32',
    fontWeight: '800',
    fontSize: 13,
  },

  // Real-time Chat styles
  chatContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  chatsList: {
    marginTop: 10,
  },
  chatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 0.5,
    borderColor: '#E5E5EA',
    gap: 12,
  },
  chatAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#F2F2F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1C1C1E',
  },
  chatTime: {
    fontSize: 12,
    color: '#8E8E93',
    fontWeight: '500',
  },
  chatLastMsg: {
    fontSize: 14,
    color: '#8E8E93',
    fontWeight: '500',
  },
  unreadBadge: {
    backgroundColor: '#8E5BDC',
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },

  // Messaging Thread Overlays
  threadHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 0.5,
    borderColor: '#E5E5EA',
    backgroundColor: '#FFFFFF',
  },
  threadBackBtn: {
    padding: 6,
  },
  threadName: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1C1C1E',
  },
  threadScroll: {
    flex: 1,
    backgroundColor: '#F8F9FC',
  },
  threadScrollContent: {
    padding: 16,
    paddingBottom: 24,
  },
  msgBubble: {
    maxWidth: '80%',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 10,
  },
  msgBubbleSender: {
    backgroundColor: '#8E5BDC',
    alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  msgBubbleReceiver: {
    backgroundColor: '#FFFFFF',
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#EFEFF4',
  },
  msgText: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '500',
  },
  msgTextSender: {
    color: '#FFFFFF',
  },
  msgTextReceiver: {
    color: '#1C1C1E',
  },
  msgTime: {
    fontSize: 9,
    fontWeight: '500',
    marginTop: 4,
    textAlign: 'right',
  },
  msgTimeSender: {
    color: '#E5E5EA',
  },
  msgTimeReceiver: {
    color: '#8E8E93',
  },
  threadInputRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 0.5,
    borderColor: '#E5E5EA',
    alignItems: 'center',
    gap: 8,
  },
  threadInput: {
    flex: 1,
    backgroundColor: '#F2F2F7',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 15,
    color: '#000000',
    maxHeight: 100,
  },
  threadSendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#8E5BDC',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Floating Navigation Bottom Menu Bar
  menuBarContainer: { 
    position: 'absolute', 
    left: 12, 
    right: 12, 
    alignItems: 'center',
    zIndex: 100,
  },
  menuBar: {
    flexDirection: 'row', backgroundColor: '#FFFFFF', borderRadius: 30, paddingHorizontal: 8, paddingVertical: 10,
    alignItems: 'center', justifyContent: 'space-between', width: '100%',
    shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10,
    borderWidth: 0.5, borderColor: '#E5E5EA',
  },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 4 },
  iconWrapper: { marginBottom: 4 },
  tabLabel: { fontSize: 10, fontWeight: '600', color: '#8E8E93' },
  tabLabelActive: { color: '#8E5BDC' },
  
  // Full Screen Settings Sheet
  fullScreenSettings: { flex: 1, backgroundColor: '#FFFFFF' },
  settingsContent: { 
    paddingTop: 10,
  },
  topSection: {
    marginBottom: 24,
  },
  headerAction: {
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  standardBackButton: {
    alignSelf: 'flex-start',
    padding: 8,
    marginLeft: -8,
  },
  profileSection: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  avatarWrapper: {
    position: 'relative',
    marginBottom: 16,
  },
  avatar: {
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 4,
    borderColor: '#F2F2F7',
    overflow: 'hidden',
  },
  avatarPlaceholder: {
    backgroundColor: '#8E5BDC',
    justifyContent: 'center',
    alignItems: 'center',
  },
  onlineBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 4,
    borderColor: '#FFFFFF',
  },
  profileName: {
    fontSize: 26,
    fontWeight: '900',
    color: '#1A1A1A',
    marginBottom: 6,
    letterSpacing: -0.5,
  },
  profileRole: {
    fontSize: 15,
    color: '#8E8E93',
    fontWeight: '600',
  },
  settingsGroup: {
    backgroundColor: '#F9F9F9',
    marginHorizontal: 20,
    borderRadius: 24,
    paddingVertical: 8,
    marginBottom: 20,
  },
  settingsItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  itemIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  itemLabel: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#1C1C1E',
  },
  itemSeparator: {
    height: 0.5,
    backgroundColor: '#E5E5EA',
    marginLeft: 70,
  },
  dangerZone: {
    backgroundColor: '#F9F9F9',
    marginHorizontal: 20,
    borderRadius: 24,
    paddingVertical: 8,
    marginBottom: 30,
  },
  dangerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  dangerLabel: {
    fontSize: 16,
    color: '#FF3B30',
    fontWeight: '700',
    marginLeft: 15,
  },
  dangerSeparator: {
    height: 1,
    backgroundColor: '#FFFFFF',
  },
  footerInfo: { marginTop: 10, alignItems: 'center' },
  versionText: { fontSize: 13, color: '#D1D1D6', fontWeight: '600' },

  // Profile Details Modal Custom Styles
  profileHeaderCustom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 0.5,
    borderColor: '#E5E5EA',
  },
  backBtnCustom: {
    padding: 8,
    marginLeft: -8,
  },
  profileHeaderTitleCustom: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1C1C1E',
  },
  profileScrollContentCustom: {
    padding: 24,
  },
  profileHeaderBadgeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#EFEFF4',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.02,
    shadowRadius: 8,
    elevation: 2,
  },
  profileModalAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  profileModalName: {
    fontSize: 20,
    fontWeight: '900',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  profileModalRole: {
    fontSize: 13,
    color: '#8E5BDC',
    fontWeight: '800',
    backgroundColor: '#8E5BDC12',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    overflow: 'hidden',
  },
  detailsGroupCustom: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: '#EFEFF4',
    marginBottom: 24,
  },
  detailItemCustom: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  detailIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  detailTextBox: {
    flex: 1,
  },
  detailLabelCustom: {
    fontSize: 12,
    color: '#8E8E93',
    fontWeight: '600',
    marginBottom: 4,
  },
  detailValueCustom: {
    fontSize: 16,
    color: '#1C1C1E',
    fontWeight: '800',
  },
  detailItemSeparatorCustom: {
    height: 0.5,
    backgroundColor: '#E5E5EA',
    marginLeft: 60,
    marginVertical: 4,
  },
  verificationBadgeCard: {
    backgroundColor: '#E8F5E9',
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderWidth: 1,
    borderColor: '#C8E6C9',
  },
  verificationBadgeTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#2E7D32',
    marginBottom: 2,
  },
  verificationBadgeDesc: {
    fontSize: 12,
    color: '#4CAF50',
    fontWeight: '500',
    lineHeight: 16,
  },
  switchRoleBtn: {
    marginHorizontal: 20,
    marginTop: 10,
    marginBottom: 20,
    height: 54,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    overflow: 'hidden',
    position: 'relative',
    gap: 12,
  },
  switchRoleGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: -1,
  },
  switchRoleText: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  // Active Cargo Status Tracker & Quick Actions Styles
  activeCargoTrackerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#EFEFF4',
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.015,
    shadowRadius: 8,
    elevation: 2,
  },
  trackerHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  trackerCargoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007AFF0D',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  trackerCargoBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#007AFF',
  },
  trackerTransitBadge: {
    backgroundColor: '#FF950015',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  trackerTransitBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#FF9500',
    letterSpacing: 0.5,
  },
  trackerCargoName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1C1C1E',
    marginBottom: 4,
  },
  trackerRouteText: {
    fontSize: 12.5,
    color: '#8E8E93',
    fontWeight: '600',
    marginBottom: 16,
  },
  timelineContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginBottom: 16,
  },
  timelineStep: {
    alignItems: 'center',
    width: 65,
  },
  timelineNode: {
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  nodeCompleted: {
    backgroundColor: '#34C759',
  },
  nodeActive: {
    backgroundColor: '#007AFF20',
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  nodeActiveInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#007AFF',
  },
  nodePending: {
    backgroundColor: '#E5E5EA',
  },
  timelineLabel: {
    fontSize: 9,
    color: '#AEAEB2',
    fontWeight: '700',
    textAlign: 'center',
  },
  labelActive: {
    color: '#007AFF',
  },
  timelineBar: {
    flex: 1,
    height: 2,
    backgroundColor: '#E5E5EA',
    marginTop: -16,
  },
  trackerDivider: {
    height: 0.5,
    backgroundColor: '#E5E5EA',
    marginVertical: 12,
  },
  trackerDriverBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  trackerDriverAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#5856D612',
    justifyContent: 'center',
    alignItems: 'center',
  },
  trackerDriverInfo: {
    flex: 1,
  },
  trackerDriverName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1C1C1E',
    marginBottom: 2,
  },
  trackerDriverPlate: {
    fontSize: 11,
    color: '#8E8E93',
    fontWeight: '600',
  },
  trackerCallBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#007AFF12',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickActionsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  quickActionCard: {
    flex: 1,
    borderRadius: 22,
    padding: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#EFEFF4',
    minHeight: 110,
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.01,
    shadowRadius: 6,
    elevation: 2,
  },
  quickIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  quickActionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1C1C1E',
    marginBottom: 4,
  },
  quickActionDesc: {
    fontSize: 10.5,
    color: '#8E8E93',
    lineHeight: 14,
    fontWeight: '500',
  },
  dashboardSectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1C1C1E',
    marginBottom: 14,
    marginTop: 6,
  },
  promoBanner: {
    backgroundColor: '#F2F2F7',
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    position: 'relative',
    overflow: 'hidden',
    marginBottom: 20,
  },
  promoTextContainer: {
    flex: 1,
  },
  promoBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#34C759',
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 8,
  },
  promoTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1C1C1E',
    marginBottom: 4,
  },
  promoDesc: {
    fontSize: 12,
    color: '#8E8E93',
    lineHeight: 16,
    fontWeight: '500',
    marginBottom: 12,
  },
  promoCodeBox: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#007AFF',
    backgroundColor: '#007AFF0A',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  promoCodeText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#007AFF',
    letterSpacing: 1,
  },
  // Popular Cargo Routes Explorer styles
  routesContainer: {
    marginBottom: 20,
    gap: 12,
  },
  routeItem: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFEFF4',
    borderRadius: 18,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.01,
    shadowRadius: 6,
    elevation: 2,
  },
  routeInfo: {
    flex: 1,
    marginRight: 12,
  },
  routeLabelText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#1C1C1E',
    marginBottom: 4,
  },
  routeDetailText: {
    fontSize: 11,
    color: '#8E8E93',
    fontWeight: '500',
  },
  routePriceBadge: {
    backgroundColor: '#8E5BDC12',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  routePriceText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#8E5BDC',
  },
  // Advertising Banner Slider styles
  adSliderContainer: {
    height: 180,
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 24,
    marginTop: 10,
  },
  adSlide: {
    height: 180,
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
  },
  adSlideContent: {
    flex: 1,
    padding: 24,
    justifyContent: 'flex-end',
    backgroundColor: '#00000030', // Semi-translucent overlay for perfect text contrast
  },
  adSlideTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  adSlideSubtitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#E5E5EA',
    marginBottom: 16,
  },
  adSlideFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  adPhoneBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF24',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  adPhoneText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  adPagination: {
    position: 'absolute',
    bottom: 16,
    right: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  adDot: {
    height: 6,
    borderRadius: 3,
  },
  adDotActive: {
    width: 16,
    backgroundColor: '#FFFFFF',
  },
  adDotInactive: {
    width: 6,
    backgroundColor: '#FFFFFF60',
  },

  // Stacked Vertical Quick Action Cards
  quickActionsVerticalContainer: {
    gap: 12,
    marginBottom: 24,
  },
  quickActionFullCard: {
    width: '100%',
    borderRadius: 22,
    padding: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#EFEFF4',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.01,
    shadowRadius: 6,
    elevation: 2,
  },
  quickActionCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  quickActionCardTextContent: {
    flex: 1,
  },
  clientStickyHeader: {
    backgroundColor: '#F8F9FC',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F2F2F7',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  clientAvatarBlockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  clientAvatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#EFEFF4',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  clientInfoColumn: {
    justifyContent: 'center',
  },
  clientPhoneText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#1C1C1E',
    letterSpacing: -0.2,
  },
  clientActiveStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  clientActiveStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#34C759',
  },
  clientActiveStatusText: {
    fontSize: 10.5,
    color: '#8E8E93',
    fontWeight: '600',
  },
  iosPackageIllustrationContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 22,
  },
  iosPackageOuterRing: {
    width: 108,
    height: 108,
    borderRadius: 54,
    borderWidth: 1.5,
    borderColor: '#8E5BDC18',
    alignItems: 'center',
    justifyContent: 'center',
    borderStyle: 'dashed',
  },
  iosPackageMiddleRing: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: '#8E5BDC0C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iosPackageCentralPlate: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#8E5BDC',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 3,
  },
  advantagesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  advantageCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingVertical: 16,
    paddingRight: 14,
    paddingLeft: 18,
    borderWidth: 1,
    borderColor: '#F2F2F7',
    shadowColor: '#8E5BDC',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    position: 'relative',
    overflow: 'hidden',
  },
  cardLeftAccentBar: {
    position: 'absolute',
    left: 0,
    top: 18,
    bottom: 18,
    width: 3.5,
    borderTopRightRadius: 3,
    borderBottomRightRadius: 3,
    backgroundColor: '#8E5BDC',
  },
  advantageIconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#8E5BDC0F',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  advantageTitle: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#1C1C1E',
    marginBottom: 4,
    letterSpacing: -0.2,
  },
  advantageDesc: {
    fontSize: 10.5,
    color: '#66666F',
    lineHeight: 14,
    fontWeight: '600',
  },
  clientLiveCargoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F2F2F7',
    position: 'relative',
    shadowColor: '#8E5BDC',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.02,
    shadowRadius: 6,
    elevation: 2,
    overflow: 'hidden',
  },
  cargoCornerTag: {
    position: 'absolute',
    top: 0,
    right: 0,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderBottomLeftRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cargoCornerTagText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  liveCargoIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#F8F9FC',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#EFEFF4',
  },
  liveCargoType: {
    fontSize: 14,
    fontWeight: '900',
    color: '#1C1C1E',
    marginBottom: 2,
  },
  liveCargoRoute: {
    fontSize: 12,
    color: '#3A3A3C',
    fontWeight: '700',
    marginBottom: 4,
  },
  liveCargoDetail: {
    fontSize: 10.5,
    color: '#8E8E93',
    fontWeight: '600',
  },
  // Analytics Dashboard & Custom 7-Day Diagram Styles
  analyticsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F2F2F7',
    marginBottom: 24,
    shadowColor: '#8E5BDC',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 3,
  },
  analyticsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F2F2F7',
    paddingBottom: 14,
    marginBottom: 16,
  },
  analyticsSub: {
    fontSize: 11.5,
    color: '#8E8E93',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  analyticsMainVal: {
    fontSize: 22,
    fontWeight: '900',
    color: '#1C1C1E',
    letterSpacing: -0.5,
  },
  analyticsBadge: {
    backgroundColor: '#8E5BDC12',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  analyticsBadgeText: {
    color: '#8E5BDC',
    fontSize: 11,
    fontWeight: '800',
  },
  chartContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 90,
    paddingHorizontal: 4,
    marginBottom: 14,
  },
  chartColumn: {
    alignItems: 'center',
    width: '12%',
  },
  chartBarTrack: {
    width: 10,
    height: 70,
    backgroundColor: '#F2F2F7',
    borderRadius: 5,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  chartBarFill: {
    width: '100%',
    borderRadius: 5,
  },
  chartBarFillEmpty: {
    width: '100%',
    backgroundColor: '#EFEFF4',
    borderRadius: 5,
  },
  chartDayLabel: {
    fontSize: 10,
    color: '#8E8E93',
    fontWeight: '700',
    marginTop: 6,
  },
  chartDisclaimer: {
    fontSize: 9.5,
    color: '#8E8E93',
    textAlign: 'center',
    fontWeight: '500',
  },

  // Back Button Navigation styles
  pageHeaderWithBack: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  headerBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#8E5BDC0F',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    gap: 4,
  },
  headerBackText: {
    color: '#8E5BDC',
    fontSize: 13,
    fontWeight: '800',
  },
  headerBackBtnIconOnly: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    borderWidth: 0,
    marginLeft: -4,
  },

  // Dropdown filter styles
  filterSectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#F2F2F7',
  },
  filterSectionLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: '#3A3A3C',
  },
  dropdownWrapper: {
    position: 'relative',
    width: '65%',
  },
  dropdownButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#8E5BDC0F',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#8E5BDC1A',
  },
  dropdownButtonText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#8E5BDC',
  },
  dropdownMenu: {
    position: 'absolute',
    top: 48,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F2F2F7',
    padding: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
    zIndex: 9999,
  },
  dropdownMenuItem: {
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  dropdownMenuItemActive: {
    backgroundColor: '#8E5BDC0A',
  },
  dropdownMenuItemText: {
    fontSize: 13.5,
    color: '#1C1C1E',
    fontWeight: '600',
  },
  dropdownMenuItemTextActive: {
    color: '#8E5BDC',
    fontWeight: '800',
  },
  iosPremiumSubmitBtn: {
    height: 52,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#8E5BDC',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 4,
  },
  iosPremiumSubmitText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: -0.2,
  },
});

export default MainTabScreen;
