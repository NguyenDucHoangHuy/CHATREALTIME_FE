import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { conversationApi } from '../../api/conversationApi';
import { COLORS } from '../../constants/AppConfigs';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { formatMessageTime } from '../../utils/dateUtils';

interface Props {
    onSelectConversation: (conversation: any) => void;
    selectedId?: number | null;
}

export const ConversationList = ({ onSelectConversation, selectedId }: Props) => {
    // Khai báo kiểu any[] cho state để tránh lỗi TS
    const [conversations, setConversations] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    
    const { user } = useAuth();
    const { socketService } = useSocket();

    // Load data lần đầu
    useEffect(() => {
        loadData();
    }, []);

    // Đăng ký lắng nghe Socket
    useEffect(() => {
        const onMessageReceived = (data: any) => {
            if (data.type === 'SEND_CHAT') {
                const conversationId = Number(data.data.conversationId);
                const content = data.data.content;
                const senderId = Number(data.data.senderId);
                const timestamp = new Date();
                const messageType = data.data.messageType;

                // Cập nhật danh sách hội thoại
                setConversations((prevList: any[]) => {
                    const existingIndex = prevList.findIndex((c: any) => c.conversationId === conversationId);
                    
                    if (existingIndex > -1) {
                        // A. Nếu đã có -> Cập nhật tin nhắn mới và đưa lên đầu
                        const updatedConv = { 
                            ...prevList[existingIndex], 
                            lastMessageContent: content,
                            lastMessageTimestamp: timestamp,
                            lastMessageSenderId: senderId,
                            lastMessageType: messageType
                        };
                        
                        const newList = [...prevList];
                        newList.splice(existingIndex, 1); // Xóa vị trí cũ
                        return [updatedConv, ...newList]; // Thêm vào đầu
                        
                    } else {
                        // B. Nếu chưa có -> Reload lại API để lấy thông tin cuộc hội thoại mới
                        loadData(); 
                        return prevList; 
                    }
                });
            }
        };

        socketService.addMessageListener(onMessageReceived);

        return () => {
            socketService.removeMessageListener(onMessageReceived);
        };
    }, []); // Dependency array rỗng để chỉ đăng ký 1 lần

    const loadData = async () => {
        try {
            const data = await conversationApi.getMyConversations();
            setConversations(data);
        } catch (e) { 
            console.log("Lỗi load conversation:", e); 
        } finally { 
            setLoading(false); 
        }
    };

    const renderItem = ({ item }: { item: any }) => {
        const isSelected = selectedId === item.conversationId;
        
        // Check xem tin nhắn cuối có phải mình gửi không
        const isMe = user?.userId === item.lastMessageSenderId;


        // --- LOGIC HIỂN THỊ NỘI DUNG ---
        let contentToShow = 'Bắt đầu cuộc trò chuyện';
        
        if (item.lastMessageContent) {
            // Kiểm tra nếu là ảnh (Cần Backend trả về lastMessageType, hoặc check cứng URL)
            // Giả sử item.lastMessageType có giá trị 'IMAGE' hoặc 'image'
            const isImage =item.lastMessageType === 'image';
            const isFile = item.lastMessageType === 'file';
            const isAudio = item.lastMessageType === 'audio';
            const isVideoCall = item.lastMessageType === 'video_call';
            const isVoiceCall = item.lastMessageType === 'voice_call';

            let senderPrefix = '';

            if (isMe) {
                senderPrefix = 'Bạn: ';
            } else if (item.type === 'group' && item.lastMessageSenderName) {
                // Nếu là Group và không phải mình -> Hiện tên người gửi
                senderPrefix = `${item.lastMessageSenderName}: `;
            }
            if(isVideoCall || isVoiceCall) {
                senderPrefix = '';
            }

            // Xác định nội dung
            let messageText = item.lastMessageContent;
            if (isImage) messageText = 'đã gửi 1 ảnh';
            else if (isFile) messageText = 'đã gửi 1 file';
            else if (isAudio) messageText = 'đã gửi 1 tin nhắn thoại';
            else if (isVideoCall) messageText = 'Có cuộc gọi video';
            else if (isVoiceCall) messageText = 'Có cuộc gọi thoại';
            // Ghép lại
            contentToShow = `${senderPrefix}${messageText}`;
        }
        // --------------------------------

        return (
            <TouchableOpacity 
                style={[styles.item, isSelected && styles.itemSelected]} 
                onPress={() => onSelectConversation(item)}
            >
                <View style={styles.avatarContainer}>
                    <Image 
                        source={{ uri: item.displayAvatarUrl || 'https://i.pravatar.cc/150' }} 
                        style={styles.avatar} 
                    />
                    {item.onlineStatus === 'online' && <View style={styles.onlineDot} />}
                </View>

                <View style={styles.info}>
                    <Text style={styles.name} numberOfLines={1}>{item.displayName}</Text>
                    <View style={styles.row}>
                        {/* SỬA Ở ĐÂY: Dùng biến contentToShow */}
                        <Text 
                            style={[styles.lastMsg, !item.lastMessageContent && {fontStyle: 'italic'}]} 
                            numberOfLines={1}
                        >
                            {contentToShow}
                        </Text>
                        
                        {item.lastMessageTimestamp && (
                            <Text style={styles.time}>
                                • {formatMessageTime(item.lastMessageTimestamp)}
                            </Text>
                        )}
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    if (loading) return <ActivityIndicator style={{marginTop: 20}} color={COLORS.primary} />;

    return (
        <View style={styles.container}>
            <FlatList
                data={conversations}
                keyExtractor={(item: any) => item.conversationId.toString()}
                renderItem={renderItem}
                ListEmptyComponent={<Text style={{textAlign: 'center', marginTop: 20, color: 'gray'}}>Chưa có cuộc trò chuyện nào</Text>}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, borderRightWidth: 1, borderColor: '#eee', backgroundColor: '#fff' },
    item: { flexDirection: 'row', padding: 15, alignItems: 'center' },
    itemSelected: { backgroundColor: '#e6f2ff' },
    
    // Style Avatar + Dot
    avatarContainer: { position: 'relative' },
    avatar: { width: 50, height: 50, borderRadius: 25 },
    onlineDot: { 
        width: 14, height: 14, borderRadius: 7, backgroundColor: COLORS.online,
        position: 'absolute', bottom: 0, right: 0, borderWidth: 2, borderColor: '#fff'
    },

    info: { flex: 1, marginLeft: 15 },
    name: { fontSize: 16, fontWeight: '600', marginBottom: 3 },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    lastMsg: { color: 'gray', fontSize: 14, flex: 1 },
    time: { color: 'gray', fontSize: 12, marginLeft: 5 }
});