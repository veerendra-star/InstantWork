import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, TextInput, Linking, KeyboardAvoidingView, Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';

const MESSAGES = [
  { id: '1', text: 'Hello! I applied for the job.', sender: 'worker', time: '10:00 AM' },
  { id: '2', text: 'Great! Can you come by 9 AM?', sender: 'owner', time: '10:02 AM' },
];

export default function BookingScreen({ navigation, route }) {
  const { job } = route.params || { job: { title: 'Wedding Reception', employer: 'Ravi Caterers', pay: '₹900', status: 'Accepted' } };
  const [messages, setMessages] = useState(MESSAGES);
  const [text, setText] = useState('');

  const sendMessage = () => {
    if (!text.trim()) return;
    setMessages([...messages, {
      id: Date.now().toString(),
      text,
      sender: 'worker',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }]);
    setText('');
  };

  const makeCall = () => {
    Linking.openURL('tel:+919876543210');
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.white} />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>{job.title}</Text>
          <Text style={styles.headerSub}>{job.employer} • {job.pay}</Text>
        </View>
        <TouchableOpacity style={styles.callBtn} onPress={makeCall}>
          <Ionicons name="call" size={20} color="#5DCAA5" />
        </TouchableOpacity>
      </View>

      {/* Status Banner */}
      <View style={styles.statusBanner}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Ionicons name="checkmark-circle" size={16} color="#5DCAA5" />
          <Text style={styles.statusText}>Application Accepted</Text>
        </View>
        <Text style={styles.statusSub}>Job starts May 15 • 10:00 AM</Text>
      </View>

      {/* Chat */}
      <ScrollView style={styles.chat} contentContainerStyle={{ padding: 16, gap: 10 }}>
        {messages.map((msg) => (
          <View
            key={msg.id}
            style={[styles.bubble, msg.sender === 'worker' ? styles.bubbleWorker : styles.bubbleOwner]}
          >
            <Text style={styles.bubbleText}>{msg.text}</Text>
            <Text style={styles.bubbleTime}>{msg.time}</Text>
          </View>
        ))}
      </ScrollView>

      {/* Input */}
      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Type a message..."
          placeholderTextColor={COLORS.textSecondary}
          value={text}
          onChangeText={setText}
        />
        <TouchableOpacity style={styles.sendBtn} onPress={sendMessage}>
          <Ionicons name="send" size={18} color={COLORS.white} style={{ marginLeft: 4 }} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row', alignItems: 'center',
    padding: 16, paddingTop: 52,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
    gap: 12,
  },
  backText: { fontSize: 22, color: COLORS.white },
  headerInfo: { flex: 1 },
  headerTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.white },
  headerSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  callBtn: {
    width: 42, height: 42, borderRadius: 12,
    backgroundColor: '#0A2018', borderWidth: 1, borderColor: '#5DCAA5',
    alignItems: 'center', justifyContent: 'center',
  },
  callBtnText: { fontSize: 20 },
  statusBanner: {
    backgroundColor: '#0A2018', borderBottomWidth: 1, borderBottomColor: '#5DCAA5',
    padding: 12, alignItems: 'center',
  },
  statusText: { fontSize: 14, fontWeight: 'bold', color: '#5DCAA5' },
  statusSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  chat: { flex: 1 },
  bubble: {
    maxWidth: '75%', padding: 12, borderRadius: 16, marginBottom: 4,
  },
  bubbleWorker: {
    alignSelf: 'flex-end', backgroundColor: COLORS.primary, borderBottomRightRadius: 4,
  },
  bubbleOwner: {
    alignSelf: 'flex-start', backgroundColor: COLORS.card,
    borderWidth: 1, borderColor: COLORS.border, borderBottomLeftRadius: 4,
  },
  bubbleText: { color: COLORS.white, fontSize: 14 },
  bubbleTime: { fontSize: 10, color: 'rgba(255,255,255,0.6)', marginTop: 4, textAlign: 'right' },
  inputRow: {
    flexDirection: 'row', padding: 12, gap: 10,
    backgroundColor: COLORS.card, borderTopWidth: 1, borderTopColor: COLORS.border,
  },
  input: {
    flex: 1, backgroundColor: COLORS.background, borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 10, color: COLORS.white,
    fontSize: 14, borderWidth: 1, borderColor: COLORS.border,
  },
  sendBtn: {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center',
  },
  sendBtnText: { color: COLORS.white, fontSize: 20, fontWeight: 'bold' },
});