/**
 * RootNavigator.tsx â€” escolhe as rotas permitidas pela sessÃ£o do jogador.
 *
 * App.tsx monta este navegador dentro de PlayerSessionProvider. Sem jogador,
 * sÃ³ existe Login; com jogador, existem Home e Game. Ao terminar sessÃ£o a
 * chave da pilha muda, removendo Home e Game e impedindo regressar Ã  partida.
 *
 * FunÃ§Ãµes: LoginRoute liga o login Ã  sessÃ£o; HomeRoute liga Home a jogo e
 * logout; GameRoute apresenta o lanÃ§amento e devolve Ã  Home.
 */
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePlayerSession } from '../application/PlayerSessionContext';
import { DiceRollScreen } from '../screens/DiceRollScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { COLORS, FONTS } from '../theme/theme';

export type RootStackParamList = {
  Login: undefined;
  Home: undefined;
  Game: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

type HomeRouteProps = NativeStackScreenProps<RootStackParamList, 'Home'>;

/** Liga o formulário de login à ação que cria e guarda o jogador. */
function LoginRoute() {
  const { login } = usePlayerSession();
  return <LoginScreen onLogin={login} />;
}

/** Liga Home ao perfil, às definições, ao início do jogo e ao logout. */
function HomeRoute({ navigation }: HomeRouteProps) {
  const { player, logout } = usePlayerSession();

  if (player === null) {
    return null;
  }

  return (
    <HomeScreen
      player={player}
      onLogout={logout}
      onPlay={() => navigation.navigate('Game')}
    />
  );
}

/** A pilha nativa trata do regresso pelo sistema no Android e pelo gesto no iOS. */
function GameRoute() {
  return <DiceRollScreen />;
}

/** Aguarda a leitura inicial do perfil antes de escolher Login ou Home. */
export function RootNavigator() {
  const { player, isInitializing, initializationFailed, retryInitialization } =
    usePlayerSession();

  if (isInitializing) {
    return (
      <SafeAreaView style={styles.centeredScreen}>
        <ActivityIndicator size="large" color={COLORS.darkBlue} />
        <Text style={styles.statusText}>Loading your Dice Mania Profile!</Text>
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
          <>
            <Stack.Screen name="Home" component={HomeRoute} />
            <Stack.Screen
              name="Game"
              component={GameRoute}
              options={{ gestureEnabled: true, animation: 'slide_from_right' }}
            />
          </>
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
    fontFamily: FONTS.extraBold,
    fontSize: 24,
    lineHeight: 30,
    textAlign: 'center',
    paddingHorizontal: 20,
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
