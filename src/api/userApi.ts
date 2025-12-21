import apiClient from "./client";
export const userApi = {
    // Cập nhật thông tin cá nhân
    updateProfile: async (data: any) => {
        // data bao gồm: username, gender, dateOfBirth, avatarUrl...
        const res = await apiClient.put('/users/me', data);
        return res.data.result;
    }
};