import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { COLORS } from '../constants/AppConfigs';

interface Props {
    title: string;
    onPress: () => void;
    isLoading?: boolean;
    type?: 'PRIMARY' | 'SECONDARY';
}

export const CustomButton = ({ title, onPress, isLoading, type = 'PRIMARY' }: Props) => {
    const isPrimary = type === 'PRIMARY';
    
    return (
        <TouchableOpacity
            onPress={onPress}
            disabled={isLoading}
            style={[
                styles.container,
                isPrimary ? styles.primaryBg : styles.secondaryBg
            ]}
        >
            {isLoading ? (
                <ActivityIndicator color={isPrimary ? '#fff' : COLORS.primary} />
            ) : (
                <Text style={[styles.text, isPrimary ? styles.primaryText : styles.secondaryText]}>
                    {title}
                </Text>
            )}
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    container: {
        height: 50,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        width: '100%',
        marginVertical: 10,
    },
    primaryBg: {
        backgroundColor: COLORS.primary,
    },
    secondaryBg: {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: COLORS.primary,
    },
    text: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    primaryText: {
        color: '#fff',
    },
    secondaryText: {
        color: COLORS.primary,
    },
});