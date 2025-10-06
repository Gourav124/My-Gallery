import { View, Text, Alert,ActivityIndicator,StyleSheet} from 'react-native'
import React, { useEffect, useState } from 'react'
import { GoogleSignin, GoogleSigninButton} from '@react-native-google-signin/google-signin';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';

type LoginScreenProps = {
	navigation: NativeStackNavigationProp<any>;
};

const LoginScreen = ({ navigation }: LoginScreenProps) => {
	const [isLoading, setIsLoading] = useState<boolean>(false);

	useEffect(() => {
		GoogleSignin.configure({
			scopes: ['profile', 'email'],
			webClientId: '471183437341-c7uman2aggfhf3c08giehpgh920gap0v.apps.googleusercontent.com',
			offlineAccess: true,
		});
	}, []);

	const handleGoogleSignIn = async () => {
		try {
			setIsLoading(true);
			await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true } as any);
			const response: any = await GoogleSignin.signIn();

			// Normalise common shapes
			const normalizedUser = response?.user ?? response?.data ?? response ?? null;
			console.log('google signin response:', response);
			if (!normalizedUser) {
				Alert.alert('Sign in failed', 'No user data returned');
				return;
			}

			const info = {
				name: normalizedUser.name ?? normalizedUser.user?.name ?? '',
				email: (normalizedUser.email ?? normalizedUser.user?.email ?? '').toLowerCase(),
				photo: normalizedUser.photo ?? normalizedUser.photoUrl ?? normalizedUser.picture ?? normalizedUser.user?.photo ?? null
			};
			console.log('derived info:', info);

			await AsyncStorage.setItem('@user_info', JSON.stringify(info));
			await AsyncStorage.setItem('@user_logged_in', 'true');

			Alert.alert('Sign in successful');
			navigation.replace('Home', { userInfo: info });
			return info;
		} catch (error: any) {
			console.error('Google sign-in error:', error);
			Alert.alert('Google Sign-In Error', String(error?.message ?? error));
			return null;
		} finally {
			setIsLoading(false);
		}
	}

	return (
		<SafeAreaView style={{ flex: 1 }}>
			<View style={{ flex: 1, padding: 26, justifyContent: 'center' }}>
				<Text style={{ fontWeight: 'bold', fontSize: 28 }}>Welcome Back</Text>
				<Text style={{ fontSize: 15, color: '#8395a7', marginTop: 10 }}>Sign in to access your photo gallery</Text>

				{isLoading ? (
					<View style={{ alignItems: 'center' }}>
						<ActivityIndicator size="large" />
						<Text style={{ marginTop: 12, fontSize: 16, color: '#333' }}>Signing in..</Text>
					</View>
				) : (
					<GoogleSigninButton
						size={GoogleSigninButton.Size.Wide}
						color={GoogleSigninButton.Color.Dark}
						onPress={async () => {
							const info = await handleGoogleSignIn();
							if (info) navigation.replace('Home');
						}}
						style={{ width: '100%', height: 58, borderRadius: 8 ,marginTop: 40}}
					/>
				)}

			</View >
		</SafeAreaView >
	)
}

export default LoginScreen