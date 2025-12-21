import { Ionicons } from '@expo/vector-icons';
import { differenceInMinutes, formatDistanceToNow } from 'date-fns';
import { vi } from 'date-fns/locale';
import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator, FlatList, Image, Keyboard, KeyboardAvoidingView,
    Platform, StyleSheet, Text, TextInput, TouchableOpacity, View
} from 'react-native';

import { Audio } from 'expo-av';
import { messageApi } from '../../api/messageApi';
import { COLORS } from '../../constants/AppConfigs';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import {
    pickAndSendFile,
    pickAndSendImages,
    startRecording,
    stopAndSendRecording,
    takeAndSendPhoto
} from '../../utils/ChatWindowUtils';

import { router } from 'expo-router';
import { MessageBubble } from './MessageBubble';



// --- Interface Props ---
interface ChatWindowProps {
    conversationId: number | null;
    chatInfo: any; 
    onBack?: () => void;
}

export const ChatWindow = ({ conversationId, chatInfo, onBack }: ChatWindowProps) => {

    const isGroup = chatInfo?.type === 'group';

    const { user } = useAuth();
    const { socketService } = useSocket();
    
    const [messages, setMessages] = useState<any[]>([]);
    const [text, setText] = useState('');
    const [loading, setLoading] = useState(false);
    
    // Pagination State
    const [page, setPage] = useState(0);
    const [hasMore, setHasMore] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);

    // Keyboard State
    const [isKeyboardVisible, setKeyboardVisible] = useState(false);
    // State mới: Quản lý việc mở rộng thanh input
    const [isInputExpanded, setIsInputExpanded] = useState(false);


    // State quản lý ghi âm
    const [recording, setRecording] = useState<Audio.Recording | null>(null);
    const [isRecording, setIsRecording] = useState(false);
    const [duration, setDuration] = useState(0); // Thời gian ghi âm (giây)
    const timerRef = useRef<any>(null);
    const isRecordingUnloaded = useRef(false);
    


    // Khi bấm nút gọi:
    const handleStartVideoCall = () => {

        // ✅ LẤY ID TỪ CHATINFO (Đã có sẵn từ Backend gửi qua)
        const targetId = chatInfo?.otherUserId;

        // Kiểm tra cho chắc (ví dụ chat nhóm thì có thể chưa hỗ trợ gọi)
        if (!targetId) {
            if (chatInfo?.type === 'group') {
                alert("Tính năng gọi nhóm đang phát triển!");
            } else {
                alert("Không tìm thấy người dùng!");
            }
            return;
        }

        router.push({
            pathname: "/chat/video-call",
            params: {
                conversationId: conversationId,
                targetUserId: targetId, // <--- Thay bằng ID thật của đối phương
                isCaller: 'true',
                name: chatInfo?.displayName || 'Người dùng',
                avatar: chatInfo?.displayAvatarUrl || "",
                callType: 'VIDEO'
            }
        });
    };
    // 2. Gọi Thoại (Voice Call)
    const handleStartVoiceCall = () => {
        const targetId = chatInfo?.otherUserId; // ✅ Lấy ID thật
        router.push({
            pathname: "/chat/video-call", // Vẫn dùng màn hình cũ
            params: {
                conversationId: conversationId,
                targetUserId: targetId, 
                isCaller: 'true',
                name: chatInfo?.displayName,
                avatar: chatInfo?.displayAvatarUrl,
                callType: 'VOICE' // 🔥 Báo là gọi Voice
            }
        });
    };

    // --- Logic Chọn & Gửi Ảnh ---
    const handlePickImage = () => {
    pickAndSendImages(socketService, conversationId, user.userId, setMessages, setLoading);
    };

    // Logic chụp ảnh (Mới)
    const handleTakePhoto = () => {
        takeAndSendPhoto(socketService, conversationId, user.userId, setMessages, setLoading);
    };

    // Logic Chọn và gửi file
    const handleSendFile = () => {
        pickAndSendFile(socketService, conversationId, user.userId, setMessages, setLoading);
    };

// Helper: Format giây thành MM:SS (ví dụ 65s -> 01:05)
    const formatDuration = (seconds: number) => {
        const min = Math.floor(seconds / 60);
        const sec = seconds % 60;
        return `${min < 10 ? '0' : ''}${min}:${sec < 10 ? '0' : ''}${sec}`;
    };

    // 1. BẮT ĐẦU GHI ÂM
    const handleStartRecording = async () => {
        try {
            const newRecording = await startRecording();
            if (newRecording) {
                isRecordingUnloaded.current = false;
                setRecording(newRecording);
                setIsRecording(true);
            }
        } catch (e) {
            console.log(e);
        }
    };

    // 2. HỦY GHI ÂM (Nút X)
    const handleCancelRecording = async () => {
        if (recording && !isRecordingUnloaded.current) { // ✅ Kiểm tra cờ
            try {
                await recording.stopAndUnloadAsync();
                isRecordingUnloaded.current = true; // ✅ Đánh dấu đã unload
            } catch (error) { /* Bỏ qua lỗi */ }
        }
        resetRecordingUI();
    };

    // 3. GỬI GHI ÂM (Nút Gửi)
    const handleSendRecording = async () => {
        if (recording && !isRecordingUnloaded.current) { // ✅ Kiểm tra cờ
            
            // Logic gửi sẽ tự lo việc unload bên trong utils, 
            // nhưng ta cũng nên đánh dấu ở đây để cleanup không chạy nữa
            isRecordingUnloaded.current = true; 
            
            await stopAndSendRecording(recording, socketService, conversationId, user.userId, setMessages);
        }
        resetRecordingUI();
    };

    // Helper: Reset lại giao diện về bình thường
    const resetRecordingUI = () => {
        setRecording(null);
        setIsRecording(false);
        setDuration(0);
        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }
    };
    // --- EFFECT QUẢN LÝ ĐỒNG HỒ ---
    useEffect(() => {
        let interval: any;

        if (isRecording) {
            setDuration(0); // Reset về 0 khi bắt đầu
            
            interval = setInterval(() => {
                setDuration((prev) => prev + 1);
            }, 1000);
        } else {
            // Khi dừng ghi âm thì xóa timer
            if (interval) clearInterval(interval);
        }

        return () => {
            if (interval) clearInterval(interval);
        };
    }, [isRecording]); // Chỉ chạy khi trạng thái ghi âm thay đổi


    // Cleanup khi thoát màn hình (đề phòng user thoát khi đang ghi)
    useEffect(() => {
        return () => {
            // Chỉ unload nếu chưa ai unload nó
            if (recording && !isRecordingUnloaded.current) { 
                try {
                    recording.stopAndUnloadAsync(); 
                } catch (e) {
                    // Bỏ qua lỗi
                }
            }
            if (timerRef.current) {
                clearInterval(timerRef.current);
            }
        };
    }, [recording]);

    // --- 1. Xử lý Keyboard ---
    useEffect(() => {
        const showListener = Keyboard.addListener(
            Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
            () => {
                setKeyboardVisible(true);
                setIsInputExpanded(true);
            }
        );
        const hideListener = Keyboard.addListener(
            Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
            () => {
                setKeyboardVisible(false);
                setIsInputExpanded(false);
            }

        );
        return () => {
            showListener.remove();
            hideListener.remove();
        };
    }, []);

    // Hàm toggle khi bấm nút mũi tên >
    const toggleExpand = () => {
        setIsInputExpanded(!isInputExpanded);
        // Nếu thu nhỏ lại thì tắt bàn phím (để không bị tự focus lại)
        if (isInputExpanded) {
            Keyboard.dismiss();
        }
    };

    // Hàm xử lý khi người dùng bấm vào ô input
    const handleInputFocus = () => {
        setIsInputExpanded(true);
    };

    // Hàm xử lý khi bấm Info
    const handleOpenInfo = () => {
        // Luôn chuyển sang trang conversation-info
        // Truyền ID để trang kia tự load dữ liệu và check type
        router.push({
            pathname: "/chat/conversation-info",
            params: { conversationId: conversationId }
        });
    };

    // --- 2. Load Tin Nhắn & Socket ---
    useEffect(() => {
        if (!conversationId) {
            setMessages([]);
            return;
        }
        if (!user) return;

        // Reset Pagination khi đổi cuộc trò chuyện
        setPage(0);
        setHasMore(true);
        setLoading(true);
        
        loadMessages();

        // Socket Listener
        const onMessageReceived = (data: any) => {
            if (data.type === 'SEND_CHAT' && Number(data.data.conversationId) === conversationId) {
                const incomingSenderId = Number(data.data.senderId);
                const myUserId = Number(user.userId);
                const isMyMessage = incomingSenderId === myUserId;

                // Check xem có phải tin nhắn cuộc gọi không
                const isCallMessage = data.data.messageType === 'video_call' || data.data.messageType === 'voice_call';

                // 🔥 LOGIC CHẶN MỚI: 
                // Chỉ chặn nếu là tin nhắn của mình VÀ KHÔNG PHẢI tin nhắn cuộc gọi
                if (isMyMessage && !isCallMessage) return;

                const newMsg = {
                    messageId: data.data.messageId || Date.now().toString(),
                    messageContent: data.data.content,
                    messageType: data.data.messageType,
                    senderId: incomingSenderId,
                    isMe: isMyMessage,
                    createdAt: new Date().toISOString(),
                    senderUsername: data.data.senderUsername, 
                    senderAvatarUrl: data.data.senderAvatar
                };

                
                setMessages(prev => [newMsg, ...prev]);
            }
        };

        socketService.addMessageListener(onMessageReceived);
        return () => { socketService.removeMessageListener(onMessageReceived); };
    }, [conversationId, user]);

    if (!user) return null;
    
    // Load ban đầu
    const loadMessages = async () => {
        try {
            const data = await messageApi.getHistory(conversationId!, 0, 30);
            setMessages(data.content);
            setHasMore(!data.last);
        } catch (e) {
            console.log("Lỗi tải tin nhắn:", e);
        } finally {
            setLoading(false);
        }
    };

    // Load thêm khi cuộn lên (Pagination)
    const loadMoreMessages = async () => {
        if (loadingMore || !hasMore) return;

        setLoadingMore(true);
        const nextPage = page + 1;

        try {
            const res = await messageApi.getHistory(conversationId!, nextPage, 30);
            if (res.content.length > 0) {
                setMessages(prev => [...prev, ...res.content]);
                setPage(nextPage);
            }
            if (res.last) setHasMore(false);
        } catch (e) {
            console.log("Lỗi load thêm:", e);
        } finally {
            setLoadingMore(false);
        }
    };

    // --- 3. Gửi Tin Nhắn ---
    const handleSend = () => {
        if (!text.trim() || !conversationId) return;

        const content = text.trim();
        setText(''); 

        socketService.send({
            type: 'SEND_CHAT',
            data: { conversationId, content, messageType: 'text' }
        });

        const tempMsg = {
            messageId: Date.now().toString() + Math.random(),
            messageContent: content,
            senderId: user.userId,
            isMe: true,
            messageType: 'text',
            createdAt: new Date().toISOString(),
            senderUsername: user.username, 
            senderAvatarUrl: user.avatarUrl
        };
        setMessages(prev => [tempMsg, ...prev]);
    };

    // --- 4. Render Item ---
    const renderItem = ({ item, index }: { item: any, index: number }) => {
        const currentMsg = item;
        const newerMsg = messages[index - 1];
        const olderMsg = messages[index + 1];

        // A. Logic Avatar (Hiện ở tin CUỐI CÙNG của chuỗi)
        // Check với tin mới hơn
        let showAvatar = false;
        if (!currentMsg.isMe && (currentMsg.senderId !== user.userId)) {
            if (!newerMsg || newerMsg.senderId !== currentMsg.senderId) showAvatar = true;
        }

        // B. Logic Tên Người Gửi (Hiện ở tin ĐẦU TIÊN của chuỗi)
        // Check với tin cũ hơn (index + 1)
        let showName = false;
        if (!currentMsg.isMe && isGroup) { // Chỉ hiện tên trong nhóm
             if (!olderMsg || olderMsg.senderId !== currentMsg.senderId) {
                 showName = true;
             }
        }
 

        // C. Logic Thời gian (Giữ nguyên)
        let showTime = false;
        if (olderMsg) {
            const diff = differenceInMinutes(
                new Date(currentMsg.createdAt), 
                new Date(olderMsg.createdAt)
            );
            if (Math.abs(diff) > 10) showTime = true;
        } else { showTime = true; }

        return (
            <MessageBubble 
                isMe={currentMsg.isMe || currentMsg.senderId === user.userId} 
                content={currentMsg.messageContent}
                type={currentMsg.messageType}
                showAvatar={showAvatar}
                showName={showName}
                showTime={showTime}
                timestamp={currentMsg.createdAt}
                conversationType={isGroup ? 'group' : 'one_to_one'}
                senderUsername={currentMsg.senderUsername}
                senderAvatarUrl={isGroup ? currentMsg.senderAvatarUrl : chatInfo?.displayAvatarUrl}
            />
        );
    };

    // --- 5. Helper Status ---
    const renderStatus = () => {
        if (!chatInfo) return null;
        if (chatInfo.onlineStatus === 'online') return <Text style={styles.statusOnline}>Đang hoạt động</Text>;
        if (chatInfo.lastSeen) {
            try {
                const date = new Date(chatInfo.lastSeen);
                const timeAgo = formatDistanceToNow(date, { addSuffix: true, locale: vi });
                return <Text style={styles.statusOffline}>Hoạt động {timeAgo}</Text>;
            } catch (e) { return <Text style={styles.statusOffline}>Ngoại tuyến</Text>; }
        }
        return <Text style={styles.statusOffline}>Ngoại tuyến</Text>;
    };

    // --- Màn hình chờ cho Web ---
    if (!conversationId) {
        return (
            <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <Text style={{ color: 'gray', fontSize: 18 }}>Hãy chọn một cuộc trò chuyện</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                {onBack && (
                    <TouchableOpacity onPress={onBack} style={{ paddingRight: 10 }}>
                        <Ionicons name="arrow-back" size={24} color="black" />
                    </TouchableOpacity>
                )}
                
                <View style={styles.headerAvatarContainer}>
                    <Image source={{ uri: chatInfo?.displayAvatarUrl || 'https://i.pravatar.cc/150' }} style={styles.headerAvatar} />
                    {chatInfo?.onlineStatus === 'online' && <View style={styles.onlineDot} />}
                </View>

                <View style={{ marginLeft: 10, flex: 1 }}>
                    <Text style={styles.headerTitle} numberOfLines={1}>{chatInfo?.displayName || 'Người dùng'}</Text>
                    {chatInfo?.type === 'one_to_one' ? renderStatus() : null}
                </View>

                <TouchableOpacity style={{ padding: 5 }}>
                    <Ionicons name="call-outline" size={24} color={COLORS.primary} onPress={handleStartVoiceCall} />
                </TouchableOpacity>

                 <TouchableOpacity style={{ padding: 5 }}>
                    <Ionicons name="videocam-outline" size={24} color={COLORS.primary} onPress={handleStartVideoCall}/>
                </TouchableOpacity>

                {/* ✅ NÚT THÔNG TIN */}
                <TouchableOpacity style={{ padding: 5 }} onPress={handleOpenInfo}>
                    <Ionicons name="information-circle-outline" size={26} color={COLORS.primary} />
                </TouchableOpacity>
            </View>

            {/* Body */}
            <KeyboardAvoidingView 
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
                // Logic Dynamic Offset: Chỉ bù khi phím hiện
                keyboardVerticalOffset={
                    Platform.OS === 'ios' ? 90 : (isKeyboardVisible ? 30 : 0)
                }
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
                        
                        // Pagination Props
                        onEndReached={loadMoreMessages}
                        onEndReachedThreshold={0.2}
                        ListFooterComponent={loadingMore ? <ActivityIndicator size="small" color={COLORS.primary} /> : null}
                    />
                )}

                {/* Input Area */}
               <View style={[styles.inputContainer, isRecording && styles.inputContainerRecording]}>
                
                {isRecording ? (
                    // 🔴 GIAO DIỆN ĐANG GHI ÂM
                    <View style={styles.recordingWrapper}>
                        {/* Nút Hủy (X) */}
                        <TouchableOpacity onPress={handleCancelRecording} style={styles.cancelBtn}>
                            <Ionicons name="close" size={24} color="#333" />
                        </TouchableOpacity>

                        {/* Bộ đếm thời gian */}
                        <View style={styles.timerContainer}>
                            <View style={styles.recordingDot} />
                            <Text style={styles.timerText}>{formatDuration(duration)}</Text>
                            <Text style={styles.recordingLabel}>Đang ghi âm...</Text>
                        </View>

                        {/* Nút Gửi (Mũi tên lên) */}
                        <TouchableOpacity onPress={handleSendRecording} style={styles.sendVoiceBtn}>
                            <Ionicons name="arrow-up" size={24} color="#fff" />
                        </TouchableOpacity>
                    </View>
                ) : (
                    // 🟢 GIAO DIỆN NHẬP TEXT BÌNH THƯỜNG
                    <>

                {isInputExpanded ? (
                        // TRƯỜNG HỢP 1: Đang nhập liệu -> Hiện nút mũi tên >
                        <TouchableOpacity onPress={toggleExpand} style={styles.iconBtn}>
                            <Ionicons name="chevron-forward" size={28} color={COLORS.primary} />
                        </TouchableOpacity>
                    ) : (
                        <View style={{ flexDirection: 'row' }}>
                    {/* Nút Chọn Ảnh */}
                <TouchableOpacity onPress={handlePickImage} style={styles.iconBtn}>
                    <Ionicons name="image-outline" size={26} color={COLORS.primary} />
                </TouchableOpacity>

                <TouchableOpacity onPress={handleStartRecording} style={styles.iconBtn}>
                    <Ionicons name="mic-outline" size={26} color={COLORS.primary} />
                </TouchableOpacity>


                <TouchableOpacity onPress={handleTakePhoto} style={styles.iconBtn}>
                    <Ionicons name="camera-outline" size={26} color={COLORS.primary} />
                </TouchableOpacity>

                <TouchableOpacity onPress={handleSendFile} style={styles.iconBtn}>
                    <Ionicons name="attach" size={26} color={COLORS.primary} />
                </TouchableOpacity>
                    </View>
                    )}

                    {/* Ô NHẬP LIỆU (Co giãn) */}
                    <TextInput 
                        style={styles.input} 
                        placeholder="Nhắn tin..." // Đổi placeholder ngắn hơn cho gọn
                        value={text}
                        onChangeText={setText}
                        
                        // Quan trọng: Bắt sự kiện Focus để mở rộng
                        onFocus={handleInputFocus}
                        
                        {...(Platform.OS === 'web' 
                            ? { onSubmitEditing: handleSend } 
                            : { multiline: true, textAlignVertical: "center" }
                        )}
                    />
                    
                    <TouchableOpacity onPress={handleSend} style={styles.sendBtn}>
                        <Ionicons name="send" size={24} color={COLORS.primary} />
                    </TouchableOpacity>
                    </>
                    )}
                </View>
            </KeyboardAvoidingView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    
    // Header
    header: { flexDirection: 'row', alignItems: 'center', padding: 10, borderBottomWidth: 1, borderColor: '#eee', height: 60 },
    headerAvatarContainer: { position: 'relative' },
    headerAvatar: { width: 40, height: 40, borderRadius: 20 },
    onlineDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: COLORS.online, position: 'absolute', bottom: 0, right: 0, borderWidth: 2, borderColor: '#fff' },
    headerTitle: { fontSize: 16, fontWeight: 'bold' },
    statusOnline: { fontSize: 12, color: COLORS.online },
    statusOffline: { fontSize: 12, color: COLORS.gray },

    // Input
    // Input Container
    inputContainer: { 
        flexDirection: 'row', 
        padding: 10, 
        borderTopWidth: 1, 
        borderColor: '#eee', 
        alignItems: 'center', 
        backgroundColor: '#fff', 
        minHeight: 60 
    },
    
    // Input tự co giãn flex: 1
    input: { 
        flex: 1, 
        backgroundColor: '#f0f2f5', 
        borderRadius: 20, 
        paddingHorizontal: 15, 
        paddingVertical: 10, 
        fontSize: 16, 
        maxHeight: 100,
        marginLeft: 5 // Cách icon bên trái một chút
    },
    
    iconBtn: { 
        padding: 5, 
        justifyContent: 'center', 
        alignItems: 'center' 
    },
    sendBtn: { marginLeft: 10, padding: 5 },
 
 
    recordingBtn: {
        backgroundColor: COLORS.danger, // Màu đỏ khi đang ghi
        borderRadius: 20,
        padding: 5
    },

    // Style cho Container khi đang ghi âm (đổi màu nền nhẹ nếu thích)
    inputContainerRecording: {
        backgroundColor: '#fff', 
        borderTopColor: COLORS.danger, // Viền đỏ báo hiệu
    },

    recordingWrapper: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },

    // Nút Hủy (X)
    cancelBtn: {
        padding: 10,
        backgroundColor: '#f0f0f0',
        borderRadius: 20,
    },

    // Khu vực hiển thị giờ
    timerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    recordingDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: COLORS.danger, // Chấm đỏ nhấp nháy (tĩnh)
        marginRight: 8,
    },
    timerText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: COLORS.text,
        marginRight: 8,
        fontVariant: ['tabular-nums'], // Giúp số không bị nhảy khi đếm
    },
    recordingLabel: {
        fontSize: 14,
        color: COLORS.gray,
    },

    // Nút Gửi Voice
    sendVoiceBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: COLORS.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },
});