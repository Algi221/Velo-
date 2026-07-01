import { View, Text, ScrollView, TouchableOpacity, Dimensions, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/store/authStore';

const { width } = Dimensions.get('window');

const ACHIEVEMENTS = [
  { id: '1', title: 'First Step', desc: 'Complete your first activity', icon: 'emoji-events', unlocked: true, color: '#FFD700' },
  { id: '2', title: 'Marathon Runner', desc: 'Run a total of 42.2 km', icon: 'directions-run', unlocked: true, color: '#007AFF' },
  { id: '3', title: 'Speed Demon', desc: 'Achieve 30+ km/h on a ride', icon: 'speed', unlocked: true, color: '#FF3B30' },
  { id: '4', title: 'Early Bird', desc: 'Log 5 activities before 7 AM', icon: 'wb-sunny', unlocked: false, color: '#EF6719' },
  { id: '5', title: 'Century Rider', desc: 'Cycle 100 km in one ride', icon: 'pedal-bike', unlocked: false, color: '#EF6719' },
  { id: '6', title: 'Aqua Master', desc: 'Swim a total of 10 km', icon: 'pool', unlocked: false, color: '#00B894' },
  { id: '7', title: 'Streak King', desc: '7-day activity streak', icon: 'local-fire-department', unlocked: false, color: '#FF3B30' },
  { id: '8', title: 'Night Owl', desc: 'Log 10 activities after 8 PM', icon: 'nightlight-round', unlocked: false, color: '#6C5CE7' },
  { id: '9', title: 'Distance Legend', desc: 'Accumulate 500 km total', icon: 'explore', unlocked: false, color: '#007AFF' },
];

export default function AchievementScreen() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const unlockedCount = ACHIEVEMENTS.filter(a => a.unlocked).length;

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

      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 120 }}>
        {/* Header */}
        <View className="px-6 pt-8 pb-6 flex-row justify-between items-end">
          <View>
            <Text className="text-white text-4xl font-black uppercase tracking-tight mb-2">Awards</Text>
            <Text className="text-on-surface-variant text-base font-medium">Your trophy room of achievements.</Text>
          </View>
          <View className="bg-[#007AFF] px-4 py-2 rounded-2xl">
            <Text className="text-white font-black">{unlockedCount} / {ACHIEVEMENTS.length}</Text>
          </View>
        </View>

        {/* Categories Bar */}
        <View className="px-6 mb-8">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row gap-2">
            {['All', 'Milestones', 'Clubs', 'Social'].map((cat, i) => (
              <TouchableOpacity 
                key={cat} 
                className={`px-6 py-3 rounded-2xl border ${i === 0 ? 'bg-white border-white' : 'bg-[#181818] border-white/5'}`}
              >
                <Text className={`text-[10px] font-black uppercase tracking-widest ${i === 0 ? 'text-black' : 'text-on-surface-variant'}`}>
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Badge Grid */}
        <View className="px-6 flex-row flex-wrap gap-4">
          {ACHIEVEMENTS.map((ach) => (
            <TouchableOpacity 
              key={ach.id} 
              className={`bg-[#181818] rounded-[32px] p-6 border border-white/5 items-center justify-center ${ach.unlocked ? 'opacity-100' : 'opacity-40'}`}
              style={{ width: (width - 48 - 16) / 2 }}
            >
              <View className="w-20 h-20 rounded-full items-center justify-center mb-4 relative" style={{ backgroundColor: ach.unlocked ? ach.color + '20' : '#222' }}>
                <MaterialIcons name={ach.icon as any} size={40} color={ach.unlocked ? ach.color : '#444'} />
                {ach.unlocked && (
                  <View className="absolute -top-1 -right-1 bg-[#007AFF] w-6 h-6 rounded-full items-center justify-center border-2 border-[#181818]">
                    <MaterialIcons name="check" size={14} color="white" />
                  </View>
                )}
              </View>
              <Text className="text-white font-bold text-center mb-1">{ach.title}</Text>
              <Text className="text-[10px] text-on-surface-variant font-bold text-center uppercase tracking-widest leading-3" numberOfLines={2}>
                {ach.desc}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Pro Banner */}
        <View className="px-6 mt-10">
          <TouchableOpacity className="bg-[#007AFF] rounded-[32px] p-8 overflow-hidden">
            <View className="absolute -right-4 -bottom-4 opacity-10">
              <MaterialIcons name="stars" size={160} color="white" />
            </View>
            <Text className="text-white text-2xl font-black uppercase tracking-tight mb-2">Unlock More</Text>
            <Text className="text-white/80 text-sm font-bold mb-6">Join Velo Pro to access exclusive challenges and premium rewards.</Text>
            <View className="bg-white self-start px-6 py-3 rounded-2xl">
              <Text className="text-black font-black uppercase tracking-widest text-xs">Upgrade Now</Text>
            </View>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
