import React, { useState, useRef, useEffect, useContext } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Platform, SafeAreaView, Dimensions, Alert, Linking, ActivityIndicator,
  KeyboardAvoidingView, TextInput, ScrollView, Image
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { COLORS } from '../../constants/colors';
import { WebView } from 'react-native-webview';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import api from '../../api/axios';
import { AuthContext } from '../../context/AuthContext';
import { io } from 'socket.io-client';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function AcceptedWorkerScreen({ navigation, route }) {
  const {
    workerName = 'Ramesh Kumar',
    workerSkill = 'Your Worker',
    workerRating = '4.8',
    jobTitle = 'Function Location',
    bookingId
  } = route.params || {};

  const { user } = useContext(AuthContext);
  const [bookingData, setBookingData] = useState(null);
  const [workerLocation, setWorkerLocation] = useState(null);
  const [jobCoordinates, setJobCoordinates] = useState(null);
  const [routeInfo, setRouteInfo] = useState({ distance: '7.2 km', eta: '16 min' });
  const [loadingStatus, setLoadingStatus] = useState(false);
  const webViewRef = useRef(null);
  const socketRef = useRef(null);

  // Real-Time Chat States for Owner view
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState('');
  const scrollRef = useRef(null);

  // Plus menu & Voice recording states
  const [showPlusMenu, setShowPlusMenu] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const recordingIntervalRef = useRef(null);

  // Job Execution Flow States
  const [otpInput, setOtpInput] = useState('');
  const [workNotes, setWorkNotes] = useState('');
  const [ratingInput, setRatingInput] = useState(5);
  const [reviewInput, setReviewInput] = useState('');
  const [timerDisplay, setTimerDisplay] = useState('00:00:00');
  const timerIntervalRef = useRef(null);

  useEffect(() => {
    if (bookingData?.status === 'Started' && bookingData?.workStartTime && !bookingData?.workEndTime) {
      timerIntervalRef.current = setInterval(() => {
        const start = new Date(bookingData.workStartTime).getTime();
        const now = new Date().getTime();
        const diff = Math.max(0, now - start);
        const hours = Math.floor(diff / (1000 * 60 * 60)).toString().padStart(2, '0');
        const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)).toString().padStart(2, '0');
        const secs = Math.floor((diff % (1000 * 60)) / 1000).toString().padStart(2, '0');
        setTimerDisplay(`${hours}:${mins}:${secs}`);
      }, 1000);
    } else {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    }
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [bookingData?.status, bookingData?.workStartTime, bookingData?.workEndTime]);

  // Fetch Booking Details & Resolve Coordinates
  const fetchBookingDetails = async () => {
    if (!bookingId) return;
    try {
      const response = await api.get(`/api/bookings/${bookingId}`);
      setBookingData(response.data);
      
      if (response.data?.messages) {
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
      }
      
      const job = response.data?.job;
      if (job) {
        if (job.locationLat && job.locationLng) {
          setJobCoordinates({ lat: parseFloat(job.locationLat), lng: parseFloat(job.locationLng) });
        } else if (job.location) {
          try {
            let geocode = await Location.geocodeAsync(job.location);
            if (geocode && geocode.length > 0) {
              setJobCoordinates({ lat: geocode[0].latitude, lng: geocode[0].longitude });
            } else {
              setJobCoordinates({ lat: 12.9141, lng: 74.8560 }); // default Mangaluru coordinates
            }
          } catch(e) {
            setJobCoordinates({ lat: 12.9141, lng: 74.8560 });
          }
        } else {
          setJobCoordinates({ lat: 12.9141, lng: 74.8560 });
        }
      }
    } catch (error) {
      console.error('Error fetching booking details:', error);
    }
  };

  // Socket Connection for Real-Time Status & Location updates
  useEffect(() => {
    if (!bookingId) return;

    fetchBookingDetails();

    const socketUrl = api.defaults.baseURL;
    const socket = io(socketUrl, {
      transports: ['websocket'],
      forceNew: true
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('joinRoom', bookingId);
    });

    socket.on('bookingStatusUpdated', (updatedBooking) => {
      console.log('[Socket] Booking status updated:', updatedBooking.status);
      setBookingData(prev => prev ? { ...prev, status: updatedBooking.status } : updatedBooking);
    });

    socket.on('receiveMessage', (m) => {
      console.log('[Socket] Message received on AcceptedWorkerScreen:', m.text);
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

    return () => {
      socket.disconnect();
    };
  }, [bookingId]);

  // Request & Track Location for Worker Role
  useEffect(() => {
    if (user?.role === 'worker') {
      (async () => {
        try {
          let { status } = await Location.requestForegroundPermissionsAsync();
          if (status !== 'granted') {
            Alert.alert('Location Required', 'Please allow location access to share coordinates.');
            return;
          }
          let loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          setWorkerLocation({
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude
          });
        } catch(e) {
          console.log('Location error:', e);
        }
      })();
    }
  }, [user]);

  // Mock location for Owner View when they track the worker
  useEffect(() => {
    if (jobCoordinates && !workerLocation) {
      if (user?.role === 'owner') {
        // Set worker starting location about 2.5 km away from job location
        setWorkerLocation({
          latitude: jobCoordinates.lat - 0.015,
          longitude: jobCoordinates.lng - 0.012
        });
      }
    }
  }, [jobCoordinates, user]);

  const destLat = jobCoordinates?.lat;
  const destLng = jobCoordinates?.lng;
  const originLat = workerLocation?.latitude;
  const originLng = workerLocation?.longitude;

  // Render Leaflet Map Html Template
  const initialMapHtml = useRef(`
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
      <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css" />
      <script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js"></script>
      <style>
        html, body { padding: 0; margin: 0; height: 100%; width: 100%; background-color: #15122B; overflow: hidden; }
        #map { height: 100%; width: 100%; }
        .leaflet-control-attribution, .leaflet-control-zoom { display: none !important; }
        
        .dest-pin {
          width: 34px; height: 34px; background-color: #8252E9; border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg); border: 2.5px solid white; box-shadow: 0 4px 10px rgba(130,82,233,0.5);
          display: flex; align-items: center; justify-content: center;
        }
        .dest-pin-inner {
          transform: rotate(45deg);
          color: white; font-size: 14px;
        }
        .worker-pin {
          width: 38px; height: 38px; background-color: #FFFFFF; border-radius: 50%;
          border: 3.5px solid #8252E9; box-shadow: 0 4px 10px rgba(0,0,0,0.3);
          display: flex; align-items: center; justify-content: center;
          font-size: 20px;
        }
        .custom-tooltip {
          background: transparent !important;
          border: none !important;
          box-shadow: none !important;
          padding: 0 !important;
        }
        .custom-tooltip::before {
          display: none !important;
        }
      </style>
    </head>
    <body>
      <div id="map"></div>
      <script>
        var map = L.map('map', { zoomControl: false, preferCanvas: true }).setView([12.9141, 74.8560], 14);
        
        L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
          maxZoom: 19
        }).addTo(map);

        var destPin = null;
        var userDot = null;
        var currentRoute = null;
        var routeOutline = null;
        var routeShadow = null;
        var fallbackLine = null;

        window.updateLocations = function(oLat, oLng, dLat, dLng, roleLabel, destName, destAddr, distLabel) {
          if (destPin) {
            destPin.setLatLng([dLat, dLng]);
          } else {
            var destIcon = L.divIcon({ 
              html: '<div class="dest-pin"><div class="dest-pin-inner">🏛</div></div>', 
              className: '', 
              iconSize: [34, 34], 
              iconAnchor: [17, 34] 
            });
            destPin = L.marker([dLat, dLng], { icon: destIcon, zIndexOffset: 10 }).addTo(map);
            destPin.bindTooltip(\`
              <div style="font-family: system-ui, -apple-system, sans-serif; padding: 6px 10px; border-radius: 10px; background: white; box-shadow: 0 4px 12px rgba(0,0,0,0.12); border: 1px solid #E5E7EB; min-width: 140px;">
                <div style="font-size: 8px; color: #8252E9; font-weight: bold; text-transform: uppercase; letter-spacing: 0.5px;">Function Location</div>
                <div style="font-size: 11px; font-weight: bold; color: #111827; margin-top: 1px;">\${destName}</div>
                <div style="font-size: 8px; color: #6B7280; margin-top: 2px; line-height: 1.2;">\${destAddr}</div>
              </div>
            \`, {
              permanent: true,
              direction: 'right',
              offset: [15, -15],
              className: 'custom-tooltip'
            }).openTooltip();
          }

          if (userDot) {
            userDot.setLatLng([oLat, oLng]);
          } else {
            var workerIcon = L.divIcon({ 
              html: '<div class="worker-pin">👷</div>', 
              className: '', 
              iconSize: [38, 38], 
              iconAnchor: [19, 19] 
            });
            userDot = L.marker([oLat, oLng], { icon: workerIcon, zIndexOffset: 100 }).addTo(map);
            userDot.bindTooltip(\`
              <div style="font-family: system-ui, -apple-system, sans-serif; padding: 6px 10px; border-radius: 10px; background: white; box-shadow: 0 4px 12px rgba(0,0,0,0.12); border: 1px solid #E5E7EB; min-width: 100px;">
                <div style="font-size: 8px; color: #8252E9; font-weight: bold; text-transform: uppercase; letter-spacing: 0.5px;">\${roleLabel}</div>
                <div style="font-size: 10px; font-weight: bold; color: #111827; margin-top: 1px;">\${distLabel}</div>
              </div>
            \`, {
              permanent: true,
              direction: 'top',
              offset: [0, -22],
              className: 'custom-tooltip'
            }).openTooltip();
          }
        };

        function clearRoutes() {
          if(currentRoute) map.removeLayer(currentRoute);
          if(routeOutline) map.removeLayer(routeOutline);
          if(routeShadow) map.removeLayer(routeShadow);
          if(fallbackLine) map.removeLayer(fallbackLine);
        }

        window.drawRoute = async function(startLng, startLat, endLng, endLat) {
          try {
            const res = await fetch(\`https://router.project-osrm.org/route/v1/driving/\${startLng},\${startLat};\${endLng},\${endLat}?overview=full&geometries=geojson\`);
            const data = await res.json();
            
            if(data.routes && data.routes.length > 0) {
              clearRoutes();
              const route = data.routes[0];
              const coords = route.geometry.coordinates.map(c => [c[1], c[0]]);
              
              const distKm = (route.distance / 1000).toFixed(1);
              const durationMins = Math.ceil(route.duration / 60);
              
              if (window.ReactNativeWebView) {
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'ROUTE_INFO',
                  distance: distKm + ' km',
                  eta: durationMins + ' min'
                }));
              }

              routeShadow = L.polyline(coords, { color: '#000000', weight: 10, opacity: 0.08, lineCap: 'round', lineJoin: 'round' }).addTo(map);
              routeOutline = L.polyline(coords, { color: '#FFFFFF', weight: 8, opacity: 1, lineCap: 'round', lineJoin: 'round' }).addTo(map);
              currentRoute = L.polyline(coords, { color: '#8252E9', weight: 5, opacity: 1, lineCap: 'round', lineJoin: 'round' }).addTo(map);
              
              map.fitBounds(currentRoute.getBounds(), { padding: [50, 50] });
            }
          } catch(e) {
            console.log("Route error:", e);
          }
        };

        window.triggerZoomIn = function() {
          if (map) map.zoomIn();
        };

        window.triggerZoomOut = function() {
          if (map) map.zoomOut();
        };

        window.panToLocation = function(lat, lng) {
          if (map) map.flyTo([lat, lng], 16, { animate: true, duration: 1.5 });
        };
      </script>
    </body>
    </html>
  `).current;

  // Inject locations & route whenever coordinates change
  useEffect(() => {
    if (destLat && destLng && originLat && originLng && webViewRef.current) {
      const destName = bookingData?.job?.title || jobTitle;
      const destAddr = bookingData?.job?.location || 'Mangaluru, Karnataka';
      const roleLabel = user?.role === 'owner' ? 'Your Worker' : 'Job Owner';
      const distanceLabel = `${routeInfo.distance} away`;

      const js = `
        if (window.updateLocations) window.updateLocations(
          ${originLat}, ${originLng}, ${destLat}, ${destLng},
          "${roleLabel.replace(/"/g, '\\"')}",
          "${destName.replace(/"/g, '\\"')}",
          "${destAddr.replace(/"/g, '\\"')}",
          "${distanceLabel.replace(/"/g, '\\"')}"
        );
        if (window.drawRoute) window.drawRoute(${originLng}, ${originLat}, ${destLng}, ${destLat});
        true;
      `;
      webViewRef.current.injectJavaScript(js);
    }
  }, [destLat, destLng, originLat, originLng, routeInfo.distance]);

  // Handle Interactive Map Control Panel actions
  const triggerZoomIn = () => {
    webViewRef.current?.injectJavaScript('if(window.triggerZoomIn) window.triggerZoomIn(); true;');
  };

  const triggerZoomOut = () => {
    webViewRef.current?.injectJavaScript('if(window.triggerZoomOut) window.triggerZoomOut(); true;');
  };

  const triggerRecenterOrigin = () => {
    if (originLat && originLng) {
      webViewRef.current?.injectJavaScript(`if(window.panToLocation) window.panToLocation(${originLat}, ${originLng}); true;`);
    } else {
      Alert.alert('Location not found', 'Waiting for live location updates...');
    }
  };

  const triggerRecenterDest = () => {
    if (destLat && destLng) {
      webViewRef.current?.injectJavaScript(`if(window.panToLocation) window.panToLocation(${destLat}, ${destLng}); true;`);
    } else {
      Alert.alert('Destination not found', 'Function location is unavailable.');
    }
  };

  // Open Google Maps Navigation directions external link
  const openExternalGoogleMaps = () => {
    if (destLat && destLng) {
      const url = `https://www.google.com/maps/dir/?api=1&destination=${destLat},${destLng}`;
      Linking.openURL(url).catch(() => {
        Alert.alert('Error', 'Could not open Google Maps.');
      });
    }
  };

  // Chat conversation navigation
  const navigateToChat = () => {
    const partnerName = user?.role === 'owner'
      ? (bookingData?.worker?.name || workerName)
      : (bookingData?.owner?.businessName || bookingData?.owner?.name || 'Owner');

    navigation.navigate('ChatConversation', {
      workerName: partnerName,
      jobTitle: bookingData?.job?.title || jobTitle,
      bookingId: bookingId
    });
  };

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

  // Voice recording mock actions
  const startRecording = () => {
    setIsRecording(true);
    setRecordingTime(0);
    recordingIntervalRef.current = setInterval(() => {
      setRecordingTime(prev => {
        if (prev >= 9) {
          clearInterval(recordingIntervalRef.current);
          return 9;
        }
        return prev + 1;
      });
    }, 1000);
  };

  const cancelRecording = () => {
    setIsRecording(false);
    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
    }
  };

  const sendVoiceMessage = async () => {
    setIsRecording(false);
    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
    }
    
    try {
      const response = await api.post(`/api/bookings/${bookingId}/messages`, { text: '[VOICE]' });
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
  };

  // Image attachment actions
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
      console.error('Error sending image message:', error);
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
      console.log('Pick image error:', e);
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

  // Initiate direct Phone Call
  const makePhoneCall = () => {
    const phone = user?.role === 'owner'
      ? bookingData?.worker?.phone
      : bookingData?.owner?.phone;

    if (phone) {
      Linking.openURL(`tel:${phone}`);
    } else {
      Alert.alert('Not Available', 'Contact number is not available.');
    }
  };

  // Update Booking Status API Call (e.g. Completed)
  const handleUpdateBookingStatus = async (newStatus) => {
    if (!bookingId) return;
    try {
      setLoadingStatus(true);
      const response = await api.put(`/api/bookings/${bookingId}/status`, { status: newStatus });
      setBookingData(prev => prev ? { ...prev, status: response.data.status } : response.data);
      Alert.alert('Success', `Booking status has been marked as ${newStatus}!`);
    } catch (error) {
      console.error('Error updating status:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to update booking status.');
    } finally {
      setLoadingStatus(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpInput || otpInput.length < 4) return Alert.alert('Error', 'Please enter a valid OTP');
    try {
      setLoadingStatus(true);
      const res = await api.post(`/api/bookings/${bookingId}/verify-otp`, { otp: otpInput });
      setBookingData(res.data);
      Alert.alert('Success', 'OTP Verified! Work timer started.');
    } catch (e) {
      Alert.alert('Error', e.response?.data?.message || 'Invalid OTP');
    } finally {
      setLoadingStatus(false);
    }
  };

  const handleUpdateWorkProof = async () => {
    try {
      setLoadingStatus(true);
      const res = await api.put(`/api/bookings/${bookingId}/work-proof`, { notes: workNotes });
      setBookingData(res.data);
      Alert.alert('Success', 'Work proof updated');
    } catch (e) {
      Alert.alert('Error', 'Failed to update work proof');
    } finally {
      setLoadingStatus(false);
    }
  };

  const handleMarkComplete = async () => {
    try {
      setLoadingStatus(true);
      const res = await api.post(`/api/bookings/${bookingId}/mark-complete`);
      setBookingData(res.data);
      Alert.alert('Success', 'Job marked as complete. Waiting for owner confirmation.');
    } catch (e) {
      Alert.alert('Error', 'Failed to mark complete');
    } finally {
      setLoadingStatus(false);
    }
  };

  const handleConfirmCompletion = async () => {
    try {
      setLoadingStatus(true);
      const res = await api.post(`/api/bookings/${bookingId}/confirm-completion`);
      setBookingData(res.data);
      Alert.alert('Success', 'Completion confirmed. Payment released!');
    } catch (e) {
      Alert.alert('Error', 'Failed to confirm completion');
    } finally {
      setLoadingStatus(false);
    }
  };

  const handleSubmitRating = async () => {
    try {
      setLoadingStatus(true);
      const res = await api.post(`/api/bookings/${bookingId}/rating`, {
        role: user?.role,
        rating: ratingInput,
        review: reviewInput
      });
      setBookingData(res.data);
      Alert.alert('Success', 'Thank you for your feedback!');
    } catch (e) {
      Alert.alert('Error', 'Failed to submit rating');
    } finally {
      setLoadingStatus(false);
    }
  };

  // Stepper timeline indices helper mapping
  const getActiveStepIndex = () => {
    const status = bookingData?.status || 'Accepted';
    if (status === 'Pending') return 0;
    if (status === 'Accepted') return 2; // "On the way" status mapped as default for Accepted state
    if (status === 'Completed') return 3; // "Reached" / "Completed"
    return 2;
  };

  const activeStep = getActiveStepIndex();

  const calculateArrivingBy = (etaString) => {
    let minsValue = 16;
    if (etaString) {
      const match = etaString.match(/\d+/);
      if (match) minsValue = parseInt(match[0]);
    }
    const arrivingTime = new Date();
    arrivingTime.setMinutes(arrivingTime.getMinutes() + minsValue);
    return arrivingTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const partnerNameLabel = user?.role === 'owner'
    ? (bookingData?.worker?.name || workerName)
    : (bookingData?.owner?.businessName || bookingData?.owner?.name || 'Owner');

  const partnerRatingLabel = user?.role === 'owner'
    ? (bookingData?.worker?.rating?.toString() || workerRating)
    : '4.8';

  const partnerRoleLabel = user?.role === 'owner' ? 'Your Worker' : 'Job Owner';

  // Times in stepper timeline
  const confirmedTime = bookingData?.createdAt 
    ? new Date(bookingData.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
    : '09:10 AM';
  const assignedTime = bookingData?.createdAt 
    ? new Date(new Date(bookingData.createdAt).getTime() + 2 * 60000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
    : '09:12 AM';
  const onTheWayTime = bookingData?.createdAt 
    ? new Date(new Date(bookingData.createdAt).getTime() + 5 * 60000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
    : '09:15 AM';

  return (
    <SafeAreaView style={styles.container}>
      {/* Dynamic Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color="#FFF" />
          </TouchableOpacity>
          <View style={styles.headerTextWrap}>
            <Text style={styles.headerTitle}>On the way</Text>
            <Text style={styles.headerSubtitle} numberOfLines={1}>
              {user?.role === 'owner' 
                ? 'Your worker is on the way to the function location'
                : 'You are on the way to the function location'
              }
            </Text>
          </View>
        </View>
      </View>

      {/* Map View Area */}
      <View style={styles.mapContainer}>
        {(!destLat || !originLat) ? (
          <View style={styles.mapLoading}>
            <ActivityIndicator size="large" color="#8252E9" />
            <Text style={styles.mapLoadingText}>Locating positions & drawing live route...</Text>
          </View>
        ) : (
          <WebView
            ref={webViewRef}
            originWhitelist={['*']}
            source={{ html: initialMapHtml }}
            style={{ flex: 1, backgroundColor: '#15122B' }}
            containerStyle={{ flex: 1 }}
            bounces={false}
            overScrollMode="never"
            setBuiltInZoomControls={false}
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
            onLoadEnd={() => {
              const destName = bookingData?.job?.title || jobTitle;
              const destAddr = bookingData?.job?.location || 'Mangaluru, Karnataka';
              const roleLabel = user?.role === 'owner' ? 'Your Worker' : 'Job Owner';
              const distanceLabel = `${routeInfo.distance} away`;

              const js = `
                if (window.updateLocations) window.updateLocations(
                  ${originLat}, ${originLng}, ${destLat}, ${destLng},
                  "${roleLabel.replace(/"/g, '\\"')}",
                  "${destName.replace(/"/g, '\\"')}",
                  "${destAddr.replace(/"/g, '\\"')}",
                  "${distanceLabel.replace(/"/g, '\\"')}"
                );
                if (window.drawRoute) window.drawRoute(${originLng}, ${originLat}, ${destLng}, ${destLat});
                true;
              `;
              webViewRef.current?.injectJavaScript(js);
            }}
            onMessage={(event) => {
              try {
                const data = JSON.parse(event.nativeEvent.data);
                if (data.type === 'ROUTE_INFO') {
                  setRouteInfo({ distance: data.distance, eta: data.eta });
                }
              } catch (e) {}
            }}
          />
        )}

        {/* Floating Overlays Removed */}

        {/* Floating Interactive Map Controls */}
        <View style={styles.mapControls}>
          <TouchableOpacity onPress={triggerRecenterDest} style={styles.controlBtn}>
            <MaterialCommunityIcons name="map-marker" size={26} color="#8252E9" />
          </TouchableOpacity>
          <TouchableOpacity onPress={triggerZoomIn} style={styles.controlBtn}>
            <MaterialCommunityIcons name="plus-thick" size={26} color="#8252E9" />
          </TouchableOpacity>
          <TouchableOpacity onPress={triggerZoomOut} style={styles.controlBtn}>
            <MaterialCommunityIcons name="minus-thick" size={26} color="#8252E9" />
          </TouchableOpacity>
          <TouchableOpacity onPress={triggerRecenterOrigin} style={styles.controlBtn}>
            <MaterialCommunityIcons name="crosshairs-gps" size={24} color="#8252E9" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Bottom Sheet Panel */}
      <View style={styles.bottomSheet}>
        <View style={styles.dragHandle} />

        {/* Worker Profile Card */}
        <View style={styles.profileRow}>
          <View style={styles.avatarWrap}>
            <Text style={styles.avatarText}>{partnerNameLabel.charAt(0).toUpperCase()}</Text>
            <View style={styles.profileOnlineDot} />
          </View>
          
          <View style={styles.profileInfo}>
            <View style={styles.nameRow}>
              <Text style={styles.profileName} numberOfLines={1}>{partnerNameLabel}</Text>
              <View style={styles.ratingBadge}>
                <Ionicons name="star" size={11} color="#FFF" />
                <Text style={styles.ratingText}>{partnerRatingLabel}</Text>
              </View>
            </View>
            <Text style={styles.profileRole}>{partnerRoleLabel}</Text>
            {user?.role === 'owner' && (
              <View style={styles.vehicleRow}>
                <MaterialCommunityIcons name="scooter" size={14} color="#A78BFA" />
                <Text style={styles.vehicleText} numberOfLines={1}>
                  KA 19 EG 4567 • Honda Activa
                </Text>
              </View>
            )}
          </View>

          <View style={styles.profileActions}>
            <View style={styles.actionBtnColumn}>
              <TouchableOpacity onPress={makePhoneCall} style={styles.profileActionBtn}>
                <Ionicons name="call" size={20} color="#8252E9" />
              </TouchableOpacity>
              <Text style={styles.actionBtnLabel}>Call</Text>
            </View>

            <View style={styles.actionBtnColumn}>
              <TouchableOpacity onPress={navigateToChat} style={styles.profileActionBtn}>
                <Ionicons name="chatbubble-ellipses" size={21} color="#8252E9" />
              </TouchableOpacity>
              <Text style={styles.actionBtnLabel}>Chat</Text>
            </View>
          </View>
        </View>

        {/* Stats Row */}
        <View style={styles.statsContainer}>
          <View style={styles.statBox}>
            <MaterialCommunityIcons name="swap-horizontal" size={18} color="#A78BFA" />
            <Text style={styles.statValue}>{routeInfo.distance}</Text>
            <Text style={styles.statLabel}>Distance</Text>
          </View>
          <View style={styles.statDivider} />
          
          <View style={styles.statBox}>
            <MaterialCommunityIcons name="clock-outline" size={18} color="#A78BFA" />
            <Text style={styles.statValue}>{routeInfo.eta}</Text>
            <Text style={styles.statLabel}>ETA</Text>
          </View>
          <View style={styles.statDivider} />

          <View style={styles.statBox}>
            <MaterialCommunityIcons name="map-marker-radius" size={18} color="#A78BFA" />
            <Text style={styles.statValue}>{calculateArrivingBy(routeInfo.eta)}</Text>
            <Text style={styles.statLabel}>Arriving by</Text>
          </View>
        </View>

        {/* Stepper Timeline Tracker */}
        <View style={styles.stepperContainer}>
          <View style={styles.connectingLine} />
          <View style={[styles.activeLine, { width: bookingData?.status === 'Completed' ? '100%' : '0%' }]} />

          {/* Step 1: On the way */}
          <View style={styles.stepItem}>
            <View style={[
              styles.stepCircle, 
              bookingData?.status === 'Completed' ? styles.stepCircleCompleted : styles.stepCircleActive
            ]}>
              {bookingData?.status === 'Completed' ? (
                <Ionicons name="checkmark" size={14} color="#FFF" />
              ) : (
                <Text style={{ fontSize: 14 }}>👷</Text>
              )}
            </View>
            <Text style={styles.stepLabel}>On the way</Text>
            <Text style={styles.stepTime}>{onTheWayTime}</Text>
          </View>

          {/* Step 2: Reached */}
          <View style={styles.stepItem}>
            <View style={[
              styles.stepCircle, 
              bookingData?.status === 'Completed' ? styles.stepCircleCompleted : styles.stepCircleInactive
            ]}>
              <Ionicons name="flag" size={12} color={bookingData?.status === 'Completed' ? '#FFF' : '#A5A2BA'} />
            </View>
            <Text style={styles.stepLabel}>Reached</Text>
            <Text style={styles.stepTime}>{bookingData?.status === 'Completed' ? 'Completed' : 'Pending'}</Text>
          </View>
        </View>

        {/* Dynamic Execution Flow Row */}
        <View style={styles.executionFlowContainer}>
          {user?.role === 'worker' ? (
            // WORKER VIEW
            <>
              {bookingData?.status === 'Accepted' && (
                <TouchableOpacity onPress={() => handleUpdateBookingStatus('Reached')} disabled={loadingStatus} style={styles.fullWidthBtn}>
                  {loadingStatus ? <ActivityIndicator color="#FFF" /> : <Text style={styles.fullWidthBtnText}>📍 I've Arrived</Text>}
                </TouchableOpacity>
              )}

              {bookingData?.status === 'Reached' && (
                <View style={styles.otpContainer}>
                  <Text style={styles.otpLabel}>Ask Owner for 4-Digit OTP</Text>
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <TextInput
                      style={styles.otpInput}
                      placeholder="Enter OTP"
                      placeholderTextColor="rgba(255,255,255,0.3)"
                      keyboardType="number-pad"
                      maxLength={4}
                      value={otpInput}
                      onChangeText={setOtpInput}
                    />
                    <TouchableOpacity onPress={handleVerifyOtp} disabled={loadingStatus} style={styles.verifyBtn}>
                      {loadingStatus ? <ActivityIndicator color="#FFF" /> : <Text style={styles.verifyBtnText}>Verify & Start</Text>}
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {bookingData?.status === 'Started' && !bookingData?.workerMarkedComplete && (
                <View style={styles.workContainer}>
                  <View style={styles.timerRow}>
                    <Ionicons name="time" size={24} color="#2ECC71" />
                    <Text style={styles.timerText}>{timerDisplay}</Text>
                  </View>
                  <TextInput
                    style={styles.notesInput}
                    placeholder="Add work notes (Optional)"
                    placeholderTextColor="rgba(255,255,255,0.3)"
                    value={workNotes}
                    onChangeText={setWorkNotes}
                  />
                  <TouchableOpacity onPress={handleUpdateWorkProof} disabled={loadingStatus} style={styles.uploadBtn}>
                     <Text style={styles.uploadBtnText}>Save Notes</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={handleMarkComplete} disabled={loadingStatus} style={[styles.fullWidthBtn, { marginTop: 12 }]}>
                    {loadingStatus ? <ActivityIndicator color="#FFF" /> : <Text style={styles.fullWidthBtnText}>Mark as Completed</Text>}
                  </TouchableOpacity>
                </View>
              )}

              {bookingData?.status === 'Started' && bookingData?.workerMarkedComplete && (
                <View style={styles.waitingContainer}>
                  <Ionicons name="hourglass" size={24} color="#F1C40F" />
                  <Text style={styles.waitingText}>Waiting for Owner to confirm completion and release payment...</Text>
                </View>
              )}

              {bookingData?.status === 'Completed' && (
                <View style={styles.ratingContainer}>
                  <Text style={styles.ratingLabel}>Rate the Owner</Text>
                  <View style={styles.starsRow}>
                    {[1, 2, 3, 4, 5].map(star => (
                      <TouchableOpacity key={star} onPress={() => setRatingInput(star)}>
                        <Ionicons name="star" size={32} color={star <= ratingInput ? "#F1C40F" : "rgba(255,255,255,0.2)"} />
                      </TouchableOpacity>
                    ))}
                  </View>
                  <TextInput
                    style={styles.notesInput}
                    placeholder="Write a review..."
                    placeholderTextColor="rgba(255,255,255,0.3)"
                    value={reviewInput}
                    onChangeText={setReviewInput}
                  />
                  <TouchableOpacity onPress={handleSubmitRating} disabled={loadingStatus} style={styles.fullWidthBtn}>
                    {loadingStatus ? <ActivityIndicator color="#FFF" /> : <Text style={styles.fullWidthBtnText}>Submit Review</Text>}
                  </TouchableOpacity>
                </View>
              )}
            </>
          ) : (
            // OWNER VIEW
            <>
              {(bookingData?.status === 'Accepted' || bookingData?.status === 'Reached') && (
                <View style={styles.ownerOtpCard}>
                  <Text style={styles.ownerOtpLabel}>Give this OTP to the worker to start job:</Text>
                  <Text style={styles.ownerOtpValue}>{bookingData?.otp || '----'}</Text>
                </View>
              )}

              {bookingData?.status === 'Started' && (
                <View style={styles.workContainer}>
                  <View style={styles.timerRow}>
                    <Ionicons name="time" size={24} color="#2ECC71" />
                    <Text style={styles.timerText}>{timerDisplay}</Text>
                  </View>
                  {bookingData?.workNotes ? (
                    <Text style={styles.ownerNotesText}>Worker Note: {bookingData.workNotes}</Text>
                  ) : null}

                  {bookingData?.workerMarkedComplete ? (
                    <TouchableOpacity onPress={handleConfirmCompletion} disabled={loadingStatus} style={[styles.fullWidthBtn, { backgroundColor: '#2ECC71', marginTop: 12 }]}>
                      {loadingStatus ? <ActivityIndicator color="#FFF" /> : <Text style={styles.fullWidthBtnText}>Confirm & Release Payment</Text>}
                    </TouchableOpacity>
                  ) : (
                    <Text style={[styles.waitingText, { marginTop: 12 }]}>Work is in progress...</Text>
                  )}
                </View>
              )}

              {bookingData?.status === 'Completed' && (
                <View style={styles.ratingContainer}>
                  <Text style={styles.ratingLabel}>Rate the Worker</Text>
                  <View style={styles.starsRow}>
                    {[1, 2, 3, 4, 5].map(star => (
                      <TouchableOpacity key={star} onPress={() => setRatingInput(star)}>
                        <Ionicons name="star" size={32} color={star <= ratingInput ? "#F1C40F" : "rgba(255,255,255,0.2)"} />
                      </TouchableOpacity>
                    ))}
                  </View>
                  <TextInput
                    style={styles.notesInput}
                    placeholder="Write a review..."
                    placeholderTextColor="rgba(255,255,255,0.3)"
                    value={reviewInput}
                    onChangeText={setReviewInput}
                  />
                  <TouchableOpacity onPress={handleSubmitRating} disabled={loadingStatus} style={styles.fullWidthBtn}>
                    {loadingStatus ? <ActivityIndicator color="#FFF" /> : <Text style={styles.fullWidthBtnText}>Submit Review</Text>}
                  </TouchableOpacity>
                </View>
              )}
            </>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D0C1D' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 52 : 36,
    paddingBottom: 16,
    backgroundColor: '#15122B',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  backBtn: {
    width: 38, height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: { flex: 1 },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#FFF' },
  headerSubtitle: { fontSize: 11, color: 'rgba(255, 255, 255, 0.6)', marginTop: 2 },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerIconBtn: {
    width: 38, height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Map Container
  mapContainer: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#15122B',
  },
  mapLoading: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#15122B',
  },
  mapLoadingText: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 13,
  },

  // Floating Overlays
  arrivalCard: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 12,
    paddingVertical: 6,
    paddingHorizontal: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    zIndex: 10,
  },
  arrivalIconWrap: {
    width: 30, height: 30,
    borderRadius: 15,
    backgroundColor: '#EBE3FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrivalTitle: { fontSize: 8, color: '#6B7280', fontWeight: '500' },
  arrivalTime: { fontSize: 15, fontWeight: 'bold', color: '#8252E9', marginTop: 1 },
  arrivalDist: { fontSize: 9, color: '#4B5563', fontWeight: '500', marginTop: 1 },

  liveBadge: {
    position: 'absolute',
    top: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(30, 29, 45, 0.9)',
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 6,
    paddingHorizontal: 12,
    zIndex: 10,
  },
  liveDot: {
    width: 6, height: 6,
    borderRadius: 3,
    backgroundColor: '#FF3366',
  },
  liveText: { fontSize: 10, color: '#FFF', fontWeight: 'bold' },

  mapControls: {
    position: 'absolute',
    right: 16,
    top: 60,
    gap: 10,
    zIndex: 10,
  },
  controlBtn: {
    width: 50, height: 50,
    borderRadius: 25,
    backgroundColor: '#FFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },

  // Bottom Sheet
  bottomSheet: {
    backgroundColor: '#15122B',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 24 : 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 20,
  },
  dragHandle: {
    width: 36, height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
  },

  // Profile Card
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarWrap: {
    width: 48, height: 48,
    borderRadius: 24,
    backgroundColor: '#8252E9',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatarText: { fontSize: 20, fontWeight: 'bold', color: '#FFF' },
  profileOnlineDot: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: 10, height: 10,
    borderRadius: 5,
    backgroundColor: '#2ECC71',
    borderWidth: 1.5,
    borderColor: '#15122B',
  },
  profileInfo: { flex: 1 },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  profileName: { fontSize: 16, fontWeight: 'bold', color: '#FFF' },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#8252E9',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  ratingText: { fontSize: 10, color: '#FFF', fontWeight: 'bold' },
  profileRole: { fontSize: 12, color: 'rgba(255, 255, 255, 0.5)', marginTop: 1 },
  vehicleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  vehicleText: { fontSize: 11, color: '#A78BFA', fontWeight: '500' },

  profileActions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionBtnColumn: {
    alignItems: 'center',
    gap: 4,
  },
  profileActionBtn: {
    width: 44, height: 44,
    borderRadius: 22,
    backgroundColor: '#FFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  actionBtnLabel: { fontSize: 9, color: '#A5A2BA', fontWeight: '600' },

  // Stats Card
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: '#1E1B3A',
    borderRadius: 16,
    paddingVertical: 14,
    marginTop: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.04)',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: { fontSize: 13, fontWeight: 'bold', color: '#FFF', marginTop: 4 },
  statLabel: { fontSize: 9, color: 'rgba(255,255,255,0.4)', marginTop: 2, fontWeight: '500' },
  statDivider: {
    width: 1,
    height: '70%',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignSelf: 'center',
  },

  // Stepper Timeline
  stepperContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 20,
    paddingHorizontal: 10,
    position: 'relative',
  },
  connectingLine: {
    position: 'absolute',
    left: 24, right: 24,
    height: 1.5,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    top: 15,
    zIndex: 1,
  },
  activeLine: {
    position: 'absolute',
    left: 24,
    height: 1.5,
    backgroundColor: '#8252E9',
    top: 15,
    zIndex: 2,
  },
  stepItem: {
    alignItems: 'center',
    zIndex: 3,
    width: 68,
  },
  stepCircle: {
    width: 30, height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  stepCircleCompleted: {
    backgroundColor: '#8252E9',
    borderColor: '#8252E9',
  },
  stepCircleActive: {
    backgroundColor: '#8252E9',
    borderColor: '#FFF',
    borderWidth: 1.5,
  },
  stepCircleInactive: {
    backgroundColor: '#2A2840',
    borderColor: 'rgba(255,255,255,0.1)',
  },
  stepLabel: { fontSize: 9, color: '#FFF', marginTop: 6, fontWeight: '600', textAlign: 'center' },
  stepTime: { fontSize: 8, color: '#A5A2BA', marginTop: 2, textAlign: 'center' },

  // Action Buttons Bottom Row
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  navigateBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#8252E9',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  reachedBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#1D1935',
    borderColor: '#373266',
    borderWidth: 1.5,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  disabledBtn: {
    borderColor: 'rgba(46, 204, 113, 0.3)',
    backgroundColor: 'rgba(46, 204, 113, 0.05)',
  },
  btnIconCircle: {
    width: 32, height: 32,
    borderRadius: 16,
    backgroundColor: '#FFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnTitleText: { fontSize: 13, fontWeight: 'bold', color: '#FFF' },
  btnSubText: { fontSize: 9, color: 'rgba(255, 255, 255, 0.6)', marginTop: 1 },

  // Owner Chat specific styles
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 52 : 36,
    paddingBottom: 16,
    backgroundColor: '#1E1B3A',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  chatHeaderAvatar: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#8252E9',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  chatAvatarText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFF',
  },
  chatHeaderInfo: {
    flex: 1,
    marginLeft: 12,
  },
  chatHeaderName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFF',
  },
  chatHeaderRole: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.6)',
    marginTop: 2,
  },
  chatCallBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatTrackerBox: {
    backgroundColor: '#1E1B3A',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  chatTrackerTitle: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  chatMessagesArea: {
    flex: 1,
    backgroundColor: '#0D0C1D',
  },
  chatEmpty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    gap: 12,
  },
  chatEmptyText: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 13,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  msgWrap: {
    flexDirection: 'column',
    marginVertical: 4,
    maxWidth: '75%',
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
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  bubbleSent: {
    backgroundColor: '#8252E9',
    borderBottomRightRadius: 4,
  },
  bubbleRecv: {
    backgroundColor: '#1E1B3A',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  bubbleText: {
    color: '#FFF',
    fontSize: 15,
    lineHeight: 20,
  },
  msgTime: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.4)',
    marginTop: 4,
  },
  chatInputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#1E1B3A',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    gap: 12,
  },
  chatMsgInput: {
    flex: 1,
    color: '#FFF',
    fontSize: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    maxHeight: 100,
  },
  chatSendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#8252E9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatPlusBtn: {
    padding: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chatMicBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#0A2018',
    borderColor: '#5DCAA5',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  recordingContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF3366',
  },
  recordingText: {
    color: '#FFF',
    fontSize: 14,
  },
  cancelRecBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  cancelRecText: {
    color: '#FF3366',
    fontSize: 13,
    fontWeight: 'bold',
  },
  sendRecBtn: {
    backgroundColor: '#8252E9',
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playIconCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  waveformContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    flex: 1,
  },
  waveBar: {
    width: 2.5,
    backgroundColor: '#FFF',
    borderRadius: 1.5,
    opacity: 0.8,
  },
  voiceDuration: {
    color: '#FFF',
    fontSize: 11,
    opacity: 0.7,
  },
  bubbleImage: {
    width: 180,
    height: 120,
    borderRadius: 12,
  },
  executionFlowContainer: {
    backgroundColor: '#1E1B3A',
    borderRadius: 16,
    padding: 16,
    marginTop: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.04)',
  },
  fullWidthBtn: {
    backgroundColor: '#8252E9',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullWidthBtnText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
  otpContainer: { alignItems: 'center', gap: 12 },
  otpLabel: { color: '#FFF', fontSize: 15, fontWeight: '500' },
  otpInput: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    color: '#FFF',
    fontSize: 20,
    textAlign: 'center',
    letterSpacing: 8,
    height: 48,
  },
  verifyBtn: {
    backgroundColor: '#2ECC71',
    paddingHorizontal: 20,
    borderRadius: 12,
    justifyContent: 'center',
  },
  verifyBtnText: { color: '#FFF', fontWeight: 'bold' },
  workContainer: { gap: 12 },
  timerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 12 },
  timerText: { fontSize: 24, fontWeight: 'bold', color: '#2ECC71', fontVariant: ['tabular-nums'] },
  notesInput: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    padding: 12,
    color: '#FFF',
    minHeight: 60,
    textAlignVertical: 'top',
  },
  uploadBtn: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  uploadBtnText: { color: '#FFF', fontWeight: 'bold' },
  waitingContainer: { alignItems: 'center', padding: 16, gap: 12 },
  waitingText: { color: '#F1C40F', textAlign: 'center', fontSize: 14 },
  ratingContainer: { gap: 16 },
  ratingLabel: { color: '#FFF', fontSize: 18, fontWeight: 'bold', textAlign: 'center' },
  starsRow: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
  ownerOtpCard: { alignItems: 'center', gap: 8, backgroundColor: 'rgba(130, 82, 233, 0.1)', padding: 16, borderRadius: 12 },
  ownerOtpLabel: { color: '#FFF', opacity: 0.7 },
  ownerOtpValue: { fontSize: 32, fontWeight: 'bold', color: '#8252E9', letterSpacing: 8 },
  ownerNotesText: { color: 'rgba(255,255,255,0.7)', fontStyle: 'italic', padding: 8, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 8 },
});
