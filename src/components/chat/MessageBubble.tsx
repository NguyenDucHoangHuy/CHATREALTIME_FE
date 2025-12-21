import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import * as Linking from 'expo-linking';
import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../../constants/AppConfigs';
import { getCloudinaryViewerUrl } from '../../utils/cloudinaryUtils';
import { formatMessageTime } from '../../utils/dateUtils';

interface MessageBubbleProps {
    isMe: boolean;
    content: string;
    type: string;
    showAvatar: boolean;
    showName: boolean;
    showTime: boolean;
    timestamp: string;
    senderAvatarUrl: string; // Avatar của NGƯỜI GỬI (chứ không phải otherAvatarUrl chung chung)
    senderUsername: string;      // Tên người gửi
    conversationType: 'group' | 'one_to_one';
}

// Helper format thời gian gọi (giống bên VideoCallScreen)
const formatDurationText = (secondsStr: string) => {
    const totalSec = parseInt(secondsStr);
    if (isNaN(totalSec) || totalSec === 0) return "Cuộc gọi nhỡ"; // Nếu 0s là gọi nhỡ
    
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    
    if (min > 0) return `${min} phút ${sec} giây`;
    return `${sec} giây`;
};

// --- Component Bong bóng Chat ---
export const MessageBubble = ({ isMe, content, type, showAvatar, showName, showTime, timestamp, senderAvatarUrl, senderUsername, conversationType }: MessageBubbleProps) => {

    const [sound, setSound] = useState<Audio.Sound | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);

    const openFile = () => {
        const viewerUrl = getCloudinaryViewerUrl(content, type);
        Linking.openURL(viewerUrl);
    };


   // Hàm phát âm thanh  
    const playSound = async () => {
        try {
            if (sound) {
                // Lấy trạng thái hiện tại
                const status = await sound.getStatusAsync();
                
                if (status.isLoaded) {
                    if (status.isPlaying) {
                        // Đang chạy -> Pause
                        await sound.pauseAsync();
                        setIsPlaying(false);
                    } else {
                        // Đã dừng hoặc đã chạy xong
                        // Nếu đã chạy xong (position == duration) -> Replay từ đầu
                        if (status.positionMillis === status.durationMillis) {
                            await sound.replayAsync();
                        } else {
                            // Nếu đang pause giữa chừng -> Resume
                            await sound.playAsync();
                        }
                        setIsPlaying(true);
                    }
                }
            } else {
                // Load lần đầu (giữ nguyên logic cũ)
                const { sound: newSound } = await Audio.Sound.createAsync(
                    { uri: content },
                    { shouldPlay: true }
                );
                setSound(newSound);
                setIsPlaying(true);

                newSound.setOnPlaybackStatusUpdate((status: any) => {
                    if (status.didJustFinish) {
                        setIsPlaying(false);
                        // Không unload ngay, để người dùng còn nghe lại
                    }
                });
            }
        } catch (error) {
            console.log("Lỗi phát audio:", error);
        }
    };

    // Cleanup khi unmount (thoát màn hình chat)
    useEffect(() => {
        return () => {
            if (sound) {
                sound.unloadAsync();
            }
        };
    }, [sound]);


    // Hàm render nội dung bên trong bong bóng
    const renderContent = () => {
// 1. ẢNH - xem ngay trong chat
        if (type === 'image') {
            return (
                <TouchableOpacity activeOpacity={0.9} onPress={openFile}>
                    <Image
                        source={{ uri: content }}   
                        style={styles.imageMessage}
                        resizeMode="cover"
                    />
                </TouchableOpacity>
            );
        }

        if (type === 'audio') {
            return (
                <View style={{ flexDirection: 'row', alignItems: 'center', minWidth: 100 }}>
                    <TouchableOpacity onPress={playSound}>
                        <Ionicons 
                            name={isPlaying ? "pause-circle" : "play-circle"} 
                            size={34} 
                            color={isMe ? '#fff' : COLORS.primary} 
                        />
                    </TouchableOpacity>
                    <Text style={[styles.msgText, isMe ? styles.textMe : styles.textOther, { marginLeft: 5 }]}>
                        {isPlaying ? "Đang phát..." : "Voice Chat"}
                    </Text>
                </View>
            );
        }


        // 2. VIDEO - hiện thumbnail + nút play
        if (type === 'video' || content.includes('.mp4') || content.includes('.mov')) {
            const thumbnail = content.replace('/upload/', '/upload/c_fill,w_400,h_400,q_auto/f_jpg/');
            return (
                <TouchableOpacity activeOpacity={0.9} onPress={openFile} style={styles.videoContainer}>
                    <Image source={{ uri: thumbnail }} style={styles.videoThumbnail} />
                    <View style={styles.playIcon}>
                        <Ionicons name="play-circle" size={50} color="#fff" />
                    </View>
                </TouchableOpacity>
            );
        }

        // 3. FILE (PDF, DOCX, XLSX, MP3, v.v.)
        if (type === 'file' || !type || type === 'raw') {
            const fileName = decodeURIComponent(
                content.split('/').pop()?.split('?')[0] || 'file'
            );

            // Icon theo loại file
            const getFileIcon = () => {
                const lower = fileName.toLowerCase();
                if (lower.endsWith('.pdf')) return 'document-text';
                if (lower.endsWith('.doc') || lower.endsWith('.docx')) return 'document';
                if (lower.endsWith('.xls') || lower.endsWith('.xlsx')) return 'grid';
                if (lower.endsWith('.ppt') || lower.endsWith('.pptx')) return 'easel';
                if (lower.endsWith('.mp3') || lower.endsWith('.wav')) return 'musical-notes';
                if (lower.endsWith('.zip') || lower.endsWith('.rar')) return 'archive';
                return 'document-attach';
            };

            return (
                <TouchableOpacity onPress={openFile} style={styles.fileBubble}>
                    <View style={styles.fileIconBg}>
                        <Ionicons name={getFileIcon()} size={32} color={COLORS.primary} />
                    </View>
                    <View style={{ flex: 1, marginLeft: 10 }}>
                        <Text style={[styles.fileName, isMe ? styles.textMe : styles.textOther]} numberOfLines={2}>
                            {fileName}
                        </Text>
                        <Text style={[styles.fileHint, isMe ? { color: '#ccc' } : { color: '#666' }]}>
                            Nhấn để xem
                        </Text>
                    </View>
                </TouchableOpacity>
            );
        }

        //  CUỘC GỌI 
        if (type === 'video_call' || type === 'voice_call') {
            const isVideo = type === 'video_call';
            const durationText = formatDurationText(content);
            const isMissed = content === "0" || content === "missed";

            return (
                <View style={[styles.callContainer, { flexDirection: 'row', alignItems: 'center' }]}>
                    <View style={[styles.callIconBox, { backgroundColor: isMe ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.05)' }]}>
                        <Ionicons 
                            name={isVideo ? "videocam" : "call"} 
                            size={24} 
                            color={isMe ? '#fff' : (isMissed ? '#FF3B30' : '#333')} 
                        />
                    </View>
                    <View style={{ marginLeft: 10 }}>
                        <Text style={[styles.callTitle, isMe ? styles.textMe : styles.textOther]}>
                            {isVideo ? "Cuộc gọi video" : "Cuộc gọi thoại"}
                        </Text>
                        <Text style={[styles.callDuration, isMe ? { color: '#eee' } : { color: '#666' }]}>
                            {durationText}
                        </Text>
                    </View>
                </View>
            );
        }
        // Mặc định là text
        return (
            <Text style={[styles.msgText, isMe ? styles.textMe : styles.textOther]}>
                {content}
            </Text>
        );
    };

    return (
        <View style={{ marginBottom: 2 }}> 
            {/* 1. Thời gian (ở giữa) */}
            {showTime && (
                <View style={styles.timeContainer}>
                    <Text style={styles.centerTimeText}>
                        {formatMessageTime(new Date(timestamp))}
                    </Text>
                </View>
            )}
    
            <View style={[styles.bubbleWrapper, isMe ? styles.bubbleRight : styles.bubbleLeft]}>
                {/* 2. Avatar người khác */}
                {!isMe && (
                    <View style={styles.avatarContainer}>
                        {showAvatar ? (
                            <Image 
                                source={{ uri: senderAvatarUrl || 'https://i.pravatar.cc/150' }} 
                                style={styles.smallAvatar} 
                            />
                        ) : (
                            <View style={styles.smallAvatarPlaceholder} /> 
                        )}
                    </View>
                )}
                
               {/* Wrapper chứa Tên + Bong bóng */}
                <View style={{ maxWidth: '75%', alignItems: isMe ? 'flex-end' : 'flex-start'}}>
                    
                    {/* 3. Tên người gửi (Chỉ hiện trong Group và khi showName = true) */}
                    {!isMe && conversationType === 'group' && showName && (
                        <Text style={styles.senderNameText} numberOfLines={1}>
                            {senderUsername}
                        </Text>
                    )}
    
                    {/* 4. Bong bóng nội dung */}
                    <View style={[
                        styles.bubble, 
                        isMe ? styles.bgMe : styles.bgOther,
                        (type === 'image' || type === 'IMAGE') && { backgroundColor: 'transparent', padding: 0 }
                    ]}>
                        {renderContent()}
                    </View>
                </View>
            </View>
        </View>
    );
};

// --- STYLES LIÊN QUAN ĐẾN BUBBLE ---
const styles = StyleSheet.create({
    bubbleWrapper: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 2 },
    bubbleLeft: { justifyContent: 'flex-start' },
    bubbleRight: { justifyContent: 'flex-end' },
    bubble: { minWidth: 30, padding: 10, borderRadius: 18 },
    bgMe: { backgroundColor: COLORS.messageMe },
    bgOther: { backgroundColor: COLORS.messageOther },
    msgText: { fontSize: 16 },
    textMe: { color: '#fff' },
    textOther: { color: '#000' },
    avatarContainer: { width: 35, marginRight: 5 },
    smallAvatar: { width: 28, height: 28, borderRadius: 14 },
    smallAvatarPlaceholder: { width: 28 },
    timeContainer: { alignItems: 'center', marginVertical: 15 },
    centerTimeText: { fontSize: 12, color: '#888', backgroundColor: '#f0f0f0', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
    imageMessage: { width: 200, height: 200, borderRadius: 15, backgroundColor: '#f0f0f0' },
    videoContainer: { position: 'relative', borderRadius: 15, overflow: 'hidden' },
    videoThumbnail: { width: 250, height: 150, borderRadius: 15 },
    playIcon: { position: 'absolute', top: '50%', left: '50%', transform: [{ translateX: -25 }, { translateY: -25 }] },
    fileBubble: { flexDirection: 'row', alignItems: 'center', padding: 5, borderRadius: 18, maxWidth: 280 },
    fileIconBg: { backgroundColor: '#f0f0f0', padding: 8, borderRadius: 12 },
    fileName: { fontWeight: '600', fontSize: 15 },
    fileHint: { fontSize: 11, marginTop: 2 },
    senderNameText: {
        fontSize: 11,
        color: COLORS.gray,
        marginBottom: 2,
        marginLeft: 2
    },
    // 🔥 Style mới cho Call Bubble
    callContainer: {
        minWidth: 180,
        padding: 5
    },
    callIconBox: {
        padding: 10,
        borderRadius: 20,
    },
    callTitle: {
        fontWeight: 'bold',
        fontSize: 15,
        marginBottom: 2
    },
    callDuration: {
        fontSize: 13,
    }
});
