import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authApi } from '../../src/api/authApi';
import { CustomButton } from '../../src/components/CustomButton';
import { COLORS } from '../../src/constants/AppConfigs';
import { useAuth } from '../../src/context/AuthContext';
import { showConfirm } from "../../src/utils/alert";

export default function ProfileScreen() {
    const { logout } = useAuth();
    const [profile, setProfile] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        try {
            // Gọi API /auth/me
            const data = await authApi.getMe();
            setProfile(data);
        } catch (error) {
            Alert.alert('Lỗi', 'Không thể tải thông tin cá nhân');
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
                </View>

                {/* Actions */}
                <View style={styles.actionSection}>
                    <CustomButton title="Chỉnh sửa thông tin" onPress={() => {}} type="SECONDARY" />
                    <View style={{ height: 10 }} />
                    <CustomButton title="Đăng xuất" onPress={handleLogout} />
                </View>
            </View>
        </SafeAreaView>
    );
}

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
});