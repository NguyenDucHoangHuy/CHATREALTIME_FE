import React, { createContext, ReactNode, useContext, useEffect } from "react";
import { socketService } from "../api/SocketServer";
import { useAuth } from "./AuthContext";

interface SocketContextType {
    socketService: typeof socketService;
}

const SocketContext = createContext<SocketContextType>({ socketService });

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }: { children: ReactNode }) => {
    const { accessToken } = useAuth(); // Lấy token từ AuthContext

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

    return (
        <SocketContext.Provider value={{ socketService }}>

            {children}

        </SocketContext.Provider>

    );

};