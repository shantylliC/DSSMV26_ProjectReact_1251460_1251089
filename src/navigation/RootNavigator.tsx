/**
 * RootNavigator.tsx — escolhe as rotas permitidas pela sessão do jogador.
 *
 * App.tsx monta este navegador dentro de PlayerSessionProvider. Sem jogador,
 * só existe Login; com jogador, existem Home, Game e Leaderboard.
 *
 * LoginRoute liga o login ao perfil local; HomeRoute liga os botões de Home;
 * GameRoute recebe o resultado das 15 perguntas; LeaderboardRoute mostra o
 * ranking e, quando há resultado, envia-o antes de consultar o Top 10.
 */
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePlayerSession } from '../application/PlayerSessionContext';
import { DiceRollScreen } from '../screens/DiceRollScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { LeaderboardScreen } from '../screens/LeaderboardScreen';
import { LoginScreen } from '../screens/LoginScreen';
import type { GameResult } from '../domain/LeaderboardRepository';
import { COLORS, FONTS } from '../theme/theme';

export type RootStackParamList = {
  Login: undefined;
  Home: undefined;
  Game: undefined;
  Leaderboard: { gameResult?: GameResult } | undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

type HomeRouteProps = NativeStackScreenProps<RootStackParamList, 'Home'>;
type GameRouteProps = NativeStackScreenProps<RootStackParamList, 'Game'>;
type LeaderboardRouteProps = NativeStackScreenProps<
  RootStackParamList,
  'Leaderboard'
>;

/** Liga o formulário de login à ação que cria e guarda o jogador. */
function LoginRoute() {
  const { login } = usePlayerSession();
  return <LoginScreen onLogin={login} />;
}

/** Liga Home ao perfil, às definições, ao jogo, ao ranking e ao logout. */
function HomeRoute({ navigation }: HomeRouteProps) {
  const { player, logout } = usePlayerSession();
  if (player === null) return null;

  return (
    <HomeScreen
      player={player}
      onLogout={logout}
      onPlay={() => navigation.navigate('Game')}
      onLeaderboard={() => navigation.navigate('Leaderboard')}
    />
  );
}

/** Liga o fim da pergunta 15 ao ranking e inclui a identidade do jogador. */
function GameRoute({ navigation }: GameRouteProps) {
  const { player } = usePlayerSession();
  if (player === null) return null;

  return (
    <DiceRollScreen
      onGameFinished={({ score, bestStreak }) =>
        navigation.replace('Leaderboard', {
          gameResult: {
            playerId: player.id,
            nickname: player.nickname,
            score,
            bestStreak,
          },
        })
      }
    />
  );
}

/** Apresenta o ranking e regressa à Home, primeira rota autenticada. */
function LeaderboardRoute({ navigation, route }: LeaderboardRouteProps) {
  return (
    <LeaderboardScreen
      result={route.params?.gameResult ?? null}
      onBackToHome={() => navigation.popToTop()}
    />
  );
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
            <Stack.Screen
              name="Leaderboard"
              component={LeaderboardRoute}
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
