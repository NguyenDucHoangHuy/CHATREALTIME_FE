import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authApi } from '../../src/api/authApi';
import { CustomButton } from '../../src/components/CustomButton';
import { EditProfileModal } from '../../src/components/profile/EditProfileModal';
import { COLORS } from '../../src/constants/AppConfigs';
import { useAuth } from '../../src/context/AuthContext';
import { showAlert, showConfirm } from "../../src/utils/alert";

export default function ProfileScreen() {
    const { logout } = useAuth();
    const [profile, setProfile] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    const [isEditModalVisible, setEditModalVisible] = useState(false);

    // State quản lý Xem thêm thông tin (Mũi tên sổ xuống)
    const [isExpanded, setIsExpanded] = useState(false);


    // Callback khi update thành công
    const handleUpdateSuccess = () => {
        fetchProfile(); // Load lại data mới
    };
    
    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        try {
            // Gọi API /auth/me
            const data = await authApi.getMe();
            setProfile(data);
        } catch (error) {
            showAlert('Lỗi', 'Không thể tải thông tin cá nhân');
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        showConfirm({
            title: "Đăng xuất",
            message: "Bạn có chắc chắn muốn đăng xuất?",
            onConfirm: logout
        });
    };

    // --- Helper Format ---
    const formatDate = (dateString: string) => {
        if (!dateString) return 'Chưa cập nhật';
        const date = new Date(dateString);
        return `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`;
    };

    const formatGender = (gender: string) => {
        if (gender === 'male') return 'Nam';
        if (gender === 'female') return 'Nữ';
        return 'Khác';
    };

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Cá nhân</Text>
            </View>

            <View style={styles.content}>
                {/* Avatar & Name */}
                <View style={styles.profileCard}>
                    <Image 
                        source={{ uri: profile?.avatarUrl || 'https://i.pravatar.cc/150?img=3' }} 
                        style={styles.avatar} 
                    />
                    <Text style={styles.name}>{profile?.username || 'Người dùng'}</Text>
                    <Text style={styles.email}>{profile?.email}</Text>
                    <View style={styles.badge}>
                        <View style={[styles.onlineDot, { backgroundColor: profile?.onlineStatus === 'online' ? COLORS.online : COLORS.gray }]} />
                        <Text style={styles.statusText}>
                            {profile?.onlineStatus === 'online' ? 'Đang hoạt động' : 'Ngoại tuyến'}
                        </Text>
                    </View>
                {/* --- EXPANDABLE DETAILS SECTION --- */}
                    {isExpanded && (
                        <View style={styles.detailsContainer}>
                            <View style={styles.divider} />
                            
                            <DetailRow label="Số điện thoại" value={profile?.phoneNumber || 'Chưa cập nhật'} />
                            <DetailRow label="Giới tính" value={formatGender(profile?.gender)} />
                            <DetailRow label="Ngày sinh" value={formatDate(profile?.dateOfBirth)} />
                        </View>
                    )}

                    {/* --- TOGGLE BUTTON (Mũi tên) --- */}
                    <TouchableOpacity 
                        style={styles.expandBtn} 
                        onPress={() => setIsExpanded(!isExpanded)}
                    >
                        <Ionicons 
                            name={isExpanded ? "chevron-up" : "chevron-down"} 
                            size={24} 
                            color={COLORS.gray} 
                        />
                    </TouchableOpacity>
                </View>
               {/* Actions */}
                <View style={styles.actionSection}>
                    {/* Bấm nút này mở Modal */}
                    <CustomButton 
                        title="Chỉnh sửa thông tin" 
                        onPress={() => setEditModalVisible(true)} 
                        type="SECONDARY" 
                    />
                    <View style={{ height: 10 }} />
                    <CustomButton title="Đăng xuất" onPress={handleLogout} />
                </View>
            </View>

            {/* --- MODAL EDIT --- */}
            <EditProfileModal 
                visible={isEditModalVisible}
                onClose={() => setEditModalVisible(false)}
                userData={profile}
                onUpdateSuccess={handleUpdateSuccess}
            />
        </SafeAreaView>
    );
}

    // Component con để render từng dòng thông tin cho gọn
    const DetailRow = ({ label, value }: { label: string, value: string }) => (
        <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>{label}:</Text>
            <Text style={styles.detailValue}>{value}</Text>
        </View>
    );

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f5f5' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: {
        padding: 20,
        backgroundColor: COLORS.white,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    headerTitle: { fontSize: 24, fontWeight: 'bold', color: COLORS.text },
    content: { padding: 20 },
    profileCard: {
        backgroundColor: COLORS.white,
        borderRadius: 15,
        padding: 20,
        alignItems: 'center',
        marginBottom: 20,
        elevation: 2, // Shadow cho Android
        shadowColor: '#000', // Shadow cho iOS
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    avatar: { width: 100, height: 100, borderRadius: 50, marginBottom: 15 },
    name: { fontSize: 22, fontWeight: 'bold', marginBottom: 5 },
    email: { fontSize: 16, color: COLORS.gray, marginBottom: 10 },
    badge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#e8f5e9', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
    onlineDot: { width: 8, height: 8, borderRadius: 4, marginRight: 5 },
    statusText: { color: COLORS.online, fontWeight: '600', fontSize: 12 },
    actionSection: { marginTop: 10 },
    expandBtn: {
        marginTop: 5,
        padding: 5,
    },
    detailsContainer: {
        width: '100%',
        marginTop: 10,
    },
    divider: {
        height: 1,
        backgroundColor: '#f0f0f0',
        width: '100%',
        marginBottom: 15,
    },
    detailRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 10,
        width: '100%',
    },
    detailLabel: {
        color: COLORS.gray,
        fontSize: 14,
    },
    detailValue: {
        color: COLORS.text,
        fontSize: 14,
        fontWeight: '500',
    },

   
});