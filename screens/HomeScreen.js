import { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Image, RefreshControl,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { supabase } from '../lib/supabase';
import { theme } from '../lib/theme';

const CATEGORIES = ['All', 'Books', 'Electronics', 'Furniture', 'Clothing', 'Other'];
const PLACEHOLDER_IMAGE = 'https://via.placeholder.com/300x200/F7F7F5/888888?text=No+Image';

export default function HomeScreen({ navigation }) {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  const fetchListings = useCallback(async () => {
    let query = supabase
      .from('listings')
      .select('*')
      .eq('is_sold', false)
      .order('created_at', { ascending: false });

    if (activeCategory !== 'All') query = query.eq('category', activeCategory);
    if (search.trim()) query = query.ilike('title', `%${search.trim()}%`);

    const { data, error } = await query;
    if (!error) setListings(data || []);
    setLoading(false);
    setRefreshing(false);
  }, [activeCategory, search]);

  useEffect(() => { fetchListings(); }, [fetchListings]);

  const onRefresh = () => { setRefreshing(true); fetchListings(); };

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('ListingDetail', { listing: item })}
      activeOpacity={0.85}
    >
      <Image source={{ uri: item.image_url || PLACEHOLDER_IMAGE }} style={styles.cardImage} />
      {item.is_negotiable && (
        <View style={styles.negotiableBadge}>
          <Text style={styles.negotiableText}>Negotiable</Text>
        </View>
      )}
      <View style={styles.cardBody}>
        <Text style={styles.cardCategory}>{item.category}</Text>
        <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
        <Text style={styles.cardPrice}>₹{Number(item.price).toLocaleString('en-IN')}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>campus<Text style={styles.headerTitleLight}>market</Text></Text>
          <Text style={styles.headerSub}>NMIMS · Mumbai</Text>
        </View>
      </View>

      <View style={styles.searchContainer}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Search listings..."
          placeholderTextColor={theme.colors.textSecondary}
          value={search}
          onChangeText={setSearch}
          returnKeyType="search"
        />
      </View>

      <FlatList
        horizontal
        data={CATEGORIES}
        keyExtractor={(c) => c}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categories}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.chip, activeCategory === item && styles.chipActive]}
            onPress={() => setActiveCategory(item)}
          >
            <Text style={[styles.chipText, activeCategory === item && styles.chipTextActive]}>{item}</Text>
          </TouchableOpacity>
        )}
      />

      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={theme.colors.text} />
      ) : (
        <FlatList
          data={listings}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.listContent}
          renderItem={renderItem}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>📭</Text>
              <Text style={styles.emptyText}>No listings found</Text>
              <Text style={styles.emptySubText}>Be the first to post something!</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: theme.spacing.md, paddingTop: 56, paddingBottom: theme.spacing.md, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  headerTitle: { fontSize: theme.font.xl, fontWeight: '800', color: theme.colors.text, letterSpacing: -0.5 },
  headerTitleLight: { fontWeight: '300', color: theme.colors.textSecondary },
  headerSub: { fontSize: theme.font.xs, color: theme.colors.textSecondary, marginTop: 2 },
  searchContainer: { flexDirection: 'row', alignItems: 'center', margin: theme.spacing.md, backgroundColor: theme.colors.surface, borderRadius: theme.radius.full, paddingHorizontal: theme.spacing.md, borderWidth: 1.5, borderColor: theme.colors.border },
  searchIcon: { fontSize: 14, marginRight: 8 },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: theme.font.md, color: theme.colors.text },
  categories: { paddingHorizontal: theme.spacing.md, paddingBottom: theme.spacing.md, gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: theme.radius.full, backgroundColor: theme.colors.surface, borderWidth: 1.5, borderColor: theme.colors.border },
  chipActive: { backgroundColor: theme.colors.text, borderColor: theme.colors.text },
  chipText: { fontSize: theme.font.sm, color: theme.colors.textSecondary, fontWeight: '500' },
  chipTextActive: { color: '#fff' },
  listContent: { padding: theme.spacing.md, paddingTop: 0, gap: 12 },
  row: { gap: 12 },
  card: { flex: 1, backgroundColor: theme.colors.surface, borderRadius: theme.radius.md, overflow: 'hidden', borderWidth: 1, borderColor: theme.colors.border },
  cardImage: { width: '100%', height: 130, backgroundColor: theme.colors.border },
  negotiableBadge: { position: 'absolute', top: 8, left: 8, backgroundColor: theme.colors.text, borderRadius: theme.radius.full, paddingHorizontal: 8, paddingVertical: 3 },
  negotiableText: { color: '#fff', fontSize: 10, fontWeight: '600' },
  cardBody: { padding: 10, gap: 3 },
  cardCategory: { fontSize: theme.font.xs, color: theme.colors.textSecondary, fontWeight: '500', textTransform: 'uppercase', letterSpacing: 0.5 },
  cardTitle: { fontSize: theme.font.sm, fontWeight: '600', color: theme.colors.text, lineHeight: 18 },
  cardPrice: { fontSize: theme.font.md, fontWeight: '800', color: theme.colors.text, marginTop: 2 },
  empty: { alignItems: 'center', marginTop: 60, gap: 8 },
  emptyEmoji: { fontSize: 40 },
  emptyText: { fontSize: theme.font.lg, fontWeight: '700', color: theme.colors.text },
  emptySubText: { fontSize: theme.font.sm, color: theme.colors.textSecondary },
});