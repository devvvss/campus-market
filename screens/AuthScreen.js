import { useState } from 'react';
import {
    ActivityIndicator, Alert,
    KeyboardAvoidingView, Platform,
    ScrollView,
    StyleSheet,
    Text, TextInput, TouchableOpacity,
    View,
} from 'react-native';
import { supabase } from '../lib/supabase';
import { theme } from '../lib/theme';

export default function AuthScreen() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  const validateEmail = (e) => e.endsWith('@nmims.in');

  const handleAuth = async () => {
    if (!validateEmail(email)) {
      Alert.alert('Invalid Email', 'Please use your @nmims.in university email.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Weak Password', 'Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: name } },
        });
        if (error) throw error;
        Alert.alert('Check your email', 'We sent you a confirmation link.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.logo}>campus</Text>
          <Text style={styles.logoAccent}>market</Text>
          <Text style={styles.tagline}>Buy & sell within NMIMS</Text>
        </View>

        <View style={styles.toggle}>
          <TouchableOpacity
            style={[styles.toggleBtn, mode === 'login' && styles.toggleActive]}
            onPress={() => setMode('login')}
          >
            <Text style={[styles.toggleText, mode === 'login' && styles.toggleTextActive]}>Log In</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggleBtn, mode === 'signup' && styles.toggleActive]}
            onPress={() => setMode('signup')}
          >
            <Text style={[styles.toggleText, mode === 'signup' && styles.toggleTextActive]}>Sign Up</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.form}>
          {mode === 'signup' && (
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Full Name</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Aryan Shah"
                placeholderTextColor={theme.colors.textSecondary}
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
              />
            </View>
          )}

          <View style={styles.inputGroup}>
            <Text style={styles.label}>University Email</Text>
            <TextInput
              style={styles.input}
              placeholder="yourname@nmims.in"
              placeholderTextColor={theme.colors.textSecondary}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              placeholder="Min. 6 characters"
              placeholderTextColor={theme.colors.textSecondary}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </View>

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleAuth}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.buttonText}>
                  {mode === 'login' ? 'Log In' : 'Create Account'}
                </Text>
            }
          </TouchableOpacity>

          <Text style={styles.hint}>Only @nmims.in emails are allowed</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  inner: { flexGrow: 1, padding: theme.spacing.lg, justifyContent: 'center' },
  header: { alignItems: 'center', marginBottom: theme.spacing.xl },
  logo: { fontSize: 38, fontWeight: '800', color: theme.colors.text, letterSpacing: -1 },
  logoAccent: { fontSize: 38, fontWeight: '300', color: theme.colors.textSecondary, letterSpacing: -1, marginTop: -10 },
  tagline: { marginTop: theme.spacing.sm, fontSize: theme.font.sm, color: theme.colors.textSecondary, letterSpacing: 0.5 },
  toggle: { flexDirection: 'row', backgroundColor: theme.colors.surface, borderRadius: theme.radius.full, padding: 4, marginBottom: theme.spacing.lg },
  toggleBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: theme.radius.full },
  toggleActive: { backgroundColor: theme.colors.text },
  toggleText: { fontSize: theme.font.md, color: theme.colors.textSecondary, fontWeight: '500' },
  toggleTextActive: { color: '#fff' },
  form: { gap: theme.spacing.md },
  inputGroup: { gap: 6 },
  label: { fontSize: theme.font.sm, fontWeight: '600', color: theme.colors.text },
  input: { borderWidth: 1.5, borderColor: theme.colors.border, borderRadius: theme.radius.md, padding: theme.spacing.md, fontSize: theme.font.md, color: theme.colors.text, backgroundColor: theme.colors.surface },
  button: { backgroundColor: theme.colors.text, borderRadius: theme.radius.md, padding: theme.spacing.md, alignItems: 'center', marginTop: theme.spacing.sm },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: theme.font.md, fontWeight: '700' },
  hint: { textAlign: 'center', fontSize: theme.font.xs, color: theme.colors.textSecondary, marginTop: 4 },
});