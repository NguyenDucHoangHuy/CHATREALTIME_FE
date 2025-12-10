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
    }
};