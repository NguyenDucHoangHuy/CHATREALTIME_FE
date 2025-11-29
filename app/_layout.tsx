import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { AuthProvider } from "../src/context/AuthContext";
import { SocketProvider } from "../src/context/SocketContext";

export default function RootLayout() {
    return (
        <AuthProvider>
            <SocketProvider>    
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