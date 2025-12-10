import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator, FlatList, Image, ScrollView,
    StyleSheet, Text, TextInput, TouchableOpacity, View
} from 'react-native';
import { conversationApi } from '../../api/conversationApi';
import { friendApi } from '../../api/friendApi';
import { COLORS } from '../../constants/AppConfigs';
import { useAuth } from '../../context/AuthContext';
import { showAlert } from '../../utils/alert';

interface Props {
    onCancel: () => void;
    onGroupCreated: (newConversation: any) => void;
}

export const CreateGroupContent = ({ onCancel, onGroupCreated }: Props) => {
    const { user } = useAuth();

    const [friends, setFriends] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [creating, setCreating] = useState(false);
    const [searchText, setSearchText] = useState('');
    const [selectedUsers, setSelectedUsers] = useState<any[]>([]);

    useEffect(() => {
        loadFriends();
    }, []);

    const loadFriends = async () => {
        setLoading(true);
        try {
            const data = await friendApi.getList();
            setFriends(data);
        } catch (e) { console.log(e); } 
        finally { setLoading(false); }
    };

    const toggleSelect = (user: any) => {
        const exists = selectedUsers.find(u => u.userId === user.userId);
        if (exists) {
            setSelectedUsers(prev => prev.filter(u => u.userId !== user.userId));
        } else {
            setSelectedUsers(prev => [...prev, user]);
        }
    };

    const handleCreateGroup = async () => {
        if (selectedUsers.length < 2) return;
        setCreating(true);
        try {
            // 3. LOGIC TẠO TÊN MỚI: [Tên mình] + [Tên bạn bè]
            
            // Tạo mảng chứa tên mình đầu tiên, sau đó là tên các bạn đã chọn
            const allNames = [user.username, ...selectedUsers.map(u => u.username)];
            
            // Lấy 3 tên đầu để hiển thị
            const displayNames = allNames.slice(0, 3).join(", ");
            
            // Nếu tổng số người > 3 thì thêm dấu "..."
            const groupName = allNames.length > 3 ? `${displayNames}...` : displayNames;

            const memberIds = selectedUsers.map(u => u.userId);

            const newGroup = await conversationApi.createGroup(groupName, memberIds);
            
            onGroupCreated(newGroup);
        } catch (error) {
            showAlert("Lỗi", "Không thể tạo nhóm");
        } finally {
            setCreating(false);
        }
    };

    const filteredFriends = friends.filter(f => 
        f.username.toLowerCase().includes(searchText.toLowerCase())
    );

    const renderFriendItem = ({ item }: { item: any }) => {
        const isSelected = selectedUsers.find(u => u.userId === item.userId);
        return (
            <TouchableOpacity style={styles.friendItem} onPress={() => toggleSelect(item)}>
                <Image source={{ uri: item.avatarUrl || 'https://i.pravatar.cc/150' }} style={styles.avatar} />
                <View style={styles.friendInfo}>
                    <Text style={styles.friendName}>{item.username}</Text>
                </View>
                <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                    {isSelected && <Ionicons name="checkmark" size={16} color="white" />}
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={onCancel}>
                    <Text style={styles.cancelText}>Hủy</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Nhóm mới</Text>
                <TouchableOpacity 
                    disabled={selectedUsers.length < 2 || creating} 
                    onPress={handleCreateGroup}
                >
                    <Text style={[styles.createText, (selectedUsers.length < 2) && styles.disabledText]}>
                        {creating ? 'Đang tạo...' : 'Tạo'}
                    </Text>
                </TouchableOpacity>
            </View>

            {/* Search */}
            <View style={styles.searchContainer}>
                <Text style={styles.labelTo}>Đến:</Text>
                <TextInput 
                    style={styles.searchInput}
                    placeholder="Tìm kiếm"
                    value={searchText}
                    onChangeText={setSearchText}
                />
            </View>

            {/* Selected Chips */}
            {selectedUsers.length > 0 && (
                <View style={styles.selectedContainer}>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        {selectedUsers.map(user => (
                            <View key={user.userId} style={styles.selectedChip}>
                                <View style={styles.selectedAvatarContainer}>
                                    <Image source={{ uri: user.avatarUrl || 'https://i.pravatar.cc/150' }} style={styles.selectedAvatar} />
                                    <TouchableOpacity style={styles.removeBtn} onPress={() => toggleSelect(user)}>
                                        <Ionicons name="close" size={12} color="white" />
                                    </TouchableOpacity>
                                </View>
                                <Text style={styles.selectedName} numberOfLines={1}>{user.username}</Text>
                            </View>
                        ))}
                    </ScrollView>
                </View>
            )}

            {/* List */}
            <Text style={styles.sectionTitle}>Gợi ý</Text>
            {loading ? (
                <ActivityIndicator color={COLORS.primary} style={{ marginTop: 20 }} />
            ) : (
                <FlatList
                    data={filteredFriends}
                    keyExtractor={item => item.userId.toString()}
                    renderItem={renderFriendItem}
                    contentContainerStyle={{ paddingBottom: 20 }}
                />
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15, borderBottomWidth: 1, borderColor: '#eee' },
    headerTitle: { fontSize: 18, fontWeight: 'bold' },
    cancelText: { fontSize: 16, color: COLORS.text },
    createText: { fontSize: 16, fontWeight: 'bold', color: COLORS.primary },
    disabledText: { color: COLORS.gray },
    searchContainer: { flexDirection: 'row', alignItems: 'center', padding: 15, borderBottomWidth: 1, borderColor: '#f0f0f0', backgroundColor: '#fff' },
    labelTo: { fontSize: 16, color: COLORS.gray, marginRight: 10 },
    searchInput: { flex: 1, fontSize: 16, height: 38, paddingVertical: 0 },
    selectedContainer: { paddingVertical: 10, borderBottomWidth: 1, borderColor: '#f0f0f0' },
    selectedChip: { alignItems: 'center', marginHorizontal: 8, width: 60 },
    selectedAvatarContainer: { position: 'relative' },
    selectedAvatar: { width: 50, height: 50, borderRadius: 25 },
    removeBtn: { position: 'absolute', top: 0, right: 0, backgroundColor: COLORS.gray, borderRadius: 10, width: 20, height: 20, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#fff' },
    selectedName: { fontSize: 11, marginTop: 4, textAlign: 'center' },
    sectionTitle: { fontSize: 14, fontWeight: '600', color: COLORS.gray, padding: 15, paddingBottom: 5 },
    friendItem: { flexDirection: 'row', alignItems: 'center', padding: 12, paddingHorizontal: 15 },
    avatar: { width: 44, height: 44, borderRadius: 22 },
    friendInfo: { flex: 1, marginLeft: 12 },
    friendName: { fontSize: 16, fontWeight: '500' },
    checkbox: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: COLORS.gray, justifyContent: 'center', alignItems: 'center' },
    checkboxSelected: { backgroundColor: COLORS.primary, borderColor: COLORS.primary }
});