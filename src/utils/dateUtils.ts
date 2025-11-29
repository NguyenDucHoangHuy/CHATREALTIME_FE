import { format, isSameDay, isSameWeek, isSameYear } from 'date-fns';
import { vi } from 'date-fns/locale';

export const formatMessageTime = (date: Date): string => {
    const now = new Date();

    // 1. Trong cùng ngày -> Chỉ hiện giờ (10:30)
    if (isSameDay(date, now)) {
        return format(date, 'HH:mm');
    }

    // 2. Trong cùng tuần (nhưng khác ngày) -> Hiện Thứ + Giờ (T2 10:30)
    // Lưu ý: isSameWeek mặc định bắt đầu từ Chủ Nhật.
    if (isSameWeek(date, now, { weekStartsOn: 1 })) { // Tuần bắt đầu từ Thứ 2
        // EEE trả về T2, T3... (do dùng locale vi)
        // 'p' là format giờ locale (hoặc dùng HH:mm cho chuẩn cứng)
        return format(date, 'EEE HH:mm', { locale: vi }).toUpperCase(); 
    }

    // 3. Khác tuần nhưng cùng năm -> Hiện Ngày Tháng + Giờ (28 THG 10 15:02)
    if (isSameYear(date, now)) {
        return format(date, 'dd MMM HH:mm', { locale: vi }).toUpperCase();
    }

    // 4. Khác năm -> Hiện đầy đủ (28/10/2024 15:02)
    return format(date, 'dd/MM/yyyy HH:mm');
};