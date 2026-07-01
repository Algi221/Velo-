import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { supabase } from '@/lib/supabase';
import { AntDesign, Feather, MaterialIcons } from '@expo/vector-icons';
import { Link, useRouter } from 'expo-router';
import { useAuthStore } from '@/store/authStore';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import * as AuthSession from 'expo-auth-session';

WebBrowser.maybeCompleteAuthSession();

function getRegisterErrorMessage(error: any): string {
  const msg = error?.message?.toLowerCase() || '';
  if (msg.includes('user already registered')) return 'Email already in use. Please sign in.';
  if (msg.includes('password') && msg.includes('short')) return 'Password must be at least 6 characters.';
  if (msg.includes('invalid email')) return 'Please provide a valid email address.';
  if (msg.includes('network')) return 'Network error. Please try again.';
  return error?.message || 'Registration failed. Please try again.';
}

export default function RegisterScreen() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isAgreed, setIsAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleRegister = async () => {
    setErrorMessage('');
    setSuccessMessage('');

    if (!username || !email || !password) {
      setErrorMessage('Please fill in all fields.');
      return;
    }

    if (!isAgreed) {
      setErrorMessage('You must agree to the Terms.');
      return;
    }

    setLoading(true);
    useAuthStore.setState({ isRegistering: true });
    try {
      const { data, error } = await supabase.auth.signUp({ 
        email, 
        password,
        options: {
          data: {
            username: username,
            full_name: username,
          }
        }
      });
      if (error) throw error;
      
      // User must login after register
      if (data?.session) {
        await supabase.auth.signOut();
      }
      
      setSuccessMessage('Account created! Please sign in.');
      useAuthStore.setState({ isRegistering: false });
      
      setTimeout(() => {
        router.replace('/(auth)/login');
      }, 2000);
    } catch (error: any) {
      useAuthStore.setState({ isRegistering: false });
      setErrorMessage(getRegisterErrorMessage(error));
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

      // Force trailing slash if it's just the base IP URL
      if (redirectUri.startsWith('exp://') && !redirectUri.endsWith('/')) {
        redirectUri = redirectUri + '/';
      }

      console.log('--- Auth Debug (Register) ---');
      console.log('Final Redirect URI:', redirectUri);

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUri,
          skipBrowserRedirect: true,
        },
      });
      
      if (error) throw error;

      if (data?.url) {
        const result = await WebBrowser.openAuthSessionAsync(data.url, redirectUri);
        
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
            <Text className="text-white text-5xl font-black uppercase tracking-[-2px] mb-2">Create Account</Text>
            <Text className="text-on-surface-variant text-base font-medium">Join the Velo community today.</Text>
          </View>

          {/* Messages */}
          {errorMessage ? (
            <View className="bg-[#FF3B30]/10 border border-[#FF3B30]/20 rounded-2xl p-4 mb-6 flex-row items-center gap-3">
              <MaterialIcons name="error-outline" size={20} color="#FF3B30" />
              <Text className="text-[#FF3B30] text-sm font-bold flex-1">{errorMessage}</Text>
            </View>
          ) : null}

          {successMessage ? (
            <View className="bg-[#00B894]/10 border border-[#00B894]/20 rounded-2xl p-4 mb-6 flex-row items-center gap-3">
              <MaterialIcons name="check-circle-outline" size={20} color="#00B894" />
              <Text className="text-[#00B894] text-sm font-bold flex-1">{successMessage}</Text>
            </View>
          ) : null}

          {/* Form */}
          <View className="gap-5">
            <View>
              <Text className="text-[10px] font-black text-on-surface-variant uppercase tracking-[0.2em] mb-3 ml-1">Full Name</Text>
              <View className="bg-[#181818] border border-white/5 rounded-2xl px-5 h-16 flex-row items-center">
                <MaterialIcons name="person-outline" size={20} color="#4B5563" />
                <TextInput
                  className="flex-1 text-white font-bold ml-4 h-full"
                  placeholder="Alex Mercer"
                  placeholderTextColor="#333"
                  value={username}
                  onChangeText={(t) => { setUsername(t); setErrorMessage(''); }}
                />
              </View>
            </View>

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
              <Text className="text-[10px] font-black text-on-surface-variant uppercase tracking-[0.2em] mb-3 ml-1">Password</Text>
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
              className="flex-row items-center mt-2 px-1"
              onPress={() => setIsAgreed(!isAgreed)}
            >
              <View className={`w-5 h-5 rounded border items-center justify-center mr-3 ${isAgreed ? 'bg-[#007AFF] border-[#007AFF]' : 'border-[#4B5563]'}`}>
                {isAgreed && <MaterialIcons name="check" size={12} color="white" />}
              </View>
              <Text className="text-on-surface-variant text-xs font-bold">I agree to the Terms & Privacy Policy</Text>
            </TouchableOpacity>

            <TouchableOpacity
              className={`h-16 rounded-2xl items-center justify-center shadow-2xl mt-4 ${isAgreed ? 'bg-[#007AFF]' : 'bg-[#181818]'}`}
              onPress={handleRegister}
              disabled={loading || !isAgreed}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className={`font-black uppercase tracking-widest ${isAgreed ? 'text-white' : 'text-[#333]'}`}>Create Account</Text>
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
            <Text className="text-on-surface-variant font-bold">Already a member?</Text>
            <Link href="/(auth)/login" asChild>
              <TouchableOpacity>
                <Text className="text-[#007AFF] font-black uppercase tracking-widest ml-2">Sign In</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
