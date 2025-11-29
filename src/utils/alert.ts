import { Alert, Platform } from 'react-native';

/**
 * Hiển thị thông báo đa nền tảng (Web & Mobile)
 * @param title Tiêu đề thông báo
 * @param message Nội dung thông báo
 */
export const showAlert = (title: string, message: string) => {
    if (Platform.OS === 'web') {
        // Trên web dùng alert của trình duyệt
        window.alert(`${title}\n\n${message}`);
    } else {
        // Trên mobile dùng Alert native đẹp hơn
        Alert.alert(title, message);
    }
};