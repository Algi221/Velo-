import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Modal, Platform, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/store/authStore';
import { useTrackingStore } from '@/store/trackingStore';
import { MaterialIcons } from '@expo/vector-icons';

export default function DashboardScreen() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const startTrackingGlobal = useTrackingStore((state) => state.startTracking);
  const [modalVisible, setModalVisible] = useState(false);

  const startTracking = (type: 'run' | 'bike' | 'swim') => {
    setModalVisible(false);
    startTrackingGlobal(type);
    router.push('/(tabs)/activity');
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      {/* TopAppBar */}
      <View className="bg-[#0F0F0F] border-b border-white/5 flex-row justify-between items-center w-full px-6 h-20 pt-4 z-50">
        <View className="flex-row items-center gap-4">
          <TouchableOpacity className="w-10 h-10 rounded-xl overflow-hidden bg-white/5 border border-white/5">
            <Image source={require('@/assets/images/velo.png')} className="w-full h-full" resizeMode="contain" />
          </TouchableOpacity>
          <Text className="text-white font-black tracking-[0.2em] uppercase text-lg">VELO</Text>
        </View>
        <View className="flex-row items-center gap-3">
          <TouchableOpacity 
            className="w-10 h-10 rounded-full bg-[#1E1E1E] items-center justify-center border border-white/10"
            onPress={() => router.push('/settings')}
          >
            <MaterialIcons name="settings" size={22} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity 
            className="rounded-full border border-white/10 w-10 h-10 items-center justify-center bg-[#1E1E1E] overflow-hidden"
            onPress={() => router.push('/(tabs)/profile')}
          >
            {user?.user_metadata?.avatar_url ? (
              <Image source={{ uri: user.user_metadata.avatar_url }} className="w-full h-full" />
            ) : (
              <MaterialIcons name="person" size={24} color="#9CA3AF" />
            )}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView className="flex-1 px-6 pt-6" contentContainerStyle={{ paddingBottom: 150 }}>
        
        {/* Welcome Header */}
        <View className="mb-8">
          <Text className="text-on-surface-variant text-sm font-bold uppercase tracking-widest mb-1">Welcome back</Text>
          <Text className="text-white text-3xl font-bold capitalize">
            {user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Alex Mercer'}
          </Text>
        </View>

        {/* Weekly Stats Card */}
        <View className="mb-10">
          <View className="bg-[#181818] rounded-2xl p-6 border border-white/5 relative overflow-hidden">
            {/* Background Glow */}
            <View className="absolute -right-10 -top-10 w-40 h-40 bg-[#007AFF]/10 rounded-full" style={{ filter: 'blur(40px)' }} />
            
            <View className="flex-row justify-between items-start mb-6">
              <View>
                <Text className="text-[10px] font-bold text-on-surface-variant uppercase tracking-[0.2em] mb-2">Weekly Distance</Text>
                <View className="flex-row items-baseline gap-2">
                  <Text className="text-5xl font-bold text-white tracking-tight">142.5</Text>
                  <Text className="text-lg text-on-surface-variant font-medium">km</Text>
                </View>
                <View className="mt-3 bg-[#007AFF]/20 self-start px-2 py-1 rounded-full flex-row items-center gap-1">
                  <MaterialIcons name="trending-up" size={14} color="#007AFF" />
                  <Text className="text-[11px] font-bold text-[#007AFF] uppercase tracking-wider">+12%</Text>
                </View>
              </View>
              
              <TouchableOpacity className="bg-white/5 p-2 rounded-lg">
                <MaterialIcons name="insights" size={20} color="#007AFF" />
              </TouchableOpacity>
            </View>

            {/* Daily Bar Chart */}
            <View className="flex-row items-end justify-between h-24 mt-4 px-2">
              {[
                { label: 'M', height: '45%', active: false },
                { label: 'T', height: '70%', active: false },
                { label: 'W', height: '35%', active: false },
                { label: 'T', height: '95%', active: true },
                { label: 'F', height: '60%', active: false },
                { label: 'S', height: '25%', active: false },
                { label: 'S', height: '15%', active: false },
              ].map((day, idx) => (
                <View key={idx} className="items-center gap-3">
                  <View 
                    className={`w-2.5 rounded-full ${day.active ? 'bg-[#007AFF]' : 'bg-white/10'}`} 
                    style={{ height: day.height as any }} 
                  />
                  <Text className={`text-[10px] font-bold ${day.active ? 'text-[#007AFF]' : 'text-on-surface-variant'}`}>
                    {day.label}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Recent Activities */}
        <View className="flex-col gap-5">
          <View className="flex-row items-center justify-between px-1">
            <Text className="text-xl font-bold text-white uppercase tracking-wider">Recent Activities</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/activity')}>
              <Text className="text-xs font-bold text-[#007AFF] uppercase tracking-widest">See All</Text>
            </TouchableOpacity>
          </View>
          
          <View className="flex-col gap-3">
            {[
              { type: 'run', title: 'Morning Tempo Run', dist: '12.4 km', time: '1:04:22', date: 'Today, 06:30 AM', icon: 'directions-run', color: '#007AFF' },
              { type: 'bike', title: 'Hills Training', dist: '45.0 km', time: '1:45:10', date: 'Yesterday, 17:15', icon: 'pedal-bike', color: '#EF6719' },
              { type: 'swim', title: 'Endurance Laps', dist: '2.5 km', time: '0:52:30', date: 'Mon, 07:00 AM', icon: 'pool', color: '#00B894' },
            ].map((act, i) => (
              <TouchableOpacity key={i} className="bg-[#181818] rounded-2xl p-4 flex-row items-center justify-between border border-white/5">
                <View className="flex-row items-center gap-4">
                  <View className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center">
                    <MaterialIcons name={act.icon as any} color={act.color} size={24} />
                  </View>
                  <View className="flex-col gap-0.5">
                    <Text className="text-lg text-white font-bold tracking-tight">{act.title}</Text>
                    <Text className="text-xs text-on-surface-variant font-medium">{act.date}</Text>
                  </View>
                </View>
                <View className="items-end">
                  <Text className="text-lg font-bold text-white">{act.dist}</Text>
                  <Text className="text-xs text-on-surface-variant font-medium">{act.time}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Quick Start FAB */}
      <View className="absolute bottom-28 left-1/2 -translate-x-1/2 z-[100]">
        <TouchableOpacity 
          className="bg-[#007AFF] rounded-full px-8 py-4 flex-row items-center gap-3 shadow-[0_12px_40px_rgba(0,122,255,0.4)] border border-white/20"
          onPress={() => setModalVisible(true)}
          activeOpacity={0.8}
        >
          <MaterialIcons name="play-arrow" size={28} color="white" />
          <Text className="text-sm font-black text-white uppercase tracking-[0.2em] mt-0.5">Quick Start</Text>
        </TouchableOpacity>
      </View>

      {/* Mode Selection Modal */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View className="flex-1 justify-end bg-black/90">
          <View className="bg-[#181818] rounded-t-[40px] p-8 border-t border-white/10">
            <View className="w-16 h-1.5 bg-white/10 rounded-full self-center mb-8" />
            <Text className="text-white text-3xl font-black uppercase tracking-wider mb-8 text-center">Select Activity</Text>
            
            <View className="flex-col gap-4 mb-10">
              <TouchableOpacity 
                className="bg-[#222] p-5 rounded-3xl flex-row items-center border border-white/5"
                onPress={() => startTracking('run')}
              >
                <View className="w-14 h-14 bg-[#007AFF]/10 rounded-2xl items-center justify-center mr-5">
                  <MaterialIcons name="directions-run" color="#007AFF" size={32} />
                </View>
                <View className="flex-1">
                  <Text className="text-white font-bold text-xl uppercase tracking-tight">Running</Text>
                  <Text className="text-on-surface-variant text-sm">Pace, distance & elevation</Text>
                </View>
                <MaterialIcons name="chevron-right" size={24} color="#333" />
              </TouchableOpacity>

              <TouchableOpacity 
                className="bg-[#222] p-5 rounded-3xl flex-row items-center border border-white/5"
                onPress={() => startTracking('bike')}
              >
                <View className="w-14 h-14 bg-[#EF6719]/10 rounded-2xl items-center justify-center mr-5">
                  <MaterialIcons name="pedal-bike" color="#EF6719" size={32} />
                </View>
                <View className="flex-1">
                  <Text className="text-white font-bold text-xl uppercase tracking-tight">Cycling</Text>
                  <Text className="text-on-surface-variant text-sm">Speed, routes & power</Text>
                </View>
                <MaterialIcons name="chevron-right" size={24} color="#333" />
              </TouchableOpacity>

              <TouchableOpacity 
                className="bg-[#222] p-5 rounded-3xl flex-row items-center border border-white/5"
                onPress={() => startTracking('swim')}
              >
                <View className="w-14 h-14 bg-[#00B894]/10 rounded-2xl items-center justify-center mr-5">
                  <MaterialIcons name="pool" color="#00B894" size={32} />
                </View>
                <View className="flex-1">
                  <Text className="text-white font-bold text-xl uppercase tracking-tight">Swimming</Text>
                  <Text className="text-on-surface-variant text-sm">Laps, strokes & heartbeat</Text>
                </View>
                <MaterialIcons name="chevron-right" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity 
              className="bg-white/5 py-5 rounded-2xl items-center"
              onPress={() => setModalVisible(false)}
            >
              <Text className="text-on-surface-variant font-bold text-lg uppercase tracking-widest">Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
