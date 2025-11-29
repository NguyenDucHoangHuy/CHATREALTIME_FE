import apiClient from "./client";

export const authApi = {
    
    // API Đăng nhập
    login: async (loginIdentifier: string, password: string) => {
        const res = await apiClient.post('/auth/login', {
            loginIdentifier,
            password
        });
        // Trả về data.result (chứa accessToken, user...)
        return res.data.result; 
    },

    // API Đăng ký
    register: async (data: any) => {
        const res = await apiClient.post('/auth/register', data);
        return res.data.result;
    },

    // API Đăng xuất (Gửi refreshToken lên để xóa)
    logout: async (refreshToken: string) => {
        return await apiClient.post('/auth/logout', { refreshToken });
    },

    // API Lấy thông tin bản thân
    getMe: async () => {
        const res = await apiClient.get('/auth/me');
        return res.data.result;
    }
};