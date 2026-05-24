import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import {
  ActivityIndicator, Alert, Image, KeyboardAvoidingView,
  Platform, ScrollView, StyleSheet, Switch, Text,
  TextInput, TouchableOpacity, View,
} from 'react-native';
import { theme } from '../lib/theme';
import { supabase } from '../lib/supabase';

const GEMINI_API_KEY = 'AIzaSyAoffqaD7ZE23d5pUbYUpRqyZZplfmNr5M';

const CATEGORIES = ['Books', 'Electronics', 'Furniture', 'Clothing', 'Other'];
const CONDITIONS = ['New', 'Like New', 'Good', 'Fair', 'Poor'];

const analyzeImageWithAI = async (imageUri) => {
  try {
    const response = await fetch(imageUri);
    const blob = await response.blob();
    const base64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });

    const aiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  inline_data: {
                    mime_type: 'image/jpeg',
                    data: base64,
                  },
                },
                {
                  text: `You are helping a student sell this item on a university marketplace app in India. Analyze this image and respond ONLY with a JSON object like this: {"title": "short product title with brand name if visible", "description": "2-3 sentence description mentioning brand, condition, and key features", "category": "one of: Books, Electronics, Furniture, Clothing, Other", "condition": "one of: New, Like New, Good, Fair, Poor", "suggested_price": 1000}. Only respond with the JSON, nothing else.`,
                },
              ],
            },
          ],
        }),
      }
    );

    const data = await aiResponse.json();
    console.log('Gemini response:', JSON.stringify(data));
    const text = data.candidates[0].content.parts[0].text;
    const clean = text.replace(/```json|```/g, '').trim();
    return JSON.parse(clean);
  } catch (err) {
    console.error('AI error:', err);
    return null;
  }
};

export default function PostListingScreen({ navigation }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('');
  const [condition, setCondition] = useState('');
  const [isNegotiable, setIsNegotiable] = useState(false);
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow photo access to upload images.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled) {
      const picked = result.assets[0];
      setImage(picked);
      setAiLoading(true);
      const aiResult = await analyzeImageWithAI(picked.uri);
      if (aiResult) {
        if (aiResult.title) setTitle(aiResult.title);
        if (aiResult.description) setDescription(aiResult.description);
        if (aiResult.category) setCategory(aiResult.category);
        if (aiResult.condition) setCondition(aiResult.condition);
        if (aiResult.suggested_price) setPrice(String(aiResult.suggested_price));
        Alert.alert('✨ Done!', 'AI has filled in your listing. Review and edit if needed!');
      } else {
        Alert.alert('AI unavailable', 'Please fill in the details manually.');
      }
      setAiLoading(false);
    }
  };

  const uploadImage = async (uri) => {
    const response = await fetch(uri);
    const blob = await response.blob();
    const ext = uri.split('.').pop();
    const fileName = `listing-${Date.now()}.${ext}`;
    const { data, error } = await supabase.storage
      .from('listing-images')
      .upload(fileName, blob, { contentType: `image/${ext}` });
    if (error) throw error;
    const { data: urlData } = supabase.storage.from('listing-images').getPublicUrl(data.path);
    return urlData.publicUrl;
  };

  const handleSubmit = async () => {
    if (!title.trim() || !description.trim() || !price || !category || !condition) {
      Alert.alert('Missing fields', 'Please fill in all required fields.');
      return;
    }
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not logged in');

      let imageUrl = null;
      if (image) imageUrl = await uploadImage(image.uri);

      const { error } = await supabase.from('listings').insert({
        user_id: user.id,
        title: title.trim(),
        description: description.trim(),
        price: parseFloat(price),
        category,
        condition,
        is_negotiable: isNegotiable,
        image_url: imageUrl,
        is_sold: false,
      });

      if (error) throw error;
      Alert.alert('Posted! 🎉', 'Your listing is now live.', [
        { text: 'OK', onPress: () => navigation.navigate('Home') },
      ]);
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text style={styles.pageTitle}>Post a Listing</Text>

        <TouchableOpacity style={styles.imageUpload} onPress={pickImage} disabled={aiLoading}>
          {image ? (
            <View>
              <Image source={{ uri: image.uri }} style={styles.previewImage} />
              {aiLoading && (
                <View style={styles.aiOverlay}>
                  <ActivityIndicator color="#fff" size="large" />
                  <Text style={styles.aiOverlayText}>✨ AI analyzing...</Text>
                </View>
              )}
            </View>
          ) : (
            <View style={styles.imagePlaceholder}>
              <Text style={styles.imageIcon}>📷</Text>
              <Text style={styles.imageText}>Add Photo</Text>
              <Text style={styles.imageSubText}>AI will auto-fill your listing!</Text>
            </View>
          )}
        </TouchableOpacity>

        <View style={styles.field}>
          <Text style={styles.label}>Title <Text style={styles.required}>*</Text></Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Engineering Mathematics textbook"
            placeholderTextColor={theme.colors.textSecondary}
            value={title}
            onChangeText={setTitle}
            maxLength={80}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Category <Text style={styles.required}>*</Text></Text>
          <View style={styles.chipRow}>
            {CATEGORIES.map((c) => (
              <TouchableOpacity
                key={c}
                style={[styles.chip, category === c && styles.chipActive]}
                onPress={() => setCategory(c)}
              >
                <Text style={[styles.chipText, category === c && styles.chipTextActive]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Condition <Text style={styles.required}>*</Text></Text>
          <View style={styles.chipRow}>
            {CONDITIONS.map((c) => (
              <TouchableOpacity
                key={c}
                style={[styles.chip, condition === c && styles.chipActive]}
                onPress={() => setCondition(c)}
              >
                <Text style={[styles.chipText, condition === c && styles.chipTextActive]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Price (₹) <Text style={styles.required}>*</Text></Text>
          <TextInput
            style={styles.input}
            placeholder="0"
            placeholderTextColor={theme.colors.textSecondary}
            value={price}
            onChangeText={setPrice}
            keyboardType="numeric"
          />
        </View>

        <View style={styles.toggleRow}>
          <View>
            <Text style={styles.label}>Negotiable?</Text>
            <Text style={styles.toggleSub}>Allow buyers to make offers</Text>
          </View>
          <Switch
            value={isNegotiable}
            onValueChange={setIsNegotiable}
            trackColor={{ false: theme.colors.border, true: theme.colors.text }}
            thumbColor="#fff"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Description <Text style={styles.required}>*</Text></Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Describe your item..."
            placeholderTextColor={theme.colors.textSecondary}
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>

        <TouchableOpacity
          style={[styles.submitBtn, (loading || aiLoading) && styles.submitDisabled]}
          onPress={handleSubmit}
          disabled={loading || aiLoading}
        >
          {loading
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.submitText}>Post Listing</Text>
          }
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.md },
  pageTitle: { fontSize: theme.font.xxl, fontWeight: '800', color: theme.colors.text, marginTop: 52, marginBottom: theme.spacing.lg, letterSpacing: -0.5 },
  imageUpload: { borderRadius: theme.radius.md, overflow: 'hidden', marginBottom: theme.spacing.lg, borderWidth: 1.5, borderColor: theme.colors.border, borderStyle: 'dashed' },
  imagePlaceholder: { height: 160, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.surface, gap: 4 },
  imageIcon: { fontSize: 32 },
  imageText: { fontWeight: '600', color: theme.colors.text, fontSize: theme.font.md },
  imageSubText: { fontSize: theme.font.sm, color: theme.colors.textSecondary },
  previewImage: { width: '100%', height: 200 },
  aiOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', gap: 8 },
  aiOverlayText: { color: '#fff', fontWeight: '700', fontSize: theme.font.md },
  field: { marginBottom: theme.spacing.md },
  label: { fontSize: theme.font.sm, fontWeight: '600', color: theme.colors.text, marginBottom: 8 },
  required: { color: theme.colors.danger },
  input: { borderWidth: 1.5, borderColor: theme.colors.border, borderRadius: theme.radius.md, padding: theme.spacing.md, fontSize: theme.font.md, color: theme.colors.text, backgroundColor: theme.colors.surface },
  textArea: { height: 120, paddingTop: theme.spacing.md },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: theme.radius.full, backgroundColor: theme.colors.surface, borderWidth: 1.5, borderColor: theme.colors.border },
  chipActive: { backgroundColor: theme.colors.text, borderColor: theme.colors.text },
  chipText: { fontSize: theme.font.sm, color: theme.colors.textSecondary, fontWeight: '500' },
  chipTextActive: { color: '#fff' },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: theme.spacing.md, padding: theme.spacing.md, backgroundColor: theme.colors.surface, borderRadius: theme.radius.md, borderWidth: 1, borderColor: theme.colors.border },
  toggleSub: { fontSize: theme.font.xs, color: theme.colors.textSecondary, marginTop: 2 },
  submitBtn: { backgroundColor: theme.colors.text, borderRadius: theme.radius.md, padding: 16, alignItems: 'center', marginTop: theme.spacing.sm },
  submitDisabled: { opacity: 0.6 },
  submitText: { color: '#fff', fontWeight: '700', fontSize: theme.font.md },
});