import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';

// 🔧 REPLACE THESE with your actual Supabase project values
const SUPABASE_URL = 'https://rrmevipnybgihzohzvlw.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJybWV2aXBueWJnaWh6b2h6dmx3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM1NjM3OTUsImV4cCI6MjA4OTEzOTc5NX0.AHsbAn4xgNyWbbjvV7bSFi_SiFmH0FQ1ZQt_Agg2tl4';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});