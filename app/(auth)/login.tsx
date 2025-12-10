import { Link, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { CustomButton } from '../../src/components/CustomButton';
import { CustomInput } from '../../src/components/CustomInput';
import { COLORS } from '../../src/constants/AppConfigs';
import { useAuth } from '../../src/context/AuthContext';
import { showAlert } from "../../src/utils/alert";

export default function LoginScreen() {
    const [loginIdentifier, setLoginIdentifier] = useState('');
    const [password, setPassword] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    const { login } = useAuth();
    const router = useRouter();

    const handleLogin = async () => {
        if (!loginIdentifier || !password) {
            showAlert('Lỗi', 'Vui lòng nhập đầy đủ thông tin');
            return;
        }

        setIsSubmitting(true);
        const success = await login(loginIdentifier, password);
        setIsSubmitting(false);

        if (success) {
            // AuthContext sẽ tự động chuyển hướng (nhờ useEffect check token)
            // Nhưng ta có thể replace thủ công để chắc chắn
            // router.replace('/(tabs)'); 
        } else {
            showAlert('Đăng nhập thất bại', 'Sai tài khoản hoặc mật khẩu');
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.content}>
                {/* Logo hoặc Tiêu đề */}
                <View style={styles.header}>
                    <Text style={styles.title}>ChatUS</Text>
                    <Text style={styles.subtitle}>Chào mừng bạn quay lại!</Text>
                </View>

                {/* Form */}
                <View style={styles.form}>
                    <CustomInput
                        label="Tài khoản"
                        placeholder="Email, SĐT hoặc Username"
                        value={loginIdentifier}
                        onChangeText={setLoginIdentifier}
                        autoCapitalize="none"
                    />
                    <CustomInput
                        label="Mật khẩu"
                        placeholder="Nhập mật khẩu"
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry
                    />

                    <CustomButton 
                        title="Đăng nhập" 
                        onPress={handleLogin} 
                        isLoading={isSubmitting} 
                    />

                    <Link href="/(auth)/register" asChild>
                        <CustomButton 
                            title="Tạo tài khoản mới" 
                            onPress={() => {}} 
                            type="SECONDARY" 
                        />
                    </Link>
                </View>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.white,
    },
    content: {
        flex: 1,
        padding: 20,
        justifyContent: 'center',
    },
    header: {
        alignItems: 'center',
        marginBottom: 40,
    },
    title: {
        fontSize: 32,
        fontWeight: 'bold',
        color: COLORS.primary,
        marginBottom: 10,
    },
    subtitle: {
        fontSize: 16,
        color: COLORS.gray,
    },
    form: {
        width: '100%',
    },
});