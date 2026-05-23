import React, { useState, useRef, useEffect } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Animated, Dimensions, Modal, ScrollView, StatusBar, Image, TextInput, ActivityIndicator, KeyboardAvoidingView, Platform, Keyboard, Alert, Switch, AppState, Easing } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { 
  Home, ClipboardList, MessageCircle, Car, Settings, User, FileText, 
  Package, HelpCircle, LogOut, ChevronRight, ArrowLeft, UserX, Lock, ChevronDown,
  TrendingUp, Star, MapPin, PlusCircle, Navigation, Send, CheckCircle2, Phone,
  Calendar, ShieldCheck, Gift, Coins, Users, Percent, X, Search, Camera, ChevronLeft
} from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import { PinCodeScreen } from './PinCodeScreen';
import LinearGradient from 'react-native-linear-gradient';
import { CustomAlert } from '../components/CustomAlert';
import { API_URL } from '../lib/config';
import { SupportChatScreen } from './SupportChatScreen';

const { width, height } = Dimensions.get('window');

const formatPhoneNumber = (phone: string | null | undefined): string => {
  if (!phone) return '';
  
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

const getCleanPhone = (phone: string | null | undefined): string => {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  return digits.slice(-9); // Get last 9 digits
};

const formatPhoneInput = (text: string): string => {
  if (!text || text === '+' || text === '+9' || text === '+99' || text === '+998') {
    if (text === '+998') {
      return '+998';
    }
    return '';
  }
  
  let cleaned = text.replace(/\D/g, '');
  if (cleaned.startsWith('998')) {
    cleaned = cleaned.slice(3);
  }
  
  cleaned = cleaned.slice(0, 9);
  if (cleaned.length === 0) {
    return '+998';
  }
  
  let formatted = '+998';
  if (cleaned.length > 0) {
    formatted += ' ' + cleaned.slice(0, 2);
  }
  if (cleaned.length > 2) {
    formatted += ' ' + cleaned.slice(2, 5);
  }
  if (cleaned.length > 5) {
    formatted += ' ' + cleaned.slice(5, 7);
  }
  if (cleaned.length > 7) {
    formatted += ' ' + cleaned.slice(7, 9);
  }
  
  return formatted;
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
  passportNumber?: string | null;
  birthDate?: string | null;
}

const REGIONS = [
  'Toshkent shahri',
  'Toshkent viloyati',
  'Xorazm viloyati',
  "Farg'ona viloyati",
  'Sirdaryo viloyati',
  'Surxondaryo viloyati',
  'Samarqand viloyati',
  'Namangan viloyati',
  'Navoiy viloyati',
  'Qashqadaryo viloyati',
  'Jizzax viloyati',
  'Buxoro viloyati',
  'Andijon viloyati',
  'Nukus shahri'
];

const DISTRICTS_MAP: Record<string, string[]> = {
  'Toshkent shahri': [
    "Yunusobod tumani",
    "Mirzo Ulug'bek tumani",
    "Chilonzor tumani",
    "Olmazor tumani",
    "Sirg'ali tumani",
    "Yashnobod tumani",
    "Yakkasaroy tumani",
    "Uchtepa tumani",
    "Shayxontohur tumani",
    "Mirobod tumani",
    "Bektemir tumani",
    "Yangihayot tumani"
  ],
  'Toshkent viloyati': [
    "Zangiota tumani",
    "Qibray tumani",
    "Chirchiq shahri",
    "Angren shahri",
    "Olmaliq shahri",
    "Yangiyo'l tumani",
    "Parkent tumani",
    "Piskent tumani",
    "Bo'stonliq tumani",
    "O'rtachirchiq tumani",
    "Quyichirchiq tumani",
    "Yuqorichirchiq tumani",
    "Oqqo'rg'on tumani",
    "Bo'ka tumani",
    "Chinoz tumani",
    "Ohangaron tumani",
    "Toshkent tumani"
  ],
  'Xorazm viloyati': [
    "Urganch shahri",
    "Urganch tumani",
    "Xiva shahri",
    "Xiva tumani",
    "Shovot tumani",
    "Gurlan tumani",
    "Qo'shko'pir tumani",
    "Bog'ot tumani",
    "Hazorasp tumani",
    "Yangiariq tumani",
    "Yangibozor tumani",
    "Tuproqqal'a tumani"
  ],
  "Farg'ona viloyati": [
    "Farg'ona shahri",
    "Marg'ilon shahri",
    "Qo'qon shahri",
    "Farg'ona tumani",
    "Oltiariq tumani",
    "Quva tumani",
    "Rishton tumani",
    "Bag'dod tumani",
    "Buvayda tumani",
    "Dang'ara tumani",
    "Yozyovon tumani",
    "Uchko'prik tumani",
    "Toshloq tumani",
    "Beshariq tumani",
    "O'zbekiston tumani",
    "So'x tumani",
    "Quvasoy shahri"
  ],
  'Sirdaryo viloyati': [
    "Guliston shahri",
    "Shirin shahri",
    "Yangiyer shahri",
    "Guliston tumani",
    "Sirdaryo tumani",
    "Oqoltin tumani",
    "Sayxunobod tumani",
    "Boyovut tumani",
    "Sardoba tumani",
    "Mirzaobod tumani",
    "Xovos tumani"
  ],
  'Surxondaryo viloyati': [
    "Termiz shahri",
    "Termiz tumani",
    "Denov tumani",
    "Sherobod tumani",
    "Jarqo'rg'on tumani",
    "Qumqo'rg'on tumani",
    "Boysun tumani",
    "Sho'rchi tumani",
    "Oltinsoy tumani",
    "Sariosiyo tumani",
    "Uzun tumani",
    "Angor tumani",
    "Qiziriq tumani",
    "Muzrabot tumani"
  ],
  'Samarqand viloyati': [
    "Samarqand shahri",
    "Samarqand tumani",
    "Kattaqo'rg'on shahri",
    "Kattaqo'rg'on tumani",
    "Urgut tumani",
    "Pastdarg'om tumani",
    "Oqdaryo tumani",
    "Bulung'ur tumani",
    "Jomboy tumani",
    "Ishtixon tumani",
    "Payariq tumani",
    "Qo'shrabot tumani",
    "Narpay tumani",
    "Nurobod tumani",
    "Toyloq tumani",
    "Paxtachi tumani"
  ],
  'Namangan viloyati': [
    "Namangan shahri",
    "Chust tumani",
    "Pop tumani",
    "Kosonsoy tumani",
    "Davlatobod tumani",
    "Yangiqo'rg'on tumani",
    "Uchqo'rg'on tumani",
    "Uychi tumani",
    "Norin tumani",
    "Mingbuloq tumani",
    "To'raqo'rg'on tumani",
    "Chortoq tumani",
    "Namangan tumani"
  ],
  'Navoiy viloyati': [
    "Navoiy shahri",
    "Zarafshon shahri",
    "Karmana tumani",
    "Qiziltepa tumani",
    "Nurota tumani",
    "Xatirchi tumani",
    "Navbahor tumani",
    "Konimex tumani",
    "Uchquduq tumani",
    "Tomdi tumani"
  ],
  'Qashqadaryo viloyati': [
    "Qarshi shahri",
    "Qarshi tumani",
    "Shahrisabz shahri",
    "Shahrisabz tumani",
    "Kitob tumani",
    "Yakkabog' tumani",
    "Chiroqchi tumani",
    "Ko'kdala tumani",
    "Qamashi tumani",
    "G'uzor tumani",
    "Dehqonobod tumani",
    "Kasbi tumani",
    "Koson tumani",
    "Nishon tumani",
    "Mirishkor tumani",
    "Muborak tumani"
  ],
  'Jizzax viloyati': [
    "Jizzax shahri",
    "Sharof Rashidov tumani",
    "Do'stlik tumani",
    "Paxtakor tumani",
    "Zomin tumani",
    "Zarbdor tumani",
    "Mirzacho'l tumani",
    "G'allaorol tumani",
    "Baxmal tumani",
    "Forish tumani",
    "Yangiobod tumani",
    "Arnasoy tumani",
    "Zafarobod tumani"
  ],
  'Buxoro viloyati': [
    "Buxoro shahri",
    "Kogon shahri",
    "Buxoro tumani",
    "G'ijduvon tumani",
    "Vobkent tumani",
    "Jondor tumani",
    "Romitan tumani",
    "Shofirkon tumani",
    "Qorako'l tumani",
    "Olot tumani",
    "Peshku tumani",
    "Qorovulbozor tumani",
    "Kogon tumani"
  ],
  'Andijon viloyati': [
    "Andijon shahri",
    "Xonobod shahri",
    "Andijon tumani",
    "Asaka tumani",
    "Shahrixon tumani",
    "Oltinko'l tumani",
    "Baliqchi tumani",
    "Izboskan tumani",
    "Bo'ston tumani",
    "Buloqboshi tumani",
    "Jalaquduq tumani",
    "Marhamat tumani",
    "Paxtaobod tumani",
    "Ulug'nor tumani",
    "Xo'jaobod tumani",
    "Qo'rg'ontepa tumani"
  ],
  'Nukus shahri': [
    "Nukus shahri",
    "Nukus tumani",
    "Amudaryo tumani",
    "Beruniy tumani",
    "Qonliko'l tumani",
    "Qorao'zak tumani",
    "Kegeyli tumani",
    "Qo'ng'irot tumani",
    "Mo'ynoq tumani",
    "Shumanay tumani",
    "Taxtako'pir tumani",
    "To'rtko'l tumani",
    "Xo'jayli tumani",
    "Chimboy tumani",
    "Ellikqal'a tumani",
    "Bo'zatov tumani"
  ]
};

const CustomSpinner = ({ visible, isSpinning }: { visible: boolean; isSpinning: boolean }) => {
  const spinAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [visible]);

  useEffect(() => {
    if (isSpinning) {
      Animated.loop(
        Animated.timing(spinAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      ).start();
    } else {
      spinAnim.setValue(0);
      spinAnim.stopAnimation();
    }
  }, [isSpinning]);

  const spin = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const blades = Array.from({ length: 12 }).map((_, i) => {
    return (
      <View
        key={i}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
          transform: [{ rotate: `${i * 30}deg` }],
        }}
      >
        <View
          style={{
            position: 'absolute',
            left: 14,
            top: 0,
            width: 2.5,
            height: 8,
            backgroundColor: '#FFFFFF',
            borderRadius: 1.5,
            opacity: 1 - i * 0.08,
          }}
        />
      </View>
    );
  });

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        alignItems: 'center',
        justifyContent: 'center',
        height: 60,
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
        borderRadius: 30,
        paddingHorizontal: 20,
        alignSelf: 'center',
        marginTop: 10,
        marginBottom: 10,
      }}
    >
      <Animated.View
        style={{
          width: 30,
          height: 30,
          transform: [{ rotate: spin }],
        }}
      >
        {blades}
      </Animated.View>
    </Animated.View>
  );
};

export const MainTabScreen = ({ userData, onLogout, onDeleteAccount, onUpdateUserData, onSwitchRole }: { 
  userData?: UserData, 
  onLogout?: () => void, 
  onDeleteAccount?: () => void, 
  onUpdateUserData?: (data: any) => void,
  onSwitchRole?: (role: 'driver' | 'user') => void
}) => {
  const insets = useSafeAreaInsets();
  const isDriver = userData?.role === 'driver';
  const [activeTab, setActiveTab] = useState('Home');
  const [activeTabUI, setActiveTabUI] = useState('Home'); // Instant UI feedback state
  // Interactive Chat Mockups
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [chatMessageText, setChatMessageText] = useState('');
  const [selectedChatMedia, setSelectedChatMedia] = useState<any[]>([]);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [chats, setChats] = useState<any[]>([
    {
      id: 'support',
      name: 'Tezkor Qo\'llab-quvvatlash',
      phone: 'support',
      avatar: '🛡️',
      lastMessage: 'Savollaringiz bo\'lsa, bemalol yozing!',
      time: '12:45',
      unread: 1,
      messages: [
        { id: '1', text: 'Assalomu alaykum! Load UZ tizimiga xush kelibsiz!', isSender: false, time: '12:40', media: undefined },
        { id: '2', text: 'Savollaringiz bo\'lsa, bemalol yozing!', isSender: false, time: '12:41', media: undefined },
      ]
    }
  ]);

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
  const fromCityScrollRef = useRef<ScrollView>(null);
  const toCityScrollRef = useRef<ScrollView>(null);
  const [myCargoesFilter, setMyCargoesFilter] = useState<'Barcha' | 'Faol' | 'Tugallangan'>('Barcha');
  const [myCargoesWeightFilter, setMyCargoesWeightFilter] = useState<'Yengil' | "O'rta" | "Og'ir">('Yengil');
  const [driverCargoesFilter, setDriverCargoesFilter] = useState<'Hammasi' | 'Yengil' | "O'rta" | "Og'ir">('Hammasi');
  const [myAcceptedFilter, setMyAcceptedFilter] = useState<'Hammasi' | 'Yengil' | "O'rta" | "Og'ir">('Hammasi');
  const [searchQuery, setSearchQuery] = useState('');
  const segmentAnim = useRef(new Animated.Value(0)).current;
  const myAcceptedSegmentAnim = useRef(new Animated.Value(0)).current;
  const [fourWayContainerWidth, setFourWayContainerWidth] = useState(0);
  const menuIndicatorAnim = useRef(new Animated.Value(0)).current;
  const [showOrderForm, setShowOrderForm] = useState(false);
  const orderSlideAnim = useRef(new Animated.Value(height)).current;
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false); // Legacy, can be removed later

  // Pull to refresh states
  const [pullDistance, setPullDistance] = useState(0);
  const [isPullRefreshing, setIsPullRefreshing] = useState(false);
  const [spinnerVisible, setSpinnerVisible] = useState(false);

  const handleScroll = (event: any) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    if (offsetY < 0 && !isPullRefreshing) {
      setPullDistance(Math.abs(offsetY));
      if (!spinnerVisible && Math.abs(offsetY) > 20) {
        setSpinnerVisible(true);
      }
    }
  };

  const handleScrollEndDrag = (event: any) => {
    if (pullDistance >= 70 && !isPullRefreshing) {
      triggerCustomRefresh();
    } else if (!isPullRefreshing) {
      setSpinnerVisible(false);
    }
    setPullDistance(0);
  };

  const triggerCustomRefresh = () => {
    setIsPullRefreshing(true);
    setSpinnerVisible(true);
    
    // Trigger silent fetch
    fetchCargoes(false);

    // Keep spinning for 4.5 seconds
    setTimeout(() => {
      setIsPullRefreshing(false);
      setSpinnerVisible(false);
    }, 4500);
  };

  // Active status for drivers
  const [isOnline, setIsOnline] = useState(true);

  const [cargoes, setCargoes] = useState<any[]>([]);
  const [acceptedCargoes, setAcceptedCargoes] = useState<any[]>([]);
  const [myCreatedCargoes, setMyCreatedCargoes] = useState<any[]>([]);
  const [isLoadingCargoes, setIsLoadingCargoes] = useState(false);
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [viewerImages, setViewerImages] = useState<string[]>([]);
  const [viewerIndex, setViewerIndex] = useState<number>(0);
  const [viewerVisible, setViewerVisible] = useState<boolean>(false);

  // Oferta Agreement States
  const [ofertaModalVisible, setOfertaModalVisible] = useState(false);
  const [selectedCargoForOffer, setSelectedCargoForOffer] = useState<any | null>(null);
  const [isOfertaChecked, setIsOfertaChecked] = useState(false);

  // Review Modal States (Client -> Driver)
  const [reviewModalVisible, setReviewModalVisible] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewIsAnonymous, setReviewIsAnonymous] = useState(false);
  const [cargoToReview, setCargoToReview] = useState<any | null>(null);
  const [selectedReviewImage, setSelectedReviewImage] = useState<string | null>(null);

  // Dynamic User Presence & Profile Status Lookup
  const [profileStatuses, setProfileStatuses] = useState<{[phone: string]: { isOnline: boolean, lastSeen: string, faceImage: string | null }}>({});

  const [localUserPhone, setLocalUserPhone] = useState('');

  useEffect(() => {
    const loadPhone = async () => {
      try {
        const savedData = await AsyncStorage.getItem('user_full_data');
        if (savedData) {
          const parsed = JSON.parse(savedData);
          if (parsed.phoneNumber) {
            setLocalUserPhone(parsed.phoneNumber);
          }
        }
      } catch (e) {}
    };
    loadPhone();
  }, [userData]);

  // Dynamically post my online status to backend
  const updateMyPresenceStatus = async (isOnlineStatus: boolean) => {
    const myPhoneNum = userData?.phoneNumber || userData?.carOwnerPhone || localUserPhone || '';
    if (!myPhoneNum) return;

    try {
      await fetch(`${API_URL}/api/users/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone_number: myPhoneNum,
          is_online: isOnlineStatus
        })
      });
    } catch (err) {
      // Ignore background presence network errors
    }
  };

  // Setup periodic online updates and appState listener
  useEffect(() => {
    updateMyPresenceStatus(true);

    const interval = setInterval(() => {
      updateMyPresenceStatus(true);
    }, 10000); // Poll every 10 seconds

    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        updateMyPresenceStatus(true);
      } else {
        updateMyPresenceStatus(false);
      }
    });

    return () => {
      clearInterval(interval);
      subscription.remove();
      // Optimistically set to offline when component unmounts
      updateMyPresenceStatus(false);
    };
  }, [userData]);

  // Dynamically fetch and sync messages from Express backend
  const syncChatMessages = async () => {
    const myPhoneNum = userData?.phoneNumber || userData?.carOwnerPhone || localUserPhone || '';
    if (!myPhoneNum) return;
    const cleanMyPhone = getCleanPhone(myPhoneNum);

    try {
      const res = await fetch(`${API_URL}/api/messages/${cleanMyPhone}`);
      if (!res.ok) return;
      const allMsgs = await res.json();

      // Group messages by chatId
      const grouped: {[chatId: string]: any[]} = {};
      allMsgs.forEach((msg: any) => {
        if (!grouped[msg.chatId]) {
          grouped[msg.chatId] = [];
        }
        grouped[msg.chatId].push(msg);
      });

      // Map grouped items into chats array
      const syncedChats = Object.keys(grouped).map(chatId => {
        const msgs = grouped[chatId];
        const latest = msgs[msgs.length - 1];

        // Determine partner's name & phone
        const isLatestSenderMe = getCleanPhone(latest.senderPhone) === cleanMyPhone;
        const partnerPhone = isLatestSenderMe ? latest.receiverPhone : latest.senderPhone;
        const partnerName = isLatestSenderMe ? latest.receiverName : latest.senderName;

        // Calculate unread count (messages sent to me that are unread)
        const unreadCount = msgs.filter((m: any) => 
          getCleanPhone(m.receiverPhone) === cleanMyPhone && m.unread
        ).length;

        // Format date string
        const latestTime = latest.createdAt 
          ? new Date(latest.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
          : 'Hozir';

        return {
          id: chatId,
          name: partnerName,
          phone: partnerPhone,
          avatar: partnerName === 'Tezkor Qo\'llab-quvvatlash' ? '🛡️' : (isDriver ? '👤' : '👨‍✈️'),
          lastMessage: latest.text || (latest.media && latest.media.length > 0 ? '📷 Rasm/Video' : ''),
          time: latestTime,
          unread: unreadCount,
          messages: msgs.map((m: any) => ({
            id: m._id,
            text: m.text,
            isSender: getCleanPhone(m.senderPhone) === cleanMyPhone,
            time: m.createdAt ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Hozir',
            media: m.media
          }))
        };
      });

      // Keep Support Chat if not present in DB
      const hasSupport = syncedChats.some(c => c.id === 'support');
      if (!hasSupport) {
        syncedChats.unshift({
          id: 'support',
          name: 'Tezkor Qo\'llab-quvvatlash',
          phone: 'support',
          avatar: '🛡️',
          lastMessage: 'Savollaringiz bo\'lsa, bemalol yozing!',
          time: '12:00',
          unread: 0,
          messages: [
            { id: 'welcome', text: 'Assalomu alaykum! Sifatli yordam ko\'rsatish xizmatiga xush kelibsiz. Sizga qanday yordam bera olamiz?', isSender: false, time: '12:00', media: undefined }
          ]
        });
      }

      const sortedChats = [...syncedChats].sort((a, b) => {
        if (a.id === 'support') return -1;
        if (b.id === 'support') return 1;
        return 0;
      });
      setChats(sortedChats);
    } catch (err) {
      console.warn('Sync chat messages error:', err);
    }
  };

  // Poll chat messages every 3 seconds for real-time syncing
  useEffect(() => {
    syncChatMessages();
    const interval = setInterval(() => {
      syncChatMessages();
    }, 3000);
    return () => clearInterval(interval);
  }, [userData, activeTab]);

  // Mark active chat messages as read on entry or selection
  useEffect(() => {
    if (activeChatId) {
      const markAsRead = async () => {
        const myPhoneNum = userData?.phoneNumber || userData?.carOwnerPhone || '';
        if (!myPhoneNum) return;
        const cleanMyPhone = getCleanPhone(myPhoneNum);

        try {
          await fetch(`${API_URL}/api/messages/read`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chatId: activeChatId,
              receiverPhone: cleanMyPhone
            })
          });
          syncChatMessages();
        } catch (err) {
          console.warn('Mark as read error:', err);
        }
      };
      markAsRead();
    }
  }, [activeChatId]);

  // Sync online presence statuses of current chat partners periodically
  useEffect(() => {
    const syncPartnerStatuses = async () => {
      const phonesToFetch = chats
        .filter(c => c.id !== 'support')
        .map(c => {
          const cargoId = c.id.replace('chat_', '');
          const associatedCargo = cargoes.find(item => item.id === cargoId) || acceptedCargoes.find(item => item.id === cargoId) || myCreatedCargoes.find(item => item.id === cargoId);
          if (associatedCargo) {
            return isDriver ? associatedCargo.ownerPhone : associatedCargo.driverPhone;
          }
          return null;
        })
        .filter(Boolean);

      for (const rawPhone of phonesToFetch) {
        if (!rawPhone) continue;
        const phone = getCleanPhone(rawPhone);
        try {
          const res = await fetch(`${API_URL}/api/users/${phone}`);
          if (res.ok) {
            const userDataResult = await res.json();
            // Check if online with 25-second buffer
            const isOnlineNow = userDataResult.is_online && (new Date().getTime() - new Date(userDataResult.last_seen).getTime() < 25000);
            
            setProfileStatuses(prev => ({
              ...prev,
              [phone]: {
                isOnline: isOnlineNow,
                lastSeen: userDataResult.last_seen,
                faceImage: userDataResult.face_image
              }
            }));
          }
        } catch (e) {}
      }
    };

    syncPartnerStatuses();
    const interval = setInterval(syncPartnerStatuses, 5000); // Check statuses every 5 seconds
    return () => clearInterval(interval);
  }, [chats]);

  // Dynamic Driver Profile Lookup
  const [driverProfiles, setDriverProfiles] = useState<{[phone: string]: any}>({});

  // Dynamic Driver Profile Fetching Effect
  useEffect(() => {
    const fetchDriverProfiles = async () => {
      const uniqueDriverPhones = Array.from(new Set(
        myCreatedCargoes
          .filter(c => c.driverPhone)
          .map(c => getCleanPhone(c.driverPhone))
      ));

      for (const phone of uniqueDriverPhones) {
        if (phone && !driverProfiles[phone]) {
          try {
            const res = await fetch(`${API_URL}/api/users/${phone}`);
            if (res.ok) {
              const driverData = await res.json();
              setDriverProfiles(prev => ({
                ...prev,
                [phone]: {
                  name: `${driverData.first_name || ''} ${driverData.last_name || ''}`.trim(),
                  phone: driverData.phone_number,
                  carNumber: driverData.car_number,
                  carOwnerName: driverData.car_owner_name,
                  carOwnerPhone: driverData.car_owner_phone,
                  faceImage: driverData.face_image
                }
              }));
            }
          } catch (err) {
            console.warn('Failed to fetch driver profile for phone:', phone, err);
          }
        }
      }
    };

    if (myCreatedCargoes.length > 0) {
      fetchDriverProfiles();
    }
  }, [myCreatedCargoes]);

  // Driver Profile Mock Reviews
  const [driverReviews] = useState([
    { id: '1', author: 'Aziz Rahimov', rating: 5, text: 'Juda tez va ishonchli haydovchi, kelishilgan vaqtda yetib keldi. Rahmat!', date: 'Bugun, 14:30', isAnonymous: false },
    { id: '2', author: 'Anonim', rating: 4, text: 'Yaxshi yetib keldi, lekin biroz kechikdi. Qolgan narsalari joyida.', date: 'Kecha, 09:15', isAnonymous: true },
    { id: '3', author: 'Dilnoza Karimova', rating: 5, text: 'Yukimni ehtiyot qilib olib kelishdi. Barchaga tavsiya qilaman!', date: '12-May, 18:00', isAnonymous: false }
  ]);

  const parsePrice = (priceStr: string | null | undefined): number => {
    if (!priceStr) return 0;
    const digits = priceStr.replace(/\D/g, '');
    return parseInt(digits, 10) || 0;
  };

  const getDriverWeeklyStats = () => {
    const completedTrips = acceptedCargoes.filter(c => c.status === 'delivered_pending_confirm' || c.status === 'delivered');
    const days = [
      { d: 'Du', spent: 0 },
      { d: 'Se', spent: 0 },
      { d: 'Ch', spent: 0 },
      { d: 'Pa', spent: 0 },
      { d: 'Ju', spent: 0 },
      { d: 'Sh', spent: 0 },
      { d: 'Ya', spent: 0 }
    ];

    completedTrips.forEach(cargo => {
      const dateObj = new Date(cargo.rawDate);
      const dayIndex = (dateObj.getDay() + 6) % 7; // Monday = 0, Sunday = 6
      const price = parsePrice(cargo.price);
      if (dayIndex >= 0 && dayIndex < 7) {
        days[dayIndex].spent += price;
      }
    });

    return days;
  };

  const getDriverCategoryStats = () => {
    const completedTrips = acceptedCargoes.filter(c => c.status === 'delivered_pending_confirm' || c.status === 'delivered');
    const stats = {
      yengil: { count: 0, total: 0 },
      orta: { count: 0, total: 0 },
      ogir: { count: 0, total: 0 }
    };

    completedTrips.forEach(cargo => {
      const price = parsePrice(cargo.price);
      const weight = cargo.weight;
      if (weight === 'Yengil') {
        stats.yengil.count += 1;
        stats.yengil.total += price;
      } else if (weight === "O'rta" || weight === "O’rta" || weight === "O`rta") {
        stats.orta.count += 1;
        stats.orta.total += price;
      } else if (weight === 'Og\'ir' || weight === 'Ogir') {
        stats.ogir.count += 1;
        stats.ogir.total += price;
      } else {
        stats.yengil.count += 1;
        stats.yengil.total += price;
      }
    });

    return stats;
  };

  // User Order Form States
  const [fromCity, setFromCity] = useState('');
  const [toCity, setToCity] = useState('');
  const [cargoType, setCargoType] = useState('');
  const [cargoWeightCategory, setCargoWeightCategory] = useState<'Yengil' | "O'rta" | "Og'ir">('Yengil');
  const [showCargoCategoryDropdown, setShowCargoCategoryDropdown] = useState(false);
  const [cargoWeight, setCargoWeight] = useState('');
  const [proposedPrice, setProposedPrice] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [showFromCityDropdown, setShowFromCityDropdown] = useState(false);
  const [showToCityDropdown, setShowToCityDropdown] = useState(false);

  const [fromCityDropdownMode, setFromCityDropdownMode] = useState<'regions' | 'districts'>('regions');
  const [selectedFromRegion, setSelectedFromRegion] = useState('');
  const [toCityDropdownMode, setToCityDropdownMode] = useState<'regions' | 'districts'>('regions');
  const [selectedToRegion, setSelectedToRegion] = useState('');



  // Advertising Carousel Slider States
  const [adIndex, setAdIndex] = useState(0);
  const adSliderRef = useRef<ScrollView>(null);
  const adWidth = width - 24; // Full horizontal width minus 2x12 padding (golden standard iOS-style screen edge spacing)

  const adSlides = [
    { id: '1', image: require('../../android/app/src/main/res/drawable/screen.png'), resize: 'cover' as const },
    { id: '2', image: require('../../android/app/src/main/res/drawable/screen1.png'), resize: 'cover' as const }
  ];

  useEffect(() => {
    // Auto-scroll logic removed as per user request.
    // The carousel is now entirely manual.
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
    handleTabPress('Home');
    setActiveTabUI('Home');
    fetchCargoes();
  }, [userData?.role]);

  // Fetch cargoes from Express + MongoDB dynamically
  const fetchCargoes = async (showLoader: boolean = true) => {
    if (showLoader) {
      setIsLoadingCargoes(true);
    }
    try {
      const res = await fetch(`${API_URL}/api/cargoes`);
      if (!res.ok) {
        console.warn('Express fetch cargoes error');
        return;
      }
      const data = await res.json();

      if (data) {
        const myPhone = userData?.phoneNumber || userData?.carOwnerPhone || localUserPhone || '';
        const cleanMyPhone = getCleanPhone(myPhone);
        const myFirstName = userData?.firstName || '';
        const myLastName = userData?.lastName || '';
        const myName = `${myFirstName} ${myLastName}`.trim();

        // 🚀 Dynamic client-side profile pre-fetching
        const uniquePhones = Array.from(new Set(data.map((item: any) => item.client_phone).filter(Boolean)));
        const clientProfiles: {[phone: string]: { firstName: string, lastName: string }} = {};
        
        await Promise.all(uniquePhones.map(async (phone: any) => {
          try {
            const clean = getCleanPhone(phone);
            const res = await fetch(`${API_URL}/api/users/${clean}`);
            if (res.ok) {
              const u = await res.json();
              clientProfiles[clean] = {
                firstName: u.first_name || '',
                lastName: u.last_name || ''
              };
            }
          } catch (e) {
            // ignore fetch errors
          }
        }));

        const mapped = data.map((item: any) => {
          const cleanOwnerPhone = getCleanPhone(item.client_phone);
          const isMe = !isDriver && (cleanOwnerPhone === cleanMyPhone);
          
          const fetchedProfile = clientProfiles[cleanOwnerPhone];
          const dbFirstName = fetchedProfile?.firstName || item.client_first_name || '';
          const dbLastName = fetchedProfile?.lastName || item.client_last_name || '';
          const dbFullName = `${dbFirstName} ${dbLastName}`.trim() || item.client_name || 'Mijoz';

          return {
            id: item._id,
            type: item.cargo_type,
            weight: item.cargo_weight,
            routeFrom: item.from_city,
            routeTo: item.to_city,
            price: item.proposed_price,
            date: item.createdAt ? new Date(item.createdAt).toLocaleString('uz-UZ', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Bugun',
            rawDate: item.updatedAt || item.createdAt || new Date().toISOString(),
            icon: '📦',
            owner: 'Mijoz',
            ownerPhone: item.client_phone,
            recipientPhone: item.recipient_phone,
            images: item.images || [],
            clientName: isMe ? (myName || dbFullName) : dbFullName,
            clientFirstName: isMe ? (myFirstName || "Mijoz") : (dbFirstName || "Mijoz"),
            clientLastName: isMe ? myLastName : dbLastName,
            driverFirstName: item.driver_first_name || item.driver_name || "Haydovchi",
            driverLastName: item.driver_last_name || "",
            status: item.status || 'pending',
            driverName: item.driver_name,
            driverPhone: item.driver_phone,
            reviewRating: item.review_rating,
            reviewText: item.review_text,
            reviewIsAnonymous: item.review_is_anonymous || false,
          };
        });

        // Update list for drivers (available/pending cargoes)
        setCargoes(mapped.filter((c: any) => c.status === 'pending'));

        // Update list for clients (only their cargoes)

        setMyCreatedCargoes(mapped.filter((c: any) => {
          const cleanOwnerPhone = getCleanPhone(c.ownerPhone);
          return (cleanOwnerPhone && cleanOwnerPhone === cleanMyPhone) || (c.clientName && c.clientName === myName);
        }));

        // Update list for driver accepted cargoes
        setAcceptedCargoes(mapped.filter((c: any) => {
          const cleanDriverPhone = getCleanPhone(c.driverPhone);
          return (c.status === 'transit' || c.status === 'accepted' || c.status === 'delivered_pending_confirm' || c.status === 'delivered') && 
            (cleanDriverPhone && cleanDriverPhone === cleanMyPhone);
        }));
      }
    } catch (err) {
      console.error('Fetch cargoes exception:', err);
    } finally {
      if (showLoader) {
        setIsLoadingCargoes(false);
      }
    }
  };

  // Automatically fetch cargoes on start or when active tab changes
  useEffect(() => {
    fetchCargoes();
  }, [activeTab]);

  // Background polling for real-time updates every 5 seconds (silent)
  useEffect(() => {
    const interval = setInterval(() => {
      fetchCargoes(false);
    }, 5000);
    return () => clearInterval(interval);
  }, [userData, localUserPhone, activeTab]);

  // Dynamically listen for soft keyboard show/hide events to support perfect layout alignment
  useEffect(() => {
    const showSubscription = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        setKeyboardHeight(e.endCoordinates.height);
      }
    );
    const hideSubscription = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setKeyboardHeight(0);
      }
    );

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);
  const tabs = isDriver ? [
    { name: 'Home', label: 'Asosiy', icon: Home },
    { name: 'Cargoes', label: 'Yuklar', icon: ClipboardList },
    { name: 'MyCargoes', label: 'Olingan', icon: Package },
    { name: 'Chat', label: 'Chat', icon: MessageCircle },
    { name: 'Settings', label: 'Sozlamalar', icon: Settings },
  ] : [
    { name: 'Home', label: 'Bosh menyu', icon: Home },
    { name: 'MyCargoes', label: 'Buyurtma', icon: ClipboardList },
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

  const toggleOrderForm = (show: boolean) => {
    if (show) {
      const userPhone = userData?.phoneNumber || userData?.carOwnerPhone || localUserPhone || '';
      if (userPhone) {
        setClientPhone(formatPhoneInput(userPhone));
      }
      setShowOrderForm(true);
      Animated.timing(orderSlideAnim, {
        toValue: 0,
        duration: 450, // Slower animation
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(orderSlideAnim, {
        toValue: height,
        duration: 350,
        useNativeDriver: true,
      }).start(() => setShowOrderForm(false));
    }
  };

  const tabScale = useRef(new Animated.Value(1)).current;

  const handleTabPress = (tabName: string) => {
    if (tabName === 'Settings') {
      toggleSettings(true);
    } else {
      const index = tabs.findIndex(t => t.name === tabName);
      Animated.spring(menuIndicatorAnim, {
        toValue: index,
        useNativeDriver: true,
        friction: 8,
        tension: 60,
      }).start();

      setActiveTabUI(tabName); 
      tabScale.setValue(0.75);
      Animated.spring(tabScale, {
        toValue: 1,
        friction: 4,
        tension: 50,
        useNativeDriver: true,
      }).start();
      
      // Removed the setTimeout to eliminate "zadeshka" (delay)
      setActiveTab(tabName);
    }
  };

  // Driver action: Accept an available cargo
  const handleAcceptCargo = async (cargo: any) => {
    setIsLoadingCargoes(true);
    try {
      const myPhone = userData?.phoneNumber || userData?.carOwnerPhone || '';
      const myName = `${userData?.firstName || ''} ${userData?.lastName || ''}`.trim();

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

      await fetchCargoes();

      setSuccessMessage(`"${cargo.type}" yuki muvaffaqiyatli qabul qilindi!\nYo'nalish: ${cargo.routeFrom} ➡️ ${cargo.routeTo}\n\nMijoz bilan bog'lanib yo'lga chiqing!`);
      setShowSuccessAlert(true);
    } catch (err) {
      console.error('Accept cargo error:', err);
    } finally {
      setIsLoadingCargoes(false);
    }
  };

  // Driver action: Complete a cargo delivery (Pending Client Confirmation)
  const handleDeliverCargo = async (id: string) => {
    setIsLoadingCargoes(true);
    try {
      const response = await fetch(`${API_URL}/api/cargoes/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'delivered_pending_confirm' })
      });

      if (!response.ok) {
        Alert.alert('Xatolik', 'Yukni topshirishda xatolik yuz berdi.');
        return;
      }

      await fetchCargoes();

      setSuccessMessage('Yukni topshirganingiz tasdiqlandi!\nMijoz "Qabul qildim" tugmasini bosishi kutilmoqda.');
      setShowSuccessAlert(true);
    } catch (err) {
      console.error('Deliver cargo error:', err);
    } finally {
      setIsLoadingCargoes(false);
    }
  };

  // Client action: Open Review Modal when clicking "Qabul qildim"
  const handleConfirmDelivery = (cargo: any) => {
    setCargoToReview(cargo);
    setReviewRating(5);
    setReviewText('');
    setReviewIsAnonymous(false);
    setReviewModalVisible(true);
  };

  // Client action: Pick a real photo for the review
  const handlePickReviewImage = async () => {
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        quality: 0.8,
      });

      if (result.assets && result.assets.length > 0) {
        setSelectedReviewImage(result.assets[0].uri || null);
      }
    } catch (err) {
      console.warn('Review image selection error:', err);
    }
  };

  // Client action: Submit Review and finalize delivery
  const handleSubmitReview = async () => {
    if (!cargoToReview) return;
    
    setIsLoadingCargoes(true);
    try {
      // Finalize status to 'delivered'
      const response = await fetch(`${API_URL}/api/cargoes/${cargoToReview.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          status: 'delivered',
          review_rating: reviewRating,
          review_text: reviewText,
          review_is_anonymous: reviewIsAnonymous
        })
      });

      if (!response.ok) {
        Alert.alert('Xatolik', 'Tasdiqlashda xatolik yuz berdi.');
        return;
      }

      await fetchCargoes();
      
      setReviewModalVisible(false);
      setSelectedReviewImage(null);
      setSuccessMessage('Yuk muvaffaqiyatli qabul qilindi!\nSharhingiz uchun rahmat.');
      setShowSuccessAlert(true);
    } catch (err) {
      console.error('Submit review error:', err);
    } finally {
      setIsLoadingCargoes(false);
    }
  };

  const handlePickCargoImage = () => {
    if (selectedImages.length >= 4) {
      Alert.alert('Ogohlantirish', 'Maksimal 4 tagacha rasm yuklashingiz mumkin!');
      return;
    }

    Alert.alert(
      'Rasm yuklash',
      'Rasm yuklash usulini tanlang:',
      [
        {
          text: 'Rasmga olish (Kamera)',
          onPress: () => {
            launchCamera({
              mediaType: 'photo',
              quality: 0.3,
              maxWidth: 800,
              maxHeight: 800,
              includeBase64: true,
            }, (response) => {
              if (response.didCancel) return;
              if (response.errorMessage) {
                Alert.alert('Xatolik', response.errorMessage);
                return;
              }
              if (response.assets && response.assets.length > 0) {
                const asset = response.assets[0];
                if (asset.base64) {
                  const base64Str = `data:image/jpeg;base64,${asset.base64}`;
                  setSelectedImages(prev => [...prev, base64Str]);
                }
              }
            });
          }
        },
        {
          text: 'Galereyadan tanlash',
          onPress: () => {
            launchImageLibrary({
              mediaType: 'photo',
              quality: 0.3,
              maxWidth: 800,
              maxHeight: 800,
              includeBase64: true,
            }, (response) => {
              if (response.didCancel) return;
              if (response.errorMessage) {
                Alert.alert('Xatolik', response.errorMessage);
                return;
              }
              if (response.assets && response.assets.length > 0) {
                const asset = response.assets[0];
                if (asset.base64) {
                  const base64Str = `data:image/jpeg;base64,${asset.base64}`;
                  setSelectedImages(prev => [...prev, base64Str]);
                }
              }
            });
          }
        },
        {
          text: 'Bekor qilish',
          style: 'cancel'
        }
      ]
    );
  };

  const IOSSpinner = () => {
    const spinAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
      const animation = Animated.loop(
        Animated.timing(spinAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      );
      animation.start();
      return () => animation.stop();
    }, [spinAnim]);

    const rotate = spinAnim.interpolate({
      inputRange: [0, 1],
      outputRange: ['0deg', '360deg'],
    });

    const blades = Array.from({ length: 12 });

    return (
      <View style={styles.spinnerWrapper}>
        <Animated.View style={[styles.spinnerContainer, { transform: [{ rotate }] }]}>
          {blades.map((_, i) => {
            const rotation = `${i * 30}deg`;
            const opacity = 0.15 + (i / 12) * 0.85;
            return (
              <View
                key={i}
                style={[
                  styles.spinnerBlade,
                  {
                    transform: [
                      { rotate: rotation },
                      { translateY: -10 }
                    ],
                    opacity,
                  },
                ]}
              />
            );
          })}
        </Animated.View>
      </View>
    );
  };

  const renderCargoImageBanner = (cargo: any) => {
    const images = cargo.images || [];
    const hasImages = images.length > 0;
    const firstImage = hasImages ? images[0] : null;

    const handleImagePress = () => {
      if (hasImages) {
        setViewerImages(images);
        setViewerIndex(0);
        setViewerVisible(true);
      }
    };

    return (
      <TouchableOpacity
        activeOpacity={hasImages ? 0.9 : 1}
        onPress={handleImagePress}
        style={{
          width: '100%',
          height: 150,
          borderRadius: 16,
          overflow: 'hidden',
          marginBottom: 12,
          backgroundColor: '#F2F2F7',
        }}
      >
        {firstImage ? (
          <Image
            source={{ uri: firstImage.startsWith('http') ? firstImage : (firstImage.startsWith('/uploads/') ? `${API_URL}${firstImage}` : (firstImage.startsWith('data:') ? firstImage : `data:image/jpeg;base64,${firstImage}`)) }}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <LinearGradient
            colors={['#F2F2F7', '#E5E5EA']}
            style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}
          >
            <Package color="#8E8E93" size={32} strokeWidth={1.5} />
            <Text style={{ color: '#8E8E93', fontSize: 12, fontWeight: '600', marginTop: 8 }}>Rasm biriktirilmagan</Text>
          </LinearGradient>
        )}
      </TouchableOpacity>
    );
  };

  // User action: Post a new cargo order
  const handleCreateOrder = async () => {
    if (!fromCity || !toCity || !cargoType || !cargoWeightCategory || !proposedPrice || !clientPhone || !recipientPhone) {
      Alert.alert('Ogohlantirish', 'Iltimos, barcha maydonlarni to\'ldiring!');
      return;
    }

    const cleanClientPhone = clientPhone.replace(/\D/g, '');
    const cleanRecipientPhone = recipientPhone.replace(/\D/g, '');

    if (cleanClientPhone.length < 12) {
      Alert.alert('Ogohlantirish', 'Mijoz telefon raqami noto\'g\'ri kiritilgan!');
      return;
    }

    if (cleanRecipientPhone.length < 12) {
      Alert.alert('Ogohlantirish', 'Qabul qiluvchining telefon raqami noto\'g\'ri kiritilgan!');
      return;
    }

    // Minimum price validation (50,000 UZS)
    const numericPrice = parseInt(proposedPrice.replace(/[^0-9]/g, ''), 10) || 0;
    if (numericPrice < 50000) {
      Alert.alert('Ogohlantirish', 'Taklif qilinayotgan narx kamida 50 000 so\'m bo\'lishi kerak!');
      return;
    }

    setIsLoadingCargoes(true);
    try {
      const myName = `${userData?.firstName || ''} ${userData?.lastName || ''}`.trim();

      const response = await fetch(`${API_URL}/api/cargoes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from_city: fromCity,
          to_city: toCity,
          cargo_type: cargoType,
          cargo_weight: cargoWeightCategory,
          proposed_price: `${proposedPrice} so'm`,
          client_phone: clientPhone,
          recipient_phone: recipientPhone,
          client_name: myName,
          status: 'pending',
          images: selectedImages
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
      setProposedPrice('');
      setClientPhone('');
      setRecipientPhone('');
      setCargoWeightCategory('Yengil');
      setSelectedImages([]);

      await fetchCargoes();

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



  // Start or open a chat room dynamically about a specific cargo
  const handleStartChat = (cargo: any) => {
    if (!cargo) return;

    const chatId = `chat_${cargo.id}`;
    const partnerPhone = isDriver ? cargo.ownerPhone : cargo.driverPhone;
    const partnerName = isDriver 
      ? (`${cargo.clientFirstName || ''} ${cargo.clientLastName || ''}`.trim() || 'Mijoz') 
      : (`${cargo.driverFirstName || ''} ${cargo.driverLastName || ''}`.trim() || 'Haydovchi');
    const partnerAvatar = isDriver ? '👤' : '👨‍✈️';

    // Check if the chat already exists
    const chatExists = chats.some(c => c.id === chatId);

    if (!chatExists) {
      const newChatItem = {
        id: chatId,
        name: partnerName,
        phone: partnerPhone,
        avatar: partnerAvatar,
        lastMessage: 'Suhbatni boshlang...',
        time: 'Hozir',
        unread: 0,
        messages: [
          { 
            id: 'welcome', 
            text: `Assalomu alaykum! "${cargo.type}" yuki bo'yicha shaxsiy suhbatga xush kelibsiz!`, 
            isSender: false, 
            time: 'Hozir' 
          }
        ]
      };
      setChats(prev => [newChatItem, ...prev]);
    }

    // Set as active chat and navigate to the Chat tab
    setActiveChatId(chatId);
    handleTabPress('Chat');
  };

  // Select image/video for chat thread (up to 4)
  const handlePickChatMedia = async () => {
    if (selectedChatMedia.length >= 4) {
      Alert.alert('Ogohlantirish', 'Maksimal 4 tagacha rasm yoki video yuborishingiz mumkin!');
      return;
    }

    try {
      const result = await launchImageLibrary({
        mediaType: 'mixed', // allows photos & videos
        quality: 0.8,
      });

      if (result.assets && result.assets.length > 0) {
        const picked = result.assets.map(asset => ({
          uri: asset.uri,
          type: asset.type?.startsWith('video') || asset.duration ? 'video' : 'photo'
        }));
        
        // Append up to remaining capacity
        const remaining = 4 - selectedChatMedia.length;
        setSelectedChatMedia(prev => [...prev, ...picked.slice(0, remaining)]);
      }
    } catch (err) {
      console.warn('Chat media selection error:', err);
    }
  };

  // Shared action: Send message in chat with backend database persistence
  const handleSendMessage = async () => {
    if ((!chatMessageText.trim() && selectedChatMedia.length === 0) || !activeChatId) return;

    const myPhoneNum = userData?.phoneNumber || userData?.carOwnerPhone || localUserPhone || '';
    if (!myPhoneNum) return;
    const cleanMyPhone = getCleanPhone(myPhoneNum);
    const cleanMyName = `${userData?.firstName || ''} ${userData?.lastName || ''}`.trim() || 'Foydalanuvchi';

    // Find the partner's info from the active chat
    const currentChat = chats.find(c => c.id === activeChatId);
    let partnerPhone = '';
    let partnerName = '';

    if (activeChatId === 'support') {
      partnerPhone = 'support';
      partnerName = 'Tezkor Qo\'llab-quvvatlash';
    } else {
      // Try to read directly from the chat object state (which holds the partner's phone & name)
      if (currentChat && currentChat.phone && currentChat.phone !== 'unknown') {
        partnerPhone = currentChat.phone;
        partnerName = currentChat.name;
      } else {
        // Fallback to determine from local cargoes if not present in chat state
        const cargoId = activeChatId.replace('chat_', '');
        const associatedCargo = cargoes.find(c => c.id === cargoId) || acceptedCargoes.find(c => c.id === cargoId) || myCreatedCargoes.find(c => c.id === cargoId);
        if (associatedCargo) {
          partnerPhone = isDriver ? associatedCargo.ownerPhone : associatedCargo.driverPhone;
          partnerName = isDriver ? associatedCargo.clientName : associatedCargo.driverName;
        } else if (currentChat) {
          partnerName = currentChat.name;
          partnerPhone = 'unknown';
        }
      }
    }

    const textToSend = chatMessageText.trim();
    const mediaToSend = [...selectedChatMedia];

    // Optimistically update local UI state first for instant response
    setChats(prev => prev.map(c => {
      if (c.id === activeChatId) {
        const updatedMessages = [
          ...c.messages,
          { 
            id: Date.now().toString(), 
            text: textToSend, 
            isSender: true, 
            time: 'Hozir',
            media: mediaToSend
          }
        ];
        return {
          ...c,
          lastMessage: textToSend || (mediaToSend.length > 0 ? '📷 Rasm/Video yuborildi' : 'Xabar'),
          time: 'Hozir',
          messages: updatedMessages
        };
      }
      return c;
    }));

    setChatMessageText('');
    setSelectedChatMedia([]);
    Keyboard.dismiss();

    try {
      // POST message to backend
      await fetch(`${API_URL}/api/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chatId: activeChatId,
          senderPhone: cleanMyPhone,
          senderName: cleanMyName,
          receiverPhone: getCleanPhone(partnerPhone),
          receiverName: partnerName || 'Sherik',
          text: textToSend,
          media: mediaToSend
        })
      });

      // Re-sync messages instantly
      await syncChatMessages();
    } catch (err) {
      console.warn('Post message error:', err);
    }

    // Auto support response after 1.5 seconds if active chat is support
    if (activeChatId === 'support') {
      setTimeout(async () => {
        try {
          await fetch(`${API_URL}/api/messages`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chatId: 'support',
              senderPhone: 'support',
              senderName: 'Tezkor Qo\'llab-quvvatlash',
              receiverPhone: cleanMyPhone,
              receiverName: cleanMyName,
              text: 'Sizning xabaringiz qabul qilindi. Tez orada operator javob beradi!'
            })
          });
          await syncChatMessages();
        } catch (e) {
          console.warn('Support auto-respond error:', e);
        }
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
        <View style={{ position: 'absolute', top: insets.top + 60, left: 0, right: 0, zIndex: 9999, pointerEvents: 'none' }}>
          <CustomSpinner visible={spinnerVisible} isSpinning={isPullRefreshing} />
        </View>
        {/* TAB 1: HOME (Dual role) */}
        {activeTab === 'Home' && (
          <ScrollView 
            contentContainerStyle={{ paddingTop: 0, paddingBottom: 140 }} 
            showsVerticalScrollIndicator={false}
            stickyHeaderIndices={[0]}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            <View style={[styles.clientStickyHeader, { paddingTop: insets.top + 10 }]}>
              <View style={styles.clientAvatarBlockRow}>
                {/* Circular Avatar */}
                <View style={styles.clientAvatarCircle}>
                  {isDriver ? (
                    <Car color="#8E5BDC" size={18} strokeWidth={2.5} />
                  ) : (
                    <User color="#8E5BDC" size={18} strokeWidth={2.5} />
                  )}
                </View>
                <View style={styles.clientInfoColumn}>
                  <Text style={styles.clientPhoneText}>
                    {formatPhoneNumber(userData?.phoneNumber)}
                  </Text>
                  <View style={styles.clientActiveStatusRow}>
                    <View style={styles.clientActiveStatusDot} />
                    <Text style={styles.clientActiveStatusText}>
                      {isDriver ? 'Haydovchi • Faol' : 'Foydalanuvchi • Faol'}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* DRIVER SPECIAL DASHBOARD */}
            {isDriver ? (
              <View style={{ flex: 1, paddingHorizontal: 12, paddingTop: 12 }}>
                
                {/* 1. ADVERTISING CAROUSEL BANNER SLIDER (Shared from Client) */}
                <View style={[styles.adSliderContainer, { height: 180, marginBottom: 24 }]}>
                  <ScrollView
                    ref={adSliderRef}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    onScroll={handleAdScroll}
                    scrollEventThrottle={16}
                    snapToInterval={adWidth}
                    decelerationRate="fast"
                    style={{ width: adWidth, height: 180 }}
                  >
                    {adSlides.map((slide) => (
                      <TouchableOpacity key={slide.id} activeOpacity={0.9} style={[styles.adSlide, { width: adWidth, height: 180, padding: 0, overflow: 'hidden', backgroundColor: '#E5E5EA', borderRadius: 24 }]}>
                        <Image 
                          source={slide.image} 
                          style={{ width: '100%', height: '100%', resizeMode: slide.resize }} 
                        />
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                  <View style={styles.adPagination}>
                    {adSlides.map((_, index) => (
                      <View key={index} style={[styles.adDot, adIndex === index ? styles.adDotActive : styles.adDotInactive]} />
                    ))}
                  </View>
                </View>

                {/* 2. WEEKLY EARNINGS CHART (7 KUNLIK DAROMAD) */}
                <View style={{ marginBottom: 24 }}>
                  <Text style={styles.dashboardSectionTitle}>7 kunlik daromad</Text>
                  <View style={styles.chartCard}>
                    <View style={styles.chartBarsContainer}>
                      {(() => {
                        const weeklyData = getDriverWeeklyStats();
                        const maxVal = Math.max(...weeklyData.map(d => d.spent), 100000); // Prevent divide by zero

                        return weeklyData.map((item, i) => {
                          const heightPercent = maxVal > 0 ? (item.spent / maxVal) * 100 : 0;
                          return (
                            <View key={i} style={styles.chartBarCol}>
                              <View style={styles.chartBarBg}>
                                {item.spent > 0 ? (
                                  <View style={[styles.chartBarFillStat, { height: `${Math.max(heightPercent, 10)}%`, backgroundColor: '#34C759' }]} />
                                ) : (
                                  <View style={{ height: 4, width: 8, borderRadius: 4, backgroundColor: '#E5E5EA', position: 'absolute', bottom: 0 }} />
                                )}
                              </View>
                              <Text style={styles.chartBarLabel}>{item.d}</Text>
                              {item.spent > 0 && (
                                <Text style={{ fontSize: 8, fontWeight: '700', color: '#34C759', position: 'absolute', top: -14, textAlign: 'center', width: 45 }}>
                                  {Math.round(item.spent / 1000)}k
                                </Text>
                              )}
                            </View>
                          );
                        });
                      })()}
                    </View>
                  </View>
                </View>

                {/* 3. EARNINGS BREAKDOWN BY CARGO WEIGHT */}
                <View style={{ marginBottom: 24 }}>
                  <Text style={styles.dashboardSectionTitle}>Yuk toifalari bo'yicha daromad</Text>
                  <View style={{ gap: 12 }}>
                    {(() => {
                      const stats = getDriverCategoryStats();
                      return (
                        <>
                          <View style={styles.weightStatCard}>
                            <View style={[styles.weightStatIcon, { backgroundColor: '#34C7591A' }]}>
                              <Package color="#34C759" size={20} />
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text style={styles.weightStatTitle}>Yengil yuklar (0-1t)</Text>
                              <Text style={styles.weightStatDesc}>{stats.yengil.count} ta yetkazilgan</Text>
                            </View>
                            <Text style={styles.weightStatPrice}>
                              {stats.yengil.total.toLocaleString('uz-UZ').replace(/,/g, ' ')} UZS
                            </Text>
                          </View>

                          <View style={styles.weightStatCard}>
                            <View style={[styles.weightStatIcon, { backgroundColor: '#FFCC001A' }]}>
                              <Package color="#FFCC00" size={20} />
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text style={styles.weightStatTitle}>O'rta yuklar (1-5t)</Text>
                              <Text style={styles.weightStatDesc}>{stats.orta.count} ta yetkazilgan</Text>
                            </View>
                            <Text style={styles.weightStatPrice}>
                              {stats.orta.total.toLocaleString('uz-UZ').replace(/,/g, ' ')} UZS
                            </Text>
                          </View>

                          <View style={styles.weightStatCard}>
                            <View style={[styles.weightStatIcon, { backgroundColor: '#FF3B301A' }]}>
                              <Package color="#FF3B30" size={20} />
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text style={styles.weightStatTitle}>Og'ir yuklar (5+t)</Text>
                              <Text style={styles.weightStatDesc}>{stats.ogir.count} ta yetkazilgan</Text>
                            </View>
                            <Text style={styles.weightStatPrice}>
                              {stats.ogir.total.toLocaleString('uz-UZ').replace(/,/g, ' ')} UZS
                            </Text>
                          </View>
                        </>
                      );
                    })()}
                  </View>
                </View>

                {/* 4. DRIVER REVIEWS FROM CLIENTS */}
                <View style={{ marginBottom: 24 }}>
                  <Text style={styles.dashboardSectionTitle}>Mijozlar sharhlari</Text>
                  <View style={{ gap: 12 }}>
                    {(() => {
                      const realReviews = acceptedCargoes.filter(c => c.reviewText && c.reviewText.trim().length > 0);
                      
                      if (realReviews.length === 0) {
                        return (
                          <View style={{ padding: 20, alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 24, borderWidth: 1, borderColor: '#F2F2F7' }}>
                            <Text style={{ fontSize: 32, marginBottom: 8 }}>⭐️</Text>
                            <Text style={{ fontSize: 14, fontWeight: '700', color: '#1C1C1E', textAlign: 'center' }}>Hozircha sharhlar yo'q</Text>
                            <Text style={{ fontSize: 12, color: '#8E8E93', textAlign: 'center', marginTop: 4 }}>Siz topshirgan yuklar bo'yicha mijozlar sharhlari shu yerda ko'rinadi.</Text>
                          </View>
                        );
                      }

                      return realReviews.map((cargo) => (
                        <View key={cargo.id} style={styles.reviewCard}>
                          <View style={styles.reviewHeader}>
                            <View style={styles.reviewAvatar}>
                              <Text style={{ fontSize: 16 }}>{cargo.reviewIsAnonymous ? '🕵️' : '👤'}</Text>
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text style={styles.reviewAuthor}>
                                {cargo.reviewIsAnonymous ? 'Anonim mijoz' : cargo.clientName}
                              </Text>
                              <Text style={styles.reviewDate}>{cargo.date || 'Yaqinda'}</Text>
                            </View>
                            <View style={styles.reviewStars}>
                              {[1, 2, 3, 4, 5].map(s => (
                                <Star 
                                  key={s} 
                                  color={s <= (cargo.reviewRating || 5) ? '#FFCC00' : '#E5E5EA'} 
                                  size={14} 
                                  fill={s <= (cargo.reviewRating || 5) ? '#FFCC00' : 'none'} 
                                />
                              ))}
                            </View>
                          </View>
                          <Text style={styles.reviewText}>{cargo.reviewText}</Text>
                          <Text style={{ fontSize: 11, color: '#8E8E93', fontWeight: '500', marginTop: 8, fontStyle: 'italic' }}>
                            Yuk toifasi: {cargo.type} ({cargo.routeFrom} ➔ {cargo.routeTo})
                          </Text>
                        </View>
                      ));
                    })()}
                  </View>
                </View>

              </View>
            ) : (
              /* USER SPECIAL DASHBOARD - COMPACT iOS PREMIUM HEADER & BONUS CENTER */
              <View style={{ flex: 1, paddingHorizontal: 12, paddingTop: 12 }}>

                {/* 1. ADVERTISING CAROUSEL BANNER SLIDER (Auto-rotating & Hand-swipeable) */}
                <View style={[styles.adSliderContainer, { height: 180, marginBottom: 24 }]}>
                  <ScrollView
                    ref={adSliderRef}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    onScroll={handleAdScroll}
                    scrollEventThrottle={16}
                    snapToInterval={adWidth}
                    decelerationRate="fast"
                    style={{ width: adWidth, height: 180 }}
                  >
                    {adSlides.map((slide) => (
                      <TouchableOpacity key={slide.id} activeOpacity={0.9} style={[styles.adSlide, { width: adWidth, height: 180, padding: 0, overflow: 'hidden', backgroundColor: '#E5E5EA', borderRadius: 24 }]}>
                        <Image 
                          source={slide.image} 
                          style={{ width: '100%', height: '100%', resizeMode: slide.resize }} 
                        />
                      </TouchableOpacity>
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
                          onPress={() => Alert.alert("Qo'ng'iroq", "Haydovchiga qo'ng'iroq qilish: +998 (90) 123-45-67")}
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
                    onPress={() => toggleOrderForm(true)}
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

                </View>

                {/* 3. ACTIVE LIVE CARGOES */}
                {myCreatedCargoes.filter(c => c.status !== 'delivered').length > 0 && (
                  <View style={{ marginBottom: 24 }}>
                    <Text style={styles.dashboardSectionTitle}>Faol yuklar</Text>
                    <View style={{ gap: 12 }}>
                      {myCreatedCargoes.filter(c => c.status !== 'delivered').map((cargo) => (
                        <View key={cargo.id} style={styles.clientLiveCargoCard}>
                          {renderCargoImageBanner(cargo)}

                          {/* Corner Status Tag */}
                          <View style={[
                            styles.cargoCornerTag,
                            { backgroundColor: cargo.status === 'accepted' ? '#E8F5E9' : '#FFF3E0', top: 12, right: 12 }
                          ]}>
                            <Text style={[
                              styles.cargoCornerTagText,
                              { color: cargo.status === 'accepted' ? '#2E7D32' : '#E65100' }
                            ]}>
                              {cargo.status === 'accepted' ? 'Tayyor' : 'Kutilmoqda'}
                            </Text>
                          </View>

                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                            <View style={[styles.liveCargoIconBox, { backgroundColor: '#F3E5F5', width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' }]}>
                              <Package color="#8E5BDC" size={20} />
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text style={[styles.liveCargoType, { fontSize: 16, fontWeight: '800', color: '#1C1C1E' }]} numberOfLines={1}>{cargo.type}</Text>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
                                <Package color="#8E8E93" size={14} />
                                <Text style={{ fontSize: 12, color: '#8E8E93', fontWeight: '500' }}>Toifa: {cargo.weight || 'Yengil'}</Text>
                              </View>
                            </View>
                          </View>

                          {/* Route Info */}
                          <View style={{ backgroundColor: '#F8F9FC', padding: 12, borderRadius: 12, gap: 8, marginBottom: 12 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                              <MapPin color="#8E5BDC" size={16} />
                              <Text style={{ fontSize: 13, color: '#1C1C1E', fontWeight: '500', flex: 1 }} numberOfLines={1}>
                                <Text style={{ color: '#8E8E93', fontWeight: '600' }}>Qayerdan: </Text>{cargo.routeFrom}
                              </Text>
                            </View>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                              <MapPin color="#FF9500" size={16} />
                              <Text style={{ fontSize: 13, color: '#1C1C1E', fontWeight: '500', flex: 1 }} numberOfLines={1}>
                                <Text style={{ color: '#8E8E93', fontWeight: '600' }}>Qayerga: </Text>{cargo.routeTo}
                              </Text>
                            </View>
                          </View>

                          {/* Phones and Price Row */}
                          <View style={{ gap: 6, marginBottom: 12 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                              <Phone color="#8E5BDC" size={14} />
                              <Text style={{ fontSize: 12, color: '#555557', fontWeight: '500' }}>
                                Mijoz: {formatPhoneNumber(cargo.ownerPhone)}
                              </Text>
                            </View>
                            {cargo.recipientPhone ? (
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <Phone color="#5856D6" size={14} />
                                <Text style={{ fontSize: 12, color: '#555557', fontWeight: '500' }}>
                                  Qabul qiluvchi: {formatPhoneNumber(cargo.recipientPhone)}
                                </Text>
                              </View>
                            ) : null}
                          </View>

                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                            <Text style={{ fontSize: 13, color: '#8E8E93', fontWeight: '500' }}>Taklif narxi:</Text>
                            <Text style={{ fontSize: 18, fontWeight: '800', color: '#1C1C1E' }}>{cargo.price}</Text>
                          </View>

                          {/* Contact Actions for Active Cargo */}
                          <View style={{ flexDirection: 'row', gap: 8, marginTop: 4, paddingTop: 12, borderTopWidth: 1, borderColor: '#F2F2F7' }}>
                            <TouchableOpacity 
                              style={{ flex: 1, backgroundColor: '#F2F2F7', paddingVertical: 12, borderRadius: 12, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 6 }}
                              onPress={() => Alert.alert('Qo\'ng\'iroq', `Haydovchiga qo'ng'iroq qilinmoqda: ${cargo.driverPhone || 'Hali haydovchi qabul qilmagan'}`)}
                              activeOpacity={0.8}
                            >
                              <Phone color="#8E5BDC" size={16} />
                              <Text style={{ fontSize: 13, fontWeight: '600', color: '#1C1C1E' }}>Qo'ng'iroq</Text>
                            </TouchableOpacity>
                            <TouchableOpacity 
                              style={{ flex: 1, backgroundColor: '#8E5BDC', paddingVertical: 12, borderRadius: 12, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 6 }}
                              activeOpacity={0.8}
                              onPress={() => handleStartChat(cargo)}
                            >
                              <MessageCircle color="#FFFFFF" size={16} />
                              <Text style={{ fontSize: 13, fontWeight: '600', color: '#FFFFFF' }}>Chat</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                {/* 4. LOAD UZ APP ADVANTAGES GRID */}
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

        {/* CUSTOM ANIMATED ORDER MODAL */}
        {!isDriver && (
          <Modal
            visible={showOrderForm}
            transparent={true}
            animationType="none"
            statusBarTranslucent={true}
            onRequestClose={() => toggleOrderForm(false)}
          >
            <Animated.View 
              style={[
                styles.fullScreenSettings, 
                { transform: [{ translateY: orderSlideAnim }], backgroundColor: '#F8F9FC' }
              ]}
            >
              <KeyboardAvoidingView 
                behavior={Platform.OS === 'ios' ? 'padding' : undefined} 
                keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
                style={{ flex: 1 }}
              >
                <ScrollView 
                  ref={orderFormScrollRef}
                  scrollEnabled={true}
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 16, paddingTop: insets.top + 16, paddingBottom: 120 }}
                  keyboardShouldPersistTaps="handled"
                >
                  <View style={{ marginBottom: 8, alignItems: 'flex-start' }}>
                    <TouchableOpacity style={styles.headerBackBtnIconOnly} activeOpacity={0.7} onPress={() => toggleOrderForm(false)}>
                      <X color="#4B0082" size={28} />
                    </TouchableOpacity>
                  </View>

                  <View style={{ marginBottom: 20 }}>
                    <Text style={styles.pageTitle}>Yangi yuk buyurtmasi</Text>
                    <Text style={styles.pageSubtitle}>Yuk tafsilotlari va yo'nalishini kiriting</Text>
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Sizning ism familiyangiz</Text>
                    <TextInput 
                      style={[styles.formInput, { backgroundColor: '#E5E5EA', color: '#8E8E93', fontWeight: 'bold' }]}
                      value={`${userData?.firstName || ''} ${userData?.lastName || ''}`.trim() || 'Mijoz'}
                      editable={false}
                      selectTextOnFocus={false}
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Qayerdan (Viloyat, shahar)</Text>
                    <TouchableOpacity 
                      style={[styles.formInput, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}
                      onPress={() => {
                        const nextVal = !showFromCityDropdown;
                        setShowFromCityDropdown(nextVal);
                        setShowToCityDropdown(false);
                        if (nextVal) {
                          setFromCityDropdownMode('regions');
                          setSelectedFromRegion('');
                          setTimeout(() => {
                            fromCityScrollRef.current?.scrollTo({ y: 0, animated: false });
                          }, 50);
                        }
                      }}
                      activeOpacity={0.7}
                    >
                      <Text style={{ color: fromCity ? '#1C1C1E' : '#C7C7CC', fontSize: 16 }}>
                        {fromCity || 'Qayerdan yuklanadi?'}
                      </Text>
                      <ChevronDown color="#C7C7CC" size={20} />
                    </TouchableOpacity>

                    {showFromCityDropdown && (
                      <View style={styles.dropdownContainer}>
                        <ScrollView 
                          ref={fromCityScrollRef}
                          style={{ maxHeight: 240 }} 
                          nestedScrollEnabled={true} 
                          keyboardShouldPersistTaps="handled"
                        >
                          {fromCityDropdownMode === 'regions' ? (
                            REGIONS.map((region) => (
                              <TouchableOpacity 
                                key={region}
                                style={styles.dropdownItem}
                                onPress={() => {
                                  setSelectedFromRegion(region);
                                  setFromCityDropdownMode('districts');
                                  setTimeout(() => {
                                    fromCityScrollRef.current?.scrollTo({ y: 0, animated: false });
                                  }, 50);
                                }}
                              >
                                <Text style={styles.dropdownItemText}>{region}</Text>
                                <ChevronRight color="#C7C7CC" size={16} />
                              </TouchableOpacity>
                            ))
                          ) : (
                            <>
                              <TouchableOpacity 
                                style={[styles.dropdownItem, { backgroundColor: '#F2F2F7', borderBottomWidth: 1, borderBottomColor: '#E5E5EA' }]}
                                onPress={() => {
                                  setFromCityDropdownMode('regions');
                                  setSelectedFromRegion('');
                                  setTimeout(() => {
                                    fromCityScrollRef.current?.scrollTo({ y: 0, animated: false });
                                  }, 50);
                                }}
                              >
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                  <ArrowLeft color="#4B0082" size={18} style={{ marginRight: 8 }} />
                                  <Text style={[styles.dropdownItemText, { color: '#4B0082', fontWeight: 'bold' }]}>Orqaga (Viloyatlar)</Text>
                                </View>
                              </TouchableOpacity>
                              {(DISTRICTS_MAP[selectedFromRegion] || []).map((district) => {
                                const fullVal = `${selectedFromRegion}, ${district}`;
                                return (
                                  <TouchableOpacity 
                                    key={district}
                                    style={styles.dropdownItem}
                                    onPress={() => {
                                      setFromCity(fullVal);
                                      setShowFromCityDropdown(false);
                                    }}
                                  >
                                    <Text style={styles.dropdownItemText}>{district}</Text>
                                    {fromCity === fullVal && <CheckCircle2 color="#4B0082" size={18} />}
                                  </TouchableOpacity>
                                );
                              })}
                            </>
                          )}
                        </ScrollView>
                      </View>
                    )}
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Qayerga (Viloyat, shahar)</Text>
                    <TouchableOpacity 
                      style={[styles.formInput, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}
                      onPress={() => {
                        const nextVal = !showToCityDropdown;
                        setShowToCityDropdown(nextVal);
                        setShowFromCityDropdown(false);
                        if (nextVal) {
                          setToCityDropdownMode('regions');
                          setSelectedToRegion('');
                          setTimeout(() => {
                            toCityScrollRef.current?.scrollTo({ y: 0, animated: false });
                          }, 50);
                        }
                      }}
                      activeOpacity={0.7}
                    >
                      <Text style={{ color: toCity ? '#1C1C1E' : '#C7C7CC', fontSize: 16 }}>
                        {toCity || 'Qayerga yetkaziladi?'}
                      </Text>
                      <ChevronDown color="#C7C7CC" size={20} />
                    </TouchableOpacity>

                    {showToCityDropdown && (
                      <View style={styles.dropdownContainer}>
                        <ScrollView 
                          ref={toCityScrollRef}
                          style={{ maxHeight: 240 }} 
                          nestedScrollEnabled={true} 
                          keyboardShouldPersistTaps="handled"
                        >
                          {toCityDropdownMode === 'regions' ? (
                            REGIONS.map((region) => (
                              <TouchableOpacity 
                                key={region}
                                style={styles.dropdownItem}
                                onPress={() => {
                                  setSelectedToRegion(region);
                                  setToCityDropdownMode('districts');
                                  setTimeout(() => {
                                    toCityScrollRef.current?.scrollTo({ y: 0, animated: false });
                                  }, 50);
                                }}
                              >
                                <Text style={styles.dropdownItemText}>{region}</Text>
                                <ChevronRight color="#C7C7CC" size={16} />
                              </TouchableOpacity>
                            ))
                          ) : (
                            <>
                              <TouchableOpacity 
                                style={[styles.dropdownItem, { backgroundColor: '#F2F2F7', borderBottomWidth: 1, borderBottomColor: '#E5E5EA' }]}
                                onPress={() => {
                                  setToCityDropdownMode('regions');
                                  setSelectedToRegion('');
                                  setTimeout(() => {
                                    toCityScrollRef.current?.scrollTo({ y: 0, animated: false });
                                  }, 50);
                                }}
                              >
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                  <ArrowLeft color="#4B0082" size={18} style={{ marginRight: 8 }} />
                                  <Text style={[styles.dropdownItemText, { color: '#4B0082', fontWeight: 'bold' }]}>Orqaga (Viloyatlar)</Text>
                                </View>
                              </TouchableOpacity>
                              {(DISTRICTS_MAP[selectedToRegion] || []).map((district) => {
                                const fullVal = `${selectedToRegion}, ${district}`;
                                return (
                                  <TouchableOpacity 
                                    key={district}
                                    style={styles.dropdownItem}
                                    onPress={() => {
                                      setToCity(fullVal);
                                      setShowToCityDropdown(false);
                                    }}
                                  >
                                    <Text style={styles.dropdownItemText}>{district}</Text>
                                    {toCity === fullVal && <CheckCircle2 color="#4B0082" size={18} />}
                                  </TouchableOpacity>
                                );
                              })}
                            </>
                          )}
                        </ScrollView>
                      </View>
                    )}
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Mijoz telefon raqami</Text>
                    <TextInput 
                      style={styles.formInput}
                      placeholder="Masalan: +998 90 123 45 67"
                      placeholderTextColor="#C7C7CC"
                      value={clientPhone}
                      onChangeText={(val) => setClientPhone(formatPhoneInput(val))}
                      onFocus={() => {
                        if (!clientPhone) {
                          setClientPhone('+998');
                        }
                      }}
                      keyboardType="phone-pad"
                      maxLength={17}
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Yukni qabul qiluvchining telefon raqami</Text>
                    <TextInput 
                      style={styles.formInput}
                      placeholder="Masalan: +998 90 765 43 21"
                      placeholderTextColor="#C7C7CC"
                      value={recipientPhone}
                      onChangeText={(val) => setRecipientPhone(formatPhoneInput(val))}
                      onFocus={() => {
                        if (!recipientPhone) {
                          setRecipientPhone('+998');
                        }
                      }}
                      keyboardType="phone-pad"
                      maxLength={17}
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
                    <Text style={styles.inputLabel}>Yuk toifasi (Og'irlik darajasi)</Text>
                    <TouchableOpacity 
                      style={[styles.formInput, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}
                      onPress={() => {
                        setShowCargoCategoryDropdown(!showCargoCategoryDropdown);
                        setShowFromCityDropdown(false);
                        setShowToCityDropdown(false);
                      }}
                      activeOpacity={0.7}
                    >
                      <Text style={{ color: cargoWeightCategory ? '#1C1C1E' : '#C7C7CC', fontSize: 16 }}>
                        {cargoWeightCategory || 'Toifani tanlang'}
                      </Text>
                      <ChevronDown color="#C7C7CC" size={20} />
                    </TouchableOpacity>

                    {showCargoCategoryDropdown && (
                      <View style={styles.dropdownContainer}>
                        <TouchableOpacity 
                          style={styles.dropdownItem}
                          onPress={() => { setCargoWeightCategory('Yengil'); setShowCargoCategoryDropdown(false); }}
                        >
                          <Package color="#4B0082" size={20} style={{ marginRight: 12 }} />
                          <Text style={styles.dropdownItemText}>Yengil yuk (0-1 tonna)</Text>
                          {cargoWeightCategory === 'Yengil' && <CheckCircle2 color="#34C759" size={20} />}
                        </TouchableOpacity>
                        <TouchableOpacity 
                          style={styles.dropdownItem}
                          onPress={() => { setCargoWeightCategory('O\'rta'); setShowCargoCategoryDropdown(false); }}
                        >
                          <Package color="#FF9500" size={20} style={{ marginRight: 12 }} />
                          <Text style={styles.dropdownItemText}>O'rta yuk (1-5 tonna)</Text>
                          {cargoWeightCategory === 'O\'rta' && <CheckCircle2 color="#34C759" size={20} />}
                        </TouchableOpacity>
                        <TouchableOpacity 
                          style={[styles.dropdownItem, { borderBottomWidth: 0 }]}
                          onPress={() => { setCargoWeightCategory('Og\'ir'); setShowCargoCategoryDropdown(false); }}
                        >
                          <Package color="#FF3B30" size={20} style={{ marginRight: 12 }} />
                          <Text style={styles.dropdownItemText}>Og'ir yuk (5+ tonna)</Text>
                          {cargoWeightCategory === 'Og\'ir' && <CheckCircle2 color="#34C759" size={20} />}
                        </TouchableOpacity>
                      </View>
                    )}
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
                    />
                  </View>

                  {/* Cargo Images Upload Section */}
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Yuk rasmlarini qo'shish ({selectedImages.length}/4)</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8, marginBottom: 12 }}>
                      <TouchableOpacity 
                        style={{
                          width: 80,
                          height: 80,
                          borderRadius: 16,
                          borderWidth: 1.5,
                          borderColor: '#E5E5EA',
                          borderStyle: 'dashed',
                          justifyContent: 'center',
                          alignItems: 'center',
                          backgroundColor: '#F8F9FC',
                        }}
                        onPress={handlePickCargoImage}
                        activeOpacity={0.7}
                      >
                        <Camera color="#8E5BDC" size={24} />
                        <Text style={{ fontSize: 9, color: '#8E8E93', marginTop: 4, fontWeight: '600', textAlign: 'center' }}>Rasm qo'shish</Text>
                      </TouchableOpacity>

                      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                        {selectedImages.map((uri, index) => (
                          <View key={index} style={{ width: 80, height: 80, borderRadius: 16, overflow: 'hidden', position: 'relative' }}>
                            <Image source={{ uri }} style={{ width: '100%', height: '100%' }} />
                            <TouchableOpacity 
                              style={{
                                position: 'absolute',
                                top: 4,
                                right: 4,
                                width: 20,
                                height: 20,
                                borderRadius: 10,
                                backgroundColor: 'rgba(0,0,0,0.5)',
                                justifyContent: 'center',
                                alignItems: 'center',
                              }}
                              onPress={() => setSelectedImages(prev => prev.filter((_, i) => i !== index))}
                              activeOpacity={0.7}
                            >
                              <X color="#FFFFFF" size={12} strokeWidth={3} />
                            </TouchableOpacity>
                          </View>
                        ))}
                      </ScrollView>
                    </View>
                  </View>

                  <TouchableOpacity style={styles.iosPremiumSubmitBtn} onPress={handleCreateOrder} activeOpacity={0.8}>
                    <LinearGradient 
                      colors={['#4B0082', '#5856D6']} 
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={{ borderRadius: 16, position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} 
                    />
                    <PlusCircle color="#FFFFFF" size={22} style={{ marginRight: 8 }} />
                    <Text style={styles.iosPremiumSubmitText}>Yuk buyurtmasini yaratish</Text>
                  </TouchableOpacity>
                </ScrollView>
              </KeyboardAvoidingView>
            </Animated.View>
          </Modal>
        )}

        {activeTab === 'Cargoes' && isDriver && (
          <ScrollView 
            contentContainerStyle={styles.scrollContainer} 
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Centered header content aligned with action buttons */}
            <View style={{ alignItems: 'center', marginTop: 16, marginBottom: 8, paddingHorizontal: 16 }}>
              <Text style={[styles.pageTitle, { textAlign: 'center', fontSize: 24, fontWeight: '900' }]}>Faol yuklar tasmasi</Text>
              <Text style={[styles.pageSubtitle, { textAlign: 'center', fontSize: 13, color: '#8E8E93', marginTop: 4, fontWeight: '500' }]}>O'zingizga mos yukni tanlab, qabul qiling</Text>
            </View>

            {/* Horizontal Filter: Hammasi, Yengil, O'rta, Og'ir */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingBottom: 16 }}>
              {['Hammasi', 'Yengil', 'O\'rta', 'Og\'ir'].map((cat) => {
                const isActive = driverCargoesFilter === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setDriverCargoesFilter(cat as any)}
                    activeOpacity={0.7}
                    style={{
                      paddingHorizontal: 18,
                      paddingVertical: 10,
                      borderRadius: 20,
                      backgroundColor: isActive ? '#8E5BDC' : '#F2F2F7',
                    }}
                  >
                    <Text style={{
                      color: isActive ? '#FFFFFF' : '#8E8E93',
                      fontWeight: '700',
                      fontSize: 14
                    }}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {(() => {
              const filteredCargoesList = cargoes.filter(cargo => {
                if (driverCargoesFilter === 'Hammasi') return true;
                const cWeight = cargo.weight || '';
                if (cWeight !== 'Yengil' && cWeight !== 'O\'rta' && cWeight !== 'Og\'ir') {
                  return driverCargoesFilter === 'Yengil'; // default legacy cargoes to Yengil
                }
                return cWeight === driverCargoesFilter;
              });

              if (filteredCargoesList.length === 0) {
                return (
                  <View style={styles.emptyContainer}>
                    <Package color="#C7C7CC" size={70} strokeWidth={1} />
                    <Text style={styles.emptyTitle}>Hozircha bo'sh yuklar yo'q</Text>
                    <Text style={styles.emptySubtitle}>Yangi yuk e'lon qilinishini kuting.</Text>
                  </View>
                );
              }

              return (
                <View style={{ gap: 12, paddingHorizontal: 12 }}>
                  {filteredCargoesList.map((cargo) => {
                    // Set color according to weight class
                    const isLight = cargo.weight === 'Yengil' || (!cargo.weight || (cargo.weight !== 'O\'rta' && cargo.weight !== 'Og\'ir'));
                    const isMedium = cargo.weight === 'O\'rta';
                    
                    const tagBg = isLight ? '#E8F5E9' : isMedium ? '#FFF9E6' : '#FFEBEE';
                    const tagColor = isLight ? '#34C759' : isMedium ? '#FFCC00' : '#FF3B30';
                    const displayWeight = cargo.weight || 'Yengil';

                      return (
                        <View key={cargo.id} style={[styles.cargoCard, { padding: 16, borderRadius: 24, borderWidth: 1, borderColor: '#EFEFF4', backgroundColor: '#FFFFFF', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.02, shadowRadius: 10 }]}>
                          {renderCargoImageBanner(cargo)}

                          {/* Custom Weight Tag */}
                          <View style={{ alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, backgroundColor: tagBg, marginBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                            <Package color={tagColor} size={12} />
                            <Text style={{ color: tagColor, fontSize: 11, fontWeight: '800', textTransform: 'uppercase' }}>{displayWeight}</Text>
                          </View>

                          <View style={styles.cargoHeader}>
                            <View style={[styles.cargoIconBox, { backgroundColor: '#F3E5F5', width: 44, height: 44, borderRadius: 14, justifyContent: 'center', alignItems: 'center' }]}>
                              <Package color="#8E5BDC" size={24} />
                            </View>
                            <View style={{ flex: 1, marginLeft: 12 }}>
                              <Text style={[styles.cargoType, { fontSize: 16, fontWeight: '800', color: '#1C1C1E' }]}>{cargo.type}</Text>
                              <Text style={{ fontSize: 13, color: '#8E5BDC', fontWeight: '800', marginTop: 2 }}>
                                {`${cargo.clientFirstName || ''} ${cargo.clientLastName || ''}`.trim() || 'Mijoz'}
                              </Text>
                              <Text style={[styles.cargoDate, { fontSize: 11, color: '#8E8E93', fontWeight: '500', marginTop: 2 }]}>{cargo.date}</Text>
                            </View>
                            <TouchableOpacity 
                              style={{ padding: 10, backgroundColor: '#FFEBEE', borderRadius: 12 }}
                              onPress={() => Alert.alert('Shikoyat', 'Bu yuk bo\'yicha administratorga shikoyat yuborish')}
                            >
                              <ShieldCheck color="#FF3B30" size={18} />
                            </TouchableOpacity>
                          </View>

                          <View style={[styles.routeContainer, { marginTop: 16, marginBottom: 16, backgroundColor: '#F8F9FC', padding: 12, borderRadius: 12 }]}>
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

                          {/* Customer & Recipient Phones Info */}
                          <View style={{ gap: 6, marginBottom: 16, paddingHorizontal: 4 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                              <Phone color="#8E5BDC" size={14} />
                              <Text style={{ fontSize: 12, color: '#555557', fontWeight: '500' }}>
                                Mijoz: {formatPhoneNumber(cargo.ownerPhone)}
                              </Text>
                            </View>
                            {cargo.recipientPhone ? (
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <Phone color="#5856D6" size={14} />
                                <Text style={{ fontSize: 12, color: '#555557', fontWeight: '500' }}>
                                  Qabul qiluvchi: {formatPhoneNumber(cargo.recipientPhone)}
                                </Text>
                              </View>
                            ) : null}
                          </View>

                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                            <Text style={{ fontSize: 13, color: '#8E8E93' }}>Taklif narxi:</Text>
                            <Text style={{ fontSize: 18, fontWeight: '800', color: '#1C1C1E' }}>{cargo.price}</Text>
                          </View>

                          <View style={{ flexDirection: 'row', gap: 8 }}>
                            <TouchableOpacity 
                              style={{ flex: 1, backgroundColor: '#E8E2F6', borderRadius: 12, paddingVertical: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }}
                              onPress={() => Alert.alert('Qo\'ng\'iroq', `Mijozga qo'ng'iroq qilinmoqda: ${cargo.ownerPhone}`)}
                            >
                              <Phone color="#8E5BDC" size={18} />
                            </TouchableOpacity>
                            <TouchableOpacity 
                              style={{ flex: 1, backgroundColor: '#8E5BDC', borderRadius: 12, paddingVertical: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }}
                              onPress={() => handleStartChat(cargo)}
                            >
                              <MessageCircle color="#FFFFFF" size={18} />
                            </TouchableOpacity>
                            <TouchableOpacity 
                              style={{ flex: 2, borderRadius: 12, overflow: 'hidden' }}
                              onPress={() => {
                                setSelectedCargoForOffer(cargo);
                                setIsOfertaChecked(false);
                                setOfertaModalVisible(true);
                              }}
                              activeOpacity={0.8}
                            >
                              <LinearGradient colors={['#32D74B', '#28B446']} style={{ flex: 1, paddingVertical: 12, justifyContent: 'center', alignItems: 'center' }}>
                                <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '600' }}>Qabul qilish</Text>
                              </LinearGradient>
                            </TouchableOpacity>
                          </View>
                        </View>
                      );
                  })}
                </View>
              );
            })()}

            <View style={{ height: 120 }} />
          </ScrollView>
        )}

        {/* TAB 3: ACCEPTED CARGOES (Drivers only) */}
        {activeTab === 'MyCargoes' && isDriver && (
          <ScrollView 
            contentContainerStyle={styles.scrollContainer} 
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            <Text style={styles.pageTitle}>Qabul qilingan yuklarim</Text>
            <Text style={styles.pageSubtitle}>Yo'ldagi faol va yakunlangan yuklaringizni kuzatib boring</Text>

            {/* Premium 4-way Segmented Control (matching Client style) */}
            {/* Premium 4-way Segmented Control (matching Client style) */}
            <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16, backgroundColor: '#FFFFFF', zIndex: 10 }}>
              <View 
                style={styles.segmentedControlFourWay}
                onLayout={(e) => {
                  const { width: layoutWidth } = e.nativeEvent.layout;
                  setFourWayContainerWidth(layoutWidth);
                }}
              >
                {fourWayContainerWidth > 0 && (
                  <Animated.View style={[
                    styles.segmentedActiveBgFourWay, 
                    { 
                      width: (fourWayContainerWidth - 6) / 4,
                      transform: [{
                        translateX: myAcceptedSegmentAnim.interpolate({
                          inputRange: [0, 1, 2, 3],
                          outputRange: [0, (fourWayContainerWidth - 6) / 4, ((fourWayContainerWidth - 6) / 4) * 2, ((fourWayContainerWidth - 6) / 4) * 3]
                        })
                      }] 
                    }
                  ]} />
                )}
                {['Hammasi', 'Yengil', 'O\'rta', 'Og\'ir'].map((tab, index) => (
                  <TouchableOpacity 
                    key={tab} 
                    style={styles.segmentBtnFourWay}
                    activeOpacity={1}
                    onPress={() => {
                      setMyAcceptedFilter(tab as any);
                      Animated.spring(myAcceptedSegmentAnim, {
                        toValue: index,
                        useNativeDriver: true,
                        friction: 8,
                        tension: 60,
                      }).start();
                    }}
                  >
                    <Text style={[
                      styles.segmentBtnTextFourWay, 
                      { color: myAcceptedFilter === tab ? '#FFFFFF' : '#8E8E93', fontSize: 13 }
                    ]}>
                      {tab}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {(() => {
              const filteredList = acceptedCargoes.filter(cargo => {
                if (myAcceptedFilter === 'Hammasi') return true;
                const cWeight = cargo.weight || '';
                if (cWeight !== 'Yengil' && cWeight !== 'O\'rta' && cWeight !== 'Og\'ir') {
                  return myAcceptedFilter === 'Yengil'; // default fallback
                }
                return cWeight === myAcceptedFilter;
              });

              if (filteredList.length === 0) {
                return (
                  <View style={styles.emptyContainer}>
                    <Navigation color="#C7C7CC" size={70} strokeWidth={1} />
                    <Text style={styles.emptyTitle}>Faol safarlar yo'q</Text>
                    <Text style={styles.emptySubtitle}>Ushbu toifaga mos safarlar topilmadi.</Text>
                  </View>
                );
              }

              return filteredList.map((cargo) => {
                const isLight = cargo.weight === 'Yengil' || (!cargo.weight || (cargo.weight !== 'O\'rta' && cargo.weight !== 'Og\'ir'));
                const isMedium = cargo.weight === 'O\'rta';
                const tagBg = isLight ? '#E8F5E9' : isMedium ? '#FFF9E6' : '#FFEBEE';
                const tagColor = isLight ? '#34C759' : isMedium ? '#FFCC00' : '#FF3B30';
                const displayWeight = cargo.weight || 'Yengil';

                if (cargo.status === 'delivered') {
                  // Beautiful completed cargo design card
                  return (
                    <View key={cargo.id} style={[styles.acceptedCard, { borderColor: '#34C759', borderWidth: 1.5, backgroundColor: '#FFFFFF', padding: 18, borderRadius: 24, shadowColor: '#34C759', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.05, shadowRadius: 12 }]}>
                      {renderCargoImageBanner(cargo)}
                      
                      {/* Top Header Row with Status Tag */}
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1, marginRight: 12 }}>
                          <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: '#E8F5E9', justifyContent: 'center', alignItems: 'center' }}>
                            <CheckCircle2 color="#34C759" size={18} />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 16, fontWeight: '800', color: '#1C1C1E' }} numberOfLines={1}>{cargo.type}</Text>
                            <Text style={{ fontSize: 11, color: '#8E8E93', fontWeight: '500', marginTop: 1 }}>{cargo.date}</Text>
                          </View>
                        </View>
                        <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, backgroundColor: '#E8F5E9' }}>
                          <Text style={{ color: '#34C759', fontSize: 10, fontWeight: '800' }}>✓ YETKAZILDI</Text>
                        </View>
                      </View>

                      {/* Route Path Indicator Container */}
                      <View style={[styles.routeContainer, { marginVertical: 12, backgroundColor: '#F8F9FC', padding: 12, borderRadius: 12 }]}>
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

                      {/* Weight and Price Info Grid */}
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#F8F9FC', paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, marginBottom: 14 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Package color="#8E8E93" size={16} />
                          <View>
                            <Text style={{ fontSize: 10, color: '#8E8E93', fontWeight: '600' }}>YUK HAJMI</Text>
                            <Text style={{ fontSize: 13, fontWeight: '700', color: '#1C1C1E', marginTop: 2 }}>{displayWeight}</Text>
                          </View>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                          <Text style={{ fontSize: 10, color: '#8E8E93', fontWeight: '600' }}>TO'LANGAN NARX</Text>
                          <Text style={{ fontSize: 15, fontWeight: '800', color: '#34C759', marginTop: 2 }}>{cargo.price}</Text>
                        </View>
                      </View>

                      {/* Separator line */}
                      <View style={{ height: 1, backgroundColor: '#E5E5EA', marginVertical: 8 }} />

                      {/* Split Customer & Driver Names and Contact Info */}
                      <View style={{ gap: 10, marginTop: 4 }}>
                        {/* 1. Customer (Buyurtma beruvchi) Details */}
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 11, color: '#8E8E93', fontWeight: '600' }}>BUYURTMA BERUVCHI (MIJOZ)</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                              <User color="#1C1C1E" size={14} />
                              <Text style={{ fontSize: 13, fontWeight: '700', color: '#1C1C1E' }}>{cargo.clientName || 'Mijoz'}</Text>
                            </View>
                          </View>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                            <Phone color="#8E5BDC" size={12} />
                            <Text style={{ fontSize: 12, fontWeight: '600', color: '#8E5BDC' }}>{formatPhoneNumber(cargo.ownerPhone)}</Text>
                          </View>
                        </View>

                        {/* Recipient Phone Details if present */}
                        {cargo.recipientPhone ? (
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                            <View style={{ flex: 1 }}>
                              <Text style={{ fontSize: 11, color: '#8E8E93', fontWeight: '600' }}>QABUL QILUVCHI</Text>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                                <User color="#1C1C1E" size={14} />
                                <Text style={{ fontSize: 13, fontWeight: '700', color: '#1C1C1E' }}>Qabul qiluvchi</Text>
                              </View>
                            </View>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                              <Phone color="#5856D6" size={12} />
                              <Text style={{ fontSize: 12, fontWeight: '600', color: '#5856D6' }}>{formatPhoneNumber(cargo.recipientPhone)}</Text>
                            </View>
                          </View>
                        ) : null}

                        {/* 2. Driver (Yetkazib beruvchi) Details */}
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 11, color: '#8E8E93', fontWeight: '600' }}>ETKAZIB BERUVCHI (HAYDOVCHI)</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                              <Car color="#1C1C1E" size={14} />
                              <Text style={{ fontSize: 13, fontWeight: '700', color: '#1C1C1E' }}>{cargo.driverName || 'Siz'}</Text>
                            </View>
                          </View>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                            <Phone color="#5856D6" size={12} />
                            <Text style={{ fontSize: 12, fontWeight: '600', color: '#5856D6' }}>{formatPhoneNumber(cargo.driverPhone)}</Text>
                          </View>
                        </View>
                      </View>
                    </View>
                  );
                }

                // If transit or pending client confirmation (active statuses)
                return (
                  <View key={cargo.id} style={styles.acceptedCard}>
                    {renderCargoImageBanner(cargo)}
                    
                    <View style={styles.acceptedHeader}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Package color="#8E5BDC" size={18} />
                        <Text style={styles.acceptedType}>{cargo.type}</Text>
                      </View>
                      <View style={[
                        styles.statusBadge, 
                        { 
                          backgroundColor: 
                            cargo.status === 'delivered_pending_confirm' ? '#FFF3E0' : '#E3F2FD' 
                        }
                      ]}>
                        <Text style={[
                          styles.statusBadgeText, 
                          { 
                            color: 
                              cargo.status === 'delivered_pending_confirm' ? '#E65100' : '#0D47A1' 
                          }
                        ]}>
                          {
                            cargo.status === 'delivered_pending_confirm' ? 'KUTILMOQDA ⏳' : 'YO\'LDA 🚚'
                          }
                        </Text>
                      </View>
                    </View>
                    
                    <View style={[styles.routeContainer, { marginVertical: 12, backgroundColor: '#F8F9FC', padding: 12, borderRadius: 12 }]}>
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

                    {/* Customer details card block */}
                    <View style={styles.customerBox}>
                      <Text style={styles.customerTitle}>Mijoz ma'lumotlari:</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                        <User color="#8E8E93" size={14} />
                        <Text style={styles.customerDetail}>Ism: {cargo.clientName || 'Mijoz'}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                        <Phone color="#8E8E93" size={14} />
                        <Text style={styles.customerDetail}>Tel: {formatPhoneNumber(cargo.ownerPhone)}</Text>
                      </View>
                      {cargo.recipientPhone ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                          <Phone color="#5856D6" size={14} />
                          <Text style={styles.customerDetail}>Qabul qiluvchi tel: {formatPhoneNumber(cargo.recipientPhone)}</Text>
                        </View>
                      ) : null}
                    </View>

                    {cargo.status === 'delivered_pending_confirm' ? (
                      <View style={{ backgroundColor: '#FFF3E0', borderRadius: 12, padding: 12, marginTop: 12, borderWidth: 1, borderColor: '#FFE0B2', alignItems: 'center' }}>
                        <Text style={{ color: '#E65100', fontWeight: '700', fontSize: 13, textAlign: 'center' }}>
                          ⏳ Yuk topshirildi! Mijoz "Qabul qildim" deb tasdiqlashi kutilmoqda.
                        </Text>
                      </View>
                    ) : (
                      <View style={{ gap: 10, marginTop: 12 }}>
                        {/* Row 1: Call and Chat side-by-side */}
                        <View style={{ flexDirection: 'row', gap: 10 }}>
                          <TouchableOpacity 
                            style={{ flex: 1, backgroundColor: '#E8E2F6', borderRadius: 14, paddingVertical: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 }} 
                            onPress={() => Alert.alert('Qo\'ng\'iroq', `Mijozga qo'ng'iroq qilinmoqda: ${cargo.ownerPhone}`)}
                            activeOpacity={0.8}
                          >
                            <Phone color="#8E5BDC" size={16} />
                            <Text style={{ color: '#8E5BDC', fontWeight: '700', fontSize: 13 }}>Bog'lanish</Text>
                          </TouchableOpacity>

                          <TouchableOpacity 
                            style={{ flex: 1, backgroundColor: '#8E5BDC1A', borderRadius: 14, paddingVertical: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 }} 
                            onPress={() => handleStartChat(cargo)}
                            activeOpacity={0.8}
                          >
                            <MessageCircle color="#8E5BDC" size={16} />
                            <Text style={{ color: '#8E5BDC', fontWeight: '700', fontSize: 13 }}>Chat xabari</Text>
                          </TouchableOpacity>
                        </View>

                        {/* Row 2: Large central premium gradient CTA button (shifted down to prevent cramming) */}
                        <TouchableOpacity 
                          style={{ borderRadius: 14, overflow: 'hidden' }}
                          onPress={() => handleDeliverCargo(cargo.id)}
                          activeOpacity={0.8}
                        >
                          <LinearGradient 
                            colors={['#32D74B', '#28B446']} 
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={{ paddingVertical: 14, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 }}
                          >
                            <CheckCircle2 color="#FFFFFF" size={18} />
                            <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 14, letterSpacing: 0.5 }}>Yukni topshirdim</Text>
                          </LinearGradient>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                );
              });
            })()}

            <View style={{ height: 120 }} />
          </ScrollView>
        )}

        {/* TAB 3: MY CARGOES (Client view) */}
        {activeTab === 'MyCargoes' && !isDriver && (
          <>
            <ScrollView 
              contentContainerStyle={{ paddingTop: 0, paddingBottom: 140 }} 
              showsVerticalScrollIndicator={false}
              onScroll={handleScroll}
              onScrollEndDrag={handleScrollEndDrag}
              scrollEventThrottle={16}
            >
            {/* Header Page Title Block with Back Button */}
            <View style={[styles.clientStickyHeader, { paddingTop: insets.top + 16, flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
              <TouchableOpacity style={styles.headerBackBtnIconOnly} activeOpacity={0.7} onPress={() => handleTabPress('Home')}>
                <ArrowLeft color="#8E5BDC" size={22} />
              </TouchableOpacity>
              <View style={{ flex: 1 }}>
                <Text style={styles.pageTitle}>Mening yuklarim</Text>
                <Text style={styles.pageSubtitle}>E'lon qilingan va yetkazilgan yuklaringiz</Text>
              </View>
            </View>

            {/* iOS Search Bar & Segmented Control */}
            <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16, backgroundColor: '#FFFFFF', zIndex: 10 }}>
              {/* Styled Uiverse Search Bar */}
              <View style={styles.iosSearchBar}>
                <TextInput 
                  style={styles.iosSearchInput}
                  placeholder="Qidirish..."
                  placeholderTextColor="#9C9C9C"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
                
                {/* Right side 'KBD' Badge */}
                <View style={styles.searchKbdBadge}>
                  <Search color="#9C9C9C" size={12} strokeWidth={2.5} style={{ marginRight: 2 }} />
                  <Text style={styles.searchKbdText}>K</Text>
                </View>
              </View>

              {/* Segmented Control */}
              <View style={styles.segmentedControl}>
                <Animated.View style={[
                  styles.segmentedActiveBg, 
                  { 
                    width: `${100 / 3}%`,
                    transform: [{
                      translateX: segmentAnim.interpolate({
                        inputRange: [0, 1, 2],
                        outputRange: [0, (width - 32 - 4) / 3, ((width - 32 - 4) / 3) * 2]
                      })
                    }] 
                  }
                ]} />
                {['Barcha', 'Faol', 'Tugallangan'].map((tab, index) => (
                  <TouchableOpacity 
                    key={tab} 
                    style={styles.segmentBtn}
                    activeOpacity={1}
                    onPress={() => {
                      setMyCargoesFilter(tab as any);
                      Animated.spring(segmentAnim, {
                        toValue: index,
                        useNativeDriver: true,
                        friction: 8,
                        tension: 60,
                      }).start();
                    }}
                  >
                    <Text style={[
                      styles.segmentBtnText, 
                      { color: myCargoesFilter === tab ? '#FFFFFF' : '#8E8E93' }
                    ]}>
                      {tab}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Secondary Filter: Weight Category */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingBottom: 12 }}>
              {['Yengil', 'O\'rta', 'Og\'ir'].map((cat) => {
                const isActive = myCargoesWeightFilter === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setMyCargoesWeightFilter(cat as any)}
                    activeOpacity={0.7}
                    style={{
                      paddingHorizontal: 16,
                      paddingVertical: 8,
                      borderRadius: 20,
                      backgroundColor: isActive ? '#E8E2F6' : '#F2F2F7',
                      borderWidth: 1,
                      borderColor: isActive ? '#8E5BDC' : 'transparent',
                    }}
                  >
                    <Text style={{
                      color: isActive ? '#8E5BDC' : '#8E8E93',
                      fontWeight: isActive ? '700' : '500',
                      fontSize: 14
                    }}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={{ flex: 1, paddingHorizontal: 12, paddingTop: 12 }}>
              {(() => {
                const filteredList = myCreatedCargoes.filter(c => {
                  const matchesSearch = c.type.toLowerCase().includes(searchQuery.toLowerCase()) || 
                                        c.routeFrom.toLowerCase().includes(searchQuery.toLowerCase()) || 
                                        c.routeTo.toLowerCase().includes(searchQuery.toLowerCase());
                  if (!matchesSearch) return false;
                  
                  // For legacy cargoes (that have free text weight), if they don't exactly match the 3 categories, just show them in "Yengil" by default or allow "Hammasi"
                  const cWeight = c.weight || '';
                  if (cWeight !== 'Yengil' && cWeight !== 'O\'rta' && cWeight !== 'Og\'ir') {
                    // It's a legacy cargo, let's just show it if filter is Yengil
                    if (myCargoesWeightFilter !== 'Yengil') return false;
                  } else {
                    if (c.weight !== myCargoesWeightFilter) return false;
                  }
                  
                  if (myCargoesFilter === 'Faol') return c.status === 'pending' || c.status === 'accepted' || c.status === 'transit' || c.status === 'delivered_pending_confirm';
                  if (myCargoesFilter === 'Tugallangan') return c.status === 'delivered';
                  return true;
                });

                if (filteredList.length === 0) {
                  return (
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
                      <Text style={styles.emptySubtitle}>Ushbu toifaga tegishli buyurtmalar topilmadi.</Text>
                    </View>
                  );
                }

                return (
                  <View style={{ gap: 12 }}>
                    {filteredList.map((cargo) => (
                      <View key={cargo.id} style={styles.clientLiveCargoCard}>
                        {renderCargoImageBanner(cargo)}

                        {/* Corner Status Tag */}
                        <View style={[
                          styles.cargoCornerTag,
                          { 
                            backgroundColor: 
                              cargo.status === 'delivered' ? '#E8F5E9' : 
                              cargo.status === 'delivered_pending_confirm' ? '#E8F5E9' : 
                              cargo.status === 'transit' ? '#E3F2FD' : 
                              cargo.status === 'accepted' ? '#E8F5E9' : '#FFF3E0',
                            top: 12,
                            right: 12
                          }
                        ]}>
                          <Text style={[
                            styles.cargoCornerTagText,
                            { 
                              color: 
                                cargo.status === 'delivered' ? '#2E7D32' : 
                                cargo.status === 'delivered_pending_confirm' ? '#2E7D32' : 
                                cargo.status === 'transit' ? '#0D47A1' : 
                                cargo.status === 'accepted' ? '#2E7D32' : '#E65100' 
                            }
                          ]}>
                            {
                              cargo.status === 'delivered' ? 'Topshirildi' : 
                              cargo.status === 'delivered_pending_confirm' ? 'Topshirildi' : 
                              cargo.status === 'transit' ? 'Yo\'lda' : 
                              cargo.status === 'accepted' ? 'Tayyor' : 'Kutilmoqda'
                            }
                          </Text>
                        </View>

                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                          <View style={[styles.liveCargoIconBox, { backgroundColor: '#F3E5F5', width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' }]}>
                            <Package color="#8E5BDC" size={20} />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.liveCargoType, { fontSize: 16, fontWeight: '800', color: '#1C1C1E' }]} numberOfLines={1}>{cargo.type}</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
                              <Package color="#8E8E93" size={14} />
                              <Text style={{ fontSize: 12, color: '#8E8E93', fontWeight: '500' }}>Toifa: {cargo.weight || 'Yengil'}</Text>
                            </View>
                          </View>
                        </View>

                        {/* Route Info */}
                        <View style={{ backgroundColor: '#F8F9FC', padding: 12, borderRadius: 12, gap: 8, marginBottom: 12 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            <MapPin color="#8E5BDC" size={16} />
                            <Text style={{ fontSize: 13, color: '#1C1C1E', fontWeight: '500', flex: 1 }} numberOfLines={1}>
                              <Text style={{ color: '#8E8E93', fontWeight: '600' }}>Qayerdan: </Text>{cargo.routeFrom}
                            </Text>
                          </View>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            <MapPin color="#FF9500" size={16} />
                            <Text style={{ fontSize: 13, color: '#1C1C1E', fontWeight: '500', flex: 1 }} numberOfLines={1}>
                              <Text style={{ color: '#8E8E93', fontWeight: '600' }}>Qayerga: </Text>{cargo.routeTo}
                            </Text>
                          </View>
                        </View>

                        {/* Phones and Price Row */}
                        <View style={{ gap: 6, marginBottom: 12 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            <Phone color="#8E5BDC" size={14} />
                            <Text style={{ fontSize: 12, color: '#555557', fontWeight: '500' }}>
                              Mijoz: {formatPhoneNumber(cargo.ownerPhone)}
                            </Text>
                          </View>
                          {cargo.recipientPhone ? (
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                              <Phone color="#5856D6" size={14} />
                              <Text style={{ fontSize: 12, color: '#555557', fontWeight: '500' }}>
                                Qabul qiluvchi: {formatPhoneNumber(cargo.recipientPhone)}
                              </Text>
                            </View>
                          ) : null}
                        </View>

                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                          <Text style={{ fontSize: 13, color: '#8E8E93', fontWeight: '500' }}>Taklif narxi:</Text>
                          <Text style={{ fontSize: 18, fontWeight: '800', color: '#1C1C1E' }}>{cargo.price}</Text>
                        </View>

                        {/* Qabul qildim confirmation button block */}
                        {cargo.status === 'delivered_pending_confirm' && (
                          <View style={{ marginTop: 12, borderTopWidth: 0.5, borderColor: '#F2F2F7', paddingTop: 12, gap: 8 }}>
                            <Text style={{ fontSize: 13, color: '#3A3A3C', fontWeight: '600' }}>
                              🚚 Haydovchi yukni topshirganini bildirdi. Tasdiqlaysizmi?
                            </Text>
                            <TouchableOpacity 
                              style={{ 
                                backgroundColor: '#34C759', 
                                paddingVertical: 10, 
                                borderRadius: 12, 
                                alignItems: 'center',
                                shadowColor: '#34C759',
                                shadowOffset: { width: 0, height: 4 },
                                shadowOpacity: 0.2,
                                shadowRadius: 6,
                                elevation: 3
                              }}
                              onPress={() => handleConfirmDelivery(cargo)}
                            >
                              <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 14 }}>Qabul qildim & Sharh yozish</Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                    ))}
                  </View>
                );
              })()}
            </View>

            <View style={{ height: 120 }} />
          </ScrollView>

          {/* Floating Action Button for Adding Cargo */}
          <TouchableOpacity 
            style={styles.floatingActionBtn}
            activeOpacity={0.8}
            onPress={() => toggleOrderForm(true)}
          >
            <LinearGradient colors={['#8E5BDC', '#5856D6']} style={StyleSheet.absoluteFill} />
            <Text style={{ fontSize: 32, color: '#FFFFFF', fontWeight: 'bold', marginTop: -4 }}>+</Text>
          </TouchableOpacity>
          </>
        )}

        {/* TAB: DRIVERS (Client View) */}
        {activeTab === 'Driver' && !isDriver && (
          <ScrollView 
            contentContainerStyle={{ paddingTop: 0, paddingBottom: 140 }} 
            showsVerticalScrollIndicator={false}
          >
            {/* Header Page Title Block */}
            <View style={[styles.clientStickyHeader, { paddingTop: insets.top + 16, flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
              <TouchableOpacity style={styles.headerBackBtnIconOnly} activeOpacity={0.7} onPress={() => handleTabPress('Home')}>
                <ArrowLeft color="#8E5BDC" size={22} />
              </TouchableOpacity>
              <View style={{ flex: 1 }}>
                <Text style={styles.pageTitle}>Faol haydovchilar</Text>
                <Text style={styles.pageSubtitle}>Yuklaringizni tashiyotgan haydovchilar ro'yxati</Text>
              </View>
            </View>

            <View style={{ paddingHorizontal: 16, paddingTop: 12, gap: 16 }}>
              {(() => {
                const acceptedCargoesWithDrivers = myCreatedCargoes.filter(c => 
                  c.driverPhone && (c.status === 'transit' || c.status === 'accepted' || c.status === 'delivered_pending_confirm' || c.status === 'delivered')
                );

                if (acceptedCargoesWithDrivers.length === 0) {
                  return (
                    <View style={styles.emptyContainer}>
                      <View style={styles.iosPackageIllustrationContainer}>
                        <View style={styles.iosPackageOuterRing}>
                          <View style={styles.iosPackageMiddleRing}>
                            <LinearGradient 
                              colors={['#8E5BDC', '#5856D6']} 
                              style={styles.iosPackageCentralPlate}
                            >
                              <Car color="#FFFFFF" size={28} strokeWidth={2.0} />
                            </LinearGradient>
                          </View>
                        </View>
                      </View>
                      <Text style={styles.emptyTitle}>Faol haydovchilar yo'q</Text>
                      <Text style={styles.emptySubtitle}>Sizning yuklaringizni hali hech qaysi haydovchi qabul qilmagan.</Text>
                    </View>
                  );
                }

                return acceptedCargoesWithDrivers.map((cargo) => {
                  const cleanPhone = getCleanPhone(cargo.driverPhone);
                  const profile = driverProfiles[cleanPhone] || {
                    name: cargo.driverName || "Haydovchi",
                    phone: cargo.driverPhone,
                    carNumber: "Kiritilmagan",
                    carOwnerName: "",
                    carOwnerPhone: ""
                  };

                  return (
                    <View key={cargo.id} style={[styles.clientLiveCargoCard, { padding: 16 }]}>
                      {/* Driver Info Header */}
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                        <View style={[styles.liveCargoIconBox, { backgroundColor: '#8E5BDC1A', width: 48, height: 48, borderRadius: 24 }]}>
                          {profile.faceImage ? (
                            <Image source={{ uri: profile.faceImage }} style={{ width: '100%', height: '100%', borderRadius: 24 }} />
                          ) : (
                            <Text style={{ fontSize: 22 }}>👨‍✈️</Text>
                          )}
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 16, fontWeight: '800', color: '#1C1C1E' }}>{profile.name}</Text>
                          <Text style={{ fontSize: 13, color: '#8E8E93', fontWeight: '500', marginTop: 2 }}>
                            Tel: {formatPhoneNumber(profile.phone || '')}
                          </Text>
                        </View>

                        {/* Uzbek Style Premium License Plate */}
                        {profile.carNumber && profile.carNumber !== 'Kiritilmagan' && (
                          <View style={{ 
                            borderWidth: 1.5, 
                            borderColor: '#1C1C1E', 
                            borderRadius: 6, 
                            paddingHorizontal: 8, 
                            paddingVertical: 3, 
                            backgroundColor: '#FFFFFF',
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 4
                          }}>
                            <Text style={{ fontSize: 13, fontWeight: '900', color: '#1C1C1E', letterSpacing: 1 }}>
                              {profile.carNumber}
                            </Text>
                            <View style={{ width: 1.5, height: 14, backgroundColor: '#1C1C1E' }} />
                            <Text style={{ fontSize: 9, fontWeight: 'bold', color: '#0052B4' }}>UZ</Text>
                          </View>
                        )}
                      </View>

                      {/* Cargo Associated Detail Info Box */}
                      <View style={{ backgroundColor: '#F8F9FC', borderRadius: 12, padding: 12, marginBottom: 16, borderLeftWidth: 3, borderLeftColor: '#8E5BDC' }}>
                        <Text style={{ fontSize: 11, color: '#8E8E93', fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 }}>
                          Qabul qilingan yuk tafsiloti:
                        </Text>
                        <Text style={{ fontSize: 14, fontWeight: '800', color: '#1C1C1E', marginBottom: 2 }}>
                          📦 {cargo.type}
                        </Text>
                        <Text style={{ fontSize: 12, color: '#3A3A3C', fontWeight: '500' }}>
                          Yo'nalish: <Text style={{ fontWeight: '700' }}>{cargo.routeFrom} ➔ {cargo.routeTo}</Text>
                        </Text>
                        <Text style={{ fontSize: 12, color: '#3A3A3C', fontWeight: '500', marginTop: 2 }}>
                          Narxi: <Text style={{ color: '#8E5BDC', fontWeight: '700' }}>{cargo.price}</Text> • Holati: <Text style={{ 
                            fontWeight: '700', 
                            color: cargo.status === 'delivered' ? '#2E7D32' : cargo.status === 'delivered_pending_confirm' ? '#E65100' : '#0D47A1'
                          }}>{
                            cargo.status === 'delivered' ? 'Topshirildi' : 
                            cargo.status === 'delivered_pending_confirm' ? 'Kutilmoqda ⏳' : 'Yo\'lda 🚚'
                          }</Text>
                        </Text>
                      </View>

                      {/* Driver Actions buttons */}
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        <TouchableOpacity 
                          style={{ flex: 1, backgroundColor: '#E8E2F6', borderRadius: 12, paddingVertical: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 }} 
                          activeOpacity={0.8}
                          onPress={() => Alert.alert('Qo\'ng\'iroq', `${profile.name} ga qo'ng'iroq qilinmoqda: ${profile.phone}`)}
                        >
                          <Phone color="#8E5BDC" size={16} />
                          <Text style={{ color: '#8E5BDC', fontWeight: '700', fontSize: 13 }}>Bog'lanish</Text>
                        </TouchableOpacity>

                        <TouchableOpacity 
                          style={{ flex: 1, backgroundColor: '#8E5BDC', borderRadius: 12, paddingVertical: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 }} 
                          activeOpacity={0.8}
                          onPress={() => handleStartChat(cargo)}
                        >
                          <MessageCircle color="#FFFFFF" size={16} />
                          <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13 }}>Chat xabari</Text>
                        </TouchableOpacity>
                      </View>

                      {/* Qabul qildim confirmation button block */}
                      {cargo.status === 'delivered_pending_confirm' && (
                        <View style={{ marginTop: 12, borderTopWidth: 0.5, borderColor: '#F2F2F7', paddingTop: 12, gap: 8 }}>
                          <Text style={{ fontSize: 13, color: '#3A3A3C', fontWeight: '600' }}>
                            🚚 Haydovchi yukni topshirganini bildirdi. Tasdiqlaysizmi?
                          </Text>
                          <TouchableOpacity 
                            style={{ 
                              backgroundColor: '#34C759', 
                              paddingVertical: 10, 
                              borderRadius: 12, 
                              alignItems: 'center',
                              shadowColor: '#34C759',
                              shadowOffset: { width: 0, height: 4 },
                              shadowOpacity: 0.2,
                              shadowRadius: 6,
                              elevation: 3
                            }}
                            onPress={() => handleConfirmDelivery(cargo)}
                          >
                            <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 14 }}>Qabul qildim & Sharh yozish</Text>
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  );
                });
              })()}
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
                  <TouchableOpacity style={styles.headerBackBtn} activeOpacity={0.8} onPress={() => handleTabPress('Home')}>
                    <ArrowLeft color="#8E5BDC" size={18} />
                    <Text style={styles.headerBackText}>Orqaga</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.pageTitle}>Xabarlar</Text>
                <Text style={styles.pageSubtitle}>Yuk e'lonlari bo'yicha suhbatlar ro'yxati</Text>

                <View style={styles.chatsList}>
                  {chats.map((chat) => {
                    const isOnlineUser = (() => {
                      if (chat.id === 'support') return true;
                      const cargoId = chat.id.replace('chat_', '');
                      const associatedCargo = cargoes.find(item => item.id === cargoId) || acceptedCargoes.find(item => item.id === cargoId) || myCreatedCargoes.find(item => item.id === cargoId);
                      if (associatedCargo) {
                        const partnerPhone = isDriver ? associatedCargo.ownerPhone : associatedCargo.driverPhone;
                        const status = profileStatuses[getCleanPhone(partnerPhone)];
                        return !!status?.isOnline;
                      }
                      return false;
                    })();

                    return (
                      <TouchableOpacity 
                        key={chat.id} 
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          backgroundColor: '#121214', // Premium dark Obsidian background
                          borderRadius: 24,
                          borderWidth: 1.5,
                          borderColor: '#222226',
                          padding: 16,
                          marginBottom: 12,
                          shadowColor: '#000',
                          shadowOffset: { width: 0, height: 4 },
                          shadowOpacity: 0.15,
                          shadowRadius: 8,
                          elevation: 3
                        }}
                        onPress={() => setActiveChatId(chat.id)}
                        activeOpacity={0.8}
                      >
                        {/* Left Side: Avatar with Notification badge (top-right) and Active Status dot (bottom-right) */}
                        <View style={{ position: 'relative', marginRight: 16 }}>
                          <View style={{
                            width: 60,
                            height: 60,
                            borderRadius: 30,
                            backgroundColor: '#262629',
                            justifyContent: 'center',
                            alignItems: 'center',
                            borderWidth: 2,
                            borderColor: '#3A3A3C'
                          }}>
                            {chat.id === 'support' ? (
                              <Text style={{ fontSize: 26 }}>🛡️</Text>
                            ) : (() => {
                              const partnerCleanPhone = getCleanPhone(chat.phone);
                              const faceImage = profileStatuses[partnerCleanPhone]?.faceImage;
                              return faceImage ? (
                                <Image 
                                  source={{ uri: faceImage }} 
                                  style={{ width: '100%', height: '100%', borderRadius: 30 }} 
                                />
                              ) : (
                                <LinearGradient
                                  colors={chat.avatar === '👨‍✈️' ? ['#FF9500', '#FF5E00'] : ['#8E5BDC', '#5856D6']}
                                  style={{ width: '100%', height: '100%', borderRadius: 28, justifyContent: 'center', alignItems: 'center' }}
                                >
                                  <Text style={{ fontSize: 28 }}>{chat.avatar || '👤'}</Text>
                                </LinearGradient>
                              );
                            })()}
                          </View>

                          {/* Top-Right Notification Red Badge (white number) */}
                          {chat.unread > 0 && (
                            <View style={{
                              position: 'absolute',
                              top: -4,
                              right: -4,
                              backgroundColor: '#FF3B30',
                              width: 22,
                              height: 22,
                              borderRadius: 11,
                              justifyContent: 'center',
                              alignItems: 'center',
                              borderWidth: 2,
                              borderColor: '#121214',
                              zIndex: 10
                            }}>
                              <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '900' }}>
                                {chat.unread}
                              </Text>
                            </View>
                          )}

                          {/* Bottom-Right Glowing Turquoise Active status indicator dot */}
                          {isOnlineUser && (
                            <View style={{
                              position: 'absolute',
                              bottom: -1,
                              right: 1,
                              backgroundColor: '#00F0FF', // Glowing cyan indicator
                              width: 14,
                              height: 14,
                              borderRadius: 7,
                              borderWidth: 2.5,
                              borderColor: '#121214',
                              shadowColor: '#00F0FF',
                              shadowOffset: { width: 0, height: 0 },
                              shadowOpacity: 1,
                              shadowRadius: 4,
                              elevation: 4,
                              zIndex: 9
                            }} />
                          )}
                        </View>

                        {/* Middle: Name and Last Message */}
                        <View style={{ flex: 1, justifyContent: 'center' }}>
                          <Text 
                            style={{ 
                              color: '#FFFFFF', 
                              fontSize: 18, 
                              fontWeight: '800', 
                              letterSpacing: 0.3 
                            }} 
                            numberOfLines={1}
                          >
                            {chat.name}
                          </Text>
                          <Text 
                            style={{ 
                              color: '#8E8E93', 
                              fontSize: 14, 
                              fontWeight: '500', 
                              marginTop: 4 
                            }} 
                            numberOfLines={1}
                          >
                            {chat.lastMessage}
                          </Text>
                        </View>

                        {/* Right: Round white Arrow Button */}
                        <View style={{
                          width: 44,
                          height: 44,
                          borderRadius: 22,
                          backgroundColor: '#FFFFFF',
                          justifyContent: 'center',
                          alignItems: 'center',
                          marginLeft: 12
                        }}>
                          <ArrowLeft color="#000000" size={20} style={{ transform: [{ rotate: '180deg' }] }} />
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>
            ) : activeChatId === 'support' ? (
              <SupportChatScreen 
                userPhone={userData?.phoneNumber || userData?.carOwnerPhone || localUserPhone || ''}
                userName={`${userData?.firstName || ''} ${userData?.lastName || ''}`.trim()}
                deviceId={''}
                onClose={() => setActiveChatId(null)}
              />
            ) : (
              // Active chat message thread view (Direct messaging overlay)
              <View 
                style={[
                  styles.flex1, 
                  { 
                    paddingBottom: keyboardHeight > 0 ? keyboardHeight - (Platform.OS === 'ios' ? insets.bottom - 3 : 42) : 0 
                  }
                ]}
              >
                 <View style={[styles.threadHeader, { paddingTop: insets.top + 10, justifyContent: 'space-between', alignItems: 'center' }]}>
                  <TouchableOpacity style={styles.threadBackBtn} onPress={() => setActiveChatId(null)}>
                    <ArrowLeft color="#8E5BDC" size={24} />
                  </TouchableOpacity>
                  <View style={{ alignItems: 'center' }}>
                    <Text style={styles.threadName}>{chats.find(c => c.id === activeChatId)?.name}</Text>
                    {(() => {
                      const chatObj = chats.find(c => c.id === activeChatId);
                      if (chatObj && chatObj.id !== 'support') {
                        const associatedCargo = cargoes.find(item => item.id === chatObj.id.replace('chat_', '')) || acceptedCargoes.find(item => item.id === chatObj.id.replace('chat_', '')) || myCreatedCargoes.find(item => item.id === chatObj.id.replace('chat_', ''));
                        const partnerPhone = associatedCargo 
                          ? (isDriver ? associatedCargo.ownerPhone : associatedCargo.driverPhone) 
                          : chatObj.phone;

                        const status = profileStatuses[getCleanPhone(partnerPhone)];
                        return (
                          <Text style={{ fontSize: 11, color: status?.isOnline ? '#32D74B' : '#8E8E93', fontWeight: '700', marginTop: 2 }}>
                            {status?.isOnline ? '● Onlayn' : 'Oflayn'}
                          </Text>
                        );
                      } else if (chatObj?.id === 'support') {
                        return (
                          <Text style={{ fontSize: 11, color: '#32D74B', fontWeight: '700', marginTop: 2 }}>
                            ● Onlayn
                          </Text>
                        );
                      }
                      return null;
                    })()}
                  </View>
                  <View style={{ width: 40 }} />
                </View>

                <ScrollView 
                  style={styles.threadScroll}
                  contentContainerStyle={styles.threadScrollContent}
                  showsVerticalScrollIndicator={false}
                  ref={(ref) => { setTimeout(() => ref?.scrollToEnd({ animated: true }), 100); }}
                >
                  {chats.find(c => c.id === activeChatId)?.messages.map((msg: any) => {
                    const msgMedia = (msg as any).media;
                    const hasMedia = msgMedia && msgMedia.length > 0;
                    return (
                      <View 
                        key={msg.id} 
                        style={[
                          styles.msgBubbleContainer,
                          msg.isSender ? { alignItems: 'flex-end' } : { alignItems: 'flex-start' },
                          { marginBottom: 12 }
                        ]}
                      >
                        <View 
                          style={[
                            styles.msgBubble, 
                            msg.isSender ? styles.msgBubbleSender : styles.msgBubbleReceiver,
                            hasMedia ? { padding: 4, borderRadius: 20 } : {}
                          ]}
                        >
                          {/* Attached Media Render Grid */}
                          {hasMedia && (
                            <View style={{ 
                              flexDirection: 'row', 
                              flexWrap: 'wrap', 
                              gap: 4, 
                              maxWidth: 240, 
                              marginBottom: msg.text ? 8 : 0,
                              borderRadius: 16,
                              overflow: 'hidden'
                            }}>
                              {msgMedia.map((med: any, idx: number) => {
                                const isVideo = med.type === 'video';
                                return (
                                  <View key={idx} style={{ 
                                    width: msgMedia.length === 1 ? 232 : 114, 
                                    height: msgMedia.length === 1 ? 160 : 110, 
                                    backgroundColor: '#E5E5EA',
                                    borderRadius: 12,
                                    overflow: 'hidden',
                                    position: 'relative'
                                  }}>
                                    <Image source={{ uri: med.uri }} style={{ width: '100%', height: '100%', resizeMode: 'cover' }} />
                                    {isVideo && (
                                      <View style={{ 
                                        position: 'absolute', 
                                        top: '50%', 
                                        left: '50%', 
                                        transform: [{ translateX: -18 }, { translateY: -18 }], 
                                        width: 36, 
                                        height: 36, 
                                        borderRadius: 18, 
                                        backgroundColor: 'rgba(0,0,0,0.6)', 
                                        justifyContent: 'center', 
                                        alignItems: 'center' 
                                      }}>
                                        <Text style={{ color: '#FFFFFF', fontSize: 14, marginLeft: 2 }}>▶️</Text>
                                      </View>
                                    )}
                                  </View>
                                );
                              })}
                            </View>
                          )}

                          {msg.text ? (
                            <Text style={[
                              styles.msgText, 
                              msg.isSender ? styles.msgTextSender : styles.msgTextReceiver,
                              hasMedia ? { paddingHorizontal: 12, paddingVertical: 6 } : {}
                            ]}>
                              {msg.text}
                            </Text>
                          ) : null}
                          
                          <Text style={[
                            styles.msgTime, 
                            msg.isSender ? styles.msgTimeSender : styles.msgTimeReceiver,
                            hasMedia ? { paddingHorizontal: 12, paddingBottom: 6 } : {}
                          ]}>
                            {msg.time}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </ScrollView>

                {/* Horizontal Attachment Previews */}
                {selectedChatMedia.length > 0 && (
                  <View style={{ 
                    flexDirection: 'row', 
                    gap: 10, 
                    paddingHorizontal: 16, 
                    paddingVertical: 10, 
                    backgroundColor: '#F8F9FC', 
                    borderTopWidth: 1, 
                    borderColor: '#E5E5EA' 
                  }}>
                    {selectedChatMedia.map((item, index) => (
                      <View key={index} style={{ width: 60, height: 60, borderRadius: 10, overflow: 'hidden', position: 'relative', backgroundColor: '#E5E5EA' }}>
                        <Image source={{ uri: item.uri }} style={{ width: '100%', height: '100%' }} />
                        {item.type === 'video' && (
                          <View style={{ position: 'absolute', bottom: 4, right: 4, backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 4, borderRadius: 4 }}>
                            <Text style={{ color: '#FFFFFF', fontSize: 8 }}>VIDEO</Text>
                          </View>
                        )}
                        <TouchableOpacity 
                          onPress={() => setSelectedChatMedia(prev => prev.filter((_, idx) => idx !== index))}
                          activeOpacity={0.7}
                          style={{ 
                            position: 'absolute', 
                            top: 2, 
                            right: 2, 
                            backgroundColor: 'rgba(0,0,0,0.6)', 
                            width: 18, 
                            height: 18, 
                            borderRadius: 9, 
                            justifyContent: 'center', 
                            alignItems: 'center' 
                          }}
                        >
                          <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 10 }}>✕</Text>
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                )}

                <View style={[styles.threadInputRow, { paddingBottom: insets.bottom + 10 }]}>
                  {/* Plus Icon to Add Media */}
                  <TouchableOpacity 
                    onPress={handlePickChatMedia}
                    activeOpacity={0.7}
                    style={{ 
                      width: 36, 
                      height: 36, 
                      borderRadius: 18, 
                      backgroundColor: '#F2F2F7', 
                      justifyContent: 'center', 
                      alignItems: 'center',
                      marginRight: 8 
                    }}
                  >
                    <PlusCircle color="#8E5BDC" size={22} />
                  </TouchableOpacity>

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
              </View>
            )}
          </View>
        )}
      </View>

      {/* ==================== FLOATING NAVIGATION MENU BAR ==================== */}
      {(!activeChatId || activeTab !== 'Chat') && (
        <View style={[styles.menuBarContainer, { bottom: insets.bottom + 15 }]}>
          <View style={styles.menuBar}>
            {/* Sliding Active Pill */}
            <Animated.View style={{
              position: 'absolute',
              top: 8,
              bottom: 8,
              left: 0,
              width: (width - 40) / 5, // Total width is screen minus 24 (container margins) minus 16 (menu padding)
              backgroundColor: '#8E5BDC1A',
              borderRadius: 20,
              zIndex: 0,
              transform: [{
                translateX: menuIndicatorAnim.interpolate({
                  inputRange: [0, 1, 2, 3, 4],
                  outputRange: [
                    8, // padding left
                    8 + ((width - 40) / 5) * 1,
                    8 + ((width - 40) / 5) * 2,
                    8 + ((width - 40) / 5) * 3,
                    8 + ((width - 40) / 5) * 4
                  ]
                })
              }]
            }} />
            
            {tabs.map((tab, index) => {
              const Icon = tab.icon;
              const isActive = activeTabUI === tab.name;

              return (
                <TouchableOpacity 
                  key={tab.name} 
                  style={[styles.tabItem, isActive && styles.tabItemActive]}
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
                  {userData?.firstName || ''} {userData?.lastName || ''}
                </Text>
                <Text style={styles.profileRole}>
                  {isDriver ? `Haydovchi (${userData?.carNumber || 'Faol'})` : 'Load UZ foydalanuvchisi'}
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
            </View>
            
            <View style={styles.footerInfo}>
              <Text style={styles.versionText}>Load UZ v1.0.0</Text>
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
                      <Text style={styles.detailValueCustom}>{userData?.carNumber || 'Kiritilmagan'}</Text>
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
              <Text style={{ fontSize: 28, fontWeight: '900', color: '#1A1A1A' }}>
                {(() => {
                  const completed = acceptedCargoes.filter(c => c.status === 'delivered_pending_confirm' || c.status === 'delivered');
                  const total = completed.reduce((sum, cargo) => sum + parsePrice(cargo.price), 0);
                  return total.toLocaleString('uz-UZ').replace(/,/g, ' ');
                })()} UZS
              </Text>
            </View>

            {/* Simulated 7-day Bar Chart */}
            <View style={styles.detailsGroupCustom}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: '#1C1C1E', marginBottom: 16 }}>
                Oxirgi 7 kunlik statistika
              </Text>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', height: 120, alignItems: 'flex-end', paddingTop: 10 }}>
                {(() => {
                  const weeklyData = getDriverWeeklyStats();
                  const maxVal = Math.max(...weeklyData.map(d => d.spent), 100000);
                  
                  return weeklyData.map((item, i) => {
                    const heightPercent = maxVal > 0 ? (item.spent / maxVal) * 100 : 0;
                    return (
                      <View key={i} style={{ alignItems: 'center', width: '12%' }}>
                        {item.spent > 0 ? (
                          <View style={{ width: 8, height: `${Math.max(heightPercent, 10)}%`, borderRadius: 4, backgroundColor: '#34C759', marginBottom: 8 }} />
                        ) : (
                          <View style={{ width: 8, height: 4, borderRadius: 4, backgroundColor: '#E5E5EA', marginBottom: 8 }} />
                        )}
                        <Text style={{ fontSize: 10, color: '#8E8E93', fontWeight: '700' }}>{item.d}</Text>
                      </View>
                    );
                  });
                })()}
              </View>
            </View>

            {/* List of transactions / trips completed */}
            {(() => {
              const completedTrips = acceptedCargoes.filter(c => c.status === 'delivered_pending_confirm' || c.status === 'delivered');
              if (completedTrips.length === 0) {
                return (
                  <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 40 }}>
                    <TrendingUp color="#C7C7CC" size={54} strokeWidth={1.5} />
                    <Text style={{ fontSize: 16, fontWeight: '800', color: '#1C1C1E', marginTop: 16, marginBottom: 6 }}>
                      Hozircha daromadlar mavjud emas
                    </Text>
                    <Text style={{ fontSize: 13, color: '#8E8E93', textAlign: 'center', paddingHorizontal: 24, lineHeight: 18, fontWeight: '500' }}>
                      Buyurtmalarni muvaffaqiyatli qabul qiling va yakunlab daromad olishni boshlang!
                    </Text>
                  </View>
                );
              }

              return (
                <View style={{ paddingHorizontal: 16, marginTop: 8 }}>
                  <Text style={{ fontSize: 16, fontWeight: '800', color: '#1C1C1E', marginBottom: 12 }}>
                    Tugallangan safarlar ro'yxati
                  </Text>
                  <View style={{ gap: 12 }}>
                    {completedTrips.map((cargo) => (
                      <View key={cargo.id} style={[styles.clientLiveCargoCard, { padding: 14, backgroundColor: '#FFFFFF' }]}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 14, fontWeight: '800', color: '#1C1C1E' }}>📦 {cargo.type}</Text>
                            <Text style={{ fontSize: 12, color: '#8E8E93', marginTop: 4 }}>{cargo.routeFrom} ➔ {cargo.routeTo}</Text>
                            <Text style={{ fontSize: 11, color: '#C7C7CC', marginTop: 2 }}>{cargo.date}</Text>
                          </View>
                          <Text style={{ fontSize: 15, fontWeight: '800', color: '#34C759' }}>+{cargo.price}</Text>
                        </View>
                      </View>
                    ))}
                  </View>
                </View>
              );
            })()}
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

      {/* Review & Delivery Confirmation Modal */}
      <Modal
        visible={reviewModalVisible}
        animationType="slide"
        statusBarTranslucent={true}
        transparent={true}
        onRequestClose={() => setReviewModalVisible(false)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.6)', justifyContent: 'flex-end' }}>
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{ backgroundColor: '#FFFFFF', borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 24, paddingTop: 24, paddingBottom: insets.bottom + 24 }}
          >
            <View style={{ alignItems: 'center', marginBottom: 20 }}>
              <View style={{ width: 40, height: 5, borderRadius: 2.5, backgroundColor: '#E5E5EA', marginBottom: 16 }} />
              <Text style={{ fontSize: 20, fontWeight: '900', color: '#1C1C1E' }}>Haydovchini baholash</Text>
              <Text style={{ fontSize: 13, color: '#8E8E93', textAlign: 'center', marginTop: 4 }}>
                Sizning fikringiz xizmat sifatini oshirishga yordam beradi
              </Text>
            </View>

            {/* Star Rating Interactive Indicator */}
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 12, marginBottom: 24 }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity 
                  key={star} 
                  activeOpacity={0.7} 
                  onPress={() => setReviewRating(star)}
                >
                  <Star 
                    color={star <= reviewRating ? '#FFCC00' : '#C7C7CC'} 
                    fill={star <= reviewRating ? '#FFCC00' : 'none'} 
                    size={36} 
                  />
                </TouchableOpacity>
              ))}
            </View>

            {/* Cargo Image Upload Button */}
            {/* Cargo Image Upload Button */}
            <TouchableOpacity 
              activeOpacity={0.8}
              onPress={handlePickReviewImage}
              style={{ 
                flexDirection: 'row', 
                alignItems: 'center', 
                justifyContent: 'center', 
                gap: 8, 
                borderWidth: 1, 
                borderColor: '#E5E5EA', 
                borderStyle: 'dashed', 
                borderRadius: 16, 
                paddingVertical: 14, 
                backgroundColor: '#F8F9FC',
                marginBottom: selectedReviewImage ? 12 : 20
              }}
            >
              <Camera color="#8E5BDC" size={20} />
              <Text style={{ color: '#8E5BDC', fontWeight: '700', fontSize: 14 }}>
                {selectedReviewImage ? 'Rasmni o\'zgartirish' : 'Yuk rasmini yuklash'}
              </Text>
            </TouchableOpacity>

            {selectedReviewImage && (
              <View style={{ position: 'relative', width: '100%', height: 160, borderRadius: 16, overflow: 'hidden', marginBottom: 20 }}>
                <Image source={{ uri: selectedReviewImage }} style={{ width: '100%', height: '100%', borderRadius: 16 }} />
                <TouchableOpacity 
                  onPress={() => setSelectedReviewImage(null)}
                  activeOpacity={0.7}
                  style={{ 
                    position: 'absolute', 
                    top: 10, 
                    right: 10, 
                    backgroundColor: 'rgba(0,0,0,0.6)', 
                    width: 32, 
                    height: 32, 
                    borderRadius: 16, 
                    justifyContent: 'center', 
                    alignItems: 'center' 
                  }}
                >
                  <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 14 }}>✕</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Review Comment Input */}
            <Text style={{ fontSize: 13, color: '#1C1C1E', fontWeight: '800', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 }}>
              Sizning sharhingiz
            </Text>
            <TextInput
              style={{
                backgroundColor: '#F2F2F7',
                borderRadius: 16,
                paddingHorizontal: 16,
                paddingVertical: 12,
                fontSize: 14,
                color: '#1C1C1E',
                height: 100,
                textAlignVertical: 'top',
                marginBottom: 16,
                fontWeight: '500'
              }}
              placeholder="Yetkazib berish qanday o'tdi? Takliflaringiz yoki izohlaringiz..."
              placeholderTextColor="#8E8E93"
              multiline={true}
              value={reviewText}
              onChangeText={setReviewText}
            />

            {/* Anonymous Toggle Checkbox Row */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8, marginBottom: 24 }}>
              <View>
                <Text style={{ fontSize: 15, fontWeight: '700', color: '#1C1C1E' }}>Anonim yozish</Text>
                <Text style={{ fontSize: 12, color: '#8E8E93', fontWeight: '500', marginTop: 2 }}>
                  Ismingiz o'rniga "Anonim" deb ko'rsatiladi
                </Text>
              </View>
              <Switch
                value={reviewIsAnonymous}
                onValueChange={setReviewIsAnonymous}
                trackColor={{ false: '#767577', true: '#34C759' }}
                thumbColor={Platform.OS === 'ios' ? '#FFFFFF' : reviewIsAnonymous ? '#FFFFFF' : '#f4f3f4'}
              />
            </View>

            {/* Submit & Cancel Buttons */}
            <View style={{ gap: 12 }}>
              <TouchableOpacity 
                activeOpacity={0.8}
                onPress={handleSubmitReview}
                style={{ borderRadius: 16, overflow: 'hidden' }}
              >
                <LinearGradient colors={['#8E5BDC', '#5856D6']} style={{ paddingVertical: 16, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 15 }}>Sharh yuborish & Yakunlash</Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity 
                activeOpacity={0.7}
                onPress={() => { setReviewModalVisible(false); setSelectedReviewImage(null); }}
                style={{ paddingVertical: 12, alignItems: 'center' }}
              >
                <Text style={{ color: '#FF3B30', fontWeight: '700', fontSize: 14 }}>Orqaga</Text>
              </TouchableOpacity>
            </View>

          </KeyboardAvoidingView>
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

      {/* Premium Image Viewer Overlay Modal */}
      <Modal 
        visible={viewerVisible} 
        transparent={true} 
        animationType="fade" 
        onRequestClose={() => setViewerVisible(false)}
      >
        <View style={styles.viewerOverlay}>
          <View style={styles.viewerContainer}>
            <TouchableOpacity style={styles.viewerCloseBtn} onPress={() => setViewerVisible(false)}>
              <X color="#FFFFFF" size={20} strokeWidth={2.5} />
            </TouchableOpacity>
            {viewerImages.length > 0 && (
              <>
                <Image 
                  source={{ uri: viewerImages[viewerIndex].startsWith('http') ? viewerImages[viewerIndex] : (viewerImages[viewerIndex].startsWith('/uploads/') ? `${API_URL}${viewerImages[viewerIndex]}` : (viewerImages[viewerIndex].startsWith('data:') ? viewerImages[viewerIndex] : `data:image/jpeg;base64,${viewerImages[viewerIndex]}`)) }} 
                  style={styles.viewerLargeImage} 
                />
                {viewerImages.length > 1 && (
                  <>
                    <TouchableOpacity style={styles.viewerNavLeft} onPress={() => setViewerIndex(prev => (prev === 0 ? viewerImages.length - 1 : prev - 1))}>
                      <ChevronLeft color="#FFFFFF" size={24} />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.viewerNavRight} onPress={() => setViewerIndex(prev => (prev === viewerImages.length - 1 ? 0 : prev + 1))}>
                      <ChevronRight color="#FFFFFF" size={24} />
                    </TouchableOpacity>
                  </>
                )}
                <View style={styles.viewerThumbnailsContainer}>
                  {viewerImages.map((img, i) => (
                    <TouchableOpacity key={i} onPress={() => setViewerIndex(i)} style={[styles.viewerThumbnailWrapper, viewerIndex === i && styles.viewerThumbnailActive]}>
                      <Image source={{ uri: img.startsWith('http') ? img : (img.startsWith('/uploads/') ? `${API_URL}${img}` : (img.startsWith('data:') ? img : `data:image/jpeg;base64,${img}`)) }} style={styles.viewerThumbnail} />
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Loading Overlay */}
      {isLoadingCargoes && (
        <View style={styles.loadingOverlay}>
          <IOSSpinner />
        </View>
      )}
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
  inputGroup: {
    marginBottom: 20,
  },
  formInput: {
    height: 48,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#C7C7CC',
    borderRadius: 16,
    paddingHorizontal: 16,
    fontSize: 15,
    color: '#000000',
  },
  dropdownContainer: {
    marginTop: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#C7C7CC',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    zIndex: 1000,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F2F2F7',
  },
  dropdownItemText: {
    fontSize: 15,
    color: '#1C1C1E',
    fontWeight: '500',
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
    borderWidth: 0.5, borderColor: '#E5E5EA', position: 'relative', overflow: 'hidden'
  },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 8, borderRadius: 20, zIndex: 2 },
  tabItemActive: { }, // Removed static background since sliding pill handles it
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
  // Styled Search Bar (Uiverse inspired)
  iosSearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF', // Light variant background
    borderWidth: 1,
    borderColor: '#E5E5EA', // Light border
    borderRadius: 8, // 0.5rem
    paddingLeft: 12,
    paddingRight: 6,
    height: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    elevation: 0,
  },
  iosSearchInput: {
    flex: 1,
    fontSize: 14,
    color: '#1C1C1E',
    padding: 0,
    height: '100%',
  },
  searchKbdBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F4F4F5', // Light muted background
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 4,
    paddingHorizontal: 6,
    height: 24,
  },
  searchKbdText: {
    fontSize: 10,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontWeight: '600',
    color: '#9C9C9C',
  },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: '#F2F2F7',
    borderRadius: 9,
    padding: 2,
    position: 'relative',
    height: 34,
    marginTop: 12,
  },
  segmentedActiveBg: {
    position: 'absolute',
    top: 2,
    bottom: 2,
    backgroundColor: '#8E5BDC', // Purple sliding pill
    borderRadius: 7,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  segmentBtn: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  segmentBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#8E8E93',
  },
  segmentBtnTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  floatingActionBtn: {
    position: 'absolute',
    right: 20,
    bottom: 110,
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#8E5BDC',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
    overflow: 'hidden',
  },

  // Driver Dashboard New Styles
  chartCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EFEFF4',
  },
  chartBarsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 150,
    paddingTop: 10,
  },
  chartBarCol: {
    alignItems: 'center',
    flex: 1,
  },
  chartBarBg: {
    width: 24,
    height: 100,
    backgroundColor: '#F2F2F7',
    borderRadius: 12,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    marginBottom: 8,
  },
  chartBarFillStat: {
    width: '100%',
    borderRadius: 12,
  },
  msgBubbleContainer: {
    width: '100%',
    marginVertical: 4,
  },
  chartBarLabel: {
    fontSize: 11,
    color: '#8E8E93',
    fontWeight: '700',
  },
  weightStatCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EFEFF4',
  },
  weightStatIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  weightStatTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1C1C1E',
    marginBottom: 2,
  },
  weightStatDesc: {
    fontSize: 12,
    color: '#8E8E93',
    fontWeight: '500',
  },
  weightStatPrice: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1C1C1E',
  },
  reviewCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EFEFF4',
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  reviewAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F2F2F7',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  reviewAuthor: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1C1C1E',
  },
  reviewDate: {
    fontSize: 11,
    color: '#8E8E93',
    fontWeight: '500',
  },
  reviewStars: {
    flexDirection: 'row',
    gap: 2,
  },
  reviewText: {
    fontSize: 13,
    color: '#3A3A3C',
    lineHeight: 18,
    fontWeight: '500',
  },
  segmentedControlFourWay: {
    flexDirection: 'row',
    backgroundColor: '#F2F2F7',
    borderRadius: 14,
    padding: 3,
    position: 'relative',
    height: 44,
    marginTop: 12,
    alignItems: 'center',
  },
  segmentedActiveBgFourWay: {
    position: 'absolute',
    top: 3,
    bottom: 3,
    backgroundColor: '#8E5BDC',
    borderRadius: 11,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  segmentBtnFourWay: {
    flex: 1,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  segmentBtnTextFourWay: {
    fontSize: 13,
    fontWeight: '700',
    color: '#8E8E93',
  },
  loadingOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
  },
  spinnerWrapper: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  spinnerContainer: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  spinnerBlade: {
    position: 'absolute',
    width: 3.5,
    height: 11,
    backgroundColor: '#FFFFFF',
    borderRadius: 1.75,
    left: '50%',
    marginLeft: -1.75,
    top: '50%',
    marginTop: -5.5,
  },
  viewerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  viewerContainer: {
    width: width,
    height: height * 0.8,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  viewerCloseBtn: {
    position: 'absolute',
    top: 40,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FF3B30',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10000,
  },
  viewerLargeImage: {
    width: width * 0.9,
    height: height * 0.5,
    borderRadius: 16,
    resizeMode: 'contain',
  },
  viewerNavLeft: {
    position: 'absolute',
    left: 16,
    top: '50%',
    marginTop: -20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999,
  },
  viewerNavRight: {
    position: 'absolute',
    right: 16,
    top: '50%',
    marginTop: -20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999,
  },
  viewerThumbnailsContainer: {
    position: 'absolute',
    bottom: 20,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    width: '100%',
  },
  viewerThumbnailWrapper: {
    width: 50,
    height: 50,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: 'transparent',
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  viewerThumbnailActive: {
    borderColor: '#8E5BDC',
  },
  viewerThumbnail: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
});

export default MainTabScreen;
