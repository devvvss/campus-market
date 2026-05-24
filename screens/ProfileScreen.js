import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { supabase } from '../lib/supabase';
import { theme } from '../lib/theme';

const PLACEHOLDER = 'https://via.placeholder.com/120x80/F7F7F5/888888?text=No+Image';

export default function ProfileScreen({ navigation }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      const { data: { user: u } } = await supabase.auth.getUser();
      setUser(u);
      if (u) {
        const { data: p } = await supabase.from('profiles').select('*').eq('id', u.id).single();
        setProfile(p);
        const { data: l } = await supabase
          .from('listings')
          .select('*')
          .eq('user_id', u.id)
          .order('created_at', { ascending: false });
        setListings(l || []);
      }
      setLoading(false);
    };
    init();
  }, []);

  const handleSignOut = async () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out', style: 'destructive',
        onPress: async () => { await supabase.auth.signOut(); },
      },
    ]);
  };

  const toggleSold = async (listing) => {
    const { error } = await supabase
      .from('listings')
      .update({ is_sold: !listing.is_sold })
      .eq('id', listing.id);
    if (!error) {
      setListings((prev) =>
        prev.map((l) => l.id === listing.id ? { ...l, is_sold: !l.is_sold } : l)
      );
    }
  };

  const deleteListing = async (id) => {
    Alert.alert('Delete Listing', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          await supabase.from('listings').delete().eq('id', id);
          setListings((prev) => prev.filter((l) => l.id !== id));
        },
      },
    ]);
  };

  if (loading) return <ActivityIndicator style={{ flex: 1 }} color={theme.colors.text} />;

  const name = profile?.full_name || user?.email?.split('@')[0] || 'Student';
  const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <View style={styles.container}>
      <FlatList
        data={listings}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={() => (
          <View>
            <View style={styles.profileHeader}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initials}</Text>
              </View>
              <Text style={styles.name}>{name}</Text>
              <Text style={styles.email}>{user?.email}</Text>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>✓ NMIMS Verified</Text>
              </View>
            </View>

            <View style={styles.stats}>
              <View style={styles.stat}>
                <Text style={styles.statNum}>{listings.length}</Text>
                <Text style={styles.statLabel}>Listed</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.stat}>
                <Text style={styles.statNum}>{listings.filter(l => l.is_sold).length}</Text>
                <Text style={styles.statLabel}>Sold</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.stat}>
                <Text style={styles.statNum}>{listings.filter(l => !l.is_sold).length}</Text>
                <Text style={styles.statLabel}>Active</Text>
              </View>
            </View>

            <Text style={styles.sectionTitle}>My Listings</Text>
          </View>
        )}
        renderItem={({ item }) => (
          <View style={styles.listingRow}>
            <Image
              source={{ uri: item.image_url || PLACEHOLDER }}
              style={styles.listingImage}
            />
            <View style={styles.listingInfo}>
              <Text style={styles.listingTitle} numberOfLines={2}>{item.title}</Text>
              <Text style={styles.listingPrice}>₹{Number(item.price).toLocaleString('en-IN')}</Text>
              {item.is_sold && (
                <View style={styles.soldBadge}>
                  <Text style={styles.soldText}>SOLD</Text>
                </View>
              )}
            </View>
            <View style={styles.listingActions}>
              <TouchableOpacity style={styles.actionBtn} onPress={() => toggleSold(item)}>
                <Text style={styles.actionText}>{item.is_sold ? 'Relist' : 'Mark Sold'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, styles.deleteBtn]} onPress={() => deleteListing(item.id)}>
                <Text style={styles.deleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={() => (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>🏷️</Text>
            <Text style={styles.emptyText}>No listings yet</Text>
            <Text style={styles.emptySubText}>Post your first item!</Text>
          </View>
        )}
        ListFooterComponent={() => (
          <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut}>
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>
        )}
        contentContainerStyle={styles.content}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { paddingBottom: 40 },
  profileHeader: { alignItems: 'center', padding: theme.spacing.lg, paddingTop: 56, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: theme.colors.text, alignItems: 'center', justifyContent: 'center', marginBottom: theme.spacing.sm },
  avatarText: { color: '#fff', fontSize: theme.font.xl, fontWeight: '800' },
  name: { fontSize: theme.font.xl, fontWeight: '800', color: theme.colors.text, letterSpacing: -0.5 },
  email: { fontSize: theme.font.sm, color: theme.colors.textSecondary, marginTop: 4 },
  badge: { marginTop: theme.spacing.sm, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border, paddingHorizontal: 12, paddingVertical: 5, borderRadius: theme.radius.full },
  badgeText: { fontSize: theme.font.xs, fontWeight: '600', color: theme.colors.text },
  stats: { flexDirection: 'row', padding: theme.spacing.md, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  stat: { flex: 1, alignItems: 'center' },
  statNum: { fontSize: theme.font.xl, fontWeight: '800', color: theme.colors.text },
  statLabel: { fontSize: theme.font.xs, color: theme.colors.textSecondary, marginTop: 2 },
  statDivider: { width: 1, backgroundColor: theme.colors.border },
  sectionTitle: { fontSize: theme.font.xs, fontWeight: '700', color: theme.colors.textSecondary, textTransform: 'uppercase', letterSpacing: 1, padding: theme.spacing.md, paddingBottom: 8 },
  listingRow: { flexDirection: 'row', padding: theme.spacing.md, gap: theme.spacing.md, alignItems: 'center' },
  listingImage: { width: 70, height: 60, borderRadius: theme.radius.sm, backgroundColor: theme.colors.surface },
  listingInfo: { flex: 1 },
  listingTitle: { fontSize: theme.font.sm, fontWeight: '600', color: theme.colors.text },
  listingPrice: { fontSize: theme.font.md, fontWeight: '800', color: theme.colors.text, marginTop: 2 },
  soldBadge: { alignSelf: 'flex-start', backgroundColor: theme.colors.border, paddingHorizontal: 8, paddingVertical: 2, borderRadius: theme.radius.full, marginTop: 4 },
  soldText: { fontSize: 10, fontWeight: '700', color: theme.colors.textSecondary },
  listingActions: { gap: 6 },
  actionBtn: { backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.sm, paddingHorizontal: 10, paddingVertical: 5, alignItems: 'center' },
  actionText: { fontSize: 11, fontWeight: '600', color: theme.colors.text },
  deleteBtn: { borderColor: '#FFCDD2' },
  deleteText: { fontSize: 11, fontWeight: '600', color: theme.colors.danger },
  separator: { height: 1, backgroundColor: theme.colors.border },
  empty: { alignItems: 'center', padding: 40, gap: 8 },
  emptyEmoji: { fontSize: 36 },
  emptyText: { fontSize: theme.font.lg, fontWeight: '700', color: theme.colors.text },
  emptySubText: { fontSize: theme.font.sm, color: theme.colors.textSecondary },
  signOutBtn: { margin: theme.spacing.lg, borderWidth: 1.5, borderColor: theme.colors.border, borderRadius: theme.radius.md, padding: 14, alignItems: 'center' },
  signOutText: { fontSize: theme.font.md, fontWeight: '600', color: theme.colors.danger },
});