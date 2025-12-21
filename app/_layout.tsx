import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { AuthProvider } from "../src/context/AuthContext";
import { SocketProvider, useSocket } from "../src/context/SocketContext";

export default function RootLayout() {
    return (
        <AuthProvider>
            <SocketProvider>    
                <GlobalCallListener />

                <Stack screenOptions={{ headerShown: false }}>
                    {/* 1. Nhóm màn hình Đăng nhập/Đăng ký */}
                    <Stack.Screen name="(auth)" />

                    {/* 2. Nhóm màn hình Chính (Có Tab Bar) */}
                    <Stack.Screen name="(tabs)" />

                    {/* 3. Màn hình Chat chi tiết (Nằm đè lên tất cả, có Header) */}
                    <Stack.Screen 
                        name="chat/[id]" 
                        options={{ 
                            presentation: 'card', // Hiệu ứng trượt card
                            animation: 'slide_from_right' // Hiệu ứng chuyển cảnh mượt mà
                        }} 
                    />
                </Stack>
                <StatusBar style="dark" />
            </SocketProvider>
        </AuthProvider>
    );
}

// --- COMPONENT VÔ HÌNH: Chỉ dùng để lắng nghe sự kiện ---
const GlobalCallListener = () => {
    const { socketService } = useSocket();
    const router = useRouter();

    useEffect(() => {
        const onSocketEvent = (data: any) => {
            // Khi có người gọi đến (bất kể đang ở màn hình nào)
            if (data.type === 'CALL_OFFER') {
                console.log("🔔 Có cuộc gọi đến từ:", data.data.senderId);
                
                router.push({
                    pathname: "/chat/video-call",
                    params: {
                        conversationId: data.data.conversationId || 0, // Fallback nếu thiếu
                        targetUserId: data.data.senderId, // ID người gọi
                        isCaller: 'false', // Mình là người nghe
                        offerSdp: data.data.sdp, // SDP Offer
                        name: data.data.senderUsername || "Người lạ",
                        avatar: data.data.senderAvatar || "",
                        callType: data.data.callType || 'VIDEO',
                    }
                });
            }
        };

        socketService.addMessageListener(onSocketEvent);

        return () => {
            socketService.removeMessageListener(onSocketEvent);
        };
    }, []);

    return null; // Component này không hiển thị gì cả
};