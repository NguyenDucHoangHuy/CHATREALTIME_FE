import { SOCKET_URL } from "../constants/AppConfigs";

class SocketService {
    private socket: WebSocket | null = null;
    private messageListeners: ((data: any) => void)[] = [];

    // 1. Kết nối Socket
    connect(token: string) {
        if (this.socket) {
            this.disconnect(); // Ngắt cũ trước khi nối mới
        }

        // URL handshake có kèm token như ta đã code ở Backend
        const url = `${SOCKET_URL}/?token=${token}`;
        
        console.log("Connecting to WebSocket:", url);
        this.socket = new WebSocket(url);

        this.socket.onopen = () => {
            console.log("✅ WebSocket Connected!");
        };

        this.socket.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                console.log("📩 Received:", data);
                // Báo cho các listeners (UI) biết có tin mới
                this.messageListeners.forEach(listener => listener(data));
            } catch (e) {
                console.error("Socket parse error:", e);
            }
        };

        this.socket.onclose = () => {
            console.log("❌ WebSocket Disconnected");
            this.socket = null;
        };

        this.socket.onerror = (e) => {
            console.log("⚠️ WebSocket Error:", e);
        };
    }

    // 2. Gửi tin nhắn (Object -> JSON String)
    send(payload: any) {
        if (this.socket && this.socket.readyState === WebSocket.OPEN) {
            this.socket.send(JSON.stringify(payload));
        } else {
            console.warn("Socket not connected. Cannot send:", payload);
        }
    }

    // 3. Ngắt kết nối
    disconnect() {
        if (this.socket) {
            this.socket.close();
            this.socket = null;
        }
    }

    // 4. Đăng ký lắng nghe tin nhắn (cho các màn hình chat)
    addMessageListener(callback: (data: any) => void) {
        this.messageListeners.push(callback);
    }

    removeMessageListener(callback: (data: any) => void) {
        this.messageListeners = this.messageListeners.filter(l => l !== callback);
    }
}

// Export một instance duy nhất (Singleton)
export const socketService = new SocketService();