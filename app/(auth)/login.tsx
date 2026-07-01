import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { supabase } from '@/lib/supabase';
import { AntDesign, Feather, MaterialIcons } from '@expo/vector-icons';
import { Link, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import * as AuthSession from 'expo-auth-session';

WebBrowser.maybeCompleteAuthSession();

// User-friendly error mapping
function getLoginErrorMessage(error: any): string {
  const msg = error?.message?.toLowerCase() || '';
  if (msg.includes('invalid login credentials')) return 'Invalid email or password.';
  if (msg.includes('email not confirmed')) return 'Please verify your email address.';
  if (msg.includes('too many requests')) return 'Too many attempts. Try again later.';
  if (msg.includes('network')) return 'Network error. Check your connection.';
  return error?.message || 'Login failed. Please try again.';
}

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleLogin = async () => {
    setErrorMessage('');
    if (!email || !password) {
      setErrorMessage('Please enter both email and password.');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      // Session change will trigger navigation in _layout
    } catch (error: any) {
      setErrorMessage(getLoginErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setErrorMessage('');
    try {
      // In Expo Go, ensure we have a stable redirect URI
      let redirectUri = AuthSession.makeRedirectUri({
        scheme: 'velo',
      });

      // Force trailing slash if it's just the base IP URL, 
      // Supabase wildcards work better with a consistent trailing slash.
      if (redirectUri.startsWith('exp://') && !redirectUri.endsWith('/')) {
        redirectUri = redirectUri + '/';
      }

      console.log('--- Auth Debug ---');
      console.log('Final Redirect URI being sent to Supabase:', redirectUri);
      console.log('Make sure this EXACT URL (or with /**) is in Supabase Redirect URLs');

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUri,
          skipBrowserRedirect: true,
        },
      });
      
      if (error) throw error;

      if (data?.url) {
        console.log('Supabase OAuth URL:', data.url);
        const result = await WebBrowser.openAuthSessionAsync(data.url, redirectUri);
        
        console.log('WebBrowser Result Type:', result.type);

        if (result.type === 'success' && result.url) {
          const hash = result.url.split('#')[1];
          if (hash) {
            const params = Object.fromEntries(new URLSearchParams(hash).entries());
            const access_token = params.access_token;
            const refresh_token = params.refresh_token;

            if (access_token && refresh_token) {
              const { error: sessionError } = await supabase.auth.setSession({
                access_token,
                refresh_token,
              });
              if (sessionError) throw sessionError;
              console.log('Google Auth Success!');
            }
          }
        } else if (result.type === 'cancel') {
          console.log('User cancelled the login flow');
        }
      }
    } catch (error: any) {
      console.error('Google Auth Error:', error);
      setErrorMessage('Google authentication failed. ' + (error.message || ''));
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
      className="flex-1 bg-background"
    >
      <ScrollView 
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 32, paddingVertical: 60 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1 justify-center">
          {/* Header */}
          <View className="mb-12">
            <Text className="text-white text-5xl font-black uppercase tracking-[-2px] mb-2">Welcome Back</Text>
            <Text className="text-on-surface-variant text-base font-medium">Log in to continue your journey.</Text>
          </View>

          {/* Error Message */}
          {errorMessage ? (
            <View className="bg-[#FF3B30]/10 border border-[#FF3B30]/20 rounded-2xl p-4 mb-6 flex-row items-center gap-3">
              <MaterialIcons name="error-outline" size={20} color="#FF3B30" />
              <Text className="text-[#FF3B30] text-sm font-bold flex-1">{errorMessage}</Text>
              <TouchableOpacity onPress={() => setErrorMessage('')}>
                <MaterialIcons name="close" size={18} color="#FF3B30" />
              </TouchableOpacity>
            </View>
          ) : null}

          {/* Form */}
          <View className="gap-5">
            <View>
              <Text className="text-[10px] font-black text-on-surface-variant uppercase tracking-[0.2em] mb-3 ml-1">Email Address</Text>
              <View className="bg-[#181818] border border-white/5 rounded-2xl px-5 h-16 flex-row items-center">
                <MaterialIcons name="alternate-email" size={20} color="#4B5563" />
                <TextInput
                  className="flex-1 text-white font-bold ml-4 h-full"
                  placeholder="alex@example.com"
                  placeholderTextColor="#333"
                  value={email}
                  onChangeText={(t) => { setEmail(t); setErrorMessage(''); }}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              </View>
            </View>

            <View>
              <View className="flex-row justify-between items-center mb-3 px-1">
                <Text className="text-[10px] font-black text-on-surface-variant uppercase tracking-[0.2em]">Password</Text>
                <TouchableOpacity>
                  <Text className="text-[10px] font-black text-[#007AFF] uppercase tracking-[0.2em]">Forgot?</Text>
                </TouchableOpacity>
              </View>
              <View className="bg-[#181818] border border-white/5 rounded-2xl px-5 h-16 flex-row items-center">
                <MaterialIcons name="lock-outline" size={20} color="#4B5563" />
                <TextInput
                  className="flex-1 text-white font-bold ml-4 h-full"
                  placeholder="••••••••"
                  placeholderTextColor="#333"
                  value={password}
                  onChangeText={(t) => { setPassword(t); setErrorMessage(''); }}
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                  <MaterialIcons name={showPassword ? "visibility-off" : "visibility"} size={20} color="#4B5563" />
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              className="bg-[#007AFF] h-16 rounded-2xl items-center justify-center shadow-2xl mt-4"
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="text-white font-black uppercase tracking-widest">Sign In to Velo</Text>
              )}
            </TouchableOpacity>

            <View className="flex-row items-center my-6">
              <View className="flex-1 h-[1px] bg-white/5" />
              <Text className="text-[10px] font-black text-on-surface-variant uppercase tracking-widest px-4">Or Continue With</Text>
              <View className="flex-1 h-[1px] bg-white/5" />
            </View>

            <TouchableOpacity 
              className="bg-[#181818] border border-white/5 h-16 rounded-2xl flex-row items-center justify-center gap-3"
              onPress={handleGoogleAuth}
            >
              <AntDesign name="google" size={20} color="white" />
              <Text className="text-white font-black uppercase tracking-widest text-xs">Google Account</Text>
            </TouchableOpacity>
          </View>

          {/* Footer */}
          <View className="flex-row justify-center items-center mt-12">
            <Text className="text-on-surface-variant font-bold">New to Velo?</Text>
            <Link href="/(auth)/register" asChild>
              <TouchableOpacity>
                <Text className="text-[#007AFF] font-black uppercase tracking-widest ml-2">Sign Up</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
