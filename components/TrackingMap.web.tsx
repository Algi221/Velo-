import React from 'react';
import { View, Text } from 'react-native';

export default function TrackingMap({ route }: { route: { latitude: number; longitude: number }[] }) {
  return (
    <View style={{ flex: 1, backgroundColor: '#242f3e', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <Text style={{ color: 'white', fontSize: 16, textAlign: 'center' }}>
        Live Tracking Map is not supported on Web.
      </Text>
      <Text style={{ color: '#9CA3AF', fontSize: 14, textAlign: 'center', marginTop: 8 }}>
        Please run the app on an iOS or Android device.
      </Text>
    </View>
  );
}
