import React, { createContext, ReactNode, useContext, useEffect, useMemo, useRef } from "react";
import { AppState, AppStateStatus, Platform } from "react-native";
import { socketService } from "../api/SocketServer";
import { useAuth } from "./AuthContext";

interface SocketContextType {
    socketService: typeof socketService;
}

const SocketContext = createContext<SocketContextType>({ socketService });

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }: { children: ReactNode }) => {
    const { accessToken } = useAuth(); // Lấy token từ AuthContext

    
    const appState = useRef(AppState.currentState);

    // ======================================================
    // 🔄 LOGIC TỰ ĐỘNG KẾT NỐI / NGẮT KẾT NỐI
    // ======================================================
    useEffect(() => {
        if (accessToken) {
            // 1. Có Token (vừa Login xong hoặc mở lại app) -> KẾT NỐI NGAY
            socketService.connect(accessToken);
        } else {
            // 2. Mất Token (vừa Logout) -> NGẮT KẾT NỐI NGAY
            socketService.disconnect();
        }

        // Cleanup khi unmount (ít khi xảy ra với Root Provider nhưng cứ thêm cho chuẩn)
        return () => {
            socketService.disconnect();
        };
    }, [accessToken]); // Chạy lại mỗi khi accessToken thay đổi



    // 2. Logic TỰ ĐỘNG KẾT NỐI LẠI (Khi App từ Background -> Foreground)
    useEffect(() => { 
        
        if (Platform.OS === 'web') return;

        const handleAppStateChange = (nextAppState: AppStateStatus) => {
            // Nếu App chuyển từ Background/Inactive -> Active
            if (
                appState.current.match(/inactive|background/) && 
                nextAppState === 'active'
            ) {
                console.log("📱 App has come to the foreground!");
                
                // Kiểm tra: Nếu đang có Token mà Socket bị đứt -> Kết nối lại
                if (accessToken) {
                    console.log("🔄 Reconnecting socket...");
                    socketService.connect(accessToken);
                }
            }

            appState.current = nextAppState;
        };

        // Đăng ký lắng nghe sự kiện thay đổi trạng thái App
        const subscription = AppState.addEventListener('change', handleAppStateChange);

        return () => {
            subscription.remove();
        };
    }, [accessToken]);

    const contextValue = useMemo(() => {
        return { socketService };
    }, []);


    return (
        <SocketContext.Provider value={{ socketService }}>

            {children}

        </SocketContext.Provider>

    );

};