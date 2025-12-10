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

interface ConfirmOptions {
    title: string;
    message: string;
    onConfirm: () => void;
    onCancel?: () => void;
}

export const showConfirm = ({
    title,
    message,
    onConfirm,
    onCancel
}: ConfirmOptions) => {
    if (Platform.OS === "web") {
        // Web confirm (OK / Cancel)
        const ok = window.confirm(`${title}\n\n${message}`);
        if (ok) onConfirm();
        else onCancel && onCancel();
    } else {
        // Native Alert (Android / iOS)
        Alert.alert(
            title,
            message,
            [
                { text: "Hủy", style: "cancel", onPress: onCancel },
                { text: "Đồng ý", style: "destructive", onPress: onConfirm }
            ],
            { cancelable: true }
        );
    }
};




