import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, Image, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '@/store/authStore';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '@/lib/supabase';
import { decode } from 'base64-arraybuffer';

export default function ProfileScreen() {
  const user = useAuthStore((state) => state.user);
  const signOut = useAuthStore((state) => state.signOut);
  const setUser = useAuthStore((state) => state.setUser);
  const router = useRouter();
  const [uploading, setUploading] = useState(false);

  const displayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Alex Mercer';
  const avatarUrl = user?.user_metadata?.avatar_url;

  const handleImagePick = async (useCamera: boolean) => {
    try {
      const permissionResult = useCamera 
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (permissionResult.granted === false) {
        Alert.alert('Permission Required', `You need to allow ${useCamera ? 'camera' : 'gallery'} access to change your photo.`);
        return;
      }

      const result = useCamera
        ? await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.5,
            base64: true,
          })
        : await ImagePicker.launchImageLibraryAsync({
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.5,
            base64: true,
          });

      if (!result.canceled && result.assets[0].base64) {
        uploadAvatar(result.assets[0].base64);
      }
    } catch (error) {
      Alert.alert('Error', 'Something went wrong picking the image.');
    }
  };

  const uploadAvatar = async (base64: string) => {
    if (!user) return;
    setUploading(true);
    try {
      const filePath = `${user.id}/${Date.now()}.png`;
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, decode(base64), {
          contentType: 'image/png',
        });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      const { error: updateError } = await supabase.auth.updateUser({
        data: { avatar_url: publicUrl },
      });

      if (updateError) throw updateError;

      const { data: { user: updatedUser } } = await supabase.auth.getUser();
      setUser(updatedUser);
      Alert.alert('Success', 'Profile photo updated!');
    } catch (error: any) {
      Alert.alert('Upload Error', error.message);
    } finally {
      setUploading(false);
    }
  };

  const showImageSourceOptions = () => {
    Alert.alert(
      'Change Profile Photo',
      'Choose a source',
      [
        { text: 'Camera', onPress: () => handleImagePick(true) },
        { text: 'Gallery', onPress: () => handleImagePick(false) },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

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
            onPress={showImageSourceOptions}
          >
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} className="w-full h-full" />
            ) : (
              <MaterialIcons name="person" size={24} color="#9CA3AF" />
            )}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 120 }}>
        {/* Profile Card */}
        <View className="px-6 pt-8 items-center">
          <TouchableOpacity 
            className="w-32 h-32 rounded-full border-4 border-[#007AFF] items-center justify-center bg-[#181818] overflow-hidden"
            onPress={showImageSourceOptions}
          >
            {uploading ? (
              <ActivityIndicator color="#007AFF" />
            ) : avatarUrl ? (
              <Image source={{ uri: avatarUrl }} className="w-full h-full" />
            ) : (
              <MaterialIcons name="person" size={64} color="#333" />
            )}
            <View className="absolute bottom-0 right-0 bg-[#007AFF] p-2 rounded-full border-4 border-background">
              <MaterialIcons name="edit" size={16} color="white" />
            </View>
          </TouchableOpacity>
          <Text className="text-white text-3xl font-black mt-6 tracking-tight">{displayName}</Text>
          <Text className="text-[#666] text-base mt-1 font-medium">{user?.email}</Text>
          
          <View className="flex-row gap-8 mt-8 w-full justify-center">
            <View className="items-center">
              <Text className="text-white text-xl font-black">1.2k</Text>
              <Text className="text-[#666] text-[10px] font-bold uppercase tracking-widest">Followers</Text>
            </View>
            <View className="items-center border-x border-white/5 px-8">
              <Text className="text-white text-xl font-black">842</Text>
              <Text className="text-[#666] text-[10px] font-bold uppercase tracking-widest">Following</Text>
            </View>
            <View className="items-center">
              <Text className="text-white text-xl font-black">42</Text>
              <Text className="text-[#666] text-[10px] font-bold uppercase tracking-widest">Activities</Text>
            </View>
          </View>
        </View>

        {/* Menu Section */}
        <View className="px-6 mt-12">
          <Text className="text-[#666] text-[10px] font-black uppercase tracking-[0.2em] mb-4 ml-2">Support</Text>
          
          <TouchableOpacity className="flex-row items-center justify-between p-5 bg-[#181818] rounded-2xl mb-4 border border-white/5">
            <View className="flex-row items-center gap-4">
              <View className="w-10 h-10 rounded-full bg-blue-500/10 items-center justify-center">
                <MaterialIcons name="help-outline" size={22} color="#3B82F6" />
              </View>
              <Text className="text-white font-bold text-base">Help & Support</Text>
            </View>
            <MaterialIcons name="chevron-right" size={24} color="#333" />
          </TouchableOpacity>

          <TouchableOpacity className="flex-row items-center justify-between p-5 bg-[#181818] rounded-2xl mb-4 border border-white/5">
            <View className="flex-row items-center gap-4">
              <View className="w-10 h-10 rounded-full bg-purple-500/10 items-center justify-center">
                <MaterialIcons name="info-outline" size={22} color="#A855F7" />
              </View>
              <Text className="text-white font-bold text-base">About Velo</Text>
            </View>
            <MaterialIcons name="chevron-right" size={24} color="#333" />
          </TouchableOpacity>

          <TouchableOpacity 
            className="flex-row items-center justify-center p-5 bg-red-500/10 rounded-2xl mt-8 border border-red-500/20"
            onPress={() => {
              Alert.alert('Log Out', 'Are you sure you want to log out?', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Log Out', style: 'destructive', onPress: signOut },
              ]);
            }}
          >
            <MaterialIcons name="logout" size={20} color="#EF4444" />
            <Text className="text-[#EF4444] font-black uppercase tracking-widest ml-3">Log Out Account</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
