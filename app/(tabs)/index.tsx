import { CreateGroupModal } from '@/src/components/chat/CreateGroupModal';
import { COLORS } from '@/src/constants/AppConfigs';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChatWindow } from '../../src/components/chat/ChatWindow';
import { ConversationList } from '../../src/components/chat/ConversationList';

export default function InboxScreen() {
    const router = useRouter();
    const { width } = useWindowDimensions();
    
    // State dùng cho Web: Lưu cuộc trò chuyện đang chọn
    const [selectedChat, setSelectedChat] = useState<any>(null);

    // State cho Modal (chỉ dùng trên Web)
    const [isGroupModalVisible, setGroupModalVisible] = useState(false);

    const handleCreateGroupPress = () => {
        if (Platform.OS === 'web' && width > 768) {
            // Web: Hiện Modal
            setGroupModalVisible(true);
        } else {
            // Mobile: Chuyển trang
            router.push('/chat/create-group');
        }
    };

    const handleGroupCreatedWeb = (newGroup: any) => {
        // Web: Chọn luôn group mới tạo để hiện bên phải
        setSelectedChat(newGroup);
        setGroupModalVisible(false);
        // Cần reload lại list conversation (có thể dùng context hoặc event bus nếu cần, 
        // nhưng hiện tại conversation list có thể chưa tự refresh ngay, ta có thể reload trang hoặc trigger reload)
    };


    // Logic xử lý khi bấm vào item
    const handleSelectConversation = (conversation: any) => {
        if (Platform.OS === 'web' && width > 768) {
            // Web: Cập nhật state để hiện bên phải
            setSelectedChat(conversation);
        } else {
            // Mobile: Chuyển trang như cũ
            router.push({
                pathname: "/chat/[id]",
                params: {
                    id: conversation.conversationId,
                    displayName: conversation.displayName,
                    displayAvatarUrl: conversation.displayAvatarUrl,
                    // Truyền trạng thái online để bên kia hiển thị ngay
                    onlineStatus: conversation.onlineStatus || 'offline',
                    // Chuyển Date sang string để truyền an toàn
                    lastSeen: conversation.lastSeen ? conversation.lastSeen.toString() : '',
                    type: conversation.type,
                    otherUserId: conversation.otherUserId
                }
            });
        }
    };

    // --- LAYOUT WEB (PC) ---
    if (Platform.OS === 'web' && width > 768) {
        return (
           <View style={styles.webContainer}>
                <View style={styles.sidebar}>
                    {/* Header Inbox Web */}
                    <View style={styles.header}>
                        <Text style={styles.headerTitle}>Đoạn chat</Text>
                        <TouchableOpacity onPress={handleCreateGroupPress} style={styles.iconBtn}>
                            <Ionicons name="create-outline" size={24} color={COLORS.primary} />
                        </TouchableOpacity>
                    </View>

                    <ConversationList 
                        onSelectConversation={handleSelectConversation}
                        selectedId={selectedChat?.conversationId}
                    />
                </View>

                {/* Cột Phải: Chat Window */}
                <View style={styles.chatArea}>
                    <ChatWindow 
                        conversationId={selectedChat?.conversationId} 
                        chatInfo={selectedChat}
                        // Web không cần nút Back
                    />
                </View>
                
            {/* Modal cho Web */}
                <CreateGroupModal 
                    visible={isGroupModalVisible}
                    onClose={() => setGroupModalVisible(false)}
                    onGroupCreated={handleGroupCreatedWeb}
                />
            </View>
        );
    }

// --- LAYOUT MOBILE ---
    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }} edges={['top']}>
            {/* Header Inbox Mobile */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Đoạn chat</Text>
                <TouchableOpacity onPress={handleCreateGroupPress} style={styles.iconBtn}>
                    <Ionicons name="create-outline" size={24} color={COLORS.primary} />
                </TouchableOpacity>
            </View>

            <ConversationList onSelectConversation={handleSelectConversation} />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    webContainer: {
        flex: 1,
        flexDirection: 'row', // Chia đôi màn hình
        height: '100%',
    },
    sidebar: {
        width: 350,
        borderRightWidth: 1,
        borderRightColor: '#ddd',
        height: '100%',
    },
    chatArea: {
        flex: 1,
        height: '100%',
        backgroundColor: '#fff',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 15,
        paddingVertical: 10,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0'
    },
    headerTitle: { fontSize: 24, fontWeight: 'bold' },
    iconBtn: { padding: 8, backgroundColor: '#f5f5f5', borderRadius: 20 },
});