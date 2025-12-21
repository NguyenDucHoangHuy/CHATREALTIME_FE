import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Image, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSocket } from '../../src/context/SocketContext';
import { useWebRTC } from '../../src/hooks/useWebRTC';
import { MediaStream, RTCView } from '../../src/utils/webrtc';

// --- COMPONENT VIDEO (Giữ nguyên) ---
const VideoStream = ({ stream, isLocal }: { stream: MediaStream | null, isLocal?: boolean }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    useEffect(() => {
        if (Platform.OS === 'web' && videoRef.current && stream) {
            videoRef.current.srcObject = stream as any;
        }
    }, [stream]);

    if (!stream) return null;
    if (Platform.OS === 'web') {
        return (
            <video
                ref={videoRef}
                autoPlay
                playsInline
                muted={isLocal}
                style={{
                    width: '100%', height: '100%',
                    transform: isLocal ? 'scaleX(-1)' : 'none',
                    objectFit: 'cover'
                }}
            />
        );
    }
    return (
        <RTCView
            streamURL={stream.toURL()}
            style={styles.fullSize}
            objectFit="cover"
            mirror={isLocal}
            zOrder={isLocal ? 1 : 0}
        />
    );
};

// --- MÀN HÌNH CHÍNH ---
export default function VideoCallScreen() {
    const router = useRouter();
    const { conversationId, targetUserId, isCaller, offerSdp, name, avatar, callType } = useLocalSearchParams();
    
    const [isAccepted, setIsAccepted] = useState(false);

    // 🔥 THÊM STATE MỚI: isConnected (Dùng để kích hoạt bộ đếm giờ)
    const [isConnected, setIsConnected] = useState(false);

    // State Camera của mình
    const [isLocalCameraOn, setIsLocalCameraOn] = useState(true);
    // State Camera của đối phương (Mặc định là đang bật)
    const [isRemoteCameraOn, setIsRemoteCameraOn] = useState(true);

    // 🔥 1. THÊM STATE MIC (Mặc định là bật)
    const [isMicOn, setIsMicOn] = useState(true);

    // State Loa ngoài (Mặc định: Nếu gọi Video thì bật, gọi Thoại thì tắt)
    const [isSpeakerOn, setIsSpeakerOn] = useState(callType === 'VIDEO');

    const { 
        localStream, remoteStream, startCall, answerCall, endCall, handleSignalingData, toggleCamera, toggleMic, toggleSpeaker
    } = useWebRTC(Number(conversationId));

    const { socketService } = useSocket();


    const isVideoCall = callType === 'VIDEO';

    // State lưu thời gian (giây)
    const [durationSec, setDurationSec] = useState(0); 
    const timerRef = useRef<any>(null);

    // 🔥 2. useEffect ĐẾM GIỜ
    useEffect(() => {
        // Chỉ đếm khi đã bắt máy (isAccepted = true)
        if (isConnected) {
            timerRef.current = setInterval(() => {
                setDurationSec(prev => prev + 1);
            }, 1000);
        }

        // Cleanup khi component unmount hoặc kết thúc
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [isConnected]);


    useEffect(() => {
        const tId = Number(targetUserId);
        
        if (isCaller === 'true') {
            setIsAccepted(true);
            startCall(tId, isVideoCall ? 'VIDEO' : 'VOICE');
        } else {
            // Người nghe đợi
        }

        const onSocketEvent = (data: any) => {
            if (data.type === 'CALL_ANSWER') {
                handleSignalingData(data);
                setIsConnected(true); // <--- LÚC NÀY ĐỒNG HỒ NGƯỜI GỌI MỚI CHẠY
            }
            if (['ICE_CANDIDATE'].includes(data.type)) {  
                 handleSignalingData(data);
            }
            if (data.type === 'CALL_END') {
                router.back();
            }
            // 🔥 MỚI: Nhận tín hiệu tắt/bật cam từ đối phương
            if (data.type === 'CAMERA_TOGGLE') {
                const isCreateOn = data.data.isCameraOn;
                console.log("Đối phương đã " + (isCreateOn ? "BẬT" : "TẮT") + " camera");
                setIsRemoteCameraOn(isCreateOn);
            }
        };

        socketService.addMessageListener(onSocketEvent);

        return () => {
            socketService.removeMessageListener(onSocketEvent);
            endCall(tId);
        };
    }, []);

    const handleAnswer = () => {
        setIsAccepted(true); // Chuyển UI
        setIsConnected(true); // 🔥 NGƯỜI NGHE BẤM TRẢ LỜI -> ĐỒNG HỒ CHẠY LUÔN
        const tId = Number(targetUserId);
        if (offerSdp) {
            answerCall(tId, offerSdp as string, isVideoCall ? 'VIDEO' : 'VOICE');
        }
    };

    const handleEndCall = () => {
        const tId = Number(targetUserId);
        endCall(tId); 

        // Logic lưu tin nhắn vào DB:
        // Chỉ người BẤM nút tắt mới gửi request lưu (để tránh bị lưu 2 lần)
        // Hoặc cả 2 cùng gửi nhưng Server xử lý (đơn giản nhất là Frontend gửi)
        
        // Chỉ lưu nếu cuộc gọi ĐÃ KẾT NỐI (duration > 0)
        // Nếu chưa kết nối mà tắt -> Gọi nhỡ (Logic này làm sau nếu muốn)
        const cId = Number(conversationId);
       // 🔥 CHỈ GỬI LƯU KHI conversationId HỢP LỆ (> 0)
        if (isAccepted && cId > 0) { 
            const msgType = callType === 'VIDEO' ? 'video_call' : 'voice_call';
            
            socketService.send({
                type: 'SEND_CHAT',
                data: {
                    conversationId: cId, // Dùng biến đã check
                    content: durationSec.toString(),
                    messageType: msgType,
                    targetUserId: Number(targetUserId)
                }
            });
        } else {
            console.warn("⚠️ Không thể lưu tin nhắn cuộc gọi vì conversationId không hợp lệ:", conversationId);
        }
        router.back();
    };

    // 🔥 HÀM FORMAT THỜI GIAN (00:00) ĐỂ HIỂN THỊ
    const formatTime = (totalSeconds: number) => {
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    };

    // 🔥 MỚI: Hàm xử lý khi mình bấm nút Camera
    const handleToggleCamera = () => {
        // 1. WebRTC logic (Ngừng gửi hình)
        toggleCamera(); 
        
        // 2. Cập nhật UI của mình
        const newStatus = !isLocalCameraOn;
        setIsLocalCameraOn(newStatus);

        // 3. Gửi Socket báo cho đối phương biết
        socketService.send({
            type: 'CAMERA_TOGGLE',
            data: {
                targetUserId: Number(targetUserId),
                isCameraOn: newStatus // Gửi trạng thái mới
            }
        });
    };

    //  THÊM HÀM XỬ LÝ BẤM NÚT MIC
    const handleToggleMic = () => {
        toggleMic(); // Gọi logic WebRTC để ngắt tiếng
        setIsMicOn(prev => !prev); // Đổi icon UI
    };

    // 🔥 Hàm xử lý khi bấm nút Loa
    const handleToggleSpeaker = () => {
        const newStatus = !isSpeakerOn;
        setIsSpeakerOn(newStatus);
        toggleSpeaker(newStatus); // Gọi xuống Native
    };

    // --- Helper Render Avatar (Dùng chung cho cả 2 trạng thái) ---
    const renderUserInfo = () => (
        <View style={styles.callerInfo}>
            {avatar ? (
                 <Image 
                    source={{ uri: avatar as string }} 
                    style={styles.avatarImage} 
                 />
            ) : (
                <View style={[styles.avatarPlaceholder, { backgroundColor: '#007AFF' }]}>
                    <Text style={styles.avatarText}>
                        {name ? (name as string).charAt(0).toUpperCase() : "?"}
                    </Text>
                </View>
            )}
            <Text style={styles.name}>{name || `ID: ${targetUserId}`}</Text>
        </View>
    );

    return (
        <View style={styles.container}>
            {isAccepted ? (
                <>
                {isVideoCall ? (
                    // {/* --- REMOTE VIDEO (Đối phương) --- */}
                    <View style={styles.remoteVideoContainer}>
                        {/* Logic hiển thị:
                            Chỉ hiện Video khi: Có Stream VÀ Đối phương đang bật Cam 
                        */}
                        {remoteStream && isRemoteCameraOn ? (
                            <VideoStream stream={remoteStream} />
                        ) : (
                            // Nếu không có Stream HOẶC Đối phương tắt cam -> Hiện Avatar
                            <View style={styles.center}>
                                {renderUserInfo()} 
                                <Text style={styles.textWait}>
                                    {!remoteStream ? "Đang kết nối..." : "Đối phương đã tắt camera"}
                                </Text>
                            </View>
                        )}
                    </View>
                    ) : (
                        // 🔥 Nếu là VOICE CALL: Luôn hiện Avatar to giữa màn hình
                        <View style={[styles.remoteVideoContainer, styles.center]}>
                            {renderUserInfo()}
                            <Text style={styles.incomingText}>{!isConnected ? "Đang đổ chuông..." : "Đang trong cuộc gọi thoại"}</Text>
                        </View>
                    )}

                    {/* --- LOCAL VIDEO --- */}
                    {/* Chỉ hiện khi là Video Call */}
                    {isVideoCall && localStream && isLocalCameraOn && (
                        <View style={styles.localVideoBox}>
                            <VideoStream stream={localStream} isLocal={true} />
                        </View>
                    )}

                        {/* --- ĐỒNG HỒ ĐẾM GIỜ --- */}
                   {isConnected && (
                        <View style={{ position: 'absolute', top: 50, alignSelf: 'center', zIndex: 2000 }}>
                            <Text style={{ color: 'white', fontSize: 20, fontWeight: 'bold', textShadowColor: 'black', textShadowRadius: 5 }}>
                                {formatTime(durationSec)}
                            </Text>
                        </View>
                    )}

                    {/* --- CONTROLS --- */}
                    <View style={styles.controlsContainer}>
                        
                        {/* Nút Video/Mic: Nếu là Voice Call thì hiện nút Mute Mic thay vì Video */}
                        <TouchableOpacity 
                            style={styles.btnControl} 
                            onPress={isVideoCall ? handleToggleCamera : handleToggleMic}
                        >
                            <Ionicons 
                                name={isVideoCall ? (isLocalCameraOn ? "videocam" : "videocam-off") : (isMicOn ? "mic" : "mic-off")} 
                                size={30} 
                                color="white" 
                            />
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.btnHangup} onPress={handleEndCall}>
                            <MaterialIcons name="call-end" size={32} color="white" />
                        </TouchableOpacity>

                        { isVideoCall ? (
                        <TouchableOpacity 
                            style={styles.btnControl} 
                            onPress={handleToggleMic}
                        >
                            <Ionicons 
                                name={(isMicOn ? "mic" : "mic-off")} 
                                size={30} 
                                color="white" 
                            />
                        </TouchableOpacity>

                        ) : (
                        <TouchableOpacity 
                            style={[styles.btnControl, { backgroundColor: isSpeakerOn ? 'white' : 'rgba(255,255,255,0.2)' }]}
                            onPress={handleToggleSpeaker}
                        >
                            {/* - volume-high: Loa ngoài 
                                - phone-portrait-outline hoặc volume-off: Loa trong (earpiece)
                            */}
                            <Ionicons 
                                name={isSpeakerOn ? "volume-high" : "phone-portrait-outline"} 
                                size={30} 
                                color={isSpeakerOn ? "black" : "white"} 
                            />
                        </TouchableOpacity>
                        )}

                    </View>
                </>
            ) : (
                // TRƯỜNG HỢP 2: MÀN HÌNH CHỜ (Người nghe chưa bắt máy)
                <View style={styles.incomingContainer}>
                    {/* Gọi lại helper renderUserInfo để hiển thị y chang */}
                    <View>
                        {renderUserInfo()}
                        <Text style={styles.incomingText}>
                            {/* Đổi text cho hợp lý */}
                            {isCaller === 'true' 
                                ? "Đang đổ chuông..." 
                                : `Cuộc gọi ${isVideoCall ? 'video' : 'thoại'} đến...`}
                        </Text>
                    </View>

                    {isCaller === 'true' ? (
                         <View style={styles.incomingControls}>
                            <TouchableOpacity style={[styles.btnAction, styles.btnDecline]} onPress={handleEndCall}>
                                <MaterialIcons name="call-end" size={32} color="white" />
                            </TouchableOpacity>
                        </View>
                    ) : (
                        <View style={styles.incomingControls}>
                            { isVideoCall ? (
                            <TouchableOpacity style={[styles.btnAction, styles.btnAccept]} onPress={handleAnswer}>
                                <MaterialIcons name="videocam" size={32} color="white" />
                            </TouchableOpacity>
                            ) : (
                            <TouchableOpacity style={[styles.btnAction, styles.btnAccept]} onPress={handleAnswer}>
                                <MaterialIcons name="call" size={32} color="white" />
                            </TouchableOpacity>
                            )}

                            <TouchableOpacity style={[styles.btnAction, styles.btnDecline]} onPress={handleEndCall}>
                                <MaterialIcons name="call-end" size={32} color="white" />
                            </TouchableOpacity>

                        </View>
                    )}
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#1a1a1a' },
    fullSize: { flex: 1, width: '100%', height: '100%' },
    
    remoteVideoContainer: { flex: 1 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#222' }, // Sửa background cho tiệp màu
    
    textWait: { color: '#ccc', fontSize: 16, marginTop: 10 }, // Style lại chút cho đẹp
    
    localVideoBox: {
        position: 'absolute', top: 50, right: 20, width: 120, height: 160,
        borderRadius: 12, overflow: 'hidden', borderWidth: 2, borderColor: 'rgba(255,255,255,0.5)', zIndex: 999,
    },
    
    controlsContainer: { 
        position: 'absolute', 
        bottom: 40, 
        width: '100%', 
        flexDirection: 'row', // Xếp ngang
        justifyContent: 'space-evenly', // Căn đều các nút
        alignItems: 'center', 
        zIndex: 1000 
    },

    btnControl: {
        width: 60, 
        height: 60, 
        borderRadius: 30, 
        justifyContent: 'center', 
        alignItems: 'center',
    },

    btnHangup: { 
        width: 70, 
        height: 70, 
        borderRadius: 35, 
        backgroundColor: '#FF3B30', 
        justifyContent: 'center', 
        alignItems: 'center', 
        elevation: 5 
    },

    incomingContainer: { flex: 1, justifyContent: 'space-around', paddingVertical: 60, alignItems: 'center', backgroundColor: '#222' },
    
    callerInfo: { alignItems: 'center' }, // Dùng chung layout center
    
    avatarImage: { width: 120, height: 120, borderRadius: 60, marginBottom: 20, borderWidth: 2, borderColor: 'white' },
    avatarPlaceholder: { width: 120, height: 120, borderRadius: 60, justifyContent: 'center', alignItems: 'center', marginBottom: 20, borderWidth: 2, borderColor: 'white' },
    avatarText: { color: 'white', fontSize: 48, fontWeight: 'bold' },
    
    name: { color: 'white', fontSize: 32, fontWeight: 'bold', marginBottom: 5, textAlign: 'center' },
    incomingText: { color: '#ccc', fontSize: 18, textAlign: 'center', marginTop: 5 },
    
    incomingControls: { flexDirection: 'row', justifyContent: 'space-between', width: '80%' },
    btnAction: { alignItems: 'center', justifyContent: 'center', width: 75, height: 75, borderRadius: 40, elevation: 5 },
    btnDecline: { backgroundColor: '#FF3B30' },
    btnAccept: { backgroundColor: '#34C759' },
    
    btnLabel: { color: 'white', marginTop: 8, fontSize: 14, fontWeight: '500' }
});



// Ở hàm endcall thì ai tắt máy là người đó gửi socket lưu tin nhắn cuộc gọi
// , như vậy thi socket sẽ lấy cái id của người cúp máy đó làm senderId cho cái message type call ấy 
// Ví dụ A gọi B , B bấm nút cúp máy thì B sẽ gửi socket lưu tin nhắn cuộc gọi với senderId là id của B
// Thực tế thì senderId phải là của A mới đúng. Nhưng ta không cần quan tâm đến ai là người gọi hay người nghe,
//  chỉ cần biết cuộc gọi đó diễn ra trong conversationId nào và thời lượng cuộc gọi là bao nhiêu thôi
// Nên có thể bỏ qua đươc 
// Nhưng nếu để sửa đúng thì có thể làm như sau:
// Logic mới sẽ như sau:
// Nếu A tắt máy: A gửi socket lưu DB + gửi tín hiệu CALL_END.

// Nếu B tắt máy: B KHÔNG gửi socket lưu DB. B chỉ gửi tín hiệu CALL_END. (dựa vào cái isCaller)

// Khi A nhận được tín hiệu CALL_END từ B: A sẽ là người gửi socket lưu DB trước khi thoát.
