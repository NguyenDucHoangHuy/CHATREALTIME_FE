import apiClient from "./client";

export const messageApi = {
    /**
     * 1. Tải lịch sử tin nhắn (Phân trang)
     * GET /api/messages/history
     * @param conversationId ID cuộc trò chuyện
     * @param page Trang số mấy (bắt đầu từ 0)
     * @param size Số lượng tin nhắn mỗi trang (mặc định 20)
     */
    getHistory: async (conversationId: number, page: number = 0, size: number = 20) => {
        const res = await apiClient.get('/messages/history', {
            params: {
                conversationId,
                page,
                size
            }
        });
        // Backend trả về: ApiResponse<Page<MessageDTO>>
        // Ta trả về res.data.result (chính là object Page)
        // Trong Component sẽ lấy data.content để có list tin nhắn
        return res.data.result;
    },

    /**
     * 2. Xóa tin nhắn
     * DELETE /api/messages/{id}
     * @param messageId ID tin nhắn cần xóa
     */
    deleteMessage: async (messageId: number) => {
        const res = await apiClient.delete(`/messages/${messageId}`);
        return res.data.message; // Trả về thông báo thành công
    },

    /**
     * 3. Đánh dấu đã đọc
     * POST /api/messages/read
     * @param conversationId ID cuộc trò chuyện
     * @param messageId ID tin nhắn mới nhất vừa đọc
     */
    markAsRead: async (conversationId: number, messageId: number) => {
        const res = await apiClient.post('/messages/read', {
            conversationId,
            messageId
        });
        return res.data.message;
    }
};