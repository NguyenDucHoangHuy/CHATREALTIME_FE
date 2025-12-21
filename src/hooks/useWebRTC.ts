import { useRef, useState } from 'react';
import { Platform } from 'react-native';
import InCallManager from 'react-native-incall-manager';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import {
    MediaStream,
    RTCIceCandidate,
    RTCPeerConnection,
    RTCSessionDescription,
    mediaDevices,
} from '../utils/webrtc'; // Tự động chọn file .ts hoặc .web.ts

const configuration = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
    ],
};

export const useWebRTC = (conversationId: number) => {
    const { socketService } = useSocket();
    const { user } = useAuth(); 

    const [localStream, setLocalStream] = useState<MediaStream | null>(null);
    const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
    const pc = useRef<RTCPeerConnection | null>(null);
    
    // 🔥 Dùng Ref để lưu targetUserId thay vì State cho việc xử lý trong Event Listener
    // Lý do: Event Listener của WebRTC chạy bất đồng bộ, nó cần giá trị mới nhất tức thì
    const targetUserIdRef = useRef<number | null>(null);
   // const [targetUserId, setTargetUserId] = useState<number | null>(null);

   //  TẠO HÀNG ĐỢI (QUEUE) ĐỂ LƯU CANDIDATE KHI CHƯA BẮT MÁY
    const candidateQueue = useRef<RTCIceCandidate[]>([]);


    // 1. Khởi tạo Connection & Camera
    // Thêm tham số userId vào hàm này để đảm bảo có ID ngay lập tức
    const initPeerConnection = async (userId: number, isVideoCall: boolean = true) => {
        if (pc.current) return pc.current;
        
        // Cập nhật Ref ngay lập tức
        targetUserIdRef.current = userId; 

        console.log("🚀 Init PeerConnection...");
        const connection = new RTCPeerConnection(configuration);

        // Lấy Camera & Mic
        try {
            // 🔥 LOGIC QUAN TRỌNG NHẤT:
            // Nếu là Voice Call -> video: false
            const stream = await mediaDevices.getUserMedia({
                audio: true,
                video: isVideoCall ? { width: 640, height: 480, frameRate: 30, facingMode: 'user' } : false,
            });
            
            setLocalStream(stream);
            stream.getTracks().forEach(track => connection.addTrack(track, stream));
        } catch (err) {
            console.error("❌ Error getting media:", err);
        }
        // ✅ FIX LỖI TYPE: Ép kiểu sang any để gán sự kiện trực tiếp
                // Dùng .ontrack thay vì .onaddstream để đảm bảo chuẩn mới
        (connection as any).ontrack = (event: any) => {
            console.log("📺 Nhận Remote Stream!");
            // event.streams[0] là luồng video của đối phương
            setRemoteStream(event.streams[0]);
        };

        // ✅ FIX LỖI TYPE: Ép kiểu sang any
        (connection as any).onicecandidate = (event: any) => {
            if (event.candidate && targetUserIdRef.current) {
                socketService.send({
                    type: 'ICE_CANDIDATE',
                    data: {
                        targetUserId: targetUserIdRef.current,
                        candidate: JSON.stringify(event.candidate)
                    }
                });
            }
        };

        pc.current = connection;
        return connection;
    };


    // --- HÀM PHỤ: Xả hàng đợi (Gọi sau khi đã set Remote) ---
    const processCandidateQueue = async () => {
        if (pc.current && candidateQueue.current.length > 0) {
            console.log(`🧊 Đang nạp ${candidateQueue.current.length} candidate từ hàng đợi...`);
            for (const candidate of candidateQueue.current) {
                try {
                    await pc.current.addIceCandidate(candidate);
                } catch (e) {
                    console.error("Lỗi addIceCandidate từ queue:", e);
                }
            }
            candidateQueue.current = []; // Xóa sạch sau khi nạp
        }
    };

     // 2. Gọi điện (A)
    const startCall = async (receiverId: number, callType: 'VIDEO' | 'VOICE') => {
        // Nếu type là VIDEO thì tham số thứ 2 là true, ngược lại false
        const isVideo = callType === 'VIDEO';

        // 🔥 1. Khởi động trình quản lý âm thanh
        // Nếu là VIDEO -> Loa ngoài, Nếu là VOICE -> Loa trong
       if (Platform.OS !== 'web') {
            InCallManager.start({ media: isVideo ? 'video' : 'audio' });
            InCallManager.setForceSpeakerphoneOn(isVideo);
        }

        // Truyền receiverId vào hàm init
        const connection = await initPeerConnection(receiverId, isVideo);
        if (!connection) return;

        const offer = await connection.createOffer({});
        await connection.setLocalDescription(offer);

        console.log("📤 Gửi Offer tới:", receiverId);
        socketService.send({
            type: 'CALL_OFFER',
            data: {
                targetUserId: receiverId,
                sdp: JSON.stringify(offer),
                callType: callType,
                conversationId: conversationId
            }
        });
    };

    // 3. Trả lời (B)
    const answerCall = async (callerId: number, offerSdp: string, callType: 'VIDEO' | 'VOICE') => {
        // Khi trả lời, cũng phải bật media đúng kiểu
        const isVideo = callType === 'VIDEO';

        // 🔥 1. Khởi động trình quản lý âm thanh tương tự
       if (Platform.OS !== 'web') {
            InCallManager.start({ media: isVideo ? 'video' : 'audio' });
            InCallManager.setForceSpeakerphoneOn(isVideo);
        }
        
        // Truyền callerId vào hàm init
        const connection = await initPeerConnection(callerId, isVideo);
        if (!connection) return;

        console.log("📥 Đang trả lời Offer từ:", callerId);
      // BƯỚC 1: Phải Set Remote Description trước!
        await connection.setRemoteDescription(new RTCSessionDescription(JSON.parse(offerSdp)));

        // BƯỚC 2: Bây giờ mới được nạp Candidate từ hàng đợi (nếu có)
        await processCandidateQueue();

        // BƯỚC 3: Tạo Answer trả về
        const answer = await connection.createAnswer();
        await connection.setLocalDescription(answer);

        socketService.send({
            type: 'CALL_ANSWER',
            data: {
                targetUserId: callerId,
                sdp: JSON.stringify(answer)
            }
        });
    };

    // 4. Xử lý tín hiệu Socket nhận về
    const handleSignalingData = async (data: any) => {
            try {
                if (data.type === 'CALL_ANSWER') {
                    if (pc.current) {
                        const answer = JSON.parse(data.data.sdp);
                        await pc.current.setRemoteDescription(new RTCSessionDescription(answer));
                        // Sau khi người gọi nhận Answer, cũng nên check queue lần nữa cho chắc
                        await processCandidateQueue();
                    }
                } 
                else if (data.type === 'ICE_CANDIDATE') {
                    const candidate = new RTCIceCandidate(JSON.parse(data.data.candidate));
                    
                    // Logic kiểm tra kỹ hơn:
                    // Chỉ add nếu PC đã tồn tại VÀ đã có Remote Description
                    if (pc.current && pc.current.remoteDescription) {
                        await pc.current.addIceCandidate(candidate);
                    } else {
                        console.log("⏳ Chưa sẵn sàng, lưu candidate vào Queue");
                        candidateQueue.current.push(candidate);
                    }
                }
            } catch (e) {
                console.error("Signal Error:", e);
            }
        };

// 5. Kết thúc (Sửa lại để nhận tham số userId tùy chọn)
    const endCall = (explicitTargetId?: number) => {
        console.log("📴 End Call");

        // 🔥 2. Dọn dẹp âm thanh khi tắt máy
       if (Platform.OS !== 'web') {
            InCallManager.stop();
        }
        
        // Dọn dẹp Stream/Camera
        if (localStream) {
            localStream.getTracks().forEach(track => track.stop());
            setLocalStream(null);
        }
        if (pc.current) {
            pc.current.close();
            pc.current = null;
        }
        setRemoteStream(null);

        // 🔥 LOGIC SỬA ĐỔI:
        // Ưu tiên dùng ID truyền vào (từ nút bấm), nếu không có thì mới dùng ID đã lưu trong Ref
        const idToSend = explicitTargetId || targetUserIdRef.current;

        if (idToSend) {
            console.log("Gửi tín hiệu CALL_END tới:", idToSend);
            socketService.send({ type: 'CALL_END', data: { targetUserId: idToSend } });
        } else {
            console.warn("Không tìm thấy targetUserId để gửi CALL_END");
        }
        
        targetUserIdRef.current = null;
    }

    // 🔥 THÊM HÀM MỚI: Bật/Tắt Camera
    const toggleCamera = () => {
        if (localStream) {
            // Lấy tất cả video tracks (thường chỉ có 1)
            localStream.getVideoTracks().forEach(track => {
                // Đảo ngược trạng thái: Đang bật -> Tắt, Đang tắt -> Bật
                track.enabled = !track.enabled;
            });
        }
    };

    // THÊM HÀM NÀY: Bật/tắt Mic
    const toggleMic = () => {
        if (localStream) {
            // Lấy Audio Track thay vì Video Track
            localStream.getAudioTracks().forEach(track => {
                track.enabled = !track.enabled; // Đảo ngược trạng thái
            });
        }
    };

    //   THÊM HÀM: Bật/Tắt Loa ngoài
    const toggleSpeaker = (on: boolean) => {
     if (Platform.OS !== 'web') {
            InCallManager.setForceSpeakerphoneOn(on);
        }
    };

    return { localStream, remoteStream, startCall, answerCall, endCall, handleSignalingData, toggleCamera, toggleMic, toggleSpeaker};
};