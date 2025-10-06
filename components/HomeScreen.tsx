import { View, Text, Image, ScrollView, TouchableOpacity, Alert, StyleSheet, TextInput, Modal,ActivityIndicator, Share } from 'react-native'
import React, { useEffect, useState } from 'react'
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '../contexts/ThemeContext';
import { launchImageLibrary } from "react-native-image-picker";
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import ImageCard from './ImageCard';
import AsyncStorage from '@react-native-async-storage/async-storage';

type HomeScreenProps = {
    navigation: NativeStackNavigationProp<any>;
};

type ImageItem = {
    id: string;
    uri: string;
    caption: string;
    createdAt: number;
    ownerEmail?: string;
};

const STORAGE_KEY = '@gallery_images';

const HomeScreen = ({ navigation }: HomeScreenProps) => {

    const { theme, toggleTheme, colors } = useTheme();
    const [imageUri, setImageUri] = useState<string | null>(null);
    const [caption, setCaption] = useState('');
    const [started, setStarted] = useState('');
    const [value, setValue] = useState('');
    const [visible, setVisible] = useState(false);
    const [images, setImages] = useState<ImageItem[]>([]);
    const [initialLoading, setInitialLoading] = useState(true);
    const [currentUser, setCurrentUser] = useState<{ name?: string, email?: string, photo?: string } | null>(null);
    const [loading, setLoading] = useState(true);

    const styles = createStyles(colors);


    useEffect(() => {

        (async () => {
            try {
                setInitialLoading(true);
                const jsonUser = await AsyncStorage.getItem('@user_info');
                const user = jsonUser ? JSON.parse(jsonUser) : null;
                setCurrentUser(user);

                const js = await AsyncStorage.getItem(STORAGE_KEY);
                const all: ImageItem[] = js ? JSON.parse(js) : [];
                // show only images that belong to current user (ownerEmail)
                const filtered = user ? all.filter(i => (i.ownerEmail ?? '').toLowerCase() === (user.email ?? '').toLowerCase()) : [];
                setImages(filtered);
            } catch (e) {
                console.warn('Failed to load images/user', e);
                setImages([]);
            } finally {
                setInitialLoading(false);
                setLoading(false);
            }
        })();
    }, []);


    const readAllImages = async (): Promise<ImageItem[]> => {
        try {
            const json = await AsyncStorage.getItem(STORAGE_KEY);
            return json ? JSON.parse(json) : [];
        } catch (e) {
            console.error('Failed to read images', e);
            return [];
        }
    };

    const saveImagesToStorage = async (items: ImageItem[]) => {
        try {
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items));
        } catch (e) {
            console.error('Failed to save images', e);
        }
    };

    const pickImage = () => {
        launchImageLibrary({ mediaType: "photo", quality: 1 }, (response) => {
            if (response.didCancel) {
                console.log("User cancelled image picker");
            } else if (response.errorCode) {
                console.log("ImagePicker Error: ", response.errorMessage);
            } else if (response.assets && response.assets.length > 0) {
                setImageUri(response.assets[0].uri ?? null);
            }
        });
    };

    const onAdd = async (newItem: ImageItem) => {

        const all = await readAllImages();
        const updatedAll = [newItem, ...all];
        await saveImagesToStorage(updatedAll);
        if (currentUser && (newItem.ownerEmail ?? '').toLowerCase() === (currentUser.email ?? '').toLowerCase()) {
            setImages(prev => [newItem, ...prev]);
        }
    };

    const handleAdd = async () => {
        if (!imageUri) return;
        setLoading(true);
        const newItem: ImageItem = {
            id: Date.now().toString(),
            uri: imageUri,
            caption: caption || '',
            createdAt: Date.now(),
            ownerEmail: currentUser?.email?.toLowerCase() ?? undefined,
        };
        await onAdd(newItem);
        setImageUri(null);
        setCaption('');
        setLoading(false);
        setVisible(false);
    };

    const handleDelete = async (id: string) => {
        Alert.alert(
            'Delete',
            'Are you sure you want to delete this photo?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        // remove from full storage and update filtered UI
                        const all = await readAllImages();
                        const remainingAll = all.filter(i => i.id !== id);
                        await saveImagesToStorage(remainingAll);
                        // update visible images (only current user's images)
                        setImages(prev => prev.filter(i => i.id !== id));
                    }
                }
            ]
        );
    };

    const handleShare = async (uri: string, caption?: string) => {
        try {
            const message = caption ? `${caption}\n\n${uri}` : uri;
            // include url for platforms that support it
            await Share.share({
                message,
                url: uri,
                title: 'Share photo'
            });
        } catch (error) {
            console.error('Error sharing', error);
            Alert.alert('Share failed', 'Unable to share this photo.');
        }
    };

    const handleSignOut = async () => {
        try {
            await AsyncStorage.removeItem('@user_logged_in');
            await AsyncStorage.removeItem('@user_info');
            navigation.replace('Login');
        } catch (e) {
            console.warn('Sign out failed', e);
        }
    };

    const filteredImages = images.filter(img =>
        img.caption.toLowerCase().includes(value.trim().toLowerCase())
    );

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
            {/* Header */}
            <View style={[styles.header, { backgroundColor: colors.cardBackground, borderBottomColor: colors.border }]}>
                <View style={styles.profileSection}>
                    {currentUser?.photo ? (
                        <Image
                            source={{ uri: currentUser.photo }}
                            style={styles.avatarImage}
                            resizeMode="cover"
                            onError={(err) => console.warn('Avatar load error:', err.nativeEvent?.error)}
                        />
                    ) : (
                        <View style={styles.avatarPlaceholder}>
                            <FontAwesome name="user" size={24} color="#FFFFFF" />
                        </View>
                    )}
                    <View style={styles.userInfo}>
                        <Text style={[styles.name, { color: colors.text }]}>{currentUser?.name || 'User'}</Text>
                        <Text style={[styles.email, { color: colors.textSecondary }]}>{currentUser?.email}</Text>
                    </View>
                </View>

                <View style={styles.actions}>
                    <TouchableOpacity
                        style={[styles.iconButton, { backgroundColor: colors.accent }]}
                        onPress={toggleTheme}
                    >
                        {theme === 'light' ? (
                            <FontAwesome name="moon-o" size={20} color={colors.text} />
                        ) : (
                            <FontAwesome name="sun-o" size={20} color={colors.text} />
                        )}
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.iconButton, { backgroundColor: colors.error }]}
                        onPress={handleSignOut}
                    >
                        <FontAwesome name="sign-out" size={20} color="#FFFFFF" />
                    </TouchableOpacity>
                </View>
            </View>


            <ScrollView style={styles.content}>
                <View style={[styles.searchContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <FontAwesome name="search" size={20} color={colors.textSecondary} style={{ marginLeft: 10 }} />
                    <TextInput
                        style={[styles.input, { color: colors.text }]}
                        value={value}
                        onChangeText={setValue}
                        placeholder='search captions...'
                        placeholderTextColor={colors.textSecondary}
                    />
                    {value.length > 0 && (
                        <TouchableOpacity onPress={() => setValue('')} style={{ padding: 8 }}>
                            <FontAwesome name="close" size={16} color={colors.textSecondary} />
                        </TouchableOpacity>
                    )}
                </View>

                <View style={{ flex: 1 }}>
                    <Modal visible={visible} transparent={true} animationType="slide">
                        <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
                            <View style={[styles.modelContainer, { backgroundColor: colors.background }]}>
                                <View style={styles.header}>
                                    <Text style={[styles.modalTitle, { color: colors.text }]}>Add Photo</Text>
                                    <TouchableOpacity onPress={() => setVisible(false)}>
                                        <FontAwesome name="close" size={24} color={colors.text} style={styles.closeButton} />
                                    </TouchableOpacity>
                                </View>
                                {!imageUri ? (
                                    <View style={styles.pickerContainer}>
                                        <TouchableOpacity
                                            style={[styles.pickerButton, { backgroundColor: colors.surface }]}
                                            onPress={pickImage}
                                        >

                                            <Text style={[styles.pickerText, { color: colors.text }]}>Choose from Gallery</Text>
                                        </TouchableOpacity>
                                    </View>
                                ) : (
                                    <View style={styles.previewContainer}>
                                        <Image source={{ uri: imageUri }} style={styles.preview} />

                                        <View style={styles.captionContainer}>
                                            <TextInput
                                                style={[styles.input, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
                                                placeholder="Add a caption..."
                                                placeholderTextColor={colors.textSecondary}
                                                value={caption}
                                                onChangeText={setCaption}
                                                multiline
                                            />


                                        </View>

                                        <TouchableOpacity
                                            style={[styles.addButton, { backgroundColor: colors.primary }]}
                                            onPress={handleAdd}
                                            disabled={loading}
                                        >
                                            {loading ? (
                                                <ActivityIndicator color="#FFFFFF" />
                                            ) : (
                                                <Text style={styles.addButtonText}>Add to Gallery</Text>
                                            )}
                                        </TouchableOpacity>
                                    </View>
                                )}
                            </View>
                        </View>
                    </Modal>
                    {
                        initialLoading ? (
                            <View style={{ padding: 20 }}>
                                <ActivityIndicator />
                            </View>
                        ) : images.length === 0 ? (
                            <View style={styles.placeholder}>
                                <Text style={[styles.placeholderTitle, { color: colors.text }]}>No photos yet</Text>
                                <Text style={[styles.placeholderDesc, { color: colors.textSecondary }]}>
                                    Start capturing your memories by adding your first photo
                                </Text>
                                <TouchableOpacity style={[styles.addButton, { backgroundColor: colors.primary, marginTop: 16, alignSelf: 'center' }]} onPress={() => setVisible(true)}>
                                    <Text style={styles.addButtonText}>Add Photo</Text>
                                </TouchableOpacity>
                            </View>
                        ) : (
                            <View>
                                {filteredImages.length === 0 ? (
                                    <Text style={[styles.placeholderDesc, { color: colors.textSecondary, marginTop: 12, textAlign: 'center' }]}>
                                        No matching photos
                                    </Text>
                                ) : null}

                                <View style={styles.galleryGrid}>
                                    {filteredImages.map(img => (
                                        <View key={img.id} style={styles.gridItem}>
                                            <ImageCard
                                                id={img.id}
                                                uri={img.uri}
                                                caption={img.caption}
                                                onShare={() => handleShare(img.uri, img.caption)}
                                                onDelete={(id: string) => handleDelete(id)}
                                            />
                                        </View>
                                    ))}
                                </View>
                            </View>
                        )
                    }

                </View>
            </ScrollView>
            <TouchableOpacity style={styles.fab} onPress={() => setVisible(true)}>
                <FontAwesome name="plus" style={styles.fabFontAwesome} />
            </TouchableOpacity>
        </SafeAreaView>
    );
}

const createStyles = (colors: any) => StyleSheet.create({
    fab: {
        position: "absolute",
        bottom: 20,
        right: 20,
        backgroundColor: colors.primary,
        width: 60,
        height: 60,
        borderRadius: 30,
        justifyContent: "center",
        alignItems: "center",
        elevation: 5,
        shadowColor: "#000",
        shadowOpacity: 0.3,
        shadowOffset: { width: 0, height: 2 },
        shadowRadius: 5,
    },
    galleryGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        //gap: 12,
        marginTop: 8,
    },
    gridItem: {
        width: '48%', // two items per row
        //  marginBottom: 12,
    },
    modelContainer: {
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        maxHeight: '90%',
    },
    fabFontAwesome: {
        fontSize: 28,
        color: "white",
    },
    modalBackground: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "rgba(0,0,0,0.5)",
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: "bold",
        marginBottom: 15,
    },
    overlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 2,
        marginBottom: 8,
        borderRadius: 12,
        borderWidth: 1,
        width: '100%'
    },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        //borderBottomWidth: 1,
    },
    profileSection: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    avatarPlaceholder: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarImage: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#ccc', // show grey while loading
        overflow: 'hidden',
    },
    userInfo: {
        marginLeft: 12,
        flex: 1,
    },
    name: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 2,
    },
    email: {
        fontSize: 14,
    },
    actions: {
        flexDirection: 'row',
        gap: 8,
    },
    iconButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 2,
    },
    content: {
        flex: 1,
        padding: 20,
    },
    galleryHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    galleryTitle: {
        fontSize: 24,
        fontWeight: 'bold',
    },
    addButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        gap: 8,
    },
    addButtonText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '600',
        textAlign: 'center'
    },
    placeholder: {
        alignItems: 'center',
        justifyContent: 'center',
        padding: 40,
        borderRadius: 15,
        borderWidth: 2,
        borderStyle: 'dashed',
        marginTop: 40,
    },
    placeholderTitle: {
        fontSize: 18,
        fontWeight: '600',
        marginTop: 16,
        marginBottom: 8,
    },
    placeholderDesc: {
        fontSize: 14,
        textAlign: 'center',
        lineHeight: 20,
    },
    input: {
        flex: 1,
        marginLeft: 3,
        fontSize: 16,
        borderRadius: 8,
        padding: 12
    },
    title: {
        fontSize: 24,
        fontWeight: '700',
    },
    closeButton: {
        padding: 4,
    },
    pickerContainer: {
        gap: 16,
    },
    pickerButton: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 24,
        borderRadius: 16,
        gap: 16,
    },
    pickerText: {
        fontSize: 18,
        fontWeight: '600',
    },
    previewContainer: {
        gap: 16,
    },
    preview: {
        width: '100%',
        height: 300,
        borderRadius: 16,
    },
    captionContainer: {
        flexDirection: 'row',
        gap: 8,
    },
    micButton: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
    },
    itemActions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        paddingTop: 8,
    },
    actionButton: {
        padding: 6,
        borderRadius: 8,
    },
});

export default HomeScreen