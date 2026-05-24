import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { supabase } from '../lib/supabase';
import { theme } from '../lib/theme';

const PLACEHOLDER_IMAGE = 'https://via.placeholder.com/600x400/F7F7F5/888888?text=No+Image';

export default function ListingDetailScreen({ route, navigation }) {
  const { listing } = route.params;
  const [currentUser, setCurrentUser] = useState(null);
  const [sellerName, setSellerName] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUser(user);
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', listing.user_id)
        .single();
      if (profile) setSellerName(profile.full_name);
    };
    fetchData();
  }, []);

  const handleChat = async () => {
    if (!currentUser) {
      Alert.alert('Login Required', 'Please login to message the seller.');
      return;
    }
    if (currentUser.id === listing.user_id) {
      Alert.alert('That\'s your listing!', 'You cannot chat with yourself.');
      return;
    }
    setLoading(true);
    try {
      const { data: existing } = await supabase
        .from('conversations')
        .select('id')
        .eq('listing_id', listing.id)
        .eq('buyer_id', currentUser.id)
        .single();

      let conversationId = existing?.id;

      if (!conversationId) {
        const { data: newConv, error } = await supabase
          .from('conversations')
          .insert({
            listing_id: listing.id,
            buyer_id: currentUser.id,
            seller_id: listing.user_id,
          })
          .select()
          .single();
        if (error) throw error;
        conversationId = newConv.id;
      }

      navigation.navigate('Chat', {
        conversationId,
        listingTitle: listing.title,
        otherUserName: sellerName,
      });
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  const timeAgo = (dateStr) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const days = Math.floor(diff / 86400000);
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    return `${days} days ago`;
  };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        <Image
          source={{ uri: listing.image_url || PLACEHOLDER_IMAGE }}
          style={styles.image}
          resizeMode="cover"
        />

        <View style={styles.content}>
          <View style={styles.meta}>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>{listing.category}</Text>
            </View>
            <Text style={styles.time}>{timeAgo(listing.created_at)}</Text>
          </View>

          <Text style={styles.title}>{listing.title}</Text>
          <View style={styles.priceRow}>
            <Text style={styles.price}>₹{Number(listing.price).toLocaleString('en-IN')}</Text>
            {listing.is_negotiable && (
              <View style={styles.negBadge}>
                <Text style={styles.negText}>Negotiable</Text>
              </View>
            )}
          </View>

          <View style={styles.divider} />
          <Text style={styles.sectionLabel}>Description</Text>
          <Text style={styles.description}>{listing.description}</Text>

          <View style={styles.divider} />
          <Text style={styles.sectionLabel}>Posted by</Text>
          <View style={styles.sellerRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {sellerName ? sellerName[0].toUpperCase() : '?'}
              </Text>
            </View>
            <View>
              <Text style={styles.sellerName}>{sellerName || 'NMIMS Student'}</Text>
              <Text style={styles.sellerSub}>NMIMS · Verified</Text>
            </View>
          </View>

          {listing.condition && (
            <>
              <View style={styles.divider} />
              <Text style={styles.sectionLabel}>Condition</Text>
              <Text style={styles.description}>{listing.condition}</Text>
            </>
          )}
          <View style={{ height: 100 }} />
        </View>
      </ScrollView>

      {currentUser?.id !== listing.user_id && (
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.chatBtn, loading && styles.chatBtnDisabled]}
            onPress={handleChat}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.chatBtnText}>💬 Message Seller</Text>
            }
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  backBtn: { position: 'absolute', top: 52, left: theme.spacing.md, zIndex: 10, backgroundColor: 'rgba(255,255,255,0.9)', paddingHorizontal: 12, paddingVertical: 7, borderRadius: theme.radius.full, borderWidth: 1, borderColor: theme.colors.border },
  backText: { fontWeight: '600', color: theme.colors.text, fontSize: theme.font.sm },
  image: { width: '100%', height: 280, backgroundColor: theme.colors.surface },
  content: { padding: theme.spacing.md },
  meta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  categoryBadge: { backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border, paddingHorizontal: 10, paddingVertical: 4, borderRadius: theme.radius.full },
  categoryText: { fontSize: theme.font.xs, fontWeight: '600', color: theme.colors.textSecondary, textTransform: 'uppercase' },
  time: { fontSize: theme.font.xs, color: theme.colors.textSecondary },
  title: { fontSize: theme.font.xl, fontWeight: '800', color: theme.colors.text, letterSpacing: -0.5, marginBottom: 8 },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  price: { fontSize: 26, fontWeight: '800', color: theme.colors.text },
  negBadge: { backgroundColor: theme.colors.accentLight, paddingHorizontal: 10, paddingVertical: 4, borderRadius: theme.radius.full },
  negText: { fontSize: theme.font.xs, fontWeight: '600', color: theme.colors.text },
  divider: { height: 1, backgroundColor: theme.colors.border, marginVertical: theme.spacing.md },
  sectionLabel: { fontSize: theme.font.xs, fontWeight: '700', color: theme.colors.textSecondary, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 },
  description: { fontSize: theme.font.md, color: theme.colors.text, lineHeight: 24 },
  sellerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: theme.colors.text, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontWeight: '700', fontSize: theme.font.md },
  sellerName: { fontWeight: '700', fontSize: theme.font.md, color: theme.colors.text },
  sellerSub: { fontSize: theme.font.xs, color: theme.colors.textSecondary },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: theme.spacing.md, backgroundColor: theme.colors.background, borderTopWidth: 1, borderTopColor: theme.colors.border },
  chatBtn: { backgroundColor: theme.colors.text, borderRadius: theme.radius.md, padding: 16, alignItems: 'center' },
  chatBtnDisabled: { opacity: 0.6 },
  chatBtnText: { color: '#fff', fontWeight: '700', fontSize: theme.font.md },
});