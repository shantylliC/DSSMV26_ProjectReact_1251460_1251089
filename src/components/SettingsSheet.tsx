/**
 * SettingsSheet.tsx — painel com perfil, recordes, opções de áudio e logout.
 *
 * HomeScreen fornece a identidade do jogador e as ações de fechar/logout.
 * O repositório do leaderboard lê os recordes no Supabase pelo UUID, e
 * AudioSettingsProvider guarda as preferências de som, música e vibração.
 */
import { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAudioSettings } from '../application/AudioSettingsContext';
import { leaderboardRepository } from '../data/network/SupabaseLeaderboardRepository';
import type { PlayerStats } from '../domain/LeaderboardRepository';
import { COLORS, FONTS } from '../theme/theme';

interface SettingsSheetProps {
  readonly visible: boolean;
  readonly nickname: string;
  readonly playerId: string;
  readonly onClose: () => void;
  readonly onLogout: () => Promise<void>;
}

interface AudioOptionRowProps {
  readonly label: string;
  readonly value: boolean;
  readonly disabled: boolean;
  readonly onValueChange: (enabled: boolean) => void;
}

/** Mostra uma opção acessível com o texto à esquerda e um switch à direita. */
function AudioOptionRow({
  label,
  value,
  disabled,
  onValueChange,
}: AudioOptionRowProps) {
  return (
    <View style={styles.optionRow}>
      <Text style={styles.optionLabel}>{label}</Text>
      <Switch
        accessibilityLabel={label}
        accessibilityHint={'Turns ' + label.toLowerCase() + ' on or off.'}
        value={value}
        disabled={disabled}
        onValueChange={onValueChange}
        trackColor={{ false: '#5B6578', true: '#91B2FF' }}
        thumbColor={value ? COLORS.white : '#D9DDE5'}
      />
    </View>
  );
}

/** Apresenta um recorde do perfil com rótulo e valor alinhados. */
function PlayerRecordRow({
  label,
  value,
}: {
  readonly label: string;
  readonly value: string;
}) {
  return (
    <View style={styles.recordRow}>
      <Text style={styles.recordLabel}>{label}</Text>
      <Text style={styles.recordValue}>{value}</Text>
    </View>
  );
}

/** Apresenta perfil, recordes, controlos persistentes de áudio e logout. */
export function SettingsSheet({
  visible,
  nickname,
  playerId,
  onClose,
  onLogout,
}: SettingsSheetProps) {
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [playerStats, setPlayerStats] = useState<PlayerStats | null>(null);
  const [isLoadingStats, setIsLoadingStats] = useState(false);
  const [statsLoadFailed, setStatsLoadFailed] = useState(false);
  const [statsRetryNumber, setStatsRetryNumber] = useState(0);
  const {
    settings,
    isLoading,
    setSoundEffectsEnabled,
    setBackgroundMusicEnabled,
    setVibrationEnabled,
  } = useAudioSettings();

  /** Lê os recordes atuais apenas quando o painel está aberto. */
  useEffect(() => {
    if (!visible) {
      return;
    }

    let requestIsCurrent = true;
    setIsLoadingStats(true);
    setStatsLoadFailed(false);

    void leaderboardRepository
      .getPlayerStats(playerId)
      .then(stats => {
        if (requestIsCurrent) {
          // Um jogador sem partidas concluídas ainda tem recordes iguais a zero.
          setPlayerStats(stats ?? { bestScore: 0, bestStreak: 0 });
        }
      })
      .catch(() => {
        if (requestIsCurrent) {
          setStatsLoadFailed(true);
        }
      })
      .finally(() => {
        if (requestIsCurrent) {
          setIsLoadingStats(false);
        }
      });

    // Evita atualizar o painel se for fechado antes da resposta da rede.
    return () => {
      requestIsCurrent = false;
    };
  }, [playerId, statsRetryNumber, visible]);

  /** Confirma a intenção e pede à sessão para remover o perfil guardado. */
  const requestLogout = () => {
    Alert.alert(
      'Log out?',
      'Logging out removes the profile saved on this device. If you log in again, the app creates a new player ID.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log out',
          style: 'destructive',
          onPress: () => {
            setIsLoggingOut(true);
            onLogout().catch(() => {
              setIsLoggingOut(false);
              Alert.alert(
                'Could not log out',
                'Your profile could not be removed. Please try again.',
              );
            });
          },
        },
      ],
    );
  };

  const bestScoreText =
    playerStats !== null
      ? String(playerStats.bestScore)
      : isLoadingStats
        ? 'Loading…'
        : '—';
  const bestStreakText =
    playerStats !== null
      ? String(playerStats.bestStreak)
      : isLoadingStats
        ? 'Loading…'
        : '—';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <View style={styles.modalRoot}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close settings"
          style={styles.backdrop}
          onPress={onClose}
        />
        <SafeAreaView edges={['bottom']} style={styles.sheet}>
          <View style={styles.handle} />
          <ScrollView
            contentContainerStyle={styles.sheetContent}
            showsVerticalScrollIndicator={false}>
            <Text style={styles.title}>Settings</Text>
            <Text style={styles.profileLabel}>Player</Text>
            <Text style={styles.nickname}>{nickname}</Text>

            <View accessibilityLiveRegion="polite" style={styles.playerRecords}>
              <PlayerRecordRow label="Best score:" value={bestScoreText} />
              <PlayerRecordRow label="Best streak:" value={bestStreakText} />
            </View>
            {statsLoadFailed ? (
              <View style={styles.statsErrorRow}>
                <Text style={styles.statsErrorText}>
                  Could not load player records.
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setStatsRetryNumber(value => value + 1)}
                  style={styles.statsRetryButton}>
                  <Text style={styles.statsRetryText}>Try again</Text>
                </Pressable>
              </View>
            ) : null}

            <Text style={styles.sectionLabel}>Audio and feedback</Text>
            <AudioOptionRow
              label="Sound effects"
              value={settings.soundEffectsEnabled}
              disabled={isLoading || isLoggingOut}
              onValueChange={setSoundEffectsEnabled}
            />
            <AudioOptionRow
              label="Background music"
              value={settings.backgroundMusicEnabled}
              disabled={isLoading || isLoggingOut}
              onValueChange={setBackgroundMusicEnabled}
            />
            <AudioOptionRow
              label="Vibration"
              value={settings.vibrationEnabled}
              disabled={isLoading || isLoggingOut}
              onValueChange={setVibrationEnabled}
            />

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: isLoggingOut }}
              disabled={isLoggingOut}
              onPress={requestLogout}
              style={({ pressed }) => [
                styles.logoutButton,
                pressed ? styles.logoutButtonPressed : null,
                isLoggingOut ? styles.disabledButton : null,
              ]}>
              <Text style={styles.logoutText}>
                {isLoggingOut ? 'Logging out…' : 'Log out'}
              </Text>
            </Pressable>
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: { flex: 1, justifyContent: 'flex-end' },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: COLORS.overlay,
  },
  sheet: {
    maxHeight: '85%',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    backgroundColor: COLORS.darkBlue,
    paddingHorizontal: 26,
    paddingTop: 12,
    paddingBottom: 8,
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    marginBottom: 18,
    borderRadius: 4,
    backgroundColor: COLORS.sheetHandle,
  },
  sheetContent: { paddingBottom: 18 },
  title: {
    color: COLORS.white,
    fontFamily: FONTS.bold,
    fontSize: 24,
  },
  profileLabel: {
    marginTop: 20,
    color: COLORS.sheetMuted,
    fontFamily: FONTS.regular,
    fontSize: 14,
  },
  nickname: {
    marginTop: 4,
    color: COLORS.white,
    fontFamily: FONTS.bold,
    fontSize: 21,
  },
  playerRecords: { marginTop: 8 },
  recordRow: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  recordLabel: {
    color: COLORS.sheetMuted,
    fontFamily: FONTS.regular,
    fontSize: 15,
  },
  recordValue: {
    color: COLORS.white,
    fontFamily: FONTS.bold,
    fontSize: 16,
  },
  statsErrorRow: { marginTop: 6 },
  statsErrorText: {
    color: '#FFD4D4',
    fontFamily: FONTS.regular,
    fontSize: 13,
  },
  statsRetryButton: {
    alignSelf: 'flex-start',
    minHeight: 36,
    justifyContent: 'center',
    paddingVertical: 6,
  },
  statsRetryText: {
    color: COLORS.white,
    fontFamily: FONTS.bold,
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  sectionLabel: {
    marginTop: 22,
    marginBottom: 4,
    color: COLORS.sheetMuted,
    fontFamily: FONTS.bold,
    fontSize: 14,
  },
  optionRow: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.22)',
  },
  optionLabel: {
    flex: 1,
    color: COLORS.white,
    fontFamily: FONTS.regular,
    fontSize: 16,
  },
  logoutButton: {
    minHeight: 54,
    marginTop: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.white,
    borderRadius: 14,
  },
  logoutButtonPressed: { backgroundColor: COLORS.buttonPressed },
  disabledButton: { opacity: 0.6 },
  logoutText: {
    color: COLORS.white,
    fontFamily: FONTS.bold,
    fontSize: 17,
  },
});
