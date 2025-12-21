// File này chỉ chạy trên Android/iOS
// Nó export trực tiếp từ thư viện native
export {
    mediaDevices, MediaStream, RTCIceCandidate, RTCPeerConnection, RTCSessionDescription,
    RTCView
} from 'react-native-webrtc';
// Web sẽ dùng thẻ <video> của HTML5, không cần file này