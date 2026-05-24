import { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    KeyboardAvoidingView, Platform,
    StyleSheet,
    Text,
    TextInput, TouchableOpacity,
    View,
} from 'react-native';
import { supabase } from '../lib/supabase';
import { theme } from '../lib/theme';

export default function ChatScreen({ route, navigation }) {
  const { conversationId, listingTitle, otherUserName } = route.params;
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [userId, setUserId] = useState(null);
  const [loading, setLoading] = useState(true);
  const flatListRef = useRef(null);

  useEffect(() => {
    navigation.setOptions({
      title: otherUserName || listingTitle,
      headerBackTitle: 'Back',
    });
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUserId(user?.id);
      await fetchMessages();

      const channel = supabase
        .channel(`conversation:${conversationId}`)
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        }, (payload) => {
          setMessages((prev) => [...prev, payload.new]);
        })
        .subscribe();

      return () => supabase.removeChannel(channel);
    };
    init();
  }, []);

  const fetchMessages = async () => {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });
    if (!error) setMessages(data || []);
    setLoading(false);
  };

  const sendMessage = async () => {
    if (!text.trim()) return;
    const msgText = text.trim();
    setText('');
    await supabase.from('messages').insert({
      conversation_id: conversationId,
      sender_id: userId,
      content: msgText,
    });
  };

  const formatTime = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  };

  const renderMessage = ({ item, index }) => {
    const isMe = item.sender_id === userId;
    const prev = messages[index - 1];
    const showTime = !prev || new Date(item.created_at) - new Date(prev.created_at) > 300000;

    return (
      <View>
        {showTime && (
          <Text style={styles.timeLabel}>{formatTime(item.created_at)}</Text>
        )}
        <View style={[styles.msgRow, isMe && styles.msgRowMe]}>
          <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleThem]}>
            <Text style={[styles.bubbleText, isMe && styles.bubbleTextMe]}>
              {item.content}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  if (loading) return <ActivityIndicator style={{ flex: 1 }} color={theme.colors.text} />;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={88}
    >
      <View style={styles.contextBar}>
        <Text style={styles.contextText} numberOfLines={1}>Re: {listingTitle}</Text>
      </View>

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderMessage}
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        ListEmptyComponent={
          <View style={styles.emptyChat}>
            <Text style={styles.emptyChatText}>Say hi! 👋</Text>
            <Text style={styles.emptyChatSub}>Start the conversation about this item</Text>
          </View>
        }
      />

      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          placeholder="Type a message..."
          placeholderTextColor={theme.colors.textSecondary}
          value={text}
          onChangeText={setText}
          multiline
          maxLength={500}
        />
        <TouchableOpacity
          style={[styles.sendBtn, !text.trim() && styles.sendBtnDisabled]}
          onPress={sendMessage}
          disabled={!text.trim()}
        >
          <Text style={styles.sendIcon}>↑</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  contextBar: { backgroundColor: theme.colors.surface, paddingHorizontal: theme.spacing.md, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  contextText: { fontSize: theme.font.sm, color: theme.colors.textSecondary, fontWeight: '500' },
  messagesList: { padding: theme.spacing.md, gap: 6 },
  timeLabel: { textAlign: 'center', fontSize: theme.font.xs, color: theme.colors.textSecondary, marginVertical: 12 },
  msgRow: { flexDirection: 'row', marginBottom: 4 },
  msgRowMe: { justifyContent: 'flex-end' },
  bubble: { maxWidth: '75%', padding: 12, borderRadius: 18, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border },
  bubbleMe: { backgroundColor: theme.colors.text, borderColor: theme.colors.text, borderBottomRightRadius: 4 },
  bubbleThem: { borderBottomLeftRadius: 4 },
  bubbleText: { fontSize: theme.font.md, color: theme.colors.text, lineHeight: 22 },
  bubbleTextMe: { color: '#fff' },
  emptyChat: { flex: 1, alignItems: 'center', marginTop: 60, gap: 6 },
  emptyChatText: { fontSize: theme.font.lg, fontWeight: '700', color: theme.colors.text },
  emptyChatSub: { fontSize: theme.font.sm, color: theme.colors.textSecondary },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', padding: theme.spacing.md, gap: theme.spacing.sm, borderTopWidth: 1, borderTopColor: theme.colors.border, backgroundColor: theme.colors.background },
  input: { flex: 1, borderWidth: 1.5, borderColor: theme.colors.border, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 10, fontSize: theme.font.md, color: theme.colors.text, backgroundColor: theme.colors.surface, maxHeight: 100 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: theme.colors.text, alignItems: 'center', justifyContent: 'center' },
  sendBtnDisabled: { backgroundColor: theme.colors.border },
  sendIcon: { color: '#fff', fontSize: 18, fontWeight: '700' },
});