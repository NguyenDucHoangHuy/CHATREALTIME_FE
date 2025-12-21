import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRootNavigationState, useRouter, useSegments } from "expo-router";
import React, { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { authApi } from "../api/authApi";
import { AuthEvents } from "../utils/AuthEvents";

interface AuthContextType {
    user: any;
    accessToken: string | null;
    login: (loginIdentifier: string, password: string) => Promise<boolean>;
    logout: () => Promise<void>;
    loading: boolean;
    setTokens: (accessToken: string, refreshToken: string, user: any) => Promise<void>;
}

export const AuthContext = createContext<AuthContextType>({
    user: null,
    accessToken: null,
    login: async () => false,
    logout: async () => {},
    loading: true,
    setTokens: async () => {},  
});

// ---------------------------------------------------------
// ✅ THÊM HOOK useAuth Ở ĐÂY
// ---------------------------------------------------------
export const useAuth = () => useContext(AuthContext);


export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [user, setUser] = useState<any>(null);
    const [accessToken, setAccessToken] = useState<string | null>(null);
    const [refreshToken, setRefreshToken] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    const router = useRouter();
    const segments = useSegments(); // Lấy thông tin segment đường dẫn hiện tại
    const rootNavigationState = useRootNavigationState();

    // =======================
    // Login (Sạch sẽ hơn nhiều)
    // =======================
    const login = async (loginIdentifier: string, password: string) => {
        try {
            // Gọi API thông qua lớp trung gian
            const data = await authApi.login(loginIdentifier, password);

            if (data) {
                // Update State
                setAccessToken(data.accessToken);
                setRefreshToken(data.refreshToken);
                setUser(data.user);

                // Update Storage
                await AsyncStorage.setItem("accessToken", data.accessToken);
                await AsyncStorage.setItem("refreshToken", data.refreshToken);
                await AsyncStorage.setItem("user", JSON.stringify(data.user));

                return true;
            }
            return false;
        } catch (error) {
            console.log("Login failed:", error);
            return false;
        }
    };

    // =======================
    // Logout (Sạch sẽ hơn nhiều)
    // =======================
    const logout = async () => {
        try {
            const tokenToSend = refreshToken || await AsyncStorage.getItem("refreshToken");
            if (tokenToSend) {
                await authApi.logout(tokenToSend); // Gọi API qua lớp trung gian
            }
        } catch (error) {
            console.log("Logout API error (ignoring)", error);
        } finally {
            // Luôn xóa local data
            await AsyncStorage.multiRemove(["accessToken", "refreshToken", "user"]);
            setAccessToken(null);
            setRefreshToken(null);
            setUser(null);
         //   router.replace("/(auth)/login");  KHÔNG CẦN GỌI THỦ CÔNG NỮA VÌ useEffect DƯỚI SẼ LO
        }
    };

    // Set Token Cho việc đăng ký thành công
    const setTokens = async (accessToken: string, refreshToken: string, user: any) => {
    await AsyncStorage.setItem("accessToken", accessToken);
    await AsyncStorage.setItem("refreshToken", refreshToken);
    await AsyncStorage.setItem("user", JSON.stringify(user));

    setAccessToken(accessToken);
    setRefreshToken(refreshToken);
    setUser(user);
};


    // =======================
    // Load Token
    // =======================
    const loadToken = async () => {
        try {
            const [token, rToken, userStr] = await Promise.all([
                AsyncStorage.getItem("accessToken"),
                AsyncStorage.getItem("refreshToken"),
                AsyncStorage.getItem("user")
            ]);

            if (token && userStr) {
                setAccessToken(token);
                if (rToken) setRefreshToken(rToken);
                setUser(JSON.parse(userStr));
            }
        } catch (error) {
            console.log("Error loading auth:", error);
        } finally {
            setLoading(false);
        }
    };

    // ✅ THÊM useEffect LẮNG NGHE SỰ KIỆN TỪ CLIENT.TS
    useEffect(() => {
        // Hàm xử lý khi có token mới
        const handleTokenRefreshed = (newToken: string) => {
            console.log("🔄 AuthContext nhận được Token mới -> Cập nhật State");
            setAccessToken(newToken);
            // Khi state accessToken thay đổi -> SocketProvider sẽ tự động disconnect cũ và connect mới!
        };

        // Hàm xử lý khi bị logout cưỡng chế
        const handleLogout = () => {
            console.log("🚪 AuthContext nhận được lệnh Logout -> Clear State");
            setAccessToken(null);
            setRefreshToken(null);
            setUser(null);
        };

        // Đăng ký lắng nghe
        AuthEvents.on('TOKEN_REFRESHED', handleTokenRefreshed); 
        AuthEvents.on('LOGOUT', handleLogout);

        // Cleanup khi unmount
        return () => {
            AuthEvents.off('TOKEN_REFRESHED', handleTokenRefreshed);
            AuthEvents.off('LOGOUT', handleLogout);
        };
    }, []);


    // Load token khi khởi động app
    useEffect(() => {
        loadToken();
    }, []);

  // ==========================================
    // ✅ LOGIC ĐIỀU HƯỚNG TỰ ĐỘNG (FIXED)
    // ==========================================   
    useEffect(() => {
        // 1. Nếu đang load token từ storage -> Chờ
        if (loading) return;

        // 2. QUAN TRỌNG: Nếu hệ thống điều hướng chưa sẵn sàng -> Chờ
        // (Dòng này fix lỗi crash khi mở app)
        if (!rootNavigationState?.key) return;

        // 3. Lấy nhóm trang hiện tại an toàn
        // Dùng optional chaining (?.) để không bao giờ bị lỗi crash
        const inAuthGroup = segments[0] === "(auth)";

        if (accessToken) {
            // --- TRƯỜNG HỢP: ĐÃ ĐĂNG NHẬP ---
            
            // Nếu đang ở trang Login/Register HOẶC đang ở trang trắng (Root /)
            // !segments[0] nghĩa là mảng rỗng hoặc undefined -> Trang Root
            if (inAuthGroup || !segments[0]) {
                router.replace("/(tabs)");
            }
            // Còn nếu đang ở "/chat", "/(tabs)" thì KỆ NÓ (Cho phép đi tiếp)
            
        } else {
            // --- TRƯỜNG HỢP: CHƯA ĐĂNG NHẬP ---
            
            // Nếu đang KHÔNG ở trang Login/Register -> Đá về Login
            if (!inAuthGroup) {
                router.replace("/(auth)/login");
            }
        }
    }, [accessToken, loading, segments, rootNavigationState]);
    
    return (
        <AuthContext.Provider 
            value={{ 
                user, 
                accessToken, 
                login, 
                logout, 
                loading,
                setTokens 
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};