import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, Modal, FlatList, TouchableWithoutFeedback
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import api from '../../api/axios';
import { Alert } from 'react-native';
import * as Location from 'expo-location';

const CATEGORIES = ['Event', 'Delivery', 'Labour', 'Security', 'Catering', 'Cleaning'];

export default function PostJobScreen({ navigation, route }) {
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [locationLat, setLocationLat] = useState(null);
  const [locationLng, setLocationLng] = useState(null);
  const [pay, setPay] = useState('');
  const [description, setDescription] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [workers, setWorkers] = useState('');
  const [loading, setLoading] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [showWorkersModal, setShowWorkersModal] = useState(false);
  const [showTitleModal, setShowTitleModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [datePickerTarget, setDatePickerTarget] = useState(null); // 'start' | 'end'
  const [timePickerTarget, setTimePickerTarget] = useState(null); // 'start' | 'end'

  const workersList = Array.from({ length: 50 }, (_, i) => String(i + 1));
  const cateringJobs = ['Catering Server', 'Bartender', 'Dishwasher', 'Chef', 'Kitchen Helper', 'Food Runner', 'Banquet Server'];
  
  const getUpcomingDates = () => {
    const dates = [];
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() + i);
      if (i === 0) dates.push('Today');
      else if (i === 1) dates.push('Tomorrow');
      else dates.push(d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }));
    }
    return dates;
  };
  
  const generateTimes = () => {
    const times = [];
    for (let i = 6; i <= 22; i++) {
      const hour = i > 12 ? i - 12 : (i === 0 ? 12 : i);
      const ampm = i >= 12 ? 'PM' : 'AM';
      times.push(`${hour}:00 ${ampm}`);
      times.push(`${hour}:30 ${ampm}`);
    }
    return times;
  };

  const datesList = getUpcomingDates();
  const timesList = generateTimes();

  useEffect(() => {
    if (route.params?.selectedLocation) {
      setLocation(route.params.selectedLocation);
      if (route.params?.latitude) setLocationLat(route.params.latitude);
      if (route.params?.longitude) setLocationLng(route.params.longitude);
    }
  }, [route.params]);

  const handlePost = async () => {
    if (!title || !location || !pay || !selectedCategory) {
      Alert.alert('Error', 'Please fill all required fields!');
      return;
    }
    try {
      setLoading(true);
      let resolvedLat = locationLat;
      let resolvedLng = locationLng;
      
      try {
        const geocoded = await Location.geocodeAsync(location);
        if (geocoded && geocoded.length > 0) {
          resolvedLat = geocoded[0].latitude;
          resolvedLng = geocoded[0].longitude;
        }
      } catch (geoErr) {
        console.warn('Geocoding failed:', geoErr.message);
      }

      await api.post('/api/jobs', {
        title,
        startDate,
        endDate,
        startTime,
        endTime,
        location,
        locationLat: resolvedLat,
        locationLng: resolvedLng,
        pay,
        category: selectedCategory,
        description,
        workers: parseInt(workers) || 1,
      });
      Alert.alert('Success', 'Job Posted Successfully!\nWorkers will be notified.');
      navigation.goBack();
    } catch (error) {
      console.error('Error posting job:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to post job.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name="arrow-back" size={16} color={COLORS.primary} />
            <Text style={styles.backText}>Back</Text>
          </View>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Post a Job</Text>
        <View />
      </View>

      {/* Form */}
      <Text style={styles.label}>Job Title *</Text>
      <View style={styles.dropdownTrigger}>
        <TextInput
          style={styles.dropdownInput}
          placeholder="e.g. Wedding Reception Staff"
          placeholderTextColor={COLORS.textMuted}
          value={title}
          onChangeText={setTitle}
        />
        <TouchableOpacity 
          style={styles.dropdownIconBtn}
          onPress={() => setShowTitleModal(true)}
        >
          <Ionicons name="chevron-down" size={20} color={COLORS.textMuted} />
        </TouchableOpacity>
      </View>

      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Start Date *</Text>
          <View style={styles.dropdownTrigger}>
            <TextInput
              style={styles.dropdownInput}
              placeholder="e.g. Today"
              placeholderTextColor={COLORS.textMuted}
              value={startDate}
              onChangeText={setStartDate}
            />
            <TouchableOpacity 
              style={[styles.dropdownIconBtn, { padding: 10 }]}
              onPress={() => setDatePickerTarget('start')}
            >
              <Ionicons name="calendar" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>
        </View>
        
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>End Date *</Text>
          <View style={styles.dropdownTrigger}>
            <TextInput
              style={styles.dropdownInput}
              placeholder="e.g. Tomorrow"
              placeholderTextColor={COLORS.textMuted}
              value={endDate}
              onChangeText={setEndDate}
            />
            <TouchableOpacity 
              style={[styles.dropdownIconBtn, { padding: 10 }]}
              onPress={() => setDatePickerTarget('end')}
            >
              <Ionicons name="calendar" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Start Time *</Text>
          <View style={styles.dropdownTrigger}>
            <TextInput
              style={styles.dropdownInput}
              placeholder="e.g. 09:00 AM"
              placeholderTextColor={COLORS.textMuted}
              value={startTime}
              onChangeText={setStartTime}
            />
            <TouchableOpacity 
              style={[styles.dropdownIconBtn, { padding: 10 }]}
              onPress={() => setTimePickerTarget('start')}
            >
              <Ionicons name="time" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>
        </View>
        
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>End Time *</Text>
          <View style={styles.dropdownTrigger}>
            <TextInput
              style={styles.dropdownInput}
              placeholder="e.g. 04:00 PM"
              placeholderTextColor={COLORS.textMuted}
              value={endTime}
              onChangeText={setEndTime}
            />
            <TouchableOpacity 
              style={[styles.dropdownIconBtn, { padding: 10 }]}
              onPress={() => setTimePickerTarget('end')}
            >
              <Ionicons name="time" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <Text style={styles.label}>Location *</Text>
      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
        <TextInput
          style={[styles.input, { flex: 1, marginBottom: 0 }]}
          placeholder="e.g. Hyderabad, Banjara Hills"
          placeholderTextColor={COLORS.textMuted}
          value={location}
          onChangeText={setLocation}
        />
        <TouchableOpacity 
          style={{ backgroundColor: COLORS.primary, paddingHorizontal: 16, borderRadius: 12, justifyContent: 'center', alignItems: 'center' }}
          onPress={() => navigation.navigate('MapPicker')}
        >
          <Ionicons name="map" size={24} color="#FFF" />
        </TouchableOpacity>
      </View>

      <Text style={styles.label}>Pay per day (₹) *</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. 950"
        placeholderTextColor={COLORS.textMuted}
        value={pay}
        onChangeText={setPay}
        keyboardType="numeric"
      />

      <Text style={styles.label}>Workers Needed</Text>
      <View style={styles.dropdownTrigger}>
        <TextInput
          style={styles.dropdownInput}
          placeholder="e.g. 5"
          placeholderTextColor={COLORS.textMuted}
          value={workers}
          onChangeText={setWorkers}
          keyboardType="numeric"
        />
        <TouchableOpacity 
          style={styles.dropdownIconBtn}
          onPress={() => setShowWorkersModal(true)}
        >
          <Ionicons name="chevron-down" size={20} color={COLORS.textMuted} />
        </TouchableOpacity>
      </View>

      <Text style={styles.label}>Category *</Text>
      <View style={styles.dropdownTrigger}>
        <TextInput
          style={styles.dropdownInput}
          placeholder="e.g. Catering"
          placeholderTextColor={COLORS.textMuted}
          value={selectedCategory}
          onChangeText={setSelectedCategory}
        />
        <TouchableOpacity 
          style={styles.dropdownIconBtn}
          onPress={() => setShowCategoryModal(true)}
        >
          <Ionicons name="chevron-down" size={20} color={COLORS.textMuted} />
        </TouchableOpacity>
      </View>

      <Text style={styles.label}>Description</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="Job description, requirements..."
        placeholderTextColor={COLORS.textMuted}
        value={description}
        onChangeText={setDescription}
        multiline
        numberOfLines={4}
      />

      <TouchableOpacity
        style={[styles.postBtn, loading && { opacity: 0.7 }]}
        onPress={handlePost}
        disabled={loading}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Ionicons name="checkmark-circle" size={18} color={COLORS.white} />
          <Text style={styles.postBtnText}>{loading ? 'Posting...' : 'Post Job'}</Text>
        </View>
      </TouchableOpacity>

      <Modal visible={!!datePickerTarget} transparent animationType="slide">
        <TouchableWithoutFeedback onPress={() => setDatePickerTarget(null)}>
          <View style={styles.modalOverlay} />
        </TouchableWithoutFeedback>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Select {datePickerTarget === 'start' ? 'Start Date' : 'End Date'}</Text>
          <FlatList
            data={datesList}
            keyExtractor={item => item}
            renderItem={({item}) => {
              const isActive = (datePickerTarget === 'start' ? startDate : endDate) === item;
              return (
                <TouchableOpacity 
                  style={[styles.modalItem, isActive && styles.modalItemActive]}
                  onPress={() => { 
                    if (datePickerTarget === 'start') setStartDate(item);
                    else setEndDate(item);
                    setDatePickerTarget(null); 
                  }}
                >
                  <Text style={[styles.modalItemText, isActive && styles.modalItemTextActive]}>
                    {item}
                  </Text>
                  {isActive && <Ionicons name="checkmark" size={20} color={COLORS.primary} />}
                </TouchableOpacity>
              );
            }}
          />
        </View>
      </Modal>

      <Modal visible={!!timePickerTarget} transparent animationType="slide">
        <TouchableWithoutFeedback onPress={() => setTimePickerTarget(null)}>
          <View style={styles.modalOverlay} />
        </TouchableWithoutFeedback>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Select {timePickerTarget === 'start' ? 'Start Time' : 'End Time'}</Text>
          <FlatList
            data={timesList}
            keyExtractor={item => item}
            renderItem={({item}) => {
              const isActive = (timePickerTarget === 'start' ? startTime : endTime) === item;
              return (
                <TouchableOpacity 
                  style={[styles.modalItem, isActive && styles.modalItemActive]}
                  onPress={() => { 
                    if (timePickerTarget === 'start') setStartTime(item);
                    else setEndTime(item);
                    setTimePickerTarget(null); 
                  }}
                >
                  <Text style={[styles.modalItemText, isActive && styles.modalItemTextActive]}>
                    {item}
                  </Text>
                  {isActive && <Ionicons name="checkmark" size={20} color={COLORS.primary} />}
                </TouchableOpacity>
              );
            }}
          />
        </View>
      </Modal>

      <Modal visible={showTitleModal} transparent animationType="slide">
        <TouchableWithoutFeedback onPress={() => setShowTitleModal(false)}>
          <View style={styles.modalOverlay} />
        </TouchableWithoutFeedback>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Select Job Title</Text>
          <FlatList
            data={cateringJobs}
            keyExtractor={item => item}
            renderItem={({item}) => (
              <TouchableOpacity 
                style={[styles.modalItem, title === item && styles.modalItemActive]}
                onPress={() => { setTitle(item); setShowTitleModal(false); }}
              >
                <Text style={[styles.modalItemText, title === item && styles.modalItemTextActive]}>
                  {item}
                </Text>
                {title === item && <Ionicons name="checkmark" size={20} color={COLORS.primary} />}
              </TouchableOpacity>
            )}
          />
        </View>
      </Modal>

      <Modal visible={showWorkersModal} transparent animationType="slide">
        <TouchableWithoutFeedback onPress={() => setShowWorkersModal(false)}>
          <View style={styles.modalOverlay} />
        </TouchableWithoutFeedback>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Select Workers Needed</Text>
          <FlatList
            data={workersList}
            keyExtractor={item => item}
            renderItem={({item}) => (
              <TouchableOpacity 
                style={[styles.modalItem, workers === item && styles.modalItemActive]}
                onPress={() => { setWorkers(item); setShowWorkersModal(false); }}
              >
                <Text style={[styles.modalItemText, workers === item && styles.modalItemTextActive]}>
                  {item}
                </Text>
                {workers === item && <Ionicons name="checkmark" size={20} color={COLORS.primary} />}
              </TouchableOpacity>
            )}
          />
        </View>
      </Modal>

      <Modal visible={showCategoryModal} transparent animationType="slide">
        <TouchableWithoutFeedback onPress={() => setShowCategoryModal(false)}>
          <View style={styles.modalOverlay} />
        </TouchableWithoutFeedback>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Select Category</Text>
          <FlatList
            data={CATEGORIES}
            keyExtractor={item => item}
            renderItem={({item}) => (
              <TouchableOpacity 
                style={[styles.modalItem, selectedCategory === item && styles.modalItemActive]}
                onPress={() => { setSelectedCategory(item); setShowCategoryModal(false); }}
              >
                <Text style={[styles.modalItemText, selectedCategory === item && styles.modalItemTextActive]}>
                  {item}
                </Text>
                {selectedCategory === item && <Ionicons name="checkmark" size={20} color={COLORS.primary} />}
              </TouchableOpacity>
            )}
          />
        </View>
      </Modal>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 20, paddingBottom: 40 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 24, paddingTop: 30,
  },
  backText: { color: COLORS.primary, fontSize: 16 },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.white },
  label: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 6, marginTop: 14 },
  input: {
    backgroundColor: COLORS.card, borderRadius: 12,
    padding: 14, color: COLORS.white, fontSize: 15,
    borderWidth: 1, borderColor: COLORS.border,
  },
  dropdownTrigger: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card,
    borderRadius: 12, borderWidth: 1, borderColor: COLORS.border,
  },
  dropdownInput: {
    flex: 1, color: COLORS.white, fontSize: 15, padding: 14,
  },
  dropdownIconBtn: {
    padding: 14, justifyContent: 'center', alignItems: 'center',
    borderLeftWidth: 1, borderLeftColor: COLORS.border
  },
  textArea: { height: 100, textAlignVertical: 'top' },
  categoriesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  categoryBtn: {
    paddingHorizontal: 16, paddingVertical: 8,
    borderRadius: 20, borderWidth: 1, borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  categoryBtnActive: {
    backgroundColor: COLORS.primary, borderColor: COLORS.primary,
  },
  categoryText: { color: COLORS.textSecondary, fontSize: 13 },
  categoryTextActive: { color: COLORS.white, fontWeight: 'bold' },
  postBtn: {
    backgroundColor: COLORS.primary, borderRadius: 14,
    padding: 18, alignItems: 'center', marginTop: 24,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 8, elevation: 6,
  },
  postBtnText: { color: COLORS.white, fontSize: 17, fontWeight: 'bold' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: {
    backgroundColor: COLORS.card, height: '60%', 
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 20, position: 'absolute', bottom: 0, left: 0, right: 0
  },
  modalTitle: { color: COLORS.white, fontSize: 18, fontWeight: 'bold', marginBottom: 16, textAlign: 'center' },
  modalItem: { 
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: COLORS.border 
  },
  modalItemActive: { backgroundColor: 'rgba(0,122,255,0.1)' },
  modalItemText: { color: COLORS.white, fontSize: 16 },
  modalItemTextActive: { color: COLORS.primary, fontWeight: 'bold' },
});