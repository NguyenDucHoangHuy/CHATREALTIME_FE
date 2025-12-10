import { SOCKET_URL } from "../constants/AppConfigs";

class SocketService {
    private socket: WebSocket | null = null;
    private messageListeners: ((data: any) => void)[] = [];
    private currentToken: string | null = null;

    // ✅ 1. Thêm hàng đợi tin nhắn (Lưu các tin chưa gửi được)
    private messageQueue: any[] = [];

    connect(token: string) {
        // Check trùng kết nối (giữ nguyên logic cũ)
        if (this.socket && this.currentToken === token) {
            if (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING) {
                console.log("♻️ Socket already connected/connecting.");
                return;
            }
        }

        if (this.socket) {
            this.disconnect();
        }

        this.currentToken = token;
        const url = `${SOCKET_URL}/?token=${token}`;
        console.log("🔌 Connecting to WebSocket:", url);
        
        this.socket = new WebSocket(url);

        // ✅ 2. Khi kết nối thành công -> Gửi hết tin trong hàng đợi
        this.socket.onopen = () => {
            console.log("✅ WebSocket Connected!");
            this.flushQueue(); 
        };

        this.socket.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                this.messageListeners.forEach(listener => listener(data));
            } catch (e) {
                console.error("Socket parse error:", e);
            }
        };

        this.socket.onclose = (e) => {
            console.log("❌ WebSocket Disconnected");
            if (this.socket === e.target) {
                 this.socket = null;
            }
        };

        this.socket.onerror = (e) => {
            console.log("⚠️ WebSocket Error:", e);
        };
    }

    // ✅ 3. Sửa lại hàm gửi: Không chờ, không lỗi, chỉ Queue
    send(payload: any) {
        if (this.socket && this.socket.readyState === WebSocket.OPEN) {
            // Nếu đang kết nối tốt -> Gửi ngay
            console.log("📤 Sending immediately:", payload.type);
            this.socket.send(JSON.stringify(payload));
        } else {
            // Nếu chưa kết nối -> Lưu vào hàng đợi
            console.log("⏳ Socket not ready. Queuing message:", payload.type);
            this.messageQueue.push(payload);
            
            // (Optional) Nếu muốn, có thể thử connect lại ở đây nếu thấy socket chết
            // if (!this.socket && this.currentToken) this.connect(this.currentToken);
        }
    }

    // ✅ 4. Hàm xả hàng đợi (Gửi bù)
    private flushQueue() {
        if (this.messageQueue.length === 0) return;

        console.log(`🚀 Flushing ${this.messageQueue.length} queued messages...`);
        
        while (this.messageQueue.length > 0) {
            const payload = this.messageQueue.shift(); // Lấy tin đầu tiên ra
            if (this.socket && this.socket.readyState === WebSocket.OPEN) {
                this.socket.send(JSON.stringify(payload));
                console.log("📤 Sent queued message:", payload.type);
            } else {
                // Nếu xui xẻo socket lại đứt giữa chừng -> Nhét lại vào đầu hàng đợi và dừng
                this.messageQueue.unshift(payload);
                break;
            }
        }
    }

    disconnect() {
        if (this.socket) {
            this.socket.close();
            this.socket = null;
            this.currentToken = null;
            // Lưu ý: Không xóa messageQueue khi disconnect, để dành khi reconnect gửi tiếp
        }
    }

    addMessageListener(callback: (data: any) => void) {
        this.messageListeners.push(callback);
    }

    removeMessageListener(callback: (data: any) => void) {
        this.messageListeners = this.messageListeners.filter(l => l !== callback);
    }
}

export const socketService = new SocketService();