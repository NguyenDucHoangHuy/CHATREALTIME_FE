type AuthEventType = 'TOKEN_REFRESHED' | 'LOGOUT';

type AuthEventListener = (data?: any) => void;

const listeners: Record<AuthEventType, AuthEventListener[]> = {
    'TOKEN_REFRESHED': [],
    'LOGOUT': []
};

export const AuthEvents = {
    // Đăng ký lắng nghe
    on: (event: AuthEventType, callback: AuthEventListener) => {
        listeners[event].push(callback);
    },
    
    // Gỡ lắng nghe
    off: (event: AuthEventType, callback: AuthEventListener) => {
        listeners[event] = listeners[event].filter(cb => cb !== callback);
    },

    // Phát sự kiện
    emit: (event: AuthEventType, data?: any) => {
        listeners[event].forEach(callback => callback(data));
    }
};