import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator, Image, Modal, ScrollView,
    StyleSheet, Text, TextInput, TouchableOpacity, View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { conversationApi } from '../../src/api/conversationApi';
import { fileApi } from '../../src/api/fileApi';
import { COLORS } from '../../src/constants/AppConfigs';
import { showAlert, showConfirm } from '../../src/utils/alert';

export default function ConversationInfoScreen() {
    const router = useRouter();
    const { conversationId } = useLocalSearchParams();
    
    const [info, setInfo] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    
    // State riêng cho Group (Đổi tên)
    const [isNameModalVisible, setNameModalVisible] = useState(false);
    const [newName, setNewName] = useState('');

    useEffect(() => {
        if (conversationId) loadInfo();
    }, [conversationId]);

    const loadInfo = async () => {
        try {
            const data = await conversationApi.getDetails(Number(conversationId));
            setInfo(data);
            setNewName(data.displayName || '');
        } catch (e) {
            showAlert("Lỗi", "Không thể tải thông tin");
        } finally {
            setLoading(false);
        }
    };

    // --- LOGIC GROUP: ĐỔI ẢNH ---
    const handleChangeGroupAvatar = async () => {
        try {
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.8,
            });

            if (!result.canceled) {
                setLoading(true);
                const newAvatarUrl = await fileApi.uploadFile(result.assets[0].uri);
                
                await conversationApi.updateGroupInfo(Number(conversationId), {
                    groupAvatarUrl: newAvatarUrl
                });

                setInfo((prev: any) => ({ ...prev, displayAvatarUrl: newAvatarUrl }));
                showAlert("Thành công", "Đã cập nhật ảnh nhóm");
            }
        } catch (e) {
            showAlert("Lỗi", "Không thể đổi ảnh");
        } finally {
            setLoading(false);
        }
    };

    // --- LOGIC GROUP: ĐỔI TÊN ---
    const handleSaveGroupName = async () => {
        if (!newName.trim()) return;
        try {
            setLoading(true);
            await conversationApi.updateGroupInfo(Number(conversationId), {
                groupName: newName
            });
            setInfo((prev: any) => ({ ...prev, displayName: newName }));
            setNameModalVisible(false);
            showAlert("Thành công", "Đã đổi tên nhóm");
        } catch (e) {
            showAlert("Lỗi", "Không thể đổi tên");
        } finally {
            setLoading(false);
        }
    };

    // --- RENDER GIAO DIỆN ---

    if (loading && !info) {
        return <ActivityIndicator size="large" color={COLORS.primary} style={styles.center} />;
    }

    // Kiểm tra loại hội thoại
    const isGroup = info?.type === 'group' || info?.type === 'GROUP';

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()}>
                    <Ionicons name="arrow-back" size={24} color="black" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>
                    {isGroup ? 'Thông tin nhóm' : 'Thông tin hội thoại'}
                </Text>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                
                {/* --- PHẦN 1: HEADER INFO (Avatar & Name) --- */}
                <View style={styles.profileSection}>
                    {/* Avatar: Nếu là Group thì bấm đổi được, 1-1 thì chỉ xem */}
                    <TouchableOpacity 
                        onPress={isGroup ? handleChangeGroupAvatar : undefined} 
                        style={styles.avatarContainer}
                        activeOpacity={isGroup ? 0.7 : 1}
                    >
                        <Image 
                            source={{ uri: info?.displayAvatarUrl || 'https://i.pravatar.cc/150' }} 
                            style={styles.avatar} 
                        />
                        {/* Chỉ hiện icon camera nếu là Group */}
                        {isGroup && (
                            <View style={styles.cameraIcon}>
                                <Ionicons name="camera" size={18} color="white" />
                            </View>
                        )}
                    </TouchableOpacity>

                    <View style={styles.nameContainer}>
                        <Text style={styles.nameText}>{info?.displayName}</Text>
                        
                        {/* Chỉ hiện icon sửa tên nếu là Group */}
                        {isGroup && (
                            <TouchableOpacity onPress={() => setNameModalVisible(true)} style={styles.editNameBtn}>
                                <Ionicons name="pencil" size={16} color={COLORS.gray} />
                            </TouchableOpacity>
                        )}
                    </View>
                    
                    {/* Nếu 1-1 thì hiện trạng thái online */}
                    {!isGroup && info?.onlineStatus && (
                        <Text style={{color: COLORS.gray, marginTop: 5}}>
                            {info.onlineStatus === 'online' ? 'Đang hoạt động' : 'Ngoại tuyến'}
                        </Text>
                    )}
                </View>

                {/* --- PHẦN 2: OPTIONS (TÙY THEO LOẠI) --- */}
                
                {/* A. NẾU LÀ GROUP */}
                {isGroup && (
                    <View>
                        <View style={styles.menuSection}>
                            <Text style={styles.sectionHeader}>Thành viên</Text>
                            <TouchableOpacity style={styles.menuItem}>
                                <View style={[styles.iconBox, { backgroundColor: '#e3f2fd' }]}>
                                    <Ionicons name="people" size={22} color={COLORS.primary} />
                                </View>
                                <Text style={styles.menuText}>Xem thành viên</Text>
                                <Ionicons name="chevron-forward" size={20} color={COLORS.gray} />
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.menuItem}>
                                <View style={[styles.iconBox, { backgroundColor: '#e3f2fd' }]}>
                                    <Ionicons name="person-add" size={22} color={COLORS.primary} />
                                </View>
                                <Text style={styles.menuText}>Thêm người vào nhóm</Text>
                                <Ionicons name="chevron-forward" size={20} color={COLORS.gray} />
                            </TouchableOpacity>
                        </View>

                        <View style={[styles.menuSection, { marginTop: 20 }]}>
                            <TouchableOpacity 
                                style={styles.menuItem}
                                onPress={() => showConfirm({ title: "Rời nhóm", message: "Bạn chắc chắn muốn rời nhóm?", onConfirm: () => {} })}
                            >
                                <View style={[styles.iconBox, { backgroundColor: '#ffebee' }]}>
                                    <Ionicons name="log-out-outline" size={22} color={COLORS.danger} />
                                </View>
                                <Text style={[styles.menuText, { color: COLORS.danger }]}>Rời nhóm</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                )}

                {/* B. NẾU LÀ ONE-TO-ONE */}
                {!isGroup && (
                    <View style={styles.menuSection}>
                        <Text style={styles.sectionHeader}>Tùy chọn</Text>
                        
                        <TouchableOpacity style={styles.menuItem}>
                            <View style={[styles.iconBox, { backgroundColor: '#f5f5f5' }]}>
                                <Ionicons name="person-circle-outline" size={22} color="#333" />
                            </View>
                            <Text style={styles.menuText}>Xem trang cá nhân</Text>
                            <Ionicons name="chevron-forward" size={20} color={COLORS.gray} />
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.menuItem}>
                            <View style={[styles.iconBox, { backgroundColor: '#f5f5f5' }]}>
                                <Ionicons name="notifications-off-outline" size={22} color="#333" />
                            </View>
                            <Text style={styles.menuText}>Tắt thông báo</Text>
                            <View style={{flex: 1}} /> 
                            {/* Có thể thêm Switch ở đây */}
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.menuItem}>
                            <View style={[styles.iconBox, { backgroundColor: '#ffebee' }]}>
                                <Ionicons name="ban-outline" size={22} color={COLORS.danger} />
                            </View>
                            <Text style={[styles.menuText, { color: COLORS.danger }]}>Chặn người dùng</Text>
                        </TouchableOpacity>
                        
                        <TouchableOpacity style={styles.menuItem}>
                            <View style={[styles.iconBox, { backgroundColor: '#ffebee' }]}>
                                <Ionicons name="trash-outline" size={22} color={COLORS.danger} />
                            </View>
                            <Text style={[styles.menuText, { color: COLORS.danger }]}>Xóa đoạn chat</Text>
                        </TouchableOpacity>
                    </View>
                )}

            </ScrollView>

            {/* --- Modal Đổi Tên (Chỉ dùng cho Group) --- */}
            <Modal visible={isNameModalVisible} transparent animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Đổi tên nhóm</Text>
                        <TextInput 
                            style={styles.modalInput}
                            value={newName}
                            onChangeText={setNewName}
                            placeholder="Nhập tên nhóm mới"
                            autoFocus
                        />
                        <View style={styles.modalActions}>
                            <TouchableOpacity onPress={() => setNameModalVisible(false)}>
                                <Text style={styles.modalCancel}>Hủy</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={handleSaveGroupName}>
                                <Text style={styles.modalSave}>Lưu</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f5f5' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 15, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#eee' },
    headerTitle: { fontSize: 18, fontWeight: 'bold' },
    content: { paddingBottom: 30 },

    // Profile Section
    profileSection: { alignItems: 'center', backgroundColor: '#fff', paddingVertical: 30, marginBottom: 15 },
    avatarContainer: { position: 'relative', marginBottom: 15 },
    avatar: { width: 100, height: 100, borderRadius: 50 },
    cameraIcon: { position: 'absolute', bottom: 0, right: 0, backgroundColor: COLORS.gray, padding: 6, borderRadius: 20, borderWidth: 2, borderColor: '#fff' },
    nameContainer: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    nameText: { fontSize: 17, fontWeight: 'bold', textAlign: 'center' },
    editNameBtn: { padding: 5, backgroundColor: '#f0f0f0', borderRadius: 15 },

    // Menu Section
    menuSection: { backgroundColor: '#fff', paddingVertical: 5 },
    sectionHeader: { fontSize: 14, color: COLORS.gray, padding: 15, paddingBottom: 5, fontWeight: '600' },
    menuItem: { flexDirection: 'row', alignItems: 'center', padding: 15, borderBottomWidth: 1, borderColor: '#f9f9f9' },
    iconBox: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
    menuText: { flex: 1, fontSize: 16, fontWeight: '500' },

    // Modal
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
    modalContent: { backgroundColor: '#fff', width: '80%', padding: 20, borderRadius: 15 },
    modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15 },
    modalInput: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 10, fontSize: 16, marginBottom: 20 },
    modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 20 },
    modalCancel: { fontSize: 16, color: COLORS.gray, fontWeight: '600' },
    modalSave: { fontSize: 16, color: COLORS.primary, fontWeight: 'bold' }
});