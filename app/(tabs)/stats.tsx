import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '@/store/authStore';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

export default function StatsScreen() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const [selectedFilter, setSelectedFilter] = useState('All');

  const filters = [
    { label: 'All', type: 'All', icon: 'dashboard' },
    { label: 'Run', type: 'run', icon: 'directions-run' },
    { label: 'Ride', type: 'bike', icon: 'pedal-bike' },
    { label: 'Swim', type: 'swim', icon: 'pool' }
  ];

  const history = [
    { id: '1', type: 'run', title: 'Morning Tempo Run', dist: 12.4, time: 3862, calories: 840, date: 'OCT 24, 6:30 AM', icon: 'directions-run', color: '#007AFF' },
    { id: '2', type: 'bike', title: 'Hills Training', dist: 45.0, time: 6310, calories: 1250, date: 'OCT 22, 5:15 PM', icon: 'pedal-bike', color: '#EF6719' },
    { id: '3', type: 'swim', title: 'Endurance Laps', dist: 2.5, time: 3150, calories: 680, date: 'OCT 20, 7:00 AM', icon: 'pool', color: '#00B894' },
    { id: '4', type: 'run', title: 'Evening Recovery', dist: 5.2, time: 1935, calories: 380, date: 'OCT 18, 6:00 PM', icon: 'directions-run', color: '#007AFF' },
    { id: '5', type: 'bike', title: 'City Commute', dist: 15.2, time: 2700, calories: 420, date: 'OCT 15, 8:00 AM', icon: 'pedal-bike', color: '#EF6719' },
  ];

  const filteredHistory = history.filter(item => {
    if (selectedFilter === 'All') return true;
    return item.type === selectedFilter.toLowerCase() || (selectedFilter === 'Ride' && item.type === 'bike');
  });

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  const getSummary = () => {
    const count = filteredHistory.length;
    const totalDist = filteredHistory.reduce((acc, curr) => acc + curr.dist, 0).toFixed(1);
    const totalTime = filteredHistory.reduce((acc, curr) => acc + curr.time, 0);
    const totalCals = filteredHistory.reduce((acc, curr) => acc + curr.calories, 0);
    
    return [
      { icon: 'calendar-today', label: 'Activities', value: count.toString(), color: '#007AFF' },
      { icon: 'straighten', label: 'Distance', value: totalDist, unit: 'km', color: '#007AFF' },
      { icon: 'timer', label: 'Duration', value: formatTime(totalTime), color: '#007AFF' },
      { icon: 'local-fire-department', label: 'Calories', value: totalCals.toLocaleString(), unit: 'kcal', color: '#007AFF' },
    ];
  };

  const summaryStats = getSummary();

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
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
            className="w-10 h-10 rounded-full bg-[#1E1E1E] items-center justify-center border border-white/10 overflow-hidden"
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

      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        {/* Header Section */}
        <View className="px-6 pt-8 pb-6">
          <Text className="text-white text-4xl font-black uppercase tracking-tight mb-2">Stats & History</Text>
          <Text className="text-on-surface-variant text-base font-medium">Your athletic journey at a glance.</Text>
        </View>

        {/* Filters */}
        <View className="px-6 mb-8">
          <View className="flex-row bg-[#181818] rounded-2xl p-1.5 border border-white/5">
            {filters.map((f) => (
              <TouchableOpacity
                key={f.label}
                onPress={() => setSelectedFilter(f.label)}
                className={`flex-1 py-3 rounded-xl items-center flex-row justify-center gap-2 ${
                  selectedFilter === f.label ? 'bg-[#007AFF]' : ''
                }`}
              >
                <MaterialIcons 
                  name={f.icon as any} 
                  size={16} 
                  color={selectedFilter === f.label ? 'white' : '#666'} 
                />
                <Text className={`text-[10px] font-bold uppercase tracking-widest ${
                  selectedFilter === f.label ? 'text-white' : 'text-on-surface-variant'
                }`}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Summary Grid */}
        <View className="px-6 mb-10">
          <View className="flex-row flex-wrap gap-4">
            {summaryStats.map((stat, i) => (
              <View 
                key={i} 
                className="bg-[#181818] rounded-[24px] p-5 border border-white/5 flex-col justify-between"
                style={{ width: '47.4%', height: 120 }}
              >
                <View className="bg-white/5 w-10 h-10 rounded-xl items-center justify-center">
                  <MaterialIcons name={stat.icon as any} size={20} color={stat.color} />
                </View>
                <View>
                  <View className="flex-row items-baseline gap-1">
                    <Text className="text-2xl font-bold text-white tracking-tight">{stat.value}</Text>
                    {stat.unit && <Text className="text-xs text-on-surface-variant font-bold">{stat.unit}</Text>}
                  </View>
                  <Text className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mt-0.5">{stat.label}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* History Feed */}
        <View className="px-6">
          <Text className="text-xl font-bold text-white uppercase tracking-wider mb-5">History</Text>
          <View className="flex-col gap-3">
            {filteredHistory.length > 0 ? (
              filteredHistory.map((item) => (
                <TouchableOpacity 
                  key={item.id} 
                  className="bg-[#181818] rounded-3xl p-5 border border-white/5 flex-row items-center gap-5"
                  activeOpacity={0.8}
                >
                  <View className="w-16 h-16 rounded-2xl bg-white/5 items-center justify-center overflow-hidden border border-white/5">
                    <View className="absolute inset-0 bg-[#222] opacity-50" />
                    <MaterialIcons name={item.icon as any} size={32} color={item.color} />
                  </View>
                  
                  <View className="flex-1">
                    <Text className="text-lg text-white font-bold tracking-tight mb-0.5">{item.title}</Text>
                    <Text className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-3">{item.date}</Text>
                    
                    <View className="flex-row gap-6">
                      <View>
                        <Text className="text-[9px] font-bold text-on-surface-variant uppercase tracking-widest mb-0.5">Dist</Text>
                        <Text className="text-sm font-bold text-white">{item.dist} km</Text>
                      </View>
                      <View>
                        <Text className="text-[9px] font-bold text-on-surface-variant uppercase tracking-widest mb-0.5">Time</Text>
                        <Text className="text-sm font-bold text-white">{formatTime(item.time)}</Text>
                      </View>
                    </View>
                  </View>
                  
                  <MaterialIcons name="chevron-right" size={20} color="#333" />
                </TouchableOpacity>
              ))
            ) : (
              <View className="items-center py-10">
                <MaterialIcons name="history" size={48} color="#333" />
                <Text className="text-on-surface-variant mt-4 font-bold uppercase tracking-widest">No activities found</Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
