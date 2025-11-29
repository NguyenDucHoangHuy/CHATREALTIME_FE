import apiClient from "./client";

export const searchApi = {
    // Tìm user (người lạ)
    searchUsers: async (query: string) => {
        const res = await apiClient.get(`/search/user?q=${query}`);
        return res.data.result;
    },
    // Tìm trong danh sách bạn bè
    searchFriends: async (query: string) => {
        const res = await apiClient.get(`/search/friends?q=${query}`);
        return res.data.result;
    }
};