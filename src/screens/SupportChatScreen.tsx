import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Keyboard,
  Platform,
  Alert,
  Dimensions,
  SafeAreaView
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LinearGradient from 'react-native-linear-gradient';
import { ArrowLeft, Send, Check, ShieldAlert } from 'lucide-react-native';
import { API_URL } from '../lib/config';

const { width } = Dimensions.get('window');

interface SupportChatScreenProps {
  userPhone?: string;
  userName?: string;
  deviceId?: string;
  onClose: () => void;
}

function getCleanPhone(phone: string): string {
  if (!phone) return '';
  let cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 9) {
    cleaned = '998' + cleaned;
  }
  return cleaned;
}

export function SupportChatScreen({
  userPhone = '',
  userName = '',
  deviceId = '',
  onClose
}: SupportChatScreenProps) {
  const [onboarded, setOnboarded] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<'uz' | 'ru' | 'en' | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  
  // Operator states
  const [isOperatorOnline, setIsOperatorOnline] = useState(false);
  const [isOperatorTyping, setIsOperatorTyping] = useState(false);
  const [typingDots, setTypingDots] = useState('.');

  const scrollViewRef = useRef<ScrollView>(null);
  const pollIntervalRef = useRef<any>(null);
  const statusIntervalRef = useRef<any>(null);

  // Auto-scroll helper
  const scrollToBottom = (animated = true) => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated });
    }, 100);
  };

  // Typing animation for operator
  useEffect(() => {
    if (isOperatorTyping) {
      const interval = setInterval(() => {
        setTypingDots(prev => {
          if (prev === '...') return '.';
          return prev + '.';
        });
      }, 500);
      return () => clearInterval(interval);
    }
  }, [isOperatorTyping]);

  // Resolve user info
  const [activePhone, setActivePhone] = useState(userPhone);
  const [activeName, setActiveName] = useState(userName);
  const [activeDeviceId, setActiveDeviceId] = useState(deviceId);

  useEffect(() => {
    const loadUserInfo = async () => {
      let phone = userPhone;
      let name = userName;
      let devId = deviceId;

      if (!phone) {
        phone = (await AsyncStorage.getItem('last_logged_in_phone')) || '';
      }
      if (!phone) {
        const savedData = await AsyncStorage.getItem('user_full_data');
        if (savedData) {
          const parsed = JSON.parse(savedData);
          phone = parsed.phoneNumber || '';
        }
      }

      if (!devId) {
        devId = (await AsyncStorage.getItem('device_id')) || '';
      }

      // Fetch precise user data directly from DB
      if (phone) {
        try {
          const cleanPhone = getCleanPhone(phone);
          const res = await fetch(`${API_URL}/api/users/${cleanPhone}`);
          if (res.ok) {
            const dbUser = await res.json();
            if (dbUser && (dbUser.first_name || dbUser.last_name)) {
              name = `${dbUser.first_name || ''} ${dbUser.last_name || ''}`.trim();
            }
          }
        } catch (err) {
          console.warn("Ism familiyani bazadan olishda xatolik:", err);
        }
      }

      if (!name || name === '') {
        name = 'Foydalanuvchi';
      }

      setActivePhone(phone);
      setActiveName(name);
      setActiveDeviceId(devId);
    };

    loadUserInfo();
  }, [userPhone, userName, deviceId]);

  // Fetch messages from Node.js
  const fetchMessages = async () => {
    if (!activePhone) return;
    const cleanPhone = getCleanPhone(activePhone);
    try {
      const res = await fetch(`${API_URL}/api/messages/${cleanPhone}`);
      if (res.ok) {
        const allMsgs = await res.json();
        // Filter messages for support chat
        const supportMsgs = allMsgs.filter((m: any) => m.chatId === 'support');
        
        // Map messages to local structure
        const mapped = supportMsgs.map((m: any) => ({
          id: m._id,
          text: m.text,
          isSender: getCleanPhone(m.senderPhone) === cleanPhone,
          time: m.createdAt ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Hozir'
        }));
        
        setMessages(mapped);
      }
    } catch (err) {
      console.warn('Error fetching support messages:', err);
    }
  };

  // Poll messages and operator status
  useEffect(() => {
    if (onboarded && activePhone) {
      fetchMessages();
      scrollToBottom(false);

      pollIntervalRef.current = setInterval(() => {
        fetchMessages();
      }, 3000);

      // Check status loop for operator presence & typing
      const checkOperatorStatus = async () => {
        try {
          const res = await fetch(`${API_URL}/api/devices/check-status`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              phone_number: activePhone,
              deviceId: activeDeviceId
            })
          });
          if (res.ok) {
            const data = await res.json();
            setIsOperatorOnline(data.is_operator_online);
            setIsOperatorTyping(data.is_operator_typing);
          }
        } catch (err) {
          console.warn('Error checking operator status:', err);
        }
      };

      checkOperatorStatus();
      statusIntervalRef.current = setInterval(checkOperatorStatus, 3000);
    }

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      if (statusIntervalRef.current) clearInterval(statusIntervalRef.current);
    };
  }, [onboarded, activePhone, activeDeviceId]);

  // Handle NEXT action in language selection onboarding
  const handleOnboardingNext = async () => {
    if (!selectedLanguage) {
      Alert.alert("E'lon", "Iltimos, muloqot tilini tanlang!");
      return;
    }

    setIsLoading(true);
    const cleanPhone = getCleanPhone(activePhone) || 'noma_lum';
    const cleanName = activeName || 'Noma\'lum';

    // Set welcome text based on selected language
    let welcomeText = '';
    if (selectedLanguage === 'uz') {
      welcomeText = "Assalomu alaykum! Sifatli yordam ko'rsatish xizmatiga xush kelibsiz. Sizga qanday yordam bera olamiz?";
    } else if (selectedLanguage === 'ru') {
      welcomeText = "Здравствуйте! Добро пожаловать в службу поддержки. Чем мы можем вам помочь?";
    } else {
      welcomeText = "Hello! Welcome to our support service. How can we assist you today?";
    }

    try {
      // POST the welcome greeting to MongoDB from 'support' to the user
      await fetch(`${API_URL}/api/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chatId: 'support',
          senderPhone: 'support',
          senderName: 'Load uz Yordam markazi',
          receiverPhone: cleanPhone,
          receiverName: cleanName,
          text: welcomeText,
          language: selectedLanguage
        })
      });

      // Fetch immediately
      await fetchMessages();
      setOnboarded(true);
      scrollToBottom();
    } catch (err) {
      console.warn('Error saving language welcome message:', err);
      // fallback to offline mode UI onboarding
      setOnboarded(true);
    } finally {
      setIsLoading(false);
    }
  };

  // Send message
  const handleSendMessage = async () => {
    if (!inputText.trim() || isSending) return;
    const textToSend = inputText.trim();
    setInputText('');
    setIsSending(true);

    const cleanPhone = getCleanPhone(activePhone) || 'noma_lum';
    const cleanName = activeName || 'Foydalanuvchi';

    // Optimistically update locally
    setMessages(prev => [
      ...prev,
      {
        id: Date.now().toString(),
        text: textToSend,
        isSender: true,
        time: 'Hozir'
      }
    ]);
    scrollToBottom();

    try {
      await fetch(`${API_URL}/api/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chatId: 'support',
          senderPhone: cleanPhone,
          senderName: cleanName,
          receiverPhone: 'support',
          receiverName: 'Load uz Yordam markazi',
          text: textToSend,
          language: selectedLanguage || 'uz'
        })
      });
      await fetchMessages();
      scrollToBottom();
    } catch (err) {
      console.warn('Error sending message:', err);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onClose} activeOpacity={0.7}>
          <ArrowLeft color="#FFFFFF" size={24} />
        </TouchableOpacity>
        
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>Load uz Yordam markazi</Text>
          {onboarded && (
            <View style={styles.statusRow}>
              <View style={[styles.statusDot, { backgroundColor: isOperatorOnline ? '#32D74B' : '#8E8E93' }]} />
              <Text style={styles.statusText}>
                {isOperatorOnline ? 'Onlayn' : 'Oflayn'}
                {isOperatorTyping && ` (yozmoqda${typingDots})`}
              </Text>
            </View>
          )}
        </View>
        <View style={styles.headerPlaceholder} />
      </View>

      {/* Main Content Area */}
      {!onboarded ? (
        // Language Onboarding View
        <View style={styles.onboardingContainer}>
          <View style={styles.onboardingCard}>
            <View style={styles.shieldIconContainer}>
              <LinearGradient
                colors={['#8E5BDC', '#5856D6']}
                style={styles.shieldIconGradient}
              >
                <Text style={{ fontSize: 32 }}>🛡️</Text>
              </LinearGradient>
            </View>
            
            <Text style={styles.onboardingTitle}>Muloqot tilini tanlang</Text>
            <Text style={styles.onboardingSubtitle}>
              Sizga qulay tilda xizmat ko'rsatishimiz uchun quyidagi tillardan birini tanlang.
            </Text>

            {/* Checkbox Uzbek */}
            <TouchableOpacity
              style={[
                styles.checkboxOption,
                selectedLanguage === 'uz' && styles.checkboxOptionActive
              ]}
              onPress={() => setSelectedLanguage('uz')}
              activeOpacity={0.8}
            >
              <Text style={styles.checkboxLabel}>O'zbek tili</Text>
              <View style={[styles.checkbox, selectedLanguage === 'uz' && styles.checkboxChecked]}>
                {selectedLanguage === 'uz' && <Check color="#FFFFFF" size={14} strokeWidth={3} />}
              </View>
            </TouchableOpacity>

            {/* Checkbox Russian */}
            <TouchableOpacity
              style={[
                styles.checkboxOption,
                selectedLanguage === 'ru' && styles.checkboxOptionActive
              ]}
              onPress={() => setSelectedLanguage('ru')}
              activeOpacity={0.8}
            >
              <Text style={styles.checkboxLabel}>Русский язык</Text>
              <View style={[styles.checkbox, selectedLanguage === 'ru' && styles.checkboxChecked]}>
                {selectedLanguage === 'ru' && <Check color="#FFFFFF" size={14} strokeWidth={3} />}
              </View>
            </TouchableOpacity>

            {/* Checkbox English */}
            <TouchableOpacity
              style={[
                styles.checkboxOption,
                selectedLanguage === 'en' && styles.checkboxOptionActive
              ]}
              onPress={() => setSelectedLanguage('en')}
              activeOpacity={0.8}
            >
              <Text style={styles.checkboxLabel}>English language</Text>
              <View style={[styles.checkbox, selectedLanguage === 'en' && styles.checkboxChecked]}>
                {selectedLanguage === 'en' && <Check color="#FFFFFF" size={14} strokeWidth={3} />}
              </View>
            </TouchableOpacity>

            {/* NEXT Button */}
            <TouchableOpacity
              style={styles.nextButtonContainer}
              onPress={handleOnboardingNext}
              activeOpacity={0.8}
              disabled={isLoading}
            >
              <LinearGradient
                colors={['#8E5BDC', '#5856D6']}
                style={styles.nextButtonGradient}
              >
                {isLoading ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.nextButtonText}>KIRISH / NEXT</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        // Chat Thread View
        <View style={styles.chatWrapper}>
          <ScrollView
            ref={scrollViewRef}
            style={styles.scrollStyle}
            contentContainerStyle={styles.scrollContentStyle}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() => scrollToBottom(true)}
          >
            {messages.map((msg, index) => (
              <View
                key={msg.id || index}
                style={[
                  styles.messageBubbleContainer,
                  msg.isSender ? styles.senderAlign : styles.receiverAlign
                ]}
              >
                <View
                  style={[
                    styles.messageBubble,
                    msg.isSender ? styles.senderBubble : styles.receiverBubble
                  ]}
                >
                  <Text
                    style={[
                      styles.messageText,
                      msg.isSender ? styles.senderText : styles.receiverText
                    ]}
                  >
                    {msg.text}
                  </Text>
                  <Text
                    style={[
                      styles.messageTime,
                      msg.isSender ? styles.senderTime : styles.receiverTime
                    ]}
                  >
                    {msg.time}
                  </Text>
                </View>
              </View>
            ))}
          </ScrollView>

          {/* Typing indicator placeholder in chat */}
          {isOperatorTyping && (
            <View style={styles.typingIndicatorBubbleRow}>
              <View style={styles.typingIndicatorBubble}>
                <View style={styles.typingDotAnim} />
                <View style={[styles.typingDotAnim, { marginHorizontal: 3 }]} />
                <View style={styles.typingDotAnim} />
              </View>
            </View>
          )}

          {/* Chat Input Row */}
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              placeholder="Savolingizni yozing..."
              placeholderTextColor="#8E8E93"
              value={inputText}
              onChangeText={setInputText}
              multiline
            />
            <TouchableOpacity
              style={styles.sendBtn}
              onPress={handleSendMessage}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={['#8E5BDC', '#5856D6']}
                style={styles.sendBtnGradient}
              >
                <Send color="#FFFFFF" size={18} />
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F11', // Dark obsidian theme
  },
  header: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#16161A',
    borderBottomWidth: 1,
    borderBottomColor: '#222226',
    paddingHorizontal: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#26262B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitleContainer: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    color: '#8E8E93',
    fontSize: 11,
    fontWeight: '600',
  },
  headerPlaceholder: {
    width: 40,
  },
  onboardingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  onboardingCard: {
    width: '100%',
    backgroundColor: '#16161A',
    borderRadius: 32,
    borderWidth: 1.5,
    borderColor: '#26262B',
    padding: 24,
    alignItems: 'center',
  },
  shieldIconContainer: {
    width: 70,
    height: 70,
    borderRadius: 35,
    overflow: 'hidden',
    marginBottom: 20,
  },
  shieldIconGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  onboardingTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 8,
    textAlign: 'center',
  },
  onboardingSubtitle: {
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  checkboxOption: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1E1E24',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#2C2C32',
    paddingVertical: 16,
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  checkboxOptionActive: {
    borderColor: '#8E5BDC',
    backgroundColor: '#1E1E24',
  },
  checkboxLabel: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#4E4E54',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#8E5BDC',
    borderColor: '#8E5BDC',
  },
  nextButtonContainer: {
    width: '100%',
    height: 54,
    borderRadius: 27,
    overflow: 'hidden',
    marginTop: 20,
  },
  nextButtonGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  nextButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  chatWrapper: {
    flex: 1,
  },
  scrollStyle: {
    flex: 1,
  },
  scrollContentStyle: {
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  messageBubbleContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    width: '100%',
  },
  senderAlign: {
    justifyContent: 'flex-end',
  },
  receiverAlign: {
    justifyContent: 'flex-start',
  },
  messageBubble: {
    maxWidth: '80%',
    borderRadius: 20,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  senderBubble: {
    backgroundColor: '#8E5BDC',
    borderBottomRightRadius: 4,
  },
  receiverBubble: {
    backgroundColor: '#26262B',
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 21,
  },
  senderText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  receiverText: {
    color: '#E5E5EA',
    fontWeight: '500',
  },
  messageTime: {
    fontSize: 10,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  senderTime: {
    color: '#DFD5F4',
  },
  receiverTime: {
    color: '#8E8E93',
  },
  typingIndicatorBubbleRow: {
    flexDirection: 'row',
    paddingLeft: 16,
    marginBottom: 16,
  },
  typingIndicatorBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#26262B',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  typingDotAnim: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#8E8E93',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#16161A',
    borderTopWidth: 1,
    borderTopColor: '#222226',
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 100,
    backgroundColor: '#26262B',
    borderRadius: 22,
    paddingHorizontal: 20,
    paddingVertical: 10,
    color: '#FFFFFF',
    fontSize: 15,
    marginRight: 10,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
  },
  sendBtnGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  }
});
