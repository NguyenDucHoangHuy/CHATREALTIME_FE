import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator, Alert, FlatList, Image,
    Keyboard, Platform,
    StyleSheet, Text, TextInput, TouchableOpacity, View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { conversationApi } from '../../src/api/conversationApi';
import { friendApi } from '../../src/api/friendApi';
import { searchApi } from '../../src/api/searchApi';
import { COLORS } from '../../src/constants/AppConfigs';

type TabType = 'FRIENDS' | 'INCOMING' | 'OUTGOING';

// 1. Hàm hiển thị thông báo đa nền tảng
export const showAlert = (title: string, message: string) => {
    if (Platform.OS === 'web') {
        window.alert(`${title}\n\n${message}`);
    } else {
        Alert.alert(title, message);
    }
};

export default function FriendsScreen() {
    const router = useRouter();
    
    const [activeTab, setActiveTab] = useState<TabType>('FRIENDS');
    const [isSearching, setIsSearching] = useState(false);
    const [searchText, setSearchText] = useState('');
    const [loading, setLoading] = useState(false);

    // Data States
    const [friends, setFriends] = useState([]);
    const [incomingRequests, setIncomingRequests] = useState([]);
    const [outgoingRequests, setOutgoingRequests] = useState([]);
    const [searchResults, setSearchResults] = useState([]);

    // 2. Map trạng thái quan hệ để tra cứu nhanh khi tìm kiếm
    // Key: userId -> Value: 'FRIEND' | 'INCOMING' | 'OUTGOING'
    const [statusMap, setStatusMap] = useState<Record<number, string>>({});

    // Load dữ liệu ban đầu và mỗi khi chuyển Tab (để refresh)
    useEffect(() => {
        if (!isSearching) {
            loadData();
        }
    }, [activeTab, isSearching]);

    const loadData = async () => {
        setLoading(true);
        try {
            // Gọi song song để lấy toàn bộ dữ liệu quan hệ
            const [friendsData, incomingData, outgoingData] = await Promise.all([
                friendApi.getList(),
                friendApi.getIncomingRequests(),
                friendApi.getOutgoingRequests()
            ]);

            setFriends(friendsData);
            setIncomingRequests(incomingData);
            setOutgoingRequests(outgoingData);

            // Xây dựng Map trạng thái
            const newMap: Record<number, string> = {};
            friendsData.forEach((u: any) => newMap[u.userId] = 'FRIEND');
            
            // API Incoming/Outgoing trả về object lồng hoặc UserDTO tùy backend
            // Ta xử lý linh hoạt
            incomingData.forEach((item: any) => {
                const u = item.requesterInfo || item; 
                if (u && u.userId) newMap[u.userId] = 'INCOMING';
            });
            outgoingData.forEach((item: any) => {
                const u = item.requesterInfo || item; 
                if (u && u.userId) newMap[u.userId] = 'OUTGOING';
            });
            
            setStatusMap(newMap);

        } catch (e) {
            console.log(e);
        } finally {
            setLoading(false);
        }
    };

    // Xử lý tìm kiếm
    const handleSearch = async () => {
        if (!searchText.trim()) return;
        setLoading(true);
        try {
            const results = await searchApi.searchUsers(searchText);
            setSearchResults(results);
        } catch (e) {
            setSearchResults([]);
        } finally {
            setLoading(false);
        }
    };

    const handleCancelSearch = () => {
        setIsSearching(false);
        setSearchText('');
        setSearchResults([]);
        Keyboard.dismiss();
        loadData(); // Reload lại data mới nhất khi thoát tìm kiếm
    };

    // --- Các hành động ---
    const handleMessage = async (userId: number) => {
        try {
            const conversation = await conversationApi.openOneToOne(userId);
            // 2. Chuyển hướng kèm theo dữ liệu (Params)
            router.push({
                pathname: "/chat/[id]",
                params: {
                    id: conversation.conversationId,
                    displayName: conversation.displayName,
                    displayAvatarUrl: conversation.displayAvatarUrl,
                    // Truyền trạng thái online để bên kia hiển thị ngay
                    onlineStatus: conversation.onlineStatus || 'offline',
                    // Chuyển Date sang string để truyền an toàn
                    lastSeen: conversation.lastSeen ? conversation.lastSeen.toString() : ''
                }
            });
        } catch (e) { showAlert("Lỗi", "Không thể nhắn tin"); }
    };

    const handleSendRequest = async (userId: number) => {
        try { 
            await friendApi.sendRequest(userId); 
            showAlert("Thành công", "Đã gửi lời mời"); 
            // Cập nhật UI ngay lập tức (Optimistic Update)
            setStatusMap(prev => ({ ...prev, [userId]: 'OUTGOING' }));
        } 
        catch (e) { showAlert("Lỗi", "Không thể gửi"); }
    };

    const handleAccept = async (userId: number) => {
        try { 
            await friendApi.acceptRequest(userId); 
            // Nếu đang ở tab INCOMING thì reload list
            if (activeTab === 'INCOMING') loadData();
            else setStatusMap(prev => ({ ...prev, [userId]: 'FRIEND' }));
        } 
        catch (e) { showAlert("Lỗi", "Thất bại"); }
    };

    const handleDecline = async (userId: number) => {
        try { 
            await friendApi.declineRequest(userId); 
            if (activeTab === 'INCOMING') loadData();
            else setStatusMap(prev => {
                const next = { ...prev };
                delete next[userId];
                return next;
            });
        } 
        catch (e) { showAlert("Lỗi", "Thất bại"); }
    };

    const handleCancelRequest = async (userId: number) => {
        try { 
            await friendApi.cancelRequest(userId); 
            showAlert("Thành công", "Đã hủy lời mời");
            if (activeTab === 'OUTGOING') loadData();
            else setStatusMap(prev => {
                const next = { ...prev };
                delete next[userId];
                return next;
            });
        } 
        catch (e) { showAlert("Lỗi", "Thất bại"); }
    };

    // --- Render Item ---
    const renderItem = ({ item }: { item: any }) => {
        // Lấy thông tin user (xử lý trường hợp object lồng trong API requests)
        const user = item.requesterInfo || item;
        const userId = user.userId;
        let buttons;

        // 3. Logic hiển thị nút bấm thông minh dựa trên statusMap
        if (isSearching) {
            const relationship = statusMap[userId];

            if (relationship === 'FRIEND') {
                buttons = (
                    <TouchableOpacity style={styles.iconBtn} onPress={() => handleMessage(userId)}>
                        <Ionicons name="chatbubble-ellipses" size={24} color={COLORS.primary} />
                    </TouchableOpacity>
                );
            } else if (relationship === 'OUTGOING') {
                buttons = (
                    <TouchableOpacity style={[styles.btnSmall, styles.btnDecline]} onPress={() => handleCancelRequest(userId)}>
                        <Text style={{ color: '#000', fontSize: 12 }}>Đã gửi (Hủy lời mời)</Text>
                    </TouchableOpacity>
                );
            } else if (relationship === 'INCOMING') {
                buttons = (
                    <View style={{flexDirection: 'row', gap: 10}}>
                        <TouchableOpacity style={[styles.btnSmall, styles.btnAccept]} onPress={() => handleAccept(userId)}>
                            <Text style={{ color: '#fff', fontSize: 12, fontWeight: 'bold' }}>Chấp nhận</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.btnSmall, styles.btnDecline]} onPress={() => handleDecline(userId)}>
                            <Text style={{ color: '#000', fontSize: 12 }}>Xóa</Text>
                        </TouchableOpacity>
                    </View>
                );
            } else {
                // Chưa có quan hệ -> Nút Thêm bạn
                buttons = (
                    <TouchableOpacity style={styles.iconBtn} onPress={() => handleSendRequest(userId)}>
                        <Ionicons name="person-add" size={20} color={COLORS.primary} />
                    </TouchableOpacity>
                );
            }
        } 
        // Logic cho các Tab quản lý (FRIENDS, INCOMING, OUTGOING)
        else if (activeTab === 'FRIENDS') {
            buttons = (
                <TouchableOpacity style={styles.iconBtn} onPress={() => handleMessage(userId)}>
                    <Ionicons name="chatbubble-ellipses" size={24} color={COLORS.primary} />
                </TouchableOpacity>
            );
        } 
        else if (activeTab === 'INCOMING') {
            return (
                <View style={styles.userItem}>
                    <Image source={{ uri: user.avatarUrl || 'https://i.pravatar.cc/150' }} style={styles.avatar} />
                    <View style={styles.userInfo}>
                        <Text style={styles.userName}>{user.username}</Text>
                        <Text style={styles.subText}>Gửi lời mời kết bạn</Text>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                        <TouchableOpacity style={[styles.btnSmall, styles.btnAccept]} onPress={() => handleAccept(userId)}>
                            <Text style={{ color: '#fff', fontWeight: 'bold' }}>Chấp nhận</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.btnSmall, styles.btnDecline]} onPress={() => handleDecline(userId)}>
                            <Text style={{ color: '#000' }}>Xóa</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            );
        } 
        else if (activeTab === 'OUTGOING') {
            return (
                <View style={styles.userItem}>
                    <Image source={{ uri: user.avatarUrl || 'https://i.pravatar.cc/150' }} style={styles.avatar} />
                    <View style={styles.userInfo}>
                        <Text style={styles.userName}>{user.username}</Text>
                        <Text style={styles.subText}>Đã gửi lời mời</Text>
                    </View>
                    <TouchableOpacity style={[styles.btnSmall, styles.btnDecline]} onPress={() => handleCancelRequest(userId)}>
                        <Text style={{ color: '#000' }}>Hủy</Text>
                    </TouchableOpacity>
                </View>
            );
        }

        // Render View mặc định (Cho Friend và Search Result)
        return (
            <View style={styles.userItem}>
                <Image source={{ uri: user.avatarUrl || 'https://i.pravatar.cc/150' }} style={styles.avatar} />
                <View style={styles.userInfo}>
                    <Text style={styles.userName}>{user.username}</Text>
                    {/* Hiển thị status text nếu đang tìm kiếm */}
                    {isSearching && statusMap[userId] === 'FRIEND' && <Text style={styles.subText}>Bạn bè</Text>}
                    {isSearching && statusMap[userId] === 'OUTGOING' && <Text style={styles.subText}>Đã gửi lời mời</Text>}
                    {isSearching && statusMap[userId] === 'INCOMING' && <Text style={styles.subText}>Gửi lời mời kết bạn</Text>}
                    {/* Chỉ hiện Online status nếu là bạn bè và không đang tìm kiếm */}
                    {!isSearching && user.onlineStatus === 'online' && <Text style={styles.onlineText}>Đang hoạt động</Text>}
                </View>
                <View style={styles.actions}>
                    {buttons}
                </View>
            </View>
        );
    };

    // Chọn data list
    const getData = () => {
        if (isSearching) return searchResults;
        switch (activeTab) {
            case 'FRIENDS': return friends;
            case 'INCOMING': return incomingRequests;
            case 'OUTGOING': return outgoingRequests;
            default: return [];
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                {!isSearching && <Text style={styles.title}>Danh bạ</Text>}
                
                <View style={styles.searchContainer}>
                    <View style={[styles.searchBar, isSearching && styles.searchBarActive]}>
                        <Ionicons name="search" size={20} color={COLORS.gray} />
                        <TextInput 
                            style={styles.input} 
                            placeholder="Tìm bạn bè, người lạ..." 
                            value={searchText}
                            onChangeText={setSearchText}
                            onFocus={() => setIsSearching(true)}
                            onSubmitEditing={handleSearch}
                        />
                    </View>
                    {isSearching && (
                        <TouchableOpacity onPress={handleCancelSearch}>
                            <Text style={styles.cancelText}>Hủy</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            {/* Tabs */}
            {!isSearching && (
                <View style={styles.tabs}>
                    <TouchableOpacity 
                        style={[styles.tabItem, activeTab === 'FRIENDS' && styles.activeTab]} 
                        onPress={() => setActiveTab('FRIENDS')}
                    >
                        <Text style={[styles.tabText, activeTab === 'FRIENDS' && styles.activeTabText]}>Bạn bè</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                        style={[styles.tabItem, activeTab === 'INCOMING' && styles.activeTab]} 
                        onPress={() => setActiveTab('INCOMING')}
                    >
                        <Text style={[styles.tabText, activeTab === 'INCOMING' && styles.activeTabText]}>Lời mời</Text>
                        {incomingRequests.length > 0 && <View style={styles.badge} />}
                    </TouchableOpacity>
                    <TouchableOpacity 
                        style={[styles.tabItem, activeTab === 'OUTGOING' && styles.activeTab]} 
                        onPress={() => setActiveTab('OUTGOING')}
                    >
                        <Text style={[styles.tabText, activeTab === 'OUTGOING' && styles.activeTabText]}>Đã gửi</Text>
                    </TouchableOpacity>
                </View>
            )}

            {/* List */}
            <View style={styles.content}>
                {loading ? (
                    <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 20 }} />
                ) : (
                    <FlatList
                        data={getData()}
                        keyExtractor={(item: any, index) => (item.userId || item.requesterInfo?.userId || index).toString()}
                        renderItem={renderItem}
                        ListEmptyComponent={<Text style={styles.emptyText}>
                            {isSearching ? "Không tìm thấy kết quả" : "Danh sách trống"}
                        </Text>}
                    />
                )}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    header: { padding: 15, paddingBottom: 10 },
    title: { fontSize: 28, fontWeight: 'bold', marginBottom: 15 },
    
    searchContainer: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    searchBar: { 
        flex: 1, flexDirection: 'row', alignItems: 'center', 
        backgroundColor: '#f0f2f5', borderRadius: 10, paddingHorizontal: 10, height: 40 
    },
    searchBarActive: { backgroundColor: '#e4e6eb' },
    input: { flex: 1, marginLeft: 10, fontSize: 16 },
    cancelText: { fontSize: 16, color: COLORS.text, fontWeight: '500' },

    tabs: { flexDirection: 'row', paddingHorizontal: 10, paddingBottom: 5 },
    tabItem: { 
        marginRight: 15, paddingVertical: 8, paddingHorizontal: 12, 
        borderRadius: 20, backgroundColor: '#f0f2f5' 
    },
    activeTab: { backgroundColor: '#e7f3ff' },
    tabText: { fontSize: 14, color: '#000', fontWeight: '600' },
    activeTabText: { color: COLORS.primary },
    badge: { 
        position: 'absolute', top: -2, right: -2, width: 10, height: 10, 
        backgroundColor: COLORS.danger, borderRadius: 5 
    },

    content: { flex: 1 },
    userItem: { flexDirection: 'row', alignItems: 'center', padding: 15 },
    avatar: { width: 50, height: 50, borderRadius: 25 },
    userInfo: { flex: 1, marginLeft: 15 },
    userName: { fontSize: 16, fontWeight: 'bold' },
    subText: { fontSize: 13, color: COLORS.gray },
    onlineText: { fontSize: 12, color: COLORS.online },
    
    actions: { flexDirection: 'row' },
    iconBtn: { padding: 8, backgroundColor: '#f0f2f5', borderRadius: 20 },
    
    btnSmall: { paddingHorizontal: 15, paddingVertical: 8, borderRadius: 8, justifyContent: 'center' },
    btnAccept: { backgroundColor: COLORS.primary },
    btnDecline: { backgroundColor: '#e4e6eb' },

    emptyText: { textAlign: 'center', marginTop: 50, color: COLORS.gray }
});