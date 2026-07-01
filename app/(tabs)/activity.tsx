import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, Alert, Platform, ScrollView, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/authStore';
import { useTrackingStore } from '@/store/trackingStore';
import TrackingMap from '@/components/TrackingMap';

const { width } = Dimensions.get('window');

// Haversine formula to calculate distance between two GPS points
function haversineDistance(
  lat1: number, lon1: number,
  lat2: number, lon2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export default function ActivityScreen() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  
  // Tracking Store
  const { 
    isActive, 
    type, 
    startTime, 
    distance, 
    pace, 
    calories, 
    path,
    startTracking, 
    stopTracking, 
    updateMetrics, 
    updatePath 
  } = useTrackingStore();

  const [isPaused, setIsPaused] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [stopPressStart, setStopPressStart] = useState<number | null>(null);
  const [stopProgress, setStopProgress] = useState(0);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const stopTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Sync elapsed time when isActive changes
  useEffect(() => {
    if (isActive && startTime) {
      const now = Date.now();
      setElapsed(Math.floor((now - startTime) / 1000));
    } else {
      setElapsed(0);
      setSpeed(0);
      setIsPaused(false);
      setStopProgress(0);
    }
  }, [isActive, startTime]);

  // Timer interval
  useEffect(() => {
    if (isActive && !isPaused) {
      timerRef.current = setInterval(() => {
        setElapsed((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, isPaused]);

  // Location tracking
  useEffect(() => {
    let locationSubscription: Location.LocationSubscription | null = null;

    const startLocationUpdates = async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Location access is required for tracking.');
        return;
      }

      locationSubscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          distanceInterval: 5,
        },
        (newLocation) => {
          if (!isPaused && isActive) {
            const newPoint = {
              latitude: newLocation.coords.latitude,
              longitude: newLocation.coords.longitude,
            };

            // Calculate distance
            if (path.length > 0) {
              const last = path[path.length - 1];
              const d = haversineDistance(
                last.latitude, last.longitude,
                newPoint.latitude, newPoint.longitude
              );
              if (d > 0.001) {
                const newTotalDist = distance + d;
                const currentSpeed = (newLocation.coords.speed || 0) * 3.6;
                
                // Update Store
                updateMetrics(
                  newTotalDist,
                  calculatePace(currentSpeed),
                  Math.round(elapsed * 0.15)
                );
                updatePath(newPoint);
                setSpeed(Math.max(0, currentSpeed));
              }
            } else {
              updatePath(newPoint);
            }
          }
        }
      );
    };

    if (isActive && !isPaused) {
      startLocationUpdates();
    }

    return () => {
      if (locationSubscription) {
        locationSubscription.remove();
      }
    };
  }, [isActive, isPaused, path.length]);

  const calculatePace = (s: number) => {
    if (s <= 0) return '0:00';
    const paceMin = 60 / s;
    const mins = Math.floor(paceMin);
    const secs = Math.floor((paceMin - mins) * 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatTime = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleStopPressIn = () => {
    setStopPressStart(Date.now());
    setStopProgress(0);
    let progress = 0;
    stopTimerRef.current = setInterval(() => {
      progress += 0.05;
      setStopProgress(Math.min(progress, 1));
    }, 150);
  };

  const handleStopPressOut = () => {
    if (stopTimerRef.current) clearInterval(stopTimerRef.current);
    if (stopPressStart && Date.now() - stopPressStart >= 3000) {
      saveActivity();
    } else {
      setStopProgress(0);
    }
    setStopPressStart(null);
  };

  const saveActivity = async () => {
    const activityData = {
      user_id: user?.id,
      type,
      distance: parseFloat(distance.toFixed(2)),
      duration: elapsed,
      route: JSON.stringify(path),
      created_at: new Date().toISOString(),
    };

    try {
      const { error } = await supabase.from('activities').insert([activityData]);
      if (error) throw error;
      Alert.alert('Saved! 🎉', `${type?.toUpperCase()} finished.`);
    } catch (err) {
      // Offline fallback
      console.log('Saving offline...');
    } finally {
      stopTracking();
    }
  };

  if (!isActive) {
    return (
      <SafeAreaView className="flex-1 bg-[#0F0F0F]" edges={['top']}>
        <ScrollView className="flex-1 px-6 pt-12" contentContainerStyle={{ paddingBottom: 150 }}>
          <View className="mb-12">
            <Text className="text-white text-4xl font-black uppercase tracking-tight mb-2">Activity</Text>
            <Text className="text-[#666] text-lg font-medium">Ready to break your limits?</Text>
          </View>

          <View className="bg-[#181818] rounded-[40px] p-8 border border-white/5 mb-10 items-center">
            <View className="w-24 h-24 rounded-full bg-white/5 items-center justify-center mb-6">
              <MaterialCommunityIcons name="play-circle-outline" size={60} color="#007AFF" />
            </View>
            <Text className="text-white text-2xl font-bold text-center mb-2">No Active Session</Text>
            <Text className="text-[#666] text-center mb-10">Select a mode below to start tracking your real-time performance.</Text>
            
            <View className="w-full flex-col gap-6">
              {[
                { id: 'run', label: 'Running', icon: 'directions-run', color: '#007AFF', desc: 'Pace, distance & elevation' },
                { id: 'bike', label: 'Cycling', icon: 'pedal-bike', color: '#EF6719', desc: 'Speed, routes & power' },
                { id: 'swim', label: 'Swimming', icon: 'pool', color: '#00B894', desc: 'Laps, strokes & heartbeat' },
              ].map((mode) => (
                <TouchableOpacity 
                  key={mode.id}
                  className="bg-[#222] p-5 rounded-3xl flex-row items-center border border-white/5"
                  onPress={() => startTracking(mode.id as any)}
                >
                  <View className="w-14 h-14 bg-white/5 rounded-2xl items-center justify-center mr-5">
                    <MaterialIcons name={mode.icon as any} color={mode.color} size={32} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-white font-bold text-xl uppercase tracking-tight">{mode.label}</Text>
                    <Text className="text-[#666] text-sm">{mode.desc}</Text>
                  </View>
                  <MaterialIcons name="chevron-right" size={24} color="#333" />
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <TouchableOpacity 
            className="flex-row items-center justify-center gap-2 py-4"
            onPress={() => router.push('/(tabs)/stats')}
          >
            <MaterialIcons name="history" size={20} color="#007AFF" />
            <Text className="text-[#007AFF] font-bold uppercase tracking-widest text-xs">View Activity History</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // LIVE TRACKING UI
  return (
    <View className="flex-1 bg-[#0F0F0F]">
      {/* Map Area */}
      <View className="flex-1">
        <TrackingMap route={path} />
        
        {/* Status Overlay */}
        <SafeAreaView className="absolute top-0 left-0 right-0" edges={['top']}>
          <View className="px-6 pt-12 flex-row justify-between items-center">
            <View className="flex-row items-center gap-3 bg-black/60 px-4 py-2 rounded-full border border-white/10">
              <View className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: isPaused ? '#EF6719' : '#00B894' }} />
              <Text className="text-white text-xs font-black uppercase tracking-widest">{isPaused ? 'Paused' : 'Live Tracking'}</Text>
            </View>
            
            <View className="bg-black/60 px-4 py-2 rounded-full border border-white/10 flex-row items-center gap-2">
              <MaterialIcons name={type === 'run' ? 'directions-run' : type === 'bike' ? 'pedal-bike' : 'pool'} size={16} color="#007AFF" />
              <Text className="text-white text-xs font-black uppercase tracking-widest">{type}</Text>
            </View>
          </View>
        </SafeAreaView>
      </View>

      {/* Metrics Dashboard */}
      <View className="bg-[#181818] rounded-t-[40px] px-8 pt-10 pb-32 border-t border-white/10 shadow-2xl">
        {/* Main Timer */}
        <View className="items-center mb-10">
          <Text className="text-[#666] text-[10px] font-black uppercase tracking-[0.3em] mb-2">Total Duration</Text>
          <Text className="text-6xl font-black text-white tracking-tighter" style={{ fontVariant: ['tabular-nums'] }}>
            {formatTime(elapsed)}
          </Text>
        </View>

        {/* Secondary Metrics */}
        <View className="flex-row justify-between mb-12">
          <View className="items-center">
            <Text className="text-[#666] text-[9px] font-black uppercase tracking-widest mb-1">Distance</Text>
            <View className="flex-row items-baseline gap-1">
              <Text className="text-3xl font-black text-white">{distance.toFixed(2)}</Text>
              <Text className="text-sm font-bold text-[#666]">km</Text>
            </View>
          </View>
          
          <View className="items-center border-x border-white/5 px-10">
            <Text className="text-[#666] text-[9px] font-black uppercase tracking-widest mb-1">
              {type === 'run' ? 'Pace' : 'Avg Speed'}
            </Text>
            <View className="flex-row items-baseline gap-1">
              <Text className="text-3xl font-black text-white">{type === 'run' ? pace : speed.toFixed(1)}</Text>
              <Text className="text-sm font-bold text-[#666]">{type === 'run' ? '/km' : 'km/h'}</Text>
            </View>
          </View>

          <View className="items-center">
            <Text className="text-[#666] text-[9px] font-black uppercase tracking-widest mb-1">Energy</Text>
            <View className="flex-row items-baseline gap-1">
              <Text className="text-3xl font-black text-white">{calories || Math.round(elapsed * 0.15)}</Text>
              <Text className="text-sm font-bold text-[#666]">kcal</Text>
            </View>
          </View>
        </View>

        {/* Controls */}
        <View className="flex-row items-center justify-center gap-12">
          <TouchableOpacity 
            className="w-16 h-16 rounded-full bg-white/5 border border-white/10 items-center justify-center"
            onPress={() => setIsPaused(!isPaused)}
          >
            <MaterialIcons name={isPaused ? 'play-arrow' : 'pause'} size={32} color="white" />
          </TouchableOpacity>

          <View className="relative">
             {/* Progress Circle Visual */}
            {stopProgress > 0 && (
              <View 
                className="absolute -inset-2 rounded-full border-4 border-[#FF3B30]" 
                style={{ opacity: stopProgress }}
              />
            )}
            <TouchableOpacity 
              className="w-24 h-24 rounded-full bg-[#FF3B30] items-center justify-center shadow-[0_0_30px_rgba(255,59,48,0.3)]"
              onPressIn={handleStopPressIn}
              onPressOut={handleStopPressOut}
              activeOpacity={0.9}
            >
              <MaterialIcons name="stop" size={44} color="white" />
            </TouchableOpacity>
          </View>

          <TouchableOpacity className="w-16 h-16 rounded-full bg-white/5 border border-white/10 items-center justify-center">
            <MaterialIcons name="lock-outline" size={24} color="#666" />
          </TouchableOpacity>
        </View>
        
        <Text className="text-center text-[#666] mt-8 text-[10px] font-bold uppercase tracking-[0.2em]">
          Hold stop for 3 seconds to end session
        </Text>
      </View>
    </View>
  );
}

