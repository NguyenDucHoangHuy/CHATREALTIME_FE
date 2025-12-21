import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChatWindow } from '../../src/components/chat/ChatWindow';

export default function ChatScreenMobile() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const conversationId = Number(params.id);

    // Chuẩn bị object info từ params
    const chatInfo = {
        displayName: params.displayName,
        displayAvatarUrl: params.displayAvatarUrl,
        onlineStatus: params.onlineStatus,
        lastSeen: params.lastSeen,
        type: params.type,
        otherUserId: params.otherUserId ? Number(params.otherUserId) : null
    };

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }} edges={['top', 'bottom']}>
            <ChatWindow 
                conversationId={conversationId} 
                chatInfo={chatInfo}
                onBack={() => router.back()} // Mobile cần nút Back
            />
        </SafeAreaView>
    );
}