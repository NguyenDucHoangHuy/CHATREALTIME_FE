import AsyncStorage from "@react-native-async-storage/async-storage";
import axios, { AxiosError, AxiosInstance } from "axios";
import { router } from "expo-router"; // Dùng router của Expo để đá về Login nếu cần
import { API_BASE_URL } from "../constants/AppConfigs";
import { AuthEvents } from "../utils/AuthEvents";


// =============================
// TẠO API CLIENT
// =============================
const api: AxiosInstance = axios.create({
    baseURL: API_BASE_URL,
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json',
    },
});

// =======================================================================
// 1️⃣ REQUEST INTERCEPTOR – GẮN ACCESS TOKEN VÀO HEADER
// =======================================================================
api.interceptors.request.use(
    async (config) => {
        const accessToken = await AsyncStorage.getItem("accessToken");
        if (accessToken) {
            config.headers.Authorization = `Bearer ${accessToken}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// =======================================================================
// 2️⃣ RESPONSE INTERCEPTOR – TỰ ĐỘNG REFRESH TOKEN KHI 401
// =======================================================================

let isRefreshing = false;
let failedQueue: {
    resolve: (value?: unknown) => void;
    reject: (reason?: any) => void;
}[] = [];

// Hàm xử lý hàng đợi các request bị 401
const processQueue = (error: any, token: string | null = null) => {
    failedQueue.forEach((promise) => {
        if (error) {
            promise.reject(error);
        } else {
            promise.resolve(token);
        }
    });
    failedQueue = [];
};

api.interceptors.response.use(
    (response) => response, // Nếu OK → trả về luôn
    async (error: AxiosError) => {
        const originalRequest: any = error.config;

        // 👇 THÊM LOG NÀY
        console.log(`🔴 API Error: ${error.response?.status} - ${originalRequest.url}`);

        // Nếu lỗi không phải 401 HOẶC request này đã retry rồi (tránh lặp vô hạn)
        if (error.response?.status !== 401 || originalRequest._retry) {
            return Promise.reject(error);
        }

        // Đánh dấu request này đang được retry
        originalRequest._retry = true;

        if (isRefreshing) {
            console.log("⏳ Adding to queue..."); // Log check queue
            // ...
        }

        // ================================
        // CHẶN CÁC REQUEST KHÁC ĐỢI REFRESH
        // ================================
        if (isRefreshing) {
            return new Promise((resolve, reject) => {
                failedQueue.push({ resolve, reject });
            })
                .then((token) => {
                    // Khi có token mới, gắn vào header và gọi lại request
                    originalRequest.headers.Authorization = `Bearer ${token}`;
                    return api(originalRequest);
                })
                .catch((err) => Promise.reject(err));
        }

        isRefreshing = true;

        console.log("🔄 Starting Refresh Token process...");

        try {
            // Lấy refreshToken đang lưu
            const refreshToken = await AsyncStorage.getItem("refreshToken");
            
            if (!refreshToken) {
                throw new Error("Không có refresh token trong storage");
            }

            // Gọi API refresh (Dùng axios thường để tránh vòng lặp interceptor)
            const res = await axios.post(`${API_BASE_URL}/auth/refresh`, {
                refreshToken: refreshToken,
            });

            // Backend trả về: { code: 1000, result: { accessToken: "..." } }
            const newAccessToken = res.data.result?.accessToken;

            if (!newAccessToken) {
                throw new Error("API Refresh không trả về access token mới.");
            }

            // Lưu token mới
            await AsyncStorage.setItem("accessToken", newAccessToken);

            // 🔥 2. PHÁT SỰ KIỆN: Báo cho AuthContext biết
            AuthEvents.emit('TOKEN_REFRESHED', newAccessToken);

            // Xử lý hàng đợi: Báo cho các request đang chờ biết là có token mới rồi
            processQueue(null, newAccessToken);

            // Gọi lại request ban đầu (request gây ra lỗi 401 đầu tiên)
            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
            return api(originalRequest);

        } catch (refreshError) {
            // Nếu Refresh cũng lỗi (Token hết hạn hẳn hoặc bị revoke)
            processQueue(refreshError, null);

            // Xóa sạch dữ liệu để logout
            await AsyncStorage.removeItem("accessToken");
            await AsyncStorage.removeItem("refreshToken");
            await AsyncStorage.removeItem("user");

            // 🔥 3. PHÁT SỰ KIỆN: Báo logout
            AuthEvents.emit('LOGOUT');

            console.log("🔴 Session expired. Logging out...");
            
            // Điều hướng về trang login (Dùng router của Expo)
            router.replace('/(auth)/login');

            return Promise.reject(refreshError);
        } finally {
            isRefreshing = false;
        }
    }
);

export default api;











// Bạn đã áp dụng kỹ thuật "Mutex Lock" (Khóa tương hỗ) với hàng đợi failedQueue. Đây là kỹ thuật cao cấp để xử lý trường hợp:

// Có 5 API gọi cùng lúc.

// Token hết hạn.

// Cả 5 API đều bị lỗi 401.

// Nếu không có hàng đợi này, app sẽ gọi API Refresh Token 5 lần liên tiếp.

// Với code của bạn, nó chỉ gọi Refresh 1 lần, 4 request kia sẽ nằm chờ, khi có token mới thì 4 request kia tự động chạy lại.