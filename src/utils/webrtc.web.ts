import { View } from 'react-native';

// Kiểm tra xem code có đang chạy trên trình duyệt (Client) hay không
const isBrowser = typeof window !== 'undefined';

// Nếu là Browser thì lấy API thật, nếu là Server thì trả về Class rỗng (Mock)
export const RTCPeerConnection = isBrowser ? (window as any).RTCPeerConnection : class {};
export const RTCIceCandidate = isBrowser ? (window as any).RTCIceCandidate : class {};
export const RTCSessionDescription = isBrowser ? (window as any).RTCSessionDescription : class {};
export const MediaStream = isBrowser ? (window as any).MediaStream : class {};

// navigator cũng không tồn tại trên Server
export const mediaDevices = isBrowser ? (navigator as any).mediaDevices : null;

// RTCView trên web là View rỗng (vì ta dùng thẻ <video>)
export const RTCView = View;