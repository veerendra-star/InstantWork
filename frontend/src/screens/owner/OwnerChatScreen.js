
import React, { useState } from 'react';
import {
  View, Text, ScrollView,
  TouchableOpacity, StyleSheet,
  TextInput, KeyboardAvoidingView, Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';

const CHATS = [
  {
    id: '1',
    name: 'Suresh Kumar',
    role: 'Serving',
    rating: '4.9',
    lastMsg: 'Yes sir, I will be there by 9 AM',
    time: '9:41 AM',
    unread: 1,
    avatar: 'SK',
  },
  {
    id: '2',
    name: 'Meera Patil',
    role: 'Cooking',
    rating: '4.8',
    lastMsg: 'Thank you for the opportunity!',
    time: 'Yesterday',
    unread: 0,
    avatar: 'MP',
  },
  {
    id: '3',
    name: 'Rahul Bhat',
    role: 'Driver',
    rating: '4.5',
    lastMsg: 'Payment received, thank you',
    time: 'May 8',
    unread: 0,
    avatar: 'RB',
  },
];

const MESSAGES = [
  { id: '1', text: 'Hello Suresh! Your application for Wedding Reception has been accepted', sent: true, time: '9:30 AM' },
  { id: '2', text: 'Please confirm you can arrive by 9 AM on May 12th at Palace Hall', sent: true, time: '9:31 AM' },
  { id: '3', text: 'Thank you sir! Yes I will be there by 9 AM definitely', sent: false, time: '9:35 AM' },
  { id: '4', text: 'Great! Food and accommodation arranged. Please bring formal black attire.', sent: true, time: '9:36 AM' },
  { id: '5', text: 'Understood sir. Can I confirm the exact address for navigation?', sent: false, time: '9:40 AM' },
  { id: '6', text: 'Palace Hall, Unkal Road, near Hubli Airport. Will share live location on event day', sent: true, time: '9:41 AM' },
];

export default function OwnerChatScreen({ navigation }) {
  const [activeChat, setActiveChat] = useState(null);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState(MESSAGES);

  const sendMessage = () => {
    if (!message.trim()) return;
    setMessages([...messages, {
      id: Date.now().toString(),
      text: message,
      sent: true,
      time: 'Now',
    }]);
    setMessage('');
  };

  if (!activeChat) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={20} color={COLORS.white} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Messages</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false}>
          {CHATS.map((chat) => (
            <TouchableOpacity
              key={chat.id}
              style={styles.chatItem}
              onPress={() => setActiveChat(chat)}
              activeOpacity={0.85}
            >
              <View style={styles.chatAvatar}>
                <Text style={styles.chatAvatarText}>{chat.avatar}</Text>
              </View>
              <View style={styles.chatInfo}>
                <View style={styles.chatTop}>
                  <Text style={styles.chatName}>{chat.name}</Text>
                  <Text style={styles.chatTime}>{chat.time}</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 }}>
                  <Text style={[styles.chatRole, { marginBottom: 0 }]}>{chat.role}</Text>
                  <Text style={styles.chatTime}>•</Text>
                  <Text style={[styles.chatRole, { marginBottom: 0 }]}>{chat.rating}</Text>
                  <Ionicons name="star" size={10} color="#F1C40F" />
                </View>
                <View style={styles.chatBottom}>
                  <Text style={styles.chatLastMsg} numberOfLines={1}>
                    {chat.lastMsg}
                  </Text>
                  {chat.unread > 0 && (
                    <View style={styles.unreadBadge}>
                      <Text style={styles.unreadText}>{chat.unread}</Text>
                    </View>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.chatHeader}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => setActiveChat(null)}
          >
            <Ionicons name="arrow-back" size={20} color={COLORS.white} />
          </TouchableOpacity>
          <View style={styles.chatHeaderAvatar}>
            <Text style={styles.chatAvatarText}>{activeChat.avatar}</Text>
          </View>
          <View style={styles.chatHeaderInfo}>
            <Text style={styles.chatHeaderName}>{activeChat.name}</Text>
            <Text style={styles.chatHeaderRole}>{activeChat.role}</Text>
          </View>
          <View style={styles.chatHeaderActions}>
            <TouchableOpacity style={styles.actionIconBtn}>
              <Ionicons name="call" size={16} color={COLORS.white} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionIconBtn}>
              <Ionicons name="location" size={16} color={COLORS.white} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView
          style={styles.messagesArea}
          contentContainerStyle={{ padding: 16, gap: 10 }}
          showsVerticalScrollIndicator={false}
        >
          {messages.map((msg) => (
            <View
              key={msg.id}
              style={[
                styles.msgWrap,
                msg.sent ? styles.msgWrapSent : styles.msgWrapRecv
              ]}
            >
              <View style={[
                styles.bubble,
                msg.sent ? styles.bubbleSent : styles.bubbleRecv
              ]}>
                <Text style={styles.bubbleText}>{msg.text}</Text>
              </View>
              <Text style={styles.msgTime}>{msg.time}</Text>
            </View>
          ))}
        </ScrollView>

        <View style={styles.inputBar}>
          <TouchableOpacity style={styles.attachBtn}>
            <Ionicons name="attach" size={24} color={COLORS.textSecondary} />
          </TouchableOpacity>
          <TextInput
            style={styles.msgInput}
            placeholder="Type a message..."
            placeholderTextColor={COLORS.textSecondary}
            value={message}
            onChangeText={setMessage}
            multiline
          />
          <TouchableOpacity
            style={styles.sendBtn}
            onPress={sendMessage}
          >
            <Ionicons name="send" size={18} color={COLORS.white} style={{ marginLeft: 4 }} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    paddingTop: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  backText: {
    fontSize: 20,
    color: COLORS.white,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 12,
  },
  chatAvatar: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatAvatarText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  chatInfo: { flex: 1 },
  chatTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  chatName: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.white,
  },
  chatTime: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  chatRole: {
    fontSize: 11,
    color: COLORS.primary,
    marginBottom: 4,
  },
  chatBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  chatLastMsg: {
    fontSize: 13,
    color: COLORS.textSecondary,
    flex: 1,
  },
  unreadBadge: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: 'bold',
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 10,
    backgroundColor: COLORS.card,
  },
  chatHeaderAvatar: {
    width: 42,
    height: 42,
    borderRadius: 50,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatHeaderInfo: { flex: 1 },
  chatHeaderName: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.white,
  },
  chatHeaderRole: {
    fontSize: 11,
    color: COLORS.primary,
  },
  chatHeaderActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  actionIconText: { fontSize: 16 },
  messagesArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  msgWrap: {
    maxWidth: '75%',
    marginBottom: 4,
  },
  msgWrapSent: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },
  msgWrapRecv: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
  },
  bubble: {
    padding: 12,
    borderRadius: 18,
  },
  bubbleSent: {
    backgroundColor: COLORS.primary,
    borderBottomRightRadius: 4,
  },
  bubbleRecv: {
    backgroundColor: COLORS.card,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  bubbleText: {
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.white,
  },
  msgTime: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 3,
    paddingHorizontal: 4,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.card,
    gap: 8,
  },
  attachBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachIcon: { fontSize: 18 },
  msgInput: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    color: COLORS.white,
    fontSize: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    maxHeight: 100,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnText: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: 'bold',
  },
});

