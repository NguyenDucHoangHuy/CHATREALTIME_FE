// constants/AppConfigs.ts

export const COLORS = {
    primary: '#0084ff',       // Xanh Messenger
    secondary: '#f0f0f0',
    text: '#000000',
    gray: '#888888',
    white: '#ffffff',
    online: '#31a24c',
    danger: '#ff0000',

    // Màu bong bóng chat
    messageMe: '#0084ff',
    messageOther: '#e4e6eb',
};

export const FONTS = {
    regular: 'System',
    medium: 'System',
    bold: 'System',
};

export const SIZES = {
    padding: 16,
    radius: 12,
    icon: 24,
};

// Dùng 10.0.2.2 nếu chạy máy ảo Android
// Dùng IP LAN (vd 192.168.1.x) nếu chạy máy thật   
export const API_BASE_URL = 'http://192.168.1.232:8080/api'; 
export const SOCKET_URL = 'ws://192.168.1.232:9090';