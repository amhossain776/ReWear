import React, { useEffect, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { supabase } from '../config/supabase';
import { useAuth } from '../context/AuthContext';
import { ChatMessage } from '../types/models';

export default function ChatScreen({ route }: any) {
  const { otherUserId, otherUserName, productId, productTitle } = route.params;
  const { profile } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');

  const fetchMessages = async () => {
    if (!profile) return;
    const { data } = await supabase
      .from('chat_messages')
      .select('*')
      .or(
        `and(sender_id.eq.${profile.user_id},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${profile.user_id})`
      )
      .order('sent_at', { ascending: true });

    if (data) setMessages(data as ChatMessage[]);
  };

  useEffect(() => {
    fetchMessages();
    const channel = supabase
      .channel(`chat-${profile?.user_id}-${otherUserId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_messages' },
        () => fetchMessages()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile, otherUserId]);

  const sendMessage = async () => {
    if (!text.trim() || !profile) return;
    const msg = text.trim();
    setText('');
    await supabase.from('chat_messages').insert({
      sender_id: profile.user_id,
      receiver_id: otherUserId,
      product_id: productId || null,
      message_text: msg,
    });
    fetchMessages();
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Chat with {otherUserName}</Text>
        {productTitle ? <Text style={styles.headerSub}>Item: {productTitle}</Text> : null}
      </View>

      <FlatList
        data={messages}
        keyExtractor={(m, i) => m.message_id || String(i)}
        contentContainerStyle={{ padding: 14 }}
        renderItem={({ item }) => {
          const isMe = item.sender_id === profile?.user_id;
          return (
            <View style={[styles.bubble, isMe ? styles.myBubble : styles.theirBubble]}>
              <Text style={isMe ? styles.myText : styles.theirText}>{item.message_text}</Text>
            </View>
          );
        }}
      />

      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          placeholder="Ask a question or negotiate price..."
          value={text}
          onChangeText={setText}
        />
        <TouchableOpacity style={styles.sendBtn} onPress={sendMessage}>
          <Text style={styles.sendText}>Send</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F6F7F4' },
  header: { backgroundColor: '#fff', padding: 12, borderBottomWidth: 1, borderColor: '#E5E7EB' },
  headerTitle: { fontWeight: '800', color: '#1B4332', fontSize: 15 },
  headerSub: { fontSize: 12, color: '#6B7280' },
  bubble: { maxWidth: '78%', padding: 10, borderRadius: 12, marginBottom: 8 },
  myBubble: { alignSelf: 'flex-end', backgroundColor: '#2D6A4F' },
  theirBubble: { alignSelf: 'flex-start', backgroundColor: '#fff', borderWidth: 1, borderColor: '#E5E7EB' },
  myText: { color: '#fff', fontSize: 14 },
  theirText: { color: '#111827', fontSize: 14 },
  inputBar: { flexDirection: 'row', padding: 10, backgroundColor: '#fff', gap: 8 },
  input: { flex: 1, backgroundColor: '#F3F4F6', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
  sendBtn: { backgroundColor: '#1B4332', paddingHorizontal: 18, justifyContent: 'center', borderRadius: 20 },
  sendText: { color: '#fff', fontWeight: '700' },
});