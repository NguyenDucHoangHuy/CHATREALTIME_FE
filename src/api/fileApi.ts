import { Platform } from "react-native";
import apiClient from "./client";

// Hàm helper lấy MIME type chuẩn
const getMimeType = (filename: string) => {
    const ext = filename.split('.').pop()?.toLowerCase();
    switch (ext) {
        case 'jpg':
        case 'jpeg': return 'image/jpeg';
        case 'png': return 'image/png';
        case 'gif': return 'image/gif';
        case 'webp': return 'image/webp';
        case 'heic': return 'image/heic'; // iOS hay dùng cái này
        case 'mp4': return 'video/mp4';
        case 'mov': return 'video/quicktime';
        case 'pdf': return 'application/pdf';
        case 'doc': return 'application/msword';
        case 'docx': return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        case 'mp3': return 'audio/mpeg';
        case 'm4a': return 'audio/mp4';
        default: return 'application/octet-stream';
    }
};

export const fileApi = {
    uploadFile: async (uri: string, customName?: string, mimeType?: string) => {
        const formData = new FormData();

        // 1. Xác định tên file
        let filename = customName;
        if (!filename) {
            const timestamp = new Date().getTime();
            const randomId = Math.floor(Math.random() * 1000); 
            // Cố gắng lấy đuôi từ URI nếu không có customName
            const ext = uri.split('.').pop()?.split('?')[0] || 'jpg';
            filename = `file_${timestamp}_${randomId}.${ext}`;
        }
        
        // 2. Xác định MIME Type CHUẨN (Sửa lỗi Android)
        // Ưu tiên tính toán lại từ filename vì mimeType truyền vào có thể sai (vd: "image")
        const type = getMimeType(filename);


        if (Platform.OS === 'web') {
            const response = await fetch(uri);
            const blob = await response.blob();
            const fileBlob = new Blob([blob], { type });
            formData.append('file', fileBlob, filename);
        } else {
            // Fix lỗi URI trên một số máy Android cũ
            let finalUri = uri;
            if (Platform.OS === 'android' && !uri.startsWith('file://') && !uri.startsWith('content://')) {
                 finalUri = `file://${uri}`;
            }

            formData.append('file', {
                uri: finalUri,
                name: filename,
                type: type, // Bắt buộc phải đúng chuẩn MIME (image/jpeg)
            } as any);
        }

        const res = await apiClient.post('/upload/message', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });

        return res.data.result;
    }
};