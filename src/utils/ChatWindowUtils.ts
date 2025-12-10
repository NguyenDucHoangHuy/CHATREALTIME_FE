// utils/chatMediaUtils.ts
import { Audio } from 'expo-av';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import { showAlert } from "../../src/utils/alert";
import { fileApi } from '../api/fileApi';

// === GỬI NHIỀU ẢNH ===
export const pickAndSendImages = async (
  socketService: any,
  conversationId: number | null,
  userId: string | number,
  setMessages: React.Dispatch<React.SetStateAction<any[]>>,
  setLoading?: (loading: boolean) => void
) => {
  if (!conversationId) return;

  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status !== 'granted') {
    showAlert('Lỗi', 'Cần cấp quyền truy cập thư viện ảnh!');
    return;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    quality: 0.8,
    allowsMultipleSelection: true,
    selectionLimit: 10,
  });

  if (result.canceled || !result.assets) return;

  setLoading?.(true);

  const uploadPromises = result.assets.map(async (asset) => {
    let filename = asset.fileName;
    if (!filename) {
        // Nếu không có tên, lấy từ URI hoặc tự tạo đuôi jpg
        const ext = asset.uri.split('.').pop()?.split('?')[0] || 'jpg';
        filename = `image_${Date.now()}.${ext}`;
    }
    // Chỉ truyền tên gốc (nếu có), không sinh random nữa
    const imageUrl = await fileApi.uploadFile(asset.uri, filename);

    socketService.send({
      type: 'SEND_CHAT',
      data: { conversationId, content: imageUrl, messageType: 'image' },
    });

    setMessages(prev => [{
      messageId: `temp_${Date.now()}_${Math.random()}`,
      messageContent: imageUrl,
      senderId: userId,
      isMe: true,
      messageType: 'image',
      createdAt: new Date().toISOString(),
    }, ...prev]);
  });

  await Promise.all(uploadPromises).catch(() => showAlert('Lỗi', 'Có lỗi khi gửi ảnh'));
  setLoading?.(false);
};

// === CHỤP ẢNH ===
export const takeAndSendPhoto = async (
  socketService: any,
  conversationId: number | null,
  userId: string | number,
  setMessages: React.Dispatch<React.SetStateAction<any[]>>,
  setLoading?: (loading: boolean) => void
) => {
  if (!conversationId) return;

  const { status } = await ImagePicker.requestCameraPermissionsAsync();
  if (status !== 'granted') {
    showAlert('Lỗi', 'Cần cấp quyền camera!');
    return;
  }

  const result = await ImagePicker.launchCameraAsync({
    quality: 0.8,
  });

  if (result.canceled || !result.assets?.[0]) return;

  const asset = result.assets[0];
  setLoading?.(true);
  // Camera thường trả về uri có đuôi, nhưng fileName có thể null
  const filename = asset.fileName || `camera_${Date.now()}.jpg`;
  try {
 const imageUrl = await fileApi.uploadFile(asset.uri, filename);
    socketService.send({
      type: 'SEND_CHAT',
      data: { conversationId, content: imageUrl, messageType: 'image' },
    });

    setMessages(prev => [{
      messageId: `temp_${Date.now()}`,
      messageContent: imageUrl,
      senderId: userId,
      isMe: true,
      messageType: 'image',
      createdAt: new Date().toISOString(),
    }, ...prev]);
  } catch(e) {
    showAlert('Lỗi', 'Gửi ảnh thất bại');
    console.log(e);
  } finally {
    setLoading?.(false);
  }
};

// === GỬI FILE (PDF, DOCX, MP4...) ===
export const pickAndSendFile = async (
  socketService: any,
  conversationId: number | null,
  userId: string | number,
  setMessages: React.Dispatch<React.SetStateAction<any[]>>,
  setLoading?: (loading: boolean) => void
) => {
  if (!conversationId) return;

  const result = await DocumentPicker.getDocumentAsync({
    type: '*/*',
    copyToCacheDirectory: true,
  });

  if (result.canceled || !result.assets?.[0]) return;

  const file = result.assets[0];
  setLoading?.(true);

  try {
    // Truyền đúng tên gốc + mimeType → Backend sẽ giữ nguyên
    const uploadedUrl = await fileApi.uploadFile(file.uri, file.name, file.mimeType);

    socketService.send({
      type: 'SEND_CHAT',
      data: { conversationId, content: uploadedUrl, messageType: 'file' },
    });

    setMessages(prev => [{
      messageId: `temp_${Date.now()}`,
      messageContent: uploadedUrl,
      senderId: userId,
      isMe: true,
      messageType: 'file',
      createdAt: new Date().toISOString(),
      fileName: file.name, // để hiển thị tên ngay lập tức
    }, ...prev]);

  } catch (error) {
    console.log(error);
    showAlert('Lỗi', 'Không thể gửi file');
  } finally {
    setLoading?.(false);
  }
};


// ============================================================
// 4. 🎙️ VOICE CHAT (Ghi âm)
// ============================================================

// Hàm 1: Bắt đầu ghi âm
export const startRecording = async () => {
  try {
    // 1. Xin quyền Micro
    const { status } = await Audio.requestPermissionsAsync();
    if (status !== 'granted') {
      showAlert('Quyền truy cập', 'Cần cấp quyền Micro để ghi âm!');
      return null;
    }

    // 2. Cấu hình Audio (Quan trọng cho iOS để không bị mất tiếng các app khác)
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: true,
      playsInSilentModeIOS: true,
    });

    // 3. Tạo bản ghi mới
    const { recording } = await Audio.Recording.createAsync(
      Audio.RecordingOptionsPresets.HIGH_QUALITY
    );
    
    console.log('🎙️ Recording started');
    return recording; // Trả về object để Component quản lý State

  } catch (err) {
    console.error('Failed to start recording', err);
    showAlert('Lỗi', 'Không thể ghi âm trên thiết bị này');
    return null;
  }
};

// Hàm 2: Dừng và Gửi
export const stopAndSendRecording = async (
  recording: Audio.Recording,
  socketService: any,
  conversationId: number | null,
  userId: string | number,
  setMessages: React.Dispatch<React.SetStateAction<any[]>>,
  setLoading?: (loading: boolean) => void
) => {
  if (!conversationId) return;

  try {
    // 1. Dừng ghi âm
    await recording.stopAndUnloadAsync();
    const uri = recording.getURI(); 
    
    if (!uri) return;

    console.log('🎙️ Voice stopped, URI:', uri);

    // 2. Chuẩn bị tên file
    // Web thường ghi ra format .webm hoặc blob, Mobile là .m4a
    // Ta cứ đặt đuôi .m4a hoặc .mp3 để Backend dễ nhận diện
    const ext = Platform.OS === 'web' ? 'webm' : 'm4a';
    const filename = `voice_${Date.now()}.${ext}`;

    // 3. Upload (Dùng fileApi xịn xò của bạn)
    // fileApi đã tự động xử lý Blob cho Web và FormData cho Mobile rồi
    const uploadedUrl = await fileApi.uploadFile(uri, filename);

    // 4. Gửi Socket
    socketService.send({
      type: 'SEND_CHAT',
      data: { 
          conversationId, 
          content: uploadedUrl, 
          messageType: 'audio' // ✅ Type mới (nhớ thêm vào Enum DB)
      },
    });

    // 5. Optimistic UI
    const tempMsg = {
      messageId: `temp_${Date.now()}`,
      messageContent: uploadedUrl, // Hoặc uri local để play ngay cho nhanh
      senderId: userId,
      isMe: true,
      messageType: 'audio',
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [tempMsg, ...prev]);

  } catch (error) {
    console.log("Lỗi gửi voice:", error);
    showAlert('Lỗi', 'Gửi tin nhắn thoại thất bại');
  }
};