import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity,
  StyleSheet, Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';

export default function ScannerScreen({ navigation }) {
  const [scanned, setScanned] = useState(false);

  const handleScan = () => {
    setScanned(true);
    Alert.alert(
      'Job Found!',
      'Wedding Reception\nLocation: Hyderabad\nPay: ₹950\n\nDo you want to apply?',
      [
        { text: 'Cancel', onPress: () => setScanned(false) },
        { text: 'Apply Now', onPress: () => navigation.navigate('Main') },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name="arrow-back" size={16} color={COLORS.primary} />
            <Text style={styles.backText}>Back</Text>
          </View>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>QR Scanner</Text>
        <View />
      </View>

      <View style={styles.scannerContainer}>
        <View style={styles.scanBox}>
          <View style={[styles.corner, styles.topLeft]} />
          <View style={[styles.corner, styles.topRight]} />
          <View style={[styles.corner, styles.bottomLeft]} />
          <View style={[styles.corner, styles.bottomRight]} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {scanned && <Ionicons name="checkmark-circle" size={18} color={COLORS.white} />}
            <Text style={styles.scanText}>
              {scanned ? 'Scanned!' : 'Scan QR Code'}
            </Text>
          </View>
        </View>

        <Text style={styles.instructions}>
          Job QR code scan chesi instant ga apply cheyandi
        </Text>

        <TouchableOpacity
          style={styles.button}
          onPress={handleScan}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {!scanned && <Ionicons name="camera-outline" size={18} color={COLORS.white} />}
            <Text style={styles.buttonText}>
              {scanned ? 'Again Scan' : 'Simulate Scan'}
            </Text>
          </View>
        </TouchableOpacity>
      </View>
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
  scannerContainer: {
    flex: 1, justifyContent: 'center',
    alignItems: 'center', padding: 24,
  },
  scanBox: {
    width: 250, height: 250,
    justifyContent: 'center', alignItems: 'center', marginBottom: 40,
  },
  corner: {
    position: 'absolute', width: 40,
    height: 40, borderColor: COLORS.primary, borderWidth: 4,
  },
  topLeft: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0 },
  topRight: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0 },
  bottomLeft: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0 },
  bottomRight: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0 },
  scanText: { fontSize: 18, color: COLORS.white, fontWeight: 'bold' },
  instructions: {
    color: COLORS.textSecondary, textAlign: 'center',
    fontSize: 14, marginBottom: 30,
  },
  button: {
    backgroundColor: COLORS.primary, borderRadius: 12,
    paddingHorizontal: 40, paddingVertical: 16,
  },
  buttonText: { color: COLORS.white, fontWeight: 'bold', fontSize: 16 },
});