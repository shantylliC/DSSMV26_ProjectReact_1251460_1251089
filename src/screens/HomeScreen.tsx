/**
 * HomeScreen.tsx — ecrã principal apresentado depois do login local.
 *
 * RootNavigator passa o jogador e as ações para este ecrã. Let's Play! abre
 * a partida, Leaderboard abre o ranking global e as definições continuam
 * responsáveis pelo perfil e pelo logout.
 */
import { useRef, useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DiceManiaLogo } from '../components/DiceManiaLogo';
import { RulesSheet } from '../components/RulesSheet';
import { SettingsSheet } from '../components/SettingsSheet';
import type { Player } from '../domain/Player';
import { COLORS, FONTS } from '../theme/theme';

const DEBUG_MODE_REQUIRED_TAPS = 5;
const MAX_DEBUG_TAP_INTERVAL_MS = 900;
const DEBUG_MODE_ENABLED_MESSAGE = 'You are now the God Dice!';
const DEBUG_MODE_DISABLED_MESSAGE = 'You are a Normal Dice!';

interface HomeScreenProps {
  readonly player: Player;
  readonly onLogout: () => Promise<void>;
  readonly onPlay: () => void;
  readonly onLeaderboard: () => void;
  /** Alterna e persiste o modo Deus; devolve o novo estado. */
  readonly onToggleDebugMode: () => Promise<boolean>;
}

/** Apresenta a Home e encaminha os toques para as ações de navegação. */
export function HomeScreen({
  player,
  onLogout,
  onPlay,
  onLeaderboard,
  onToggleDebugMode,
}: HomeScreenProps) {
  const [rulesVisible, setRulesVisible] = useState(false);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const logoTapCountRef = useRef(0);
  const lastLogoTapAtRef = useRef<number | null>(null);

  /** Conta cinco toques seguidos e mostra a mensagem igual à versão Android. */
  const handleLogoTap = () => {
    const now = Date.now();
    const previousTapAt = lastLogoTapAtRef.current;

    if (
      previousTapAt === null ||
      now - previousTapAt > MAX_DEBUG_TAP_INTERVAL_MS
    ) {
      logoTapCountRef.current = 1;
    } else {
      logoTapCountRef.current += 1;
    }
    lastLogoTapAtRef.current = now;

    if (logoTapCountRef.current < DEBUG_MODE_REQUIRED_TAPS) return;

    // Reinicia o contador para exigir outra sequência de cinco toques ao sair.
    logoTapCountRef.current = 0;
    lastLogoTapAtRef.current = null;

    void onToggleDebugMode()
      .then(enabled => {
        Alert.alert(
          enabled
            ? DEBUG_MODE_ENABLED_MESSAGE
            : DEBUG_MODE_DISABLED_MESSAGE,
        );
      })
      .catch(() => {
        Alert.alert('Could not update debug mode. Please try again.');
      });
  };
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="How to play"
          accessibilityHint="Opens the game rules and instructions."
          hitSlop={8}
          onPress={() => setRulesVisible(true)}
          style={({ pressed }) => [
            styles.helpButton,
            pressed ? styles.helpButtonPressed : null,
          ]}>
          <Text style={styles.helpButtonText}>!</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open settings"
          accessibilityHint="Shows your player profile and log out option."
          hitSlop={8}
          onPress={() => setSettingsVisible(true)}
          style={({ pressed }) => [
            styles.settingsButton,
            pressed ? styles.settingsButtonPressed : null,
          ]}>
          <Image
            source={require('../assets/images/settings.png')}
            style={styles.settingsIcon}
            resizeMode="contain"
            accessible={false}
          />
        </Pressable>
      </View>

      <View style={styles.content}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dice Mania logo"
          accessibilityHint="Tap the logo five times quickly to toggle debug mode."
          onPress={handleLogoTap}
          style={styles.logo}>
          <DiceManiaLogo style={styles.logoImage} accessible={false} />
        </Pressable>
        <Text style={styles.welcome}>Welcome, {player.nickname}!</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Let's Play"
          accessibilityHint="Opens the dice screen. Shake your phone to start."
          onPress={onPlay}
          style={({ pressed }) => [
            styles.playButton,
            pressed ? styles.playButtonPressed : null,
          ]}>
          <Text style={styles.playButtonText}>Let's Play!</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Leaderboard"
          accessibilityHint="Opens the all-time top 10 leaderboard."
          onPress={onLeaderboard}
          style={({ pressed }) => [
            styles.leaderboardButton,
            pressed ? styles.leaderboardButtonPressed : null,
          ]}>
          <Text style={styles.leaderboardButtonText}>Leaderboard</Text>
        </Pressable>
      </View>

      <RulesSheet
        visible={rulesVisible}
        onClose={() => setRulesVisible(false)}
      />
      <SettingsSheet
        visible={settingsVisible}
        nickname={player.nickname}
        playerId={player.id}
        onClose={() => setSettingsVisible(false)}
        onLogout={onLogout}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.white },
  topBar: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  helpButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.darkBlue,
    borderRadius: 24,
  },
  helpButtonPressed: { backgroundColor: COLORS.iconPressed },
  helpButtonText: {
    color: COLORS.darkBlue,
    fontFamily: FONTS.extraBold,
    fontSize: 29,
    lineHeight: 32,
    textAlign: 'center',
  },
  settingsButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
  },
  settingsButtonPressed: { backgroundColor: COLORS.iconPressed },
  settingsIcon: { width: 38, height: 38 },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingBottom: 34,
  },
  logo: { width: '100%', maxWidth: 520, height: 340 },
  logoImage: { width: '100%', height: '100%' },
  welcome: {
    marginTop: 2,
    color: COLORS.darkBlue,
    fontFamily: FONTS.bold,
    fontSize: 18,
    textAlign: 'center',
  },
  playButton: {
    width: '100%',
    minHeight: 68,
    marginTop: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: COLORS.darkBlue,
    paddingHorizontal: 20,
  },
  playButtonPressed: {
    backgroundColor: COLORS.buttonPressed,
    transform: [{ scale: 0.99 }],
  },
  playButtonText: {
    color: COLORS.white,
    fontFamily: FONTS.extraBold,
    fontSize: 30,
  },
  leaderboardButton: {
    width: '100%',
    minHeight: 58,
    marginTop: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.darkBlue,
    borderRadius: 18,
    backgroundColor: COLORS.white,
    paddingHorizontal: 20,
  },
  leaderboardButtonPressed: {
    backgroundColor: COLORS.iconPressed,
    transform: [{ scale: 0.99 }],
  },
  leaderboardButtonText: {
    color: COLORS.darkBlue,
    fontFamily: FONTS.bold,
    fontSize: 21,
  },
});
