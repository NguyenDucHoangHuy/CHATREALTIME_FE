import { Ionicons } from '@expo/vector-icons';
import { differenceInMinutes, formatDistanceToNow } from 'date-fns';
import { vi } from 'date-fns/locale';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator, FlatList, Image, KeyboardAvoidingView,
    Platform, StyleSheet, Text, TextInput, TouchableOpacity, View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { messageApi } from '../../src/api/messageApi';
import { COLORS } from '../../src/constants/AppConfigs';
import { useAuth } from '../../src/context/AuthContext';
import { useSocket } from '../../src/context/SocketContext';
import { formatMessageTime } from '../../src/utils/dateUtils';

// --- Component Bong bóng Chat ---
const MessageBubble = ({ isMe, content, showAvatar, showTime, timestamp, otherAvatarUrl }: any) => (
    <View style={{ marginBottom: 2 }}> 
        {/* 1. Hiển thị Thời gian (nếu cách nhau > 10p) */}
        {showTime && (
            <View style={styles.timeContainer}>
                <Text style={styles.centerTimeText}>
                    {formatMessageTime(new Date(timestamp))}
                </Text>
            </View>
        )}

        <View style={[styles.bubbleWrapper, isMe ? styles.bubbleRight : styles.bubbleLeft]}>
            {/* 2. Avatar chỉ hiện ở tin cuối cùng (cho người khác) */}
            {!isMe && (
                <View style={styles.bubbleAvatarContainer}>
                    {showAvatar ? (
                        <Image 
                            source={{ uri: otherAvatarUrl || 'https://i.pravatar.cc/150' }} 
                            style={styles.smallAvatar} 
                        />
                    ) : (
                        // Giữ khoảng trống (placeholder) để tin nhắn thẳng hàng
                        <View style={styles.smallAvatarPlaceholder} /> 
                    )}
                </View>
            )}
            
            <View style={[styles.bubble, isMe ? styles.bgMe : styles.bgOther]}>
                <Text style={[styles.msgText, isMe ? styles.textMe : styles.textOther]}>
                    {content}
                </Text>
            </View>
        </View>
    </View>
);

export default function ChatScreen() {
    const router = useRouter();
    
    // Lấy thông tin từ params (để hiển thị Header & Avatar chat)
    const { id, displayName, displayAvatarUrl, onlineStatus, lastSeen } = useLocalSearchParams();
    const conversationId = Number(id);

    const { user } = useAuth(); // Lấy thông tin user hiện tại
    const { socketService } = useSocket();
    
    const [messages, setMessages] = useState<any[]>([]);
    const [text, setText] = useState('');
    const [loading, setLoading] = useState(true);

    const [page, setPage] = useState(0);
    const [hasMore, setHasMore] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);


    // --- 1. Load Tin Nhắn & Socket ---
    useEffect(() => {
        if (!conversationId) return;

        // Nếu chưa load xong user thì khoan hãy đăng ký lắng nghe (để tránh lỗi so sánh ID)
        if (!user) return; 

        loadMessages();
        
        //Hàm này chạy khi server đẩy dữ liệu về
        const onMessageReceived = (data: any) => {
            // Chỉ xử lý tin nhắn thuộc cuộc hội thoại này
            if (data.type === 'SEND_CHAT' && Number(data.data.conversationId) === conversationId) {
                
                // ✅ UPDATE QUAN TRỌNG: Lấy ID người gửi từ gói tin Server trả về
                const serverSenderId = Number(data.data.senderId);
                const myUserId = Number(user.userId);

                // Kiểm tra: Có phải mình gửi không?
                const isMyMessage = serverSenderId === myUserId;

                // Nếu là mình gửi -> BỎ QUA (Vì Optimistic UI đã hiện lên màn hình rồi)
                // Điều này ngăn chặn việc hiện 2 tin nhắn giống nhau
                if (isMyMessage) {
                    return; 
                }

                // Nếu là người khác -> Thêm vào list
                const newMsg = {
                    messageId: data.data.messageId || Date.now().toString(),
                    messageContent: data.data.content,
                    senderId: serverSenderId,
                    isMe: false,
                    createdAt: new Date().toISOString()
                };
                
                setMessages(prev => [newMsg, ...prev]);
            }
        };

        // Đăng ký lắng nghe
        socketService.addMessageListener(onMessageReceived);

        // Hủy đăng ký khi thoát màn hình
        return () => {
            socketService.removeMessageListener(onMessageReceived);
        };
    }, [conversationId, user]); // 🔥 user phải có trong dependency

    const loadMessages = async () => {
        try {
            const data = await messageApi.getHistory(conversationId, 0, 30);
            setMessages(data.content); 

            setPage(0);

            // Nếu ít hơn pageSize thì không còn nữa
            setHasMore(!data.last);
        } catch (e) {
            console.log("Lỗi tải tin nhắn:", e);
        } finally {
            setLoading(false);
        }
    };

    const loadMoreMessages = async () => {
        if (loadingMore || !hasMore) return;

        setLoadingMore(true);

        const nextPage = page + 1;

        try {
            const res = await messageApi.getHistory(conversationId, nextPage, 30);

            if (res.content.length > 0) {
                setMessages(prev => [...prev, ...res.content]); 
                setPage(nextPage);
            }

            if (res.last) {
                setHasMore(false);
            }
        } catch (e) {
            console.log("Lỗi load thêm tin nhắn:", e);
        } finally {
            setLoadingMore(false);
        }
    };


    // --- 2. Gửi Tin Nhắn ---
    const handleSend = () => {
        if (!text.trim()) return;

        const content = text.trim();
        setText(''); 

        // A. Gửi qua Socket (Không cần gửi senderId, server tự lấy từ session)
        socketService.send({
            type: 'SEND_CHAT',
            data: {
                conversationId: conversationId,
                content: content,
                messageType: 'TEXT'
            }
        });

        // B. Optimistic UI (Hiển thị ngay lập tức)
        const tempMsg = {
            messageId: Date.now().toString() + Math.random(), // ID tạm duy nhất
            messageContent: content,
            senderId: user.userId,
            isMe: true, // Đánh dấu là mình gửi
            createdAt: new Date().toISOString()
        };
        setMessages(prev => [tempMsg, ...prev]);
    };

    // --- 3. Logic Render từng dòng Chat (Tính toán Avatar & Time) ---
    const renderItem = ({ item, index }: { item: any, index: number }) => {
        // List đang inverted (0 là mới nhất, n là cũ nhất)
        const currentMsg = item;
        const newerMsg = messages[index - 1]; // Tin mới hơn (nằm dưới)
        const olderMsg = messages[index + 1]; // Tin cũ hơn (nằm trên)

        // Logic Avatar: Hiện ở tin cuối cùng trong chuỗi liên tiếp của người khác
        let showAvatar = false;
        if (!currentMsg.isMe && (currentMsg.senderId !== user.userId)) {
            // Nếu tin mới hơn là của người khác HOẶC không có tin mới hơn => Hiện Avatar
            if (!newerMsg || newerMsg.senderId !== currentMsg.senderId) {
                showAvatar = true;
            }
        }

        // Logic Thời gian: Hiện nếu cách tin cũ hơn > 10 phút
        let showTime = false;
        if (olderMsg) {
            const diff = differenceInMinutes(
                new Date(currentMsg.createdAt), 
                new Date(olderMsg.createdAt)
            );
            if (Math.abs(diff) > 10) showTime = true;
        } else {
            // Luôn hiện thời gian cho tin nhắn đầu tiên của lịch sử (tin cũ nhất)
            showTime = true; 
        }

        return (
            <MessageBubble 
                isMe={currentMsg.isMe || currentMsg.senderId === user.userId} 
                content={currentMsg.messageContent}
                showAvatar={showAvatar}
                showTime={showTime}
                timestamp={currentMsg.createdAt}
                otherAvatarUrl={displayAvatarUrl} // Truyền avatar lấy từ params vào
            />
        );
    };

    // --- 4. Helper Hiển thị Trạng thái Header ---
    const renderStatus = () => {
        if (onlineStatus === 'online') {
            return <Text style={styles.statusOnline}>Đang hoạt động</Text>;
        }
        
        if (lastSeen && lastSeen !== 'null' && lastSeen !== '') {
            try {
                const date = new Date(lastSeen as string);
                const timeAgo = formatDistanceToNow(date, { addSuffix: true, locale: vi });
                return <Text style={styles.statusOffline}>Hoạt động {timeAgo}</Text>;
            } catch (e) {
                return <Text style={styles.statusOffline}>Ngoại tuyến</Text>;
            }
        }
        return <Text style={styles.statusOffline}>Ngoại tuyến</Text>;
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
            
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={{ paddingRight: 10 }}>
                    <Ionicons name="arrow-back" size={24} color="black" />
                </TouchableOpacity>
                
                <View style={styles.headerAvatarContainer}>
                    <Image 
                        source={{ uri: (displayAvatarUrl as string) || 'https://i.pravatar.cc/150' }} 
                        style={styles.headerAvatar} 
                    />
                    {onlineStatus === 'online' && <View style={styles.onlineDot} />}
                </View>

                <View style={{ marginLeft: 10, flex: 1 }}>
                    <Text style={styles.headerTitle} numberOfLines={1}>
                        {displayName || 'Người dùng'}
                    </Text>
                    {renderStatus()}
                </View>

                <TouchableOpacity style={{ padding: 5 }}>
                    <Ionicons name="call-outline" size={24} color={COLORS.primary} />
                </TouchableOpacity>
            </View>

            {/* --- BODY CHAT (Bọc bởi KeyboardAvoidingView) --- */}
            {/* behavior: 'padding' cho iOS, undefined hoặc 'height' cho Android (tùy version) */}
            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === "ios" ? "padding" : "height"} 
            >
                {loading ? (
                    <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 50 }} />
                ) : (
                    <FlatList
                        data={messages}
                        inverted 
                        keyExtractor={(item, index) => item.messageId ? item.messageId.toString() : index.toString()}
                        renderItem={renderItem}
                        contentContainerStyle={{ paddingHorizontal: 10, paddingVertical: 20 }}

                         // 🔥 load thêm khi cuộn lên đầu
                        onEndReached={loadMoreMessages}
                        onEndReachedThreshold={0.2}

                        // Loader nhỏ khi load thêm
                        ListFooterComponent={
                            loadingMore ? (
                                <ActivityIndicator size="small" color={COLORS.primary} />
                            ) : null
                        }
                    />
                )}

                {/* Input Area */}
                <View style={styles.inputContainer}>
                    <TextInput 
                        style={styles.input} 
                        placeholder="Nhập tin nhắn..." 
                        value={text}
                        onChangeText={setText}
                        {...(Platform.OS === 'web' 
                            ? { 
                                onSubmitEditing: handleSend // Web: Enter để gửi
                            } 
                            : { 
                                multiline: true,            // Mobile: Enter để xuống dòng
                                textAlignVertical: "center"
                            }
                        )}
                    />
                    <TouchableOpacity onPress={handleSend} style={styles.sendBtn}>
                        <Ionicons name="send" size={24} color={COLORS.primary} />
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    
    // Header Styles
    header: { 
        flexDirection: 'row', alignItems: 'center', padding: 10, 
        borderBottomWidth: 1, borderBottomColor: '#eee', backgroundColor: '#fff',
        height: 60
    },
    headerAvatarContainer: { position: 'relative' },
    headerAvatar: { width: 40, height: 40, borderRadius: 20 },
    onlineDot: { 
        width: 12, height: 12, borderRadius: 6, backgroundColor: COLORS.online,
        position: 'absolute', bottom: 0, right: 0, borderWidth: 2, borderColor: '#fff'
    },
    headerTitle: { fontSize: 16, fontWeight: 'bold' },
    statusOnline: { fontSize: 12, color: COLORS.online },
    statusOffline: { fontSize: 12, color: COLORS.gray },

    // Input Styles
    inputContainer: { 
        flexDirection: 'row', padding: 10, borderTopWidth: 1, 
        borderTopColor: '#eee', alignItems: 'center', backgroundColor: '#fff',
        minHeight: 60, // Chiều cao tối thiểu
    },
    input: { 
        flex: 1, backgroundColor: '#f0f2f5', borderRadius: 20, 
        paddingHorizontal: 15, paddingVertical: 10, // Padding dọc để text căn giữa đẹp hơn
        fontSize: 16,
        maxHeight: 100, // Giới hạn chiều cao khi gõ nhiều dòng
    },
    sendBtn: { marginLeft: 10, padding: 5 },
    
    // --- Bubble Styles ---
    bubbleWrapper: { 
        flexDirection: 'row', 
        alignItems: 'flex-end', 
        marginBottom: 2 
    },
    bubbleLeft: { justifyContent: 'flex-start' },
    bubbleRight: { justifyContent: 'flex-end' },
    
    bubble: { maxWidth: '70%', padding: 10, borderRadius: 18 },
    bgMe: { backgroundColor: COLORS.messageMe }, 
    bgOther: { backgroundColor: COLORS.messageOther }, 
    
    msgText: { fontSize: 16 }, 
    textMe: { color: '#fff' },
    textOther: { color: '#000' },

    // Avatar trong Chat List
    bubbleAvatarContainer: { width: 35, marginRight: 5 }, 
    smallAvatar: { width: 28, height: 28, borderRadius: 14 },
    smallAvatarPlaceholder: { width: 28 }, 

    // Time Styles
    timeContainer: { alignItems: 'center', marginVertical: 15 },
    centerTimeText: { fontSize: 12, color: '#888', backgroundColor: '#f0f0f0', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
    timeText: { fontSize: 10, color: 'gray', marginLeft: 5, marginRight: 5, alignSelf: 'center' }
});