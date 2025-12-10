import DateTimePicker from "@react-native-community/datetimepicker";
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { authApi } from '../../src/api/authApi';
import { CustomButton } from '../../src/components/CustomButton';
import { CustomInput } from '../../src/components/CustomInput';
import { COLORS } from '../../src/constants/AppConfigs';
import { useAuth } from '../../src/context/AuthContext';
import { showAlert } from "../../src/utils/alert";


export default function RegisterScreen() {
    const router = useRouter();
    const { setTokens } = useAuth();

    const [form, setForm] = useState({
        username: '',
        email: '',
        phoneNumber: '',
        password: '',
        confirmPassword: '',
        gender: 'male',
    });

    const [dateOfBirth, setDateOfBirth] = useState(new Date(2000, 0, 1));
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleChange = (key: string, value: string) => {
        setForm({ ...form, [key]: value });
    };

    const handleRegister = async () => {
        if (!form.username || !form.email || !form.password || !form.phoneNumber) {
            return showAlert("Thiếu thông tin", "Vui lòng điền đầy đủ tất cả các trường.");
        }
        if (form.password !== form.confirmPassword) {
            return showAlert("Lỗi", "Mật khẩu xác nhận không khớp.");
        }

        setLoading(true);
        try {
            const data = await authApi.register({
                username: form.username,
                email: form.email,
                phoneNumber: form.phoneNumber,
                password: form.password,
                gender: form.gender,
                dateOfBirth: dateOfBirth.toISOString().split("T")[0],
            });

            if (data?.accessToken) {
                await setTokens(data.accessToken, data.refreshToken, data.user);
            }

        } catch (error: any) {
            const msg = error.response?.data?.message || "Đăng ký thất bại";
            showAlert("Lỗi", msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            <Text style={styles.title}>Tạo tài khoản</Text>

            <CustomInput
                label="Tên đăng nhập"
                placeholder="nguyenvana"
                value={form.username}
                onChangeText={(t) => handleChange('username', t)}
            />

            <CustomInput
                label="Email"
                placeholder="example@gmail.com"
                value={form.email}
                onChangeText={(t) => handleChange('email', t)}
                keyboardType="email-address"
            />

            <CustomInput
                label="Số điện thoại"
                placeholder="0987..."
                value={form.phoneNumber}
                onChangeText={(t) => handleChange('phoneNumber', t)}
                keyboardType="phone-pad"
            />

            {/* Gender Selector */}
            <Text style={styles.label}>Giới tính</Text>
            <View style={styles.genderContainer}>
                {["male", "female"].map((g) => (
                    <TouchableOpacity
                        key={g}
                        style={[
                            styles.genderButton,
                            form.gender === g && styles.genderSelected,
                        ]}
                        onPress={() => handleChange("gender", g)}
                    >
                        <Text
                            style={[
                                styles.genderText,
                                form.gender === g && styles.genderTextSelected,
                            ]}
                        >
                            {g === "male" ? "Nam" :  "Nữ"}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/* Date Picker */}
            <Text style={styles.label}>Ngày sinh</Text>
            {Platform.OS === "web" ? (
                // ⭐ Web dùng input HTML
                <input
                    type="date"
                    value={dateOfBirth.toISOString().split("T")[0]}
                    onChange={(e) => setDateOfBirth(new Date(e.target.value))}
                    style={{
                        padding: 12,
                        borderWidth: 1,
                        borderColor: "#ccc",
                        borderRadius: 8,
                        width: "100%",
                        fontSize: 16,
                    }}
                />
            ) : (
                // ⭐ Mobile dùng DateTimePicker
                <>
                    <TouchableOpacity
                        style={styles.dateBox}
                        onPress={() => setShowDatePicker(true)}
                    >
                        <Text style={styles.dateText}>
                            {dateOfBirth.toISOString().split("T")[0]}
                        </Text>
                    </TouchableOpacity>

                    {showDatePicker && (
                        <DateTimePicker
                            value={dateOfBirth}
                            mode="date"
                            display={Platform.OS === "ios" ? "spinner" : "default"}
                            onChange={(event, selectedDate) => {
                                setShowDatePicker(false);
                                if (selectedDate) setDateOfBirth(selectedDate);
                            }}
                        />
                    )}
                </>
            )}
            <CustomInput
                label="Mật khẩu"
                placeholder="******"
                value={form.password}
                onChangeText={(t) => handleChange('password', t)}
                secureTextEntry
            />

            <CustomInput
                label="Xác nhận mật khẩu"
                placeholder="******"
                value={form.confirmPassword}
                onChangeText={(t) => handleChange('confirmPassword', t)}
                secureTextEntry
            />

            <CustomButton title="Đăng Ký" onPress={handleRegister} isLoading={loading} />

            <CustomButton
                title="Quay lại Đăng nhập"
                onPress={() => router.back()}
                type="SECONDARY"
            />
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.white },
    content: { padding: 20, paddingTop: 50 },
    title: {
        fontSize: 28,
        fontWeight: "bold",
        color: COLORS.primary,
        marginBottom: 30,
        textAlign: "center",
    },
    label: {
        fontSize: 16,
        marginBottom: 6,
        fontWeight: "600",
    },
    genderContainer: {
        flexDirection: "row",
        gap: 10,
        marginBottom: 20,
    },
    genderButton: {
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 8,
        backgroundColor: "#f1f1f1",
    },
    genderSelected: {
        backgroundColor: COLORS.primary,
    },
    genderText: {
        fontSize: 16,
    },
    genderTextSelected: {
        color: COLORS.white,
        fontWeight: "bold",
    },
    dateBox: {
        padding: 12,
        backgroundColor: "#f1f1f1",
        borderRadius: 8,
        marginBottom: 20,
    },
    dateText: {
        fontSize: 16,
    },
});
