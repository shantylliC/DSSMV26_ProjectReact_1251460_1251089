/**
 * RootNavigator.tsx — escolhe o primeiro ecrã e impede rotas incompatíveis.
 *
 * App.tsx monta este navegador dentro de PlayerSessionProvider. O NavigationContainer fornece o contexto e o estado exigidos pelo Stack.Navigator.
 * A sessão fornece
 * o perfil restaurado do AsyncStorage; sem perfil mostra LoginScreen e com
 * perfil mostra HomeScreen. Ao terminar sessão, a rota Home é removida da pilha.
 *
 * Funções: RootNavigator apresenta carregamento/erro inicial ou cria a pilha;
 * LoginRoute e HomeRoute ligam os ecrãs às ações login/logout da sessão.
 */
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePlayerSession } from '../application/PlayerSessionContext';
import { HomeScreen } from '../screens/HomeScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { COLORS, FONTS } from '../theme/theme';

type RootStackParamList = {
  Login: undefined;
  Home: undefined;
}

const Stack = createNativeStackNavigator<RootStackParamList>();

/** Liga o formulário de login à ação que cria e guarda o jogador. */
function LoginRoute() {
  const { login } = usePlayerSession();
  return <LoginScreen onLogin={login} />;
}

/** Liga o ecrã Home ao pedido para apagar o perfil local. */
function HomeRoute() {
  const { player, logout } = usePlayerSession();

  if (player === null) {
    return null;
  }

  return <HomeScreen player={player} onLogout={logout} />;
}

/** Aguarda a leitura inicial do perfil antes de escolher Login ou Home. */
export function RootNavigator() {
  const { player, isInitializing, initializationFailed, retryInitialization } =
    usePlayerSession();

  if (isInitializing) {
    return (
      <SafeAreaView style={styles.centeredScreen}>
        <ActivityIndicator size="large" color={COLORS.darkBlue} />
        <Text style={styles.statusText}>Loading your profile…</Text>
      </SafeAreaView>
    );
  }

  if (initializationFailed) {
    return (
      <SafeAreaView style={styles.centeredScreen}>
        <Text style={styles.errorText}>Could not read your profile.</Text>
        <Pressable
          accessibilityRole="button"
          onPress={retryInitialization}
          style={styles.retryButton}>
          <Text style={styles.retryButtonText}>Try again</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        key={player === null ? 'signed-out' : 'signed-in'}
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          contentStyle: { backgroundColor: COLORS.white },
        }}>
        {player === null ? (
          <Stack.Screen name="Login" component={LoginRoute} />
        ) : (
          <Stack.Screen name="Home" component={HomeRoute} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  centeredScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    padding: 28,
  },
  statusText: {
    marginTop: 14,
    color: COLORS.darkBlue,
    fontFamily: FONTS.regular,
    fontSize: 16,
  },
  errorText: {
    marginBottom: 18,
    color: COLORS.error,
    fontFamily: FONTS.bold,
    fontSize: 17,
    textAlign: 'center',
  },
  retryButton: {
    minHeight: 48,
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: COLORS.darkBlue,
    paddingHorizontal: 24,
  },
  retryButtonText: {
    color: COLORS.white,
    fontFamily: FONTS.bold,
    fontSize: 16,
  },
});