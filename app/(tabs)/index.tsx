import { Button, Text, View } from 'react-native';
import { useAuth } from '../../src/context/AuthContext';

export default function TabIndex() {
    const { logout } = useAuth();

    return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <Text>Đây là màn hình Inbox (Sau khi Login)</Text>
            <Button title="Đăng xuất thử" onPress={logout} />
        </View>
    );
}