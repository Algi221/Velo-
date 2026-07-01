import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Switch, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSettingsStore } from '@/store/settingsStore';
import { useAuthStore } from '@/store/authStore';

export default function SettingsScreen() {
  const router = useRouter();
  const { 
    units, setUnits, 
    privacyZone, setPrivacyZone, 
    theme, setTheme,
    connectedApps, toggleConnectedApp 
  } = useSettingsStore();

  const handlePasswordChange = () => {
    Alert.alert('Change Password', 'An email has been sent to your registered address to reset your password.');
  };

  const SettingRow = ({ icon, label, value, onPress, isSwitch = false, switchValue = false, onSwitchChange = () => {} }: any) => (
    <TouchableOpacity 
      className="flex-row items-center justify-between p-4 bg-[#181818] rounded-2xl mb-3 border border-white/5"
      onPress={onPress}
      disabled={isSwitch}
    >
      <View className="flex-row items-center gap-4">
        <View className="w-10 h-10 rounded-full bg-white/5 items-center justify-center">
          <MaterialIcons name={icon} size={22} color="#FFFFFF" />
        </View>
        <View>
          <Text className="text-white font-bold">{label}</Text>
          {value && <Text className="text-[#666] text-xs">{value}</Text>}
        </View>
      </View>
      {isSwitch ? (
        <Switch 
          value={switchValue} 
          onValueChange={onSwitchChange}
          trackColor={{ false: '#2C2C2E', true: '#007AFF' }}
          thumbColor="#FFFFFF"
        />
      ) : (
        <MaterialIcons name="chevron-right" size={24} color="#333" />
      )}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      {/* Header */}
      <View className="px-6 h-20 pt-4 flex-row items-center justify-between border-b border-white/5">
        <TouchableOpacity 
          className="w-10 h-10 rounded-full bg-[#1E1E1E] items-center justify-center border border-white/10"
          onPress={() => router.back()}
        >
          <MaterialIcons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text className="text-white text-lg font-black uppercase tracking-widest">Settings</Text>
        <View className="w-10" />
      </View>

      <ScrollView className="flex-1 px-6 pt-6" contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Units Section */}
        <Text className="text-[#666] text-[10px] font-black uppercase tracking-[0.2em] mb-4 ml-2">Preferences</Text>
        <SettingRow 
          icon="straighten" 
          label="Units of Measure" 
          value={units === 'metric' ? 'Metric (km, m, kg)' : 'Imperial (mi, ft, lbs)'}
          onPress={() => setUnits(units === 'metric' ? 'imperial' : 'metric')}
        />
        
        <TouchableOpacity 
          className="flex-row items-center justify-between p-4 bg-[#181818] rounded-2xl mb-3 border border-white/5"
          onPress={() => {
            const next = theme === 'dark' ? 'light' : theme === 'light' ? 'system' : 'dark';
            setTheme(next);
          }}
        >
          <View className="flex-row items-center gap-4">
            <View className="w-10 h-10 rounded-full bg-white/5 items-center justify-center">
              <MaterialIcons name={theme === 'dark' ? 'dark-mode' : theme === 'light' ? 'light-mode' : 'settings-brightness'} size={22} color="#FFFFFF" />
            </View>
            <View>
              <Text className="text-white font-bold">App Theme</Text>
              <Text className="text-[#666] text-xs capitalize">{theme} mode</Text>
            </View>
          </View>
          <MaterialIcons name="sync" size={20} color="#333" />
        </TouchableOpacity>

        {/* Privacy Section */}
        <Text className="text-[#666] text-[10px] font-black uppercase tracking-[0.2em] mt-6 mb-4 ml-2">Privacy & Security</Text>
        <SettingRow 
          icon="location-off" 
          label="Privacy Zones" 
          value="Hide start/end locations"
          isSwitch={true}
          switchValue={privacyZone}
          onSwitchChange={setPrivacyZone}
        />
        <SettingRow 
          icon="lock-outline" 
          label="Change Password" 
          onPress={handlePasswordChange}
        />

        {/* Integrations */}
        <Text className="text-[#666] text-[10px] font-black uppercase tracking-[0.2em] mt-6 mb-4 ml-2">Connected Apps</Text>
        <SettingRow 
          icon="device-hub" 
          label="Garmin Connect" 
          isSwitch={true}
          switchValue={connectedApps.includes('garmin')}
          onSwitchChange={() => toggleConnectedApp('garmin')}
        />
        <SettingRow 
          icon="directions-run" 
          label="Strava" 
          isSwitch={true}
          switchValue={connectedApps.includes('strava')}
          onSwitchChange={() => toggleConnectedApp('strava')}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
