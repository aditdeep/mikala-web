import { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { authService } from '../lib/auth';

export default function Index() {
  useEffect(() => {
    authService.isAuthenticated().then(ok => {
      router.replace(ok ? '/(app)' : '/(auth)/login');
    });
  }, []);
  return (
    <View style={{ flex:1, justifyContent:'center', alignItems:'center', backgroundColor:'#1b1b33' }}>
      <ActivityIndicator size="large" color="#d0a8ff"/>
    </View>
  );
}
