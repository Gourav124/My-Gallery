import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { Share2, Trash2 } from 'lucide-react-native';
import { useTheme } from '../contexts/ThemeContext';

interface ImageCardProps {
  id: string;
  uri: string;
  caption: string;
  onShare?: () => void;
  onDelete: (id: string) => void;
}

export default function ImageCard({ id, uri, caption, onDelete, onShare }: ImageCardProps) {
  const { colors } = useTheme();

  const styles = createStyles(colors);

  return (
    <View style={[styles.container, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
      <Image source={{ uri }} style={styles.image} resizeMode="cover" />
      <View style={styles.content}>
        <Text style={[styles.caption, { color: colors.text }]} numberOfLines={2}>
          {caption || 'No caption'}
        </Text>
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.secondary }]}
            onPress={() => onShare && onShare()}
          >
            <Share2 size={18} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.error }]}
            onPress={() => onDelete(id)}
          >
            <Trash2 size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 48) / 2;

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    width: CARD_WIDTH,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  image: {
    width: '100%',
    height: CARD_WIDTH,
  },
  content: {
    padding: 12,
  },
  caption: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
});
