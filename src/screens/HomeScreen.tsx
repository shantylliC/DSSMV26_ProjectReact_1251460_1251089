/**
 * HomeScreen.tsx — primeiro ecrã depois de existir um perfil local.
 *
 * RootNavigator mostra-o quando PlayerSessionContext tem um jogador. Aqui o
 * utilizador pode abrir SettingsSheet e sair da sessão. “Let's Play!” fica
 * desativado nesta etapa porque ainda não portámos o fluxo do jogo para React.
 *
 * Funções: HomeScreen desenha a página principal e controla se as definições
 * estão abertas. O logout e a apresentação do painel são delegados a SettingsSheet.
 */
import { useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DiceManiaLogo } from '../components/DiceManiaLogo';
import { SettingsSheet } from '../components/SettingsSheet';
import type { Player } from '../domain/Player';
import { COLORS, FONTS } from '../theme/theme';

interface HomeScreenProps {
  readonly player: Player;
  readonly onLogout: () => Promise<void>;
}

/** Apresenta a Home do jogador e abre o painel de definições. */
export function HomeScreen({ player, onLogout }: HomeScreenProps) {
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
          accessibilityState={{ disabled: true }}
          accessibilityHint="The game screen will be added in the next development step."
          disabled
          style={[styles.playButton, styles.playButtonDisabled]}>
          <Text style={styles.playButtonText}>Let's Play!</Text>
        </Pressable>
        <Text style={styles.comingSoon}>
          The game screen will be added next.
        </Text>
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
  playButtonDisabled: {
    opacity: 0.72,
  },
  playButtonText: {
    color: COLORS.white,
    fontFamily: FONTS.extraBold,
    fontSize: 30,
  },
  comingSoon: {
    marginTop: 10,
    color: COLORS.textMuted,
    fontFamily: FONTS.regular,
    fontSize: 13,
    textAlign: 'center',
  },
});