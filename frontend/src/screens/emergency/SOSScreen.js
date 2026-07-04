import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity,
  StyleSheet, Alert, Linking, Vibration, TextInput, ScrollView
} from 'react-native';
import * as SMS from 'expo-sms';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import api from '../../api/axios';

const DEFAULT_CONTACTS = [
  { name: 'Police', number: '100' },
  { name: 'Ambulance', number: '108' },
];

export default function SOSScreen({ navigation }) {
  const [triggered, setTriggered] = useState(false);
  const [countdown, setCountdown] = useState(5);
  const [counting, setCounting] = useState(false);
  const [location, setLocation] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [newName, setNewName] = useState('');
  const [newNumber, setNewNumber] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchUserContacts = async () => {
    try {
      setLoading(true);
      const response = await api.get('/api/auth/me');
      const userContacts = response.data.emergencyContacts || [];
      setContacts(userContacts.length > 0 ? userContacts : DEFAULT_CONTACTS);
    } catch (error) {
      console.error('Error fetching emergency profile details:', error);
      setContacts(DEFAULT_CONTACTS);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getLocation();
    fetchUserContacts();
  }, []);

  useEffect(() => {
    let timer;
    if (counting && countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    } else if (counting && countdown === 0) {
      triggerSOS();
    }
    return () => clearTimeout(timer);
  }, [counting, countdown]);

  const handleAddContact = async () => {
    if (!newName.trim() || !newNumber.trim()) {
      Alert.alert('Error', 'Please enter a name and number.');
      return;
    }
    const updated = [...contacts, { name: newName.trim(), number: newNumber.trim() }];
    try {
      setLoading(true);
      await api.put('/api/auth/profile', { emergencyContacts: updated });
      setContacts(updated);
      setNewName('');
      setNewNumber('');
      Alert.alert('Success', 'Contact added successfully.');
    } catch (error) {
      console.error('Error updating SOS contacts:', error);
      Alert.alert('Error', 'Failed to add contact.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteContact = async (indexToDelete) => {
    const updated = contacts.filter((_, idx) => idx !== indexToDelete);
    try {
      setLoading(true);
      await api.put('/api/auth/profile', { emergencyContacts: updated });
      setContacts(updated.length > 0 ? updated : DEFAULT_CONTACTS);
      Alert.alert('Success', 'Contact removed.');
    } catch (error) {
      console.error('Error removing contact:', error);
      Alert.alert('Error', 'Failed to delete contact.');
    } finally {
      setLoading(false);
    }
  };

  const getLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status === 'granted') {
      const loc = await Location.getCurrentPositionAsync({});
      setLocation(loc.coords);
    }
  };

  const startCountdown = () => {
    Vibration.vibrate([0, 200, 100, 200]);
    setCounting(true);
  };

  const cancelSOS = () => {
    setCounting(false);
    setCountdown(5);
    Vibration.cancel();
  };

  const triggerSOS = async () => {
    setCounting(false);
    setTriggered(true);
    Vibration.vibrate([0, 500, 200, 500, 200, 500]);

    const locationText = location
      ? `My location: https://maps.google.com/?q=${location.latitude},${location.longitude}`
      : 'Location unavailable';

    const message = `EMERGENCY ALERT! I need help immediately!\n${locationText}\nSent via InstantWork SOS`;

    const isAvailable = await SMS.isAvailableAsync();
    if (isAvailable) {
      const contactsToSend = contacts.length > 0 ? contacts : DEFAULT_CONTACTS;
      await SMS.sendSMSAsync(
        contactsToSend.map(c => c.number),
        message
      );
    }

    Alert.alert(
      'SOS Triggered!',
      'Emergency contacts notified with your location!',
      [{ text: 'OK' }]
    );
  };

  const callEmergency = (number) => {
    Linking.openURL(`tel:${number}`);
  };

  return (
    <View style={styles.container}>

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name="arrow-back" size={16} color={COLORS.primary} />
            <Text style={styles.backText}>Back</Text>
          </View>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Emergency SOS</Text>
        <View />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* SOS Button */}
        <View style={styles.sosContainer}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 30 }}>
            {triggered && <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />}
            <Text style={[styles.sosInstructions, { marginBottom: 0 }]}>
              {triggered
                ? 'Help is on the way!'
                : counting
                ? 'Release to cancel...'
                : 'Press & Hold for Emergency'}
            </Text>
          </View>

          {counting ? (
            <View style={styles.countdownCircle}>
              <Text style={styles.countdownText}>{countdown}</Text>
              <Text style={styles.countdownLabel}>seconds</Text>
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.sosButton, triggered && styles.sosTriggered]}
              onPress={triggered ? null : startCountdown}
              activeOpacity={0.8}
            >
              <Ionicons name="warning" size={40} color={COLORS.white} style={{ marginBottom: 4 }} />
              <Text style={styles.sosButtonText}>
                {triggered ? 'SENT!' : 'SOS'}
              </Text>
            </TouchableOpacity>
          )}

          {counting && (
            <TouchableOpacity style={styles.cancelBtn} onPress={cancelSOS}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="close" size={18} color={COLORS.textSecondary} />
                <Text style={styles.cancelText}>Cancel</Text>
              </View>
            </TouchableOpacity>
          )}

          {triggered && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 20 }}>
              <Ionicons name="location" size={16} color={COLORS.success} />
              <Text style={[styles.successText, { marginTop: 0 }]}>
                Location shared with emergency contacts!
              </Text>
            </View>
          )}
        </View>

        {/* Emergency Contacts */}
        <View style={styles.contactsSection}>
          <Text style={styles.contactsTitle}>Quick Call</Text>
          {contacts.map((contact, idx) => (
            <View key={contact.number + idx} style={styles.contactCard}>
              <TouchableOpacity
                style={styles.contactInfo}
                onPress={() => callEmergency(contact.number)}
              >
                <Text style={styles.contactName}>{contact.name}</Text>
                <Text style={styles.contactNumber}>{contact.number}</Text>
              </TouchableOpacity>
              <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                <TouchableOpacity style={styles.callBtn} onPress={() => callEmergency(contact.number)}>
                  <Ionicons name="call" size={14} color={COLORS.white} />
                </TouchableOpacity>
                {contact.name !== 'Police' && contact.name !== 'Ambulance' && (
                  <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() => handleDeleteContact(idx)}
                  >
                    <Ionicons name="trash-outline" size={18} color={COLORS.error} />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))}
        </View>

        {/* Add SOS Contact Form */}
        <View style={styles.formSection}>
          <Text style={styles.formTitle}>Add Emergency Contact</Text>
          <TextInput
            style={styles.formInput}
            placeholder="Contact Name"
            placeholderTextColor={COLORS.textSecondary}
            value={newName}
            onChangeText={setNewName}
          />
          <TextInput
            style={styles.formInput}
            placeholder="Phone Number"
            placeholderTextColor={COLORS.textSecondary}
            keyboardType="phone-pad"
            value={newNumber}
            onChangeText={setNewNumber}
          />
          <TouchableOpacity style={styles.addBtn} onPress={handleAddContact}>
            <Text style={styles.addBtnText}>Save Contact</Text>
          </TouchableOpacity>
        </View>
        
        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', padding: 20, paddingTop: 50,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  backText: { color: COLORS.primary, fontSize: 16 },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.white },
  sosContainer: {
    alignItems: 'center', paddingVertical: 40,
  },
  sosInstructions: {
    color: COLORS.textSecondary, fontSize: 15,
    marginBottom: 30, textAlign: 'center',
  },
  sosButton: {
    width: 180, height: 180, borderRadius: 90,
    backgroundColor: COLORS.error,
    justifyContent: 'center', alignItems: 'center',
    shadowColor: COLORS.error, shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6, shadowRadius: 20, elevation: 12,
    borderWidth: 6, borderColor: 'rgba(255,68,68,0.3)',
  },
  sosTriggered: {
    backgroundColor: COLORS.success,
    shadowColor: COLORS.success,
    borderColor: 'rgba(0,200,83,0.3)',
  },
  sosButtonIcon: { fontSize: 40, marginBottom: 4 },
  sosButtonText: { color: COLORS.white, fontSize: 24, fontWeight: 'bold' },
  countdownCircle: {
    width: 180, height: 180, borderRadius: 90,
    backgroundColor: COLORS.warning,
    justifyContent: 'center', alignItems: 'center',
    shadowColor: COLORS.warning, shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6, shadowRadius: 20, elevation: 12,
  },
  countdownText: { fontSize: 60, fontWeight: 'bold', color: COLORS.white },
  countdownLabel: { fontSize: 14, color: 'rgba(255,255,255,0.8)' },
  cancelBtn: {
    marginTop: 20, paddingHorizontal: 30,
    paddingVertical: 12, borderRadius: 25,
    borderWidth: 1, borderColor: COLORS.border,
  },
  cancelText: { color: COLORS.textSecondary, fontSize: 16 },
  successText: {
    color: COLORS.success, fontSize: 14,
    marginTop: 20, textAlign: 'center',
  },
  contactsSection: { paddingHorizontal: 16, marginTop: 10 },
  contactsTitle: {
    fontSize: 18, fontWeight: 'bold',
    color: COLORS.white, marginBottom: 12,
  },
  contactCard: {
    backgroundColor: COLORS.card, borderRadius: 12,
    padding: 16, marginBottom: 10, flexDirection: 'row',
    justifyContent: 'space-between', alignItems: 'center',
    borderWidth: 1, borderColor: COLORS.border,
  },
  contactInfo: {},
  contactName: { fontSize: 15, fontWeight: 'bold', color: COLORS.white },
  contactNumber: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  callBtn: {
    backgroundColor: COLORS.success, borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 8,
  },
  callBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 13 },
  deleteBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(229,72,77,0.1)',
  },
  formSection: {
    paddingHorizontal: 16,
    marginTop: 20,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.white,
    marginBottom: 12,
  },
  formInput: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 12,
    color: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  addBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    marginTop: 6,
  },
  addBtnText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 15,
  },
});