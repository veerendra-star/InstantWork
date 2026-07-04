import React, { useState, useEffect, useContext, useRef } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, TextInput, KeyboardAvoidingView, Platform, Image, Alert, Linking
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { io } from 'socket.io-client';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { COLORS } from '../../constants/colors';
import api from '../../api/axios';
import { AuthContext } from '../../context/AuthContext';

export default function ChatConversationScreen({ navigation, route }) {
  const { workerName, jobTitle, bookingId } = route.params || {};
  const { user } = useContext(AuthContext);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [bookingData, setBookingData] = useState(null);
  
  const [showPlusMenu, setShowPlusMenu] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);

  const scrollRef = useRef(null);
  const socketRef = useRef(null);
  const recordingTimer = useRef(null);

  // Determine other user's name
  const isOwner = user?.role === 'owner';
  const partnerName = isOwner ? (workerName || 'Worker') : (bookingData?.owner?.name || 'Owner');

  // Fetch initial data
  const fetchBookingData = async () => {
    if (!bookingId) return;
    try {
      const response = await api.get(`/api/bookings/${bookingId}`);
      setBookingData(response.data);
      
      const formatted = response.data.messages.map(m => {
        const isVoice = m.text.startsWith('[VOICE]');
        const isImage = m.text.startsWith('[IMAGE]');
        return {
          id: m._id,
          text: isVoice ? '[Voice Message]' : (isImage ? '[Photo]' : m.text),
          voice: isVoice,
          image: isImage ? m.text.replace('[IMAGE]', '') : null,
          sender: m.sender?.role === 'owner' ? 'owner' : 'worker',
          time: m.time ? new Date(m.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Now',
        };
      });
      setMessages(formatted);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: false }), 200);
    } catch (error) {
      console.error('Error fetching chat messages:', error);
    }
  };

  useEffect(() => {
    fetchBookingData();

    const socketUrl = api.defaults.baseURL;
    const socket = io(socketUrl, { transports: ['websocket'], forceNew: true });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('joinRoom', bookingId);
      if (user?.id) socket.emit('joinUser', user.id);
    });

    socket.on('receiveMessage', (m) => {
      const isVoice = m.text.startsWith('[VOICE]');
      const isImage = m.text.startsWith('[IMAGE]');
      const formatted = {
        id: m._id,
        text: isVoice ? '[Voice Message]' : (isImage ? '[Photo]' : m.text),
        voice: isVoice,
        image: isImage ? m.text.replace('[IMAGE]', '') : null,
        sender: m.sender?.role === 'owner' ? 'owner' : 'worker',
        time: m.time ? new Date(m.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Now',
      };

      setMessages(prev => {
        if (prev.some(item => item.id === formatted.id)) return prev;
        return [...prev, formatted];
      });
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    });

    return () => socket.disconnect();
  }, [bookingId, user?.id]);

  const sendMessage = async () => {
    if (!message.trim() || !bookingId) return;
    try {
      const textToSend = message.trim();
      setMessage('');
      const response = await api.post(`/api/bookings/${bookingId}/messages`, { text: textToSend });
      const formatted = response.data.map(m => {
        const isVoice = m.text.startsWith('[VOICE]');
        const isImage = m.text.startsWith('[IMAGE]');
        return {
          id: m._id,
          text: isVoice ? '[Voice Message]' : (isImage ? '[Photo]' : m.text),
          voice: isVoice,
          image: isImage ? m.text.replace('[IMAGE]', '') : null,
          sender: m.sender?.role === 'owner' ? 'owner' : 'worker',
          time: m.time ? new Date(m.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Now',
        };
      });
      setMessages(formatted);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const sendImageMessage = async (uri) => {
    try {
      const response = await api.post(`/api/bookings/${bookingId}/messages`, { text: `[IMAGE]${uri}` });
      const formatted = response.data.map(m => {
        const isVoice = m.text.startsWith('[VOICE]');
        const isImage = m.text.startsWith('[IMAGE]');
        return {
          id: m._id,
          text: isVoice ? '[Voice Message]' : (isImage ? '[Photo]' : m.text),
          voice: isVoice,
          image: isImage ? m.text.replace('[IMAGE]', '') : null,
          sender: m.sender?.role === 'owner' ? 'owner' : 'worker',
          time: m.time ? new Date(m.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Now',
        };
      });
      setMessages(formatted);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (error) {
      console.error('Error sending image:', error);
    }
  };

  const handlePickImage = async () => {
    setShowPlusMenu(false);
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Gallery permission is required!');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        sendImageMessage(result.assets[0].uri);
      }
    } catch (e) {
      console.log('Image picker error:', e);
    }
  };

  const handleCamera = async () => {
    setShowPlusMenu(false);
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Camera permission is required!');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        sendImageMessage(result.assets[0].uri);
      }
    } catch (e) {
      console.log('Camera error:', e);
    }
  };

  const handleShareLocation = async () => {
    setShowPlusMenu(false);
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Location permission is required!');
        return;
      }
      let loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${loc.coords.latitude},${loc.coords.longitude}`;
      Linking.openURL(mapsUrl);
    } catch (error) {
      console.error('Error opening location map:', error);
    }
  };

  const handleStartRecording = () => {
    setIsRecording(true);
    setRecordingDuration(0);
    recordingTimer.current = setInterval(() => {
      setRecordingDuration(prev => prev + 1);
    }, 1000);
  };

  const handleStopRecording = async () => {
    clearInterval(recordingTimer.current);
    setIsRecording(false);
    if (recordingDuration > 0) {
      try {
        const response = await api.post(`/api/bookings/${bookingId}/messages`, { text: `[VOICE]${recordingDuration}` });
        const formatted = response.data.map(m => {
          const isVoice = m.text.startsWith('[VOICE]');
          const isImage = m.text.startsWith('[IMAGE]');
          return {
            id: m._id,
            text: isVoice ? '[Voice Message]' : (isImage ? '[Photo]' : m.text),
            voice: isVoice,
            image: isImage ? m.text.replace('[IMAGE]', '') : null,
            sender: m.sender?.role === 'owner' ? 'owner' : 'worker',
            time: m.time ? new Date(m.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Now',
          };
        });
        setMessages(formatted);
        setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
      } catch (error) {
        console.error('Error sending voice message:', error);
      }
    }
  };

  const formatDuration = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const isCompleted = bookingData?.status === 'Completed';

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={20} color="#FFF" />
        </TouchableOpacity>
        <View style={styles.avatarSmall}>
          <Text style={styles.avatarSmallText}>{partnerName.charAt(0).toUpperCase()}</Text>
          <View style={styles.onlineDot} />
        </View>
        <View style={styles.headerInfo}>
          <Text style={styles.headerName}>{partnerName}</Text>
          <Text style={styles.headerRole}>{isOwner ? 'Worker' : 'Job Owner'}</Text>
        </View>
        <TouchableOpacity style={styles.callBtn}>
          <Ionicons name="call" size={20} color="#8252E9" />
        </TouchableOpacity>
      </View>

      <View style={{ flex: 1, backgroundColor: '#0B0914' }}>
        {/* Stepper Tracking Header */}
        <View style={styles.trackingHeader}>
          <Text style={styles.chatTrackerTitle}>Status Tracking</Text>
          <View style={[styles.stepperContainer, { paddingHorizontal: 0, marginTop: 8, paddingBottom: 0 }]}>
            <View style={styles.connectingLine} />
            <View style={[styles.activeLine, { width: isCompleted ? '100%' : '0%' }]} />

            {/* Step 1 */}
            <View style={styles.stepItem}>
              <View style={[
                styles.stepCircle, 
                isCompleted ? styles.stepCircleCompleted : styles.stepCircleActive
              ]}>
                {isCompleted ? (
                  <Ionicons name="checkmark" size={12} color="#FFF" />
                ) : (
                  <Text style={{ fontSize: 12 }}>👷</Text>
                )}
              </View>
              <Text style={styles.stepLabel}>On way</Text>
              <Text style={styles.stepTime}>Assigned</Text>
            </View>

            {/* Step 2 */}
            <View style={styles.stepItem}>
              <View style={[
                styles.stepCircle, 
                isCompleted ? styles.stepCircleCompleted : styles.stepCircleInactive
              ]}>
                <Ionicons name="flag" size={10} color={isCompleted ? '#FFF' : '#A5A2BA'} />
              </View>
              <Text style={styles.stepLabel}>Reached</Text>
              <Text style={styles.stepTime}>{isCompleted ? 'Completed' : 'Pending'}</Text>
            </View>
          </View>
        </View>

        {/* Chat Messages */}
        <ScrollView
          ref={scrollRef}
          style={styles.chatMessagesArea}
          contentContainerStyle={{ padding: 16, gap: 10 }}
          showsVerticalScrollIndicator={false}
        >
          {messages.length === 0 ? (
            <View style={styles.chatEmpty}>
              <Ionicons name="chatbubble-ellipses-outline" size={48} color="rgba(255,255,255,0.2)" />
              <Text style={styles.chatEmptyText}>Send a message to coordinate details</Text>
            </View>
          ) : (
            messages.map((msg) => {
              const amISender = (user?.role === 'worker' && msg.sender === 'worker') || 
                                (user?.role === 'owner' && msg.sender === 'owner');
              return (
                <View
                  key={msg.id}
                  style={[
                    styles.msgWrap,
                    amISender ? styles.msgWrapSent : styles.msgWrapRecv
                  ]}
                >
                  <View style={[
                    styles.bubble,
                    amISender ? styles.bubbleSent : styles.bubbleRecv
                  ]}>
                    {msg.voice ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, width: 180, paddingVertical: 4 }}>
                        <TouchableOpacity style={styles.playIconCircle}>
                          <Ionicons name="play" size={16} color="#FFF" />
                        </TouchableOpacity>
                        <View style={styles.waveformContainer}>
                          <View style={[styles.waveBar, { height: 12 }]} />
                          <View style={[styles.waveBar, { height: 18 }]} />
                          <View style={[styles.waveBar, { height: 10 }]} />
                          <View style={[styles.waveBar, { height: 24 }]} />
                          <View style={[styles.waveBar, { height: 16 }]} />
                          <View style={[styles.waveBar, { height: 20 }]} />
                          <View style={[styles.waveBar, { height: 14 }]} />
                          <View style={[styles.waveBar, { height: 8 }]} />
                        </View>
                        <Text style={styles.voiceDuration}>0:05</Text>
                      </View>
                    ) : msg.image ? (
                      <Image source={{ uri: msg.image }} style={styles.bubbleImage} />
                    ) : (
                      <Text style={styles.bubbleText}>{msg.text}</Text>
                    )}
                  </View>
                  <Text style={styles.msgTime}>{msg.time}</Text>
                </View>
              );
            })
          )}
        </ScrollView>

        {/* Plus Actions Overlay Menu */}
        {showPlusMenu && (
          <View style={styles.plusMenuContainer}>
            <TouchableOpacity style={styles.plusOption} onPress={handlePickImage}>
              <View style={[styles.plusIconWrap, { backgroundColor: '#E8F5E9' }]}>
                <Ionicons name="image" size={24} color="#2E7D32" />
              </View>
              <Text style={styles.plusOptionText}>Gallery</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.plusOption} onPress={handleCamera}>
              <View style={[styles.plusIconWrap, { backgroundColor: '#E3F2FD' }]}>
                <Ionicons name="camera" size={24} color="#1565C0" />
              </View>
              <Text style={styles.plusOptionText}>Camera</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.plusOption} onPress={handleShareLocation}>
              <View style={[styles.plusIconWrap, { backgroundColor: '#FFF3E0' }]}>
                <Ionicons name="location" size={24} color="#E65100" />
              </View>
              <Text style={styles.plusOptionText}>Location</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Custom Input Bar */}
        <View style={styles.chatInputBar}>
          {isRecording ? (
            <View style={styles.recordingContainer}>
              <Ionicons name="recording" size={24} color="#EF4444" />
              <Text style={styles.recordingText}>{formatDuration(recordingDuration)}</Text>
              <Text style={styles.recordingSlide}>Recording voice...</Text>
              <TouchableOpacity onPress={handleStopRecording} style={styles.stopRecordBtn}>
                <Ionicons name="send" size={20} color="#FFF" />
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <TouchableOpacity 
                style={styles.chatAddBtn}
                onPress={() => setShowPlusMenu(!showPlusMenu)}
              >
                <Ionicons name={showPlusMenu ? "close" : "add"} size={26} color="#A5A2BA" />
              </TouchableOpacity>
              
              <View style={styles.chatInputWrap}>
                <TextInput
                  style={styles.chatInput}
                  placeholder="Type a message..."
                  placeholderTextColor="#6F6C87"
                  value={message}
                  onChangeText={setMessage}
                  multiline
                  onFocus={() => setShowPlusMenu(false)}
                />
              </View>

              {message.trim() ? (
                <TouchableOpacity style={styles.chatSendBtn} onPress={sendMessage}>
                  <Ionicons name="send" size={18} color="#FFF" style={{ marginLeft: 3 }} />
                </TouchableOpacity>
              ) : (
                <TouchableOpacity style={styles.chatMicBtn} onPress={handleStartRecording}>
                  <Ionicons name="mic" size={22} color="#FFF" />
                </TouchableOpacity>
              )}
            </>
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0914' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    paddingTop: 56,
    backgroundColor: '#15122B',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  backBtn: {
    width: 40, height: 40,
    borderRadius: 12,
    backgroundColor: '#1E1B3A',
    alignItems: 'center', justifyContent: 'center',
    marginRight: 12,
  },
  avatarSmall: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: '#8252E9', alignItems: 'center', justifyContent: 'center',
  },
  avatarSmallText: { fontSize: 16, fontWeight: 'bold', color: '#FFF' },
  onlineDot: {
    position: 'absolute', bottom: 0, right: 0,
    width: 12, height: 12, borderRadius: 6,
    backgroundColor: '#10B981',
    borderWidth: 2, borderColor: '#15122B',
  },
  headerInfo: { flex: 1, marginLeft: 12 },
  headerName: { fontSize: 16, fontWeight: '700', color: '#FFF' },
  headerRole: { fontSize: 12, color: '#A78BFA', marginTop: 2, fontWeight: '500' },
  callBtn: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: '#1E1B3A',
    alignItems: 'center', justifyContent: 'center',
  },
  
  // Tracking
  trackingHeader: {
    backgroundColor: '#15122B',
    padding: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  chatTrackerTitle: {
    fontSize: 13,
    color: '#A5A2BA',
    fontWeight: '600',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: 16,
    paddingBottom: 10,
    position: 'relative',
  },
  connectingLine: {
    position: 'absolute',
    top: 14,
    left: 40,
    right: 40,
    height: 3,
    backgroundColor: '#2A2644',
    borderRadius: 2,
  },
  activeLine: {
    position: 'absolute',
    top: 14,
    left: 40,
    height: 3,
    backgroundColor: '#8252E9',
    borderRadius: 2,
  },
  stepItem: { alignItems: 'center', width: 60 },
  stepCircle: {
    width: 32, height: 32, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 8,
    borderWidth: 3,
    borderColor: '#15122B',
  },
  stepCircleActive: { backgroundColor: '#8252E9' },
  stepCircleCompleted: { backgroundColor: '#10B981' },
  stepCircleInactive: { backgroundColor: '#2A2644' },
  stepLabel: { fontSize: 12, fontWeight: '600', color: '#FFF' },
  stepTime: { fontSize: 10, color: '#A5A2BA', marginTop: 2 },
  
  // Chat Area
  chatMessagesArea: { flex: 1 },
  chatEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center', marginTop: 100 },
  chatEmptyText: { color: '#6F6C87', fontSize: 14, marginTop: 12, fontWeight: '500' },
  msgWrap: { maxWidth: '80%', marginBottom: 12 },
  msgWrapSent: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  msgWrapRecv: { alignSelf: 'flex-start', alignItems: 'flex-start' },
  bubble: {
    padding: 14,
    borderRadius: 20,
  },
  bubbleSent: {
    backgroundColor: '#8252E9',
    borderBottomRightRadius: 4,
  },
  bubbleRecv: {
    backgroundColor: '#1E1B3A',
    borderBottomLeftRadius: 4,
  },
  bubbleText: { color: '#FFF', fontSize: 15, lineHeight: 22 },
  bubbleImage: { width: 220, height: 160, borderRadius: 12 },
  msgTime: {
    fontSize: 10,
    color: '#6F6C87',
    marginTop: 4,
    paddingHorizontal: 4,
    fontWeight: '500',
  },
  
  // Plus Menu
  plusMenuContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: '#1E1B3A',
    paddingVertical: 24,
    paddingHorizontal: 32,
    justifyContent: 'flex-start',
    gap: 32,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },
  plusOption: {
    alignItems: 'center',
    width: 64,
    gap: 8,
  },
  plusIconWrap: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusOptionText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    fontWeight: '500',
  },
  
  // Input Bar
  chatInputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 12,
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
    backgroundColor: '#15122B',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
    gap: 8,
  },
  chatAddBtn: {
    width: 44, height: 44,
    alignItems: 'center', justifyContent: 'center',
  },
  chatInputWrap: {
    flex: 1,
    backgroundColor: '#1E1B3A',
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    minHeight: 44,
    maxHeight: 120,
  },
  chatInput: {
    flex: 1,
    color: '#FFF',
    fontSize: 15,
  },
  chatSendBtn: {
    width: 44, height: 44,
    borderRadius: 22,
    backgroundColor: '#8252E9',
    alignItems: 'center', justifyContent: 'center',
  },
  chatMicBtn: {
    width: 44, height: 44,
    borderRadius: 22,
    backgroundColor: '#1E1B3A',
    alignItems: 'center', justifyContent: 'center',
  },
  
  // Voice Recording
  recordingContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E1B3A',
    borderRadius: 22,
    paddingHorizontal: 16,
    height: 44,
    gap: 12,
  },
  recordingText: {
    color: '#EF4444',
    fontWeight: 'bold',
    fontSize: 14,
  },
  recordingSlide: {
    color: '#6F6C87',
    fontSize: 14,
    flex: 1,
  },
  stopRecordBtn: {
    width: 32, height: 32,
    borderRadius: 16,
    backgroundColor: '#8252E9',
    alignItems: 'center', justifyContent: 'center',
  },
  playIconCircle: {
    width: 36, height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  waveformContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  waveBar: {
    width: 3,
    backgroundColor: '#FFF',
    borderRadius: 2,
    opacity: 0.8,
  },
  voiceDuration: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  }
});
