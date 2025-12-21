import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Image,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput, TouchableOpacity,
    View
} from 'react-native';
import { fileApi } from '../../api/fileApi';
import { userApi } from '../../api/userApi';
import { COLORS } from '../../constants/AppConfigs';
import { showAlert } from '../../utils/alert';

interface Props {
    visible: boolean;
    onClose: () => void;
    userData: any;
    onUpdateSuccess: () => void;
}

export const EditProfileModal = ({ visible, onClose, userData, onUpdateSuccess }: Props) => {
    const [loading, setLoading] = useState(false);
    
    // Form State
    const [username, setUsername] = useState('');
    const [gender, setGender] = useState(''); 
    const [dob, setDob] = useState(new Date());
    const [avatar, setAvatar] = useState<string | null>(null); // URI ảnh mới (nếu có)
    const [showDatePicker, setShowDatePicker] = useState(false);

    // Load dữ liệu ban đầu khi mở Modal
    useEffect(() => {
        if (userData && visible) {
            setUsername(userData.username || '');
            setGender(userData.gender || 'male');
            if (userData.dateOfBirth) {
                setDob(new Date(userData.dateOfBirth));
            }
            setAvatar(null); // Reset ảnh mới chọn
        }
    }, [userData, visible]);

    // 1. Xử lý Chọn Ảnh
    const handlePickImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1], // Cắt hình vuông
            quality: 0.8,
        });

        if (!result.canceled) {
            setAvatar(result.assets[0].uri);
        }
    };

    // 2. Xử lý Lưu thông tin
    const handleSave = async () => {
        setLoading(true);
        try {
            let finalAvatarUrl = userData.avatarUrl;

            // Nếu có chọn ảnh mới -> Upload lên Cloudinary trước
            if (avatar) {
                // Dùng hàm uploadFile có sẵn của bạn
                // Tự động tạo tên file
                finalAvatarUrl = await fileApi.uploadFile(avatar);
            }

            // Gửi API update
            const updateData = {
                username,
                gender,
                dateOfBirth: dob.toISOString(), // Chuyển Date sang String chuẩn ISO
                avatarUrl: finalAvatarUrl
            };

            await userApi.updateProfile(updateData);
            
            showAlert("Thành công", "Cập nhật hồ sơ thành công!");
            onUpdateSuccess(); // Reload lại dữ liệu ở màn hình cha
            onClose();

        } catch (error) {
            console.log(error);
            showAlert("Lỗi", "Không thể cập nhật hồ sơ");
        } finally {
            setLoading(false);
        }
    };

    // Helper render giới tính
    const GenderOption = ({ value, label }: { value: string, label: string }) => (
        <TouchableOpacity 
            style={[styles.genderBtn, gender === value && styles.genderBtnSelected]} 
            onPress={() => setGender(value)}
        >
            <Text style={[styles.genderText, gender === value && styles.genderTextSelected]}>
                {label}
            </Text>
        </TouchableOpacity>
    );

    // Format ngày hiển thị
    const formatDate = (date: Date) => {
        return `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`;
    };

    return (
        <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
            <View style={styles.container}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={onClose}>
                        <Text style={styles.cancelText}>Hủy</Text>
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Chỉnh sửa hồ sơ</Text>
                    <TouchableOpacity onPress={handleSave} disabled={loading}>
                        {loading ? <ActivityIndicator color={COLORS.primary} /> : <Text style={styles.saveText}>Lưu</Text>}
                    </TouchableOpacity>
                </View>

                <ScrollView contentContainerStyle={styles.body}>
                    
                    {/* Avatar Section */}
                    <View style={styles.avatarSection}>
                        <TouchableOpacity onPress={handlePickImage} style={styles.avatarContainer}>
                            <Image 
                                source={{ uri: avatar || userData?.avatarUrl || 'https://i.pravatar.cc/150' }} 
                                style={styles.avatar} 
                            />
                            <View style={styles.cameraIcon}>
                                <Ionicons name="camera" size={20} color="white" />
                            </View>
                        </TouchableOpacity>
                        <Text style={styles.changePhotoText}>Chạm để đổi ảnh</Text>
                    </View>

                    {/* Form Fields */}
                    <View style={styles.formGroup}>
                        <Text style={styles.label}>Tên hiển thị</Text>
                        <TextInput 
                            style={styles.input} 
                            value={username} 
                            onChangeText={setUsername} 
                        />
                    </View>

                    {/* Read-only Fields */}
                    <View style={styles.formGroup}>
                        <Text style={styles.label}>Email</Text>
                        <TextInput 
                            style={[styles.input, styles.inputDisabled]} 
                            value={userData?.email} 
                            editable={false} 
                        />
                    </View>

                    <View style={styles.formGroup}>
                        <Text style={styles.label}>Số điện thoại</Text>
                        <TextInput 
                            style={[styles.input, styles.inputDisabled]} 
                            value={userData?.phoneNumber || 'Chưa cập nhật'} 
                            editable={false} 
                        />
                    </View>

                    {/* Date of Birth */}
                    <View style={styles.formGroup}>
                        <Text style={styles.label}>Ngày sinh</Text>
                        <TouchableOpacity 
                            style={styles.datePickerBtn} 
                            onPress={() => setShowDatePicker(true)}
                        >
                            <Text style={styles.dateText}>{formatDate(dob)}</Text>
                            <Ionicons name="calendar-outline" size={20} color={COLORS.gray} />
                        </TouchableOpacity>
                        
                        {/* Date Picker Component */}
                        {showDatePicker && (
                            <DateTimePicker
                                value={dob}
                                mode="date"
                                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                                onChange={(event, selectedDate) => {
                                    setShowDatePicker(false);
                                    if (selectedDate) setDob(selectedDate);
                                }}
                            />
                        )}
                    </View>

                    {/* Gender */}
                    <View style={styles.formGroup}>
                        <Text style={styles.label}>Giới tính</Text>
                        <View style={styles.genderContainer}>
                            <GenderOption value="male" label="Nam" />
                            <GenderOption value="female" label="Nữ" />
                            <GenderOption value="other" label="Khác" />
                        </View>
                    </View>

                </ScrollView>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15, borderBottomWidth: 1, borderColor: '#eee', marginTop: Platform.OS === 'android' ? 30 : 0 },
    headerTitle: { fontSize: 18, fontWeight: 'bold' },
    cancelText: { fontSize: 16, color: COLORS.gray },
    saveText: { fontSize: 16, fontWeight: 'bold', color: COLORS.primary },
    
    body: { padding: 20 },
    
    // Avatar
    avatarSection: { alignItems: 'center', marginBottom: 30 },
    avatarContainer: { position: 'relative' },
    avatar: { width: 100, height: 100, borderRadius: 50 },
    cameraIcon: { position: 'absolute', bottom: 0, right: 0, backgroundColor: COLORS.primary, padding: 8, borderRadius: 15, borderWidth: 2, borderColor: '#fff' },
    changePhotoText: { marginTop: 10, color: COLORS.primary, fontWeight: '600' },

    // Form
    formGroup: { marginBottom: 20 },
    label: { fontSize: 14, color: COLORS.gray, marginBottom: 8, fontWeight: '500' },
    input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 12, fontSize: 16, color: '#333' },
    inputDisabled: { backgroundColor: '#f5f5f5', color: '#999' },

    // Gender
    genderContainer: { flexDirection: 'row', justifyContent: 'space-between' },
    genderBtn: { flex: 1, padding: 10, borderWidth: 1, borderColor: '#ddd', borderRadius: 10, alignItems: 'center', marginHorizontal: 5 },
    genderBtnSelected: { backgroundColor: '#e6f2ff', borderColor: COLORS.primary },
    genderText: { color: COLORS.gray },
    genderTextSelected: { color: COLORS.primary, fontWeight: 'bold' },

    // Date
    datePickerBtn: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 12 },
    dateText: { fontSize: 16, color: '#333' }
});