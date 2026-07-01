import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, Alert, SafeAreaView, Platform } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/authStore';
import TrackingMap from '@/components/TrackingMap';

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

export default function TrackingScreen() {
  const { type } = useLocalSearchParams<{ type: string }>();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);

  const [route, setRoute] = useState<{ latitude: number; longitude: number }[]>([]);
  const [isTracking, setIsTracking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [distance, setDistance] = useState(0); // in km
  const [speed, setSpeed] = useState(0); // km/h
  const [elapsed, setElapsed] = useState(0); // seconds
  const [stopPressStart, setStopPressStart] = useState<number | null>(null);
  const [stopProgress, setStopProgress] = useState(0);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const stopTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Timer
  useEffect(() => {
    if (isTracking && !isPaused) {
      timerRef.current = setInterval(() => {
        setElapsed((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isTracking, isPaused]);

  // Location tracking
  useEffect(() => {
    let locationSubscription: Location.LocationSubscription | null = null;

    const startTracking = async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Location access is required for tracking.');
        return;
      }

      setIsTracking(true);
      locationSubscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          distanceInterval: 5,
        },
        (newLocation) => {
          if (!isPaused) {
            const newPoint = {
              latitude: newLocation.coords.latitude,
              longitude: newLocation.coords.longitude,
            };

            setRoute((prev) => {
              // Calculate distance from previous point
              if (prev.length > 0) {
                const last = prev[prev.length - 1];
                const d = haversineDistance(
                  last.latitude, last.longitude,
                  newPoint.latitude, newPoint.longitude
                );
                if (d > 0.001) { // Only add if moved > 1m
                  setDistance((prevDist) => prevDist + d);
                }
              }
              return [...prev, newPoint];
            });

            const currentSpeed = (newLocation.coords.speed || 0) * 3.6;
            setSpeed(Math.max(0, currentSpeed));
          }
        }
      );
    };

    if (isTracking && !isPaused) {
      startTracking();
    }

    return () => {
      if (locationSubscription) {
        locationSubscription.remove();
      }
    };
  }, [isTracking, isPaused]);

  // Auto-start on mount
  useEffect(() => {
    setIsTracking(true);
  }, []);

  const formatTime = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const getPace = () => {
    if (speed === 0) return '0:00';
    const paceMin = 60 / speed;
    const mins = Math.floor(paceMin);
    const secs = Math.floor((paceMin - mins) * 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getActivityIcon = () => {
    switch (type) {
      case 'run': return 'directions-run';
      case 'bike': return 'pedal-bike';
      case 'swim': return 'pool';
      default: return 'directions-run';
    }
  };

  const getActivityLabel = () => {
    switch (type) {
      case 'run': return 'Running';
      case 'bike': return 'Cycling';
      case 'swim': return 'Swimming';
      default: return 'Activity';
    }
  };

  const saveActivity = async () => {
    const activityData = {
      user_id: user?.id,
      type,
      distance: parseFloat(distance.toFixed(2)),
      duration: elapsed,
      route: JSON.stringify(route),
      created_at: new Date().toISOString(),
    };

    try {
      const { error } = await supabase.from('activities').insert([activityData]);
      if (error) throw error;
      Alert.alert('Activity Saved! 🎉', `${getActivityLabel()} — ${distance.toFixed(2)} km in ${formatTime(elapsed)}`);
    } catch (err) {
      const existing = await AsyncStorage.getItem('offline_activities');
      const activities = existing ? JSON.parse(existing) : [];
      activities.push(activityData);
      await AsyncStorage.setItem('offline_activities', JSON.stringify(activities));
      Alert.alert('Saved Offline', 'Activity saved locally and will sync when online.');
    } finally {
      router.back();
    }
  };

  const handleStopPressIn = () => {
    setStopPressStart(Date.now());
    setStopProgress(0);
    let progress = 0;
    stopTimerRef.current = setInterval(() => {
      progress += 0.05;
      setStopProgress(Math.min(progress, 1));
      if (progress >= 1) {
        if (stopTimerRef.current) clearInterval(stopTimerRef.current);
      }
    }, 150);
  };

  const handleStopPressOut = () => {
    if (stopTimerRef.current) clearInterval(stopTimerRef.current);
    if (stopPressStart && Date.now() - stopPressStart >= 3000) {
      setIsTracking(false);
      saveActivity();
    } else {
      setStopProgress(0);
    }
    setStopPressStart(null);
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      {/* Header Bar */}
      <View className="bg-neutral-950/90 border-b border-white/10 flex-row justify-between items-center px-6 h-14 z-50">
        <TouchableOpacity onPress={() => router.back()} className="flex-row items-center gap-2">
          <MaterialIcons name="arrow-back" size={22} color="#9ca3af" />
          <Text className="text-on-surface-variant text-sm font-medium">Back</Text>
        </TouchableOpacity>
        <View className="flex-row items-center gap-2">
          <View className="w-8 h-8 rounded-full items-center justify-center" style={{ backgroundColor: type === 'run' ? '#005bc120' : type === 'bike' ? '#ef671920' : '#00b89420' }}>
            <MaterialIcons name={getActivityIcon() as any} size={18} color={type === 'run' ? '#005bc1' : type === 'bike' ? '#ef6719' : '#00b894'} />
          </View>
          <Text className="text-on-surface font-bold text-base uppercase tracking-wider">{getActivityLabel()}</Text>
        </View>
        <View className="w-10" />
      </View>

      {/* Map Area — 55% */}
      <View className="flex-1" style={{ minHeight: '50%' }}>
        <TrackingMap route={route} />
        
        {/* Live indicator overlay */}
        <View className="absolute top-4 left-4 flex-row items-center gap-2 bg-black/60 rounded-full px-3 py-1.5">
          <View className="w-2 h-2 rounded-full" style={{ backgroundColor: isPaused ? '#ef6719' : '#00b894' }} />
          <Text className="text-xs font-bold text-white uppercase tracking-wider">
            {isPaused ? 'Paused' : 'Live'}
          </Text>
        </View>
      </View>

      {/* Metrics Panel */}
      <View className="bg-surface-container rounded-t-3xl -mt-4 px-6 pt-6 pb-8 border-t border-white/10">
        {/* Timer */}
        <View className="items-center mb-5">
          <Text className="text-[10px] font-bold text-on-surface-variant uppercase tracking-[0.15em] mb-1">Duration</Text>
          <Text className="text-5xl font-bold text-on-surface tracking-tight" style={{ fontVariant: ['tabular-nums'] }}>
            {formatTime(elapsed)}
          </Text>
        </View>

        {/* Stats Row */}
        <View className="flex-row gap-2 mb-6">
          <View className="flex-1 bg-surface-container-low rounded-xl p-3 border border-white/5 items-center">
            <Text className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-1">Distance</Text>
            <Text className="text-2xl font-semibold text-on-surface">{distance.toFixed(2)}</Text>
            <Text className="text-xs text-on-surface-variant">km</Text>
          </View>
          <View className="flex-1 bg-surface-container-low rounded-xl p-3 border border-white/5 items-center">
            <Text className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-1">
              {type === 'run' ? 'Pace' : 'Speed'}
            </Text>
            <Text className="text-2xl font-semibold text-on-surface">
              {type === 'run' ? getPace() : speed.toFixed(1)}
            </Text>
            <Text className="text-xs text-on-surface-variant">
              {type === 'run' ? '/km' : 'km/h'}
            </Text>
          </View>
          <View className="flex-1 bg-surface-container-low rounded-xl p-3 border border-white/5 items-center">
            <Text className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-1">Calories</Text>
            <Text className="text-2xl font-semibold text-on-surface">
              {Math.round(elapsed * 0.15)}
            </Text>
            <Text className="text-xs text-on-surface-variant">kcal</Text>
          </View>
        </View>

        {/* Controls */}
        <View className="flex-row justify-center items-center gap-6">
          {/* Pause/Resume */}
          <TouchableOpacity
            className="w-16 h-16 rounded-full bg-surface-container-highest border border-white/10 items-center justify-center"
            onPress={() => setIsPaused(!isPaused)}
          >
            <MaterialIcons
              name={isPaused ? 'play-arrow' : 'pause'}
              size={28}
              color="#e0e2ed"
            />
          </TouchableOpacity>

          {/* Stop — hold 3 seconds */}
          <View className="relative">
            {/* Progress ring background */}
            {stopProgress > 0 && (
              <View className="absolute -inset-1 rounded-full border-4 border-error/30" />
            )}
            <TouchableOpacity
              className="w-20 h-20 rounded-full bg-error items-center justify-center border-4 border-surface-container"
              onPressIn={handleStopPressIn}
              onPressOut={handleStopPressOut}
              style={{
                opacity: stopProgress > 0 ? 0.7 + stopProgress * 0.3 : 1,
                transform: [{ scale: stopProgress > 0 ? 1 + stopProgress * 0.1 : 1 }],
              }}
            >
              <MaterialIcons name="stop" size={36} color="white" />
            </TouchableOpacity>
          </View>

          {/* Lock screen placeholder */}
          <TouchableOpacity className="w-16 h-16 rounded-full bg-surface-container-highest border border-white/10 items-center justify-center">
            <MaterialIcons name="lock-outline" size={24} color="#6b7280" />
          </TouchableOpacity>
        </View>
        
        <Text className="text-center text-on-surface-variant mt-3 text-[11px] uppercase tracking-wider">
          Hold stop for 3 seconds to finish
        </Text>
      </View>
    </SafeAreaView>
  );
}
