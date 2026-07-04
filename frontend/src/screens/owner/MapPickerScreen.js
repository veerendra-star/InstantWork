import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import { WebView } from 'react-native-webview';
import * as Location from 'expo-location';
import { GooglePlacesAutocomplete } from 'react-native-google-places-autocomplete';

export default function MapPickerScreen({ navigation }) {
  const [address, setAddress] = useState('Fetching location...');
  const [latLngText, setLatLngText] = useState('...');
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const [userLocation, setUserLocation] = useState(null);
  const [routeInfo, setRouteInfo] = useState(null);
  const [showLayersMenu, setShowLayersMenu] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const webViewRef = useRef(null);
  const lastCenter = useRef({ lat: null, lng: null });

  const [region, setRegion] = useState({
    latitude: 17.385044,
    longitude: 78.486671,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  });

  useEffect(() => {
    (async () => {
      try {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission denied', 'Location permission is required.');
          return;
        }

        // Always fetch the live current position instead of a stale cached position
        let location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });

        const newRegion = {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        };
        setRegion(newRegion);
        setUserLocation(newRegion);
        
        const js = `
          map.setView([${newRegion.latitude}, ${newRegion.longitude}], 15);
          if(window.updateUserLocation) window.updateUserLocation(${newRegion.latitude}, ${newRegion.longitude});
          true;
        `;
        webViewRef.current?.injectJavaScript(js);
        
        fetchAddress(newRegion.latitude, newRegion.longitude);
      } catch (err) {
        console.log('Error getting location:', err);
      }
    })();
  }, []);

  const fetchAddress = async (lat, lng) => {
    try {
      setLoading(true);
      setLatLngText(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
      
      const [result] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
      if (result) {
        const parts = [
          result.name !== result.street ? result.name : '',
          result.street,
          result.district,
          result.city,
          result.region
        ].filter(Boolean);
        const formattedAddress = [...new Set(parts)].join(', ');
        setAddress(formattedAddress || 'Unknown Location');
      }
    } catch (error) {
      setAddress('Unable to fetch address string');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }
    const delayDebounceFn = setTimeout(async () => {
      try {
        setIsSearching(true);
        const lat = userLocation?.latitude || region.latitude;
        const lon = userLocation?.longitude || region.longitude;
        const res = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(searchQuery)}&lat=${lat}&lon=${lon}&limit=5`);
        const data = await res.json();
        
        if (data && data.features) {
          const mapped = data.features.map(f => ({
            display_name: [f.properties.name, f.properties.street, f.properties.district, f.properties.city, f.properties.state].filter(Boolean).join(', '),
            lat: f.geometry.coordinates[1],
            lon: f.geometry.coordinates[0]
          }));
          setSuggestions(mapped);
          setShowDropdown(mapped.length > 0);
        }
      } catch (e) {
        console.log(e);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  const handleSelectPlace = (place) => {
    const lat = parseFloat(place.lat);
    const lng = parseFloat(place.lon);
    
    setSearchQuery('');
    setShowDropdown(false);
    
    setRegion({ latitude: lat, longitude: lng });
    
    const js = `
      map.flyTo([${lat}, ${lng}], 16, { animate: true, duration: 1.5 });
      if(window.setDestPin) window.setDestPin(${lat}, ${lng});
      true;
    `;
    webViewRef.current?.injectJavaScript(js);
    setAddress(place.display_name);
    setLatLngText(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
    
    if (userLocation) {
      webViewRef.current?.injectJavaScript(`if(window.drawRoute) window.drawRoute(${userLocation.longitude}, ${userLocation.latitude}, ${lng}, ${lat}); true;`);
    }
  };

  const handleSearch = async () => {
    if (suggestions.length > 0) {
      handleSelectPlace(suggestions[0]);
    }
  };

  const onMessage = (event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'mapclick' || data.type === 'pindragend') {
        fetchAddress(data.lat, data.lng);
        if (userLocation) {
          webViewRef.current?.injectJavaScript(`if(window.drawRoute) window.drawRoute(${userLocation.longitude}, ${userLocation.latitude}, ${data.lng}, ${data.lat}); true;`);
        }
      } else if (data.type === 'route_info') {
        setRouteInfo({ distance: data.distance, eta: data.eta });
      }
    } catch (e) {
      console.log('Error parsing map message', e);
    }
  };

  const handleConfirm = () => {
    navigation.navigate('PostJob', { selectedLocation: address, latitude: region.latitude, longitude: region.longitude });
  };

  const goToCurrentLocation = async () => {
    try {
      setLoading(true);
      let location = await Location.getCurrentPositionAsync({});
      const lat = location.coords.latitude;
      const lng = location.coords.longitude;
      setRegion({ latitude: lat, longitude: lng });
      
      const js = `map.flyTo([${lat}, ${lng}], 16, { animate: true, duration: 1.5 }); true;`;
      webViewRef.current?.injectJavaScript(js);
      
      fetchAddress(lat, lng);
    } catch (err) {
      Alert.alert('Error', 'Could not fetch current location');
    } finally {
      setLoading(false);
    }
  };
  
  const resetCompass = () => {
    webViewRef.current?.injectJavaScript(`if(window.resetRotation) window.resetRotation(); true;`);
  };

  const handleWebViewLoad = () => {
    if (userLocation) {
      const js = `
        if(window.updateUserLocation) window.updateUserLocation(${userLocation.latitude}, ${userLocation.longitude});
        true;
      `;
      webViewRef.current?.injectJavaScript(js);
    }
  };

  const initialMapHtml = useRef(`
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
      <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css" />
      <script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js"></script>
      <script src="https://unpkg.com/leaflet-rotate@0.2.8/dist/leaflet-rotate.js"></script>
      <style>
        html, body { padding: 0; margin: 0; height: 100%; width: 100%; background-color: #121212; overflow: hidden; }
        #map { height: 100%; width: 100%; }
        .leaflet-control-attribution { display: none !important; }
        .leaflet-control-zoom { display: none !important; }
        .pulsing-dot {
          width: 14px; height: 14px; background-color: #007AFF; border-radius: 50%;
          border: 2px solid white; box-shadow: 0 0 4px rgba(0,0,0,0.5);
        }
        .pulsing-dot::after {
          content: ""; width: 40px; height: 40px; background-color: rgba(0,122,255,0.4);
          border-radius: 50%; position: absolute; top: -13px; left: -13px;
          animation: pulse 2s infinite ease-out; z-index: -1;
        }
        @keyframes pulse {
          0% { transform: scale(0.1); opacity: 1; }
          100% { transform: scale(1); opacity: 0; }
        }
      </style>
    </head>
    <body>
      <div id="map"></div>
      <script>
        var map = L.map('map', { 
          zoomControl: false, 
          rotate: true, 
          touchRotate: true,
          preferCanvas: false
        }).setView([17.385044, 78.486671], 15);
        
        var baseLayer = L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
          maxZoom: 19,
        }).addTo(map);

        var currentRoute = null;
        var routeOutline = null;
        var routeShadow = null;
        var userDot = null;
        var destPin = null;

        var destIconHtml = \`
          <div style="
            width: 32px; height: 32px;
            background-color: #E5484D;
            border-radius: 50% 50% 50% 0;
            transform: rotate(-45deg);
            border: 2px solid white;
            box-shadow: 2px 2px 4px rgba(0,0,0,0.3);
          ">
            <div style="
              width: 12px; height: 12px;
              background-color: white;
              border-radius: 50%;
              margin: 8px auto;
            "></div>
          </div>
        \`;
        var destIcon = L.divIcon({ html: destIconHtml, className: '', iconSize: [32, 32], iconAnchor: [16, 32] });

        window.setDestPin = function(lat, lng) {
          if (destPin) {
            destPin.setLatLng([lat, lng]);
          } else {
            destPin = L.marker([lat, lng], { icon: destIcon, draggable: true, zIndexOffset: 900 }).addTo(map);
            destPin.on('dragend', function(e) {
              var pos = e.target.getLatLng();
              window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'pindragend', lat: pos.lat, lng: pos.lng }));
            });
          }
        };

        var userIconHtml = \`
          <div class="pulsing-dot"></div>
        \`;
        var userIcon = L.divIcon({ html: userIconHtml, className: '', iconSize: [14, 14], iconAnchor: [7, 7] });

        window.updateUserLocation = function(lat, lng) {
          if (userDot) {
            userDot.setLatLng([lat, lng]);
          } else {
            userDot = L.marker([lat, lng], {icon: userIcon, zIndexOffset: 1000}).addTo(map);
          }
        };
        
        window.resetRotation = function() {
          if(map.setBearing) map.setBearing(0);
        };

        window.drawRoute = async function(startLng, startLat, endLng, endLat) {
          try {
            const res = await fetch(\`https://router.project-osrm.org/route/v1/driving/\${startLng},\${startLat};\${endLng},\${endLat}?overview=full&geometries=geojson\`);
            const data = await res.json();
            if(data.routes && data.routes.length > 0) {
              if(currentRoute) map.removeLayer(currentRoute);
              if(routeOutline) map.removeLayer(routeOutline);
              if(routeShadow) map.removeLayer(routeShadow);
              
              const route = data.routes[0];
              const coords = route.geometry.coordinates.map(c => [c[1], c[0]]);
              
              // 1. Soft Shadow
              routeShadow = L.polyline(coords, { 
                color: '#000000', weight: 12, opacity: 0.15, lineCap: 'round', lineJoin: 'round' 
              }).addTo(map);
              
              // 2. White Border Outline
              routeOutline = L.polyline(coords, { 
                color: '#FFFFFF', weight: 8, opacity: 1, lineCap: 'round', lineJoin: 'round' 
              }).addTo(map);
              
              // 3. Premium Main Route Line
              currentRoute = L.polyline(coords, { 
                color: '#007AFF', weight: 4, opacity: 1, lineCap: 'round', lineJoin: 'round'
              }).addTo(map);
              
              // Automatically fit the map to show the entire route with padding
              map.fitBounds(currentRoute.getBounds(), { 
                paddingTopLeft: [50, 50],
                paddingBottomRight: [50, 300], // Extra padding at bottom for the UI card
                animate: true,
                duration: 1
              });
              
              const dist = (route.distance / 1000).toFixed(1) + ' km';
              const time = Math.round(route.duration / 60) + ' mins';
              window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'route_info', distance: dist, eta: time }));
            }
          } catch(e) {}
        };

        window.setMapLayer = function(type) {
          let url = 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}';
          if(type === 'satellite') url = 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}';
          if(type === 'traffic') url = 'https://mt1.google.com/vt/lyrs=m,traffic&x={x}&y={y}&z={z}';
          baseLayer.setUrl(url);
          if(type === 'dark') {
            document.querySelector('.leaflet-tile-pane').style.filter = 'invert(100%) hue-rotate(180deg) brightness(95%) contrast(90%)';
          } else {
            document.querySelector('.leaflet-tile-pane').style.filter = 'none';
          }
        };

        map.on('click', function(e) {
          window.setDestPin(e.latlng.lat, e.latlng.lng);
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'mapclick', lat: e.latlng.lat, lng: e.latlng.lng }));
        });
      </script>
    </body>
    </html>
  `).current;

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Select Map Location</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.mapContainer}>
        <View style={styles.searchBarWrap}>
          <View style={styles.searchInputContainer}>
            <View style={{ paddingLeft: 12, justifyContent: 'center' }}>
              <Ionicons name="search" size={20} color={COLORS.textSecondary} />
            </View>
            <TextInput
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search for an address or place..."
              placeholderTextColor={COLORS.textSecondary}
              onFocus={() => { if(suggestions.length > 0) setShowDropdown(true); }}
              returnKeyType="search"
              onSubmitEditing={handleSearch}
            />
            {isSearching && (
              <ActivityIndicator size="small" color={COLORS.primary} style={{ marginRight: 8 }} />
            )}
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => { setSearchQuery(''); setSuggestions([]); setShowDropdown(false); }} style={{ padding: 12, justifyContent: 'center' }}>
                <Ionicons name="close-circle" size={20} color={COLORS.textSecondary} />
              </TouchableOpacity>
            )}
          </View>

          {showDropdown && suggestions.length > 0 && (
            <View style={styles.dropdownContainer}>
              {suggestions.map((item, index) => (
                <TouchableOpacity 
                  key={index} 
                  style={[styles.dropdownItem, index === suggestions.length - 1 && { borderBottomWidth: 0 }]}
                  onPress={() => handleSelectPlace(item)}
                >
                  <Ionicons name="location-outline" size={20} color={COLORS.textSecondary} style={{ marginRight: 12 }} />
                  <Text style={styles.dropdownItemText} numberOfLines={2}>{item.display_name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        <WebView
          ref={webViewRef}
          source={{ html: initialMapHtml }}
          style={styles.map}
          onMessage={onMessage}
          onLoadEnd={handleWebViewLoad}
          bounces={false}
          overScrollMode="never"
          setBuiltInZoomControls={false}
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
        />
        
        {showLayersMenu && (
          <View style={styles.layersMenu}>
            <TouchableOpacity style={styles.layerOption} onPress={() => { webViewRef.current?.injectJavaScript("setMapLayer('normal'); true;"); setShowLayersMenu(false); }}>
              <Ionicons name="map" size={20} color={COLORS.white} style={{ marginRight: 8 }} />
              <Text style={styles.layerOptionText}>Normal Map</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.layerOption} onPress={() => { webViewRef.current?.injectJavaScript("setMapLayer('satellite'); true;"); setShowLayersMenu(false); }}>
              <Ionicons name="earth" size={20} color={COLORS.white} style={{ marginRight: 8 }} />
              <Text style={styles.layerOptionText}>Satellite View</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.layerOption} onPress={() => { webViewRef.current?.injectJavaScript("setMapLayer('traffic'); true;"); setShowLayersMenu(false); }}>
              <Ionicons name="car" size={20} color={COLORS.white} style={{ marginRight: 8 }} />
              <Text style={styles.layerOptionText}>Traffic Layer</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.layerOption} onPress={() => { webViewRef.current?.injectJavaScript("setMapLayer('dark'); true;"); setShowLayersMenu(false); }}>
              <Ionicons name="moon" size={20} color={COLORS.white} style={{ marginRight: 8 }} />
              <Text style={styles.layerOptionText}>Dark Mode</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.rightFloatingControls}>
          <TouchableOpacity style={styles.floatingBtn} onPress={resetCompass}>
            <Ionicons name="compass" size={24} color={COLORS.primary} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.floatingBtn} onPress={() => setShowLayersMenu(!showLayersMenu)}>
            <Ionicons name="layers" size={24} color={COLORS.primary} />
          </TouchableOpacity>
          
          <View style={styles.zoomControls}>
            <TouchableOpacity style={styles.zoomBtn} onPress={() => webViewRef.current?.injectJavaScript("map.zoomIn(); true;")}>
              <Ionicons name="add" size={24} color={COLORS.primary} />
            </TouchableOpacity>
            <View style={styles.zoomDivider} />
            <TouchableOpacity style={styles.zoomBtn} onPress={() => webViewRef.current?.injectJavaScript("map.zoomOut(); true;")}>
              <Ionicons name="remove" size={24} color={COLORS.primary} />
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={[styles.floatingBtn, { borderRadius: 25, marginTop: 12 }]} onPress={goToCurrentLocation}>
            <Ionicons name="locate" size={24} color={COLORS.primary} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.bottomBar}>
        <View style={styles.bottomBarHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.locationTitle}>Location Details</Text>
            <Text style={styles.locationText} numberOfLines={2}>{address}</Text>
            <Text style={styles.latLngText}>{latLngText}</Text>
          </View>
          {routeInfo && (
            <View style={styles.routeBadge}>
              <Text style={styles.routeBadgeTime}>{routeInfo.eta}</Text>
              <Text style={styles.routeBadgeDist}>{routeInfo.distance}</Text>
            </View>
          )}
        </View>
        <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm}>
          <Text style={styles.confirmBtnText}>Confirm Location</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingTop: 52, paddingBottom: 16,
    backgroundColor: COLORS.card, zIndex: 10,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.white },
  searchBarWrap: {
    position: 'absolute', top: 16, left: 16, right: 16, zIndex: 9999, elevation: 9999,
  },
  searchInputContainer: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card,
    borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, elevation: 5,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 4,
  },
  searchInput: {
    flex: 1, color: COLORS.white, paddingRight: 16, fontSize: 15, height: 48, backgroundColor: 'transparent', marginLeft: 8, padding: 0,
  },
  dropdownContainer: {
    backgroundColor: COLORS.card, borderRadius: 12, marginTop: 4, elevation: 5,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 4, maxHeight: 250,
  },
  dropdownItem: {
    flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  dropdownItemText: { flex: 1, color: COLORS.white, fontSize: 14 },
  mapContainer: { flex: 1, position: 'relative', overflow: 'visible' },
  map: { flex: 1 },
  rightFloatingControls: {
    position: 'absolute', right: 16, top: '25%', alignItems: 'center', zIndex: 100, elevation: 10,
  },
  floatingBtn: {
    backgroundColor: COLORS.card, width: 50, height: 50, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
    elevation: 4, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 4, shadowOffset: { width: 0, height: 2 },
    borderWidth: 1, borderColor: COLORS.border, marginBottom: 12,
  },
  layersMenu: {
    position: 'absolute', right: 76, top: '25%', marginTop: 62,
    backgroundColor: COLORS.card, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border,
    elevation: 5, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 4, shadowOffset: { width: 0, height: 2 },
    width: 160, zIndex: 100,
  },
  layerOption: { flexDirection: 'row', alignItems: 'center', padding: 12 },
  layerOptionText: { color: COLORS.white, fontSize: 14 },
  zoomControls: {
    backgroundColor: COLORS.card, borderRadius: 12, elevation: 4, shadowColor: '#000', 
    shadowOpacity: 0.3, shadowRadius: 4, shadowOffset: { width: 0, height: 2 },
    overflow: 'hidden', borderWidth: 1, borderColor: COLORS.border, marginBottom: 12,
  },
  zoomBtn: { width: 50, height: 50, alignItems: 'center', justifyContent: 'center' },
  zoomDivider: { height: 1, backgroundColor: COLORS.border, width: '100%' },
  bottomBar: { backgroundColor: COLORS.card, padding: 20, paddingBottom: 30, borderTopWidth: 1, borderTopColor: COLORS.border },
  bottomBarHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  locationTitle: { color: COLORS.textSecondary, fontSize: 12, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  locationText: { color: COLORS.white, fontSize: 16, fontWeight: 'bold', marginBottom: 4, minHeight: 40 },
  latLngText: { color: COLORS.textSecondary, fontSize: 12, fontVariant: ['tabular-nums'] },
  routeBadge: {
    backgroundColor: 'rgba(0,122,255,0.15)', paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 8, borderWidth: 1, borderColor: 'rgba(0,122,255,0.3)', alignItems: 'flex-end', marginLeft: 12,
  },
  routeBadgeTime: { color: '#0A84FF', fontSize: 16, fontWeight: 'bold' },
  routeBadgeDist: { color: '#0A84FF', fontSize: 12, marginTop: 2 },
  confirmBtn: { backgroundColor: COLORS.primary, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  confirmBtnText: { color: COLORS.white, fontSize: 16, fontWeight: 'bold' },
});
