import { ActivityIndicator, View } from 'react-native';
import { COLORS } from '../src/constants/AppConfigs';

export default function Index() {
    // Màn hình này chỉ hiện loading thôi.
    // Việc chuyển hướng đã có AuthContext (trong _layout.tsx) lo rồi.
    return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
            <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
    );
}