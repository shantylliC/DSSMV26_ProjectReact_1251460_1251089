/**
 * HomeScreen.tsx â€” ecrÃ£ principal apresentado depois do login local.
 *
 * RootNavigator passa o jogador e as aÃ§Ãµes para este ecrÃ£. O botÃ£o Let's Play!
 * abre DiceRollScreen; o botÃ£o das definiÃ§Ãµes abre SettingsSheet, que continua
 * responsÃ¡vel pelo perfil e pelo logout.
 */
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DiceManiaLogo } from '../components/DiceManiaLogo';
import { SettingsSheet } from '../components/SettingsSheet';
import type { Player } from '../domain/Player';
import { COLORS, FONTS } from '../theme/theme';

interface HomeScreenProps {
  readonly player: Player;
  readonly onLogout: () => Promise<void>;
  readonly onPlay: () => void;
}

/** Apresenta a Home do jogador e liga os botÃµes Ã s aÃ§Ãµes de navegaÃ§Ã£o. */
export function HomeScreen({ player, onLogout, onPlay }: HomeScreenProps) {
  const [settingsVisible, setSettingsVisible] = useState(false);

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.topBar}>
        <View style={styles.topBarSpacer} />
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
        <DiceManiaLogo style={styles.logo} />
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
      </View>

      <SettingsSheet
        visible={settingsVisible}
        nickname={player.nickname}
        onClose={() => setSettingsVisible(false)}
        onLogout={onLogout}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  topBar: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  topBarSpacer: {
    width: 48,
    height: 48,
  },
  settingsButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
  },
  settingsButtonPressed: {
    backgroundColor: COLORS.iconPressed,
  },
  settingsIcon: {
    width: 38,
    height: 38,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingBottom: 34,
  },
  logo: {
    width: '100%',
    maxWidth: 520,
    height: 340,
  },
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
});
