import apiClient from "./client";

export const conversationApi = {
    // Lấy danh sách Inbox
    getMyConversations: async () => {
        const res = await apiClient.get('/conversations/my');
        return res.data.result;
    },
    // Lấy danh sách tin nhắn chờ
    getPendingConversations: async () => {
        const res = await apiClient.get('/conversations/pending');
        return res.data.result;
    },
    // Mở chat 1-1 (Quan trọng: Tìm hoặc Tạo mới)
    openOneToOne: async (targetUserId: number) => {
        const res = await apiClient.post('/conversations/open', { userId: targetUserId });
        return res.data.result; // Trả về ConversationDTO
    },
    // Tạo nhóm chat
    createGroup: async (groupName: string, memberIds: number[]) => {
        const res = await apiClient.post('/conversations/group', {
            groupName,
            memberIds
        });
        return res.data.result; // Trả về ConversationDTO
    },

    // 5. Lấy chi tiết cuộc trò chuyện (Info + Members)
    // Dùng cho màn hình ConversationInfoScreen
    getDetails: async (conversationId: number) => {
        const res = await apiClient.get(`/conversations/${conversationId}`);
        return res.data.result;
    },

    // 6. Cập nhật thông tin nhóm (Tên, Ảnh)
    // data có thể chỉ chứa groupName hoặc groupAvatarUrl hoặc cả 2
    updateGroupInfo: async (conversationId: number, data: { groupName?: string; groupAvatarUrl?: string }) => {
        const res = await apiClient.put(`/conversations/${conversationId}`, data);
        return res.data.result; // Trả về ConversationDTO mới nhất
    },

    // 7. Xóa (Ẩn) cuộc trò chuyện
    deleteConversation: async (conversationId: number) => {
        const res = await apiClient.delete(`/conversations/${conversationId}`);
        return res.data;
    },

    // 8. Chấp nhận tin nhắn chờ
    acceptPending: async (conversationId: number) => {
        const res = await apiClient.put(`/conversations/${conversationId}/accept`);
        return res.data;
    }
};