import apiClient from "./client";

export const friendApi = {
    // Lấy danh sách bạn bè
    getList: async () => {
        const res = await apiClient.get('/friendships/list');
        return res.data.result;
    },
    // Lấy lời mời kết bạn ĐẾN
    getIncomingRequests: async () => {
        const res = await apiClient.get('/friendships/requests/incoming');
        return res.data.result;
    },
    // Gửi lời mời
    sendRequest: async (targetUserId: number) => {
         const res = await apiClient.post('/friendships/request', { targetUserId });
         return res.data.message;
    },
    // Chấp nhận
    acceptRequest: async (targetUserId: number) => {
        const res = await apiClient.post('/friendships/accept', { targetUserId });
        return res.data.message;
    },
    // Từ chối
    declineRequest: async (targetUserId: number) => {
        const res = await apiClient.post('/friendships/decline', { targetUserId });
        return res.data.message;
    },
    // Hủy kết bạn
    unfriend: async (friendId: number) => {
        const res = await apiClient.delete(`/friendships/remove/${friendId}`);
        return res.data.message;
    },
    //Hủy lời mời đã gửi
    cancelRequest: async (targetUserId: number) => {
        const res = await apiClient.post('/friendships/cancel', { targetUserId });
        return res.data.message;
    },
    // Danh sách lời mời ĐI (Mình gửi cho người khác)
    getOutgoingRequests: async () => {
        const res = await apiClient.get('/friendships/requests/outgoing');
        return res.data.result;
    },
    // 9. Gợi ý kết bạn (Bạn chung)
    getSuggestions: async () => {
        const res = await apiClient.get('/friendships/suggestions');
        return res.data.result;
    }
};