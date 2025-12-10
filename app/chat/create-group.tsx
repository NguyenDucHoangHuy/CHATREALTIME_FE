import { useRouter } from 'expo-router';
import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CreateGroupContent } from '../../src/components/chat/CreateGroupContent';

export default function CreateGroupScreen() {
    const router = useRouter();

    const handleGroupCreated = (newGroup: any) => {
        // Tạo xong thì chuyển sang màn hình chat của nhóm đó luôn
        // replace để không back lại trang tạo nhóm được
        router.replace({
            pathname: `/chat/[id]`,
            params: {
                id: newGroup.conversationId,
                displayName: newGroup.displayName,
                displayAvatarUrl: newGroup.displayAvatarUrl,
                onlineStatus: 'offline', // Nhóm không có online status
                lastSeen: ''
            }
        });
    };

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }} edges={['top', 'bottom']}>
            <CreateGroupContent 
                onCancel={() => router.back()} 
                onGroupCreated={handleGroupCreated} 
            />
        </SafeAreaView>
    );
}