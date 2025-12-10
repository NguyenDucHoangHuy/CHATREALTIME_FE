import React from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { CreateGroupContent } from './CreateGroupContent';

interface Props {
    visible: boolean;
    onClose: () => void;
    onGroupCreated: (newConversation: any) => void;
}

export const CreateGroupModal = ({ visible, onClose, onGroupCreated }: Props) => {
    return (
        <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
            <View style={styles.modalOverlay}>
                <View style={styles.modalContainer}>
                    <CreateGroupContent 
                        onCancel={onClose} 
                        onGroupCreated={onGroupCreated} 
                    />
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContainer: {
        backgroundColor: '#fff',
        width: '50%', // Web: 50% chiều rộng
        height: '80%',
        borderRadius: 10,
        overflow: 'hidden',
        // Shadow cho đẹp
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
    },
});