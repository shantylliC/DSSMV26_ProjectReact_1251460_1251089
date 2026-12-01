/**
 * SettingsSheet.tsx — painel inferior com o perfil e o botão de logout.
 *
 * HomeScreen abre e fecha este painel e fornece o nickname e a ação onLogout.
 * O componente pede confirmação antes de apagar o perfil, tal como o Android.
 * Nesta etapa só aparecem ações já ligadas; estatísticas e leaderboard serão
 * acrescentados quando as respetivas funções estiverem implementadas.
 *
 * Funções: SettingsSheet mostra o painel; requestLogout confirma a intenção e
 * executa o logout; fecha o painel quando o utilizador toca fora dele.
 */
import { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { COLORS, FONTS } from '../theme/theme';

interface SettingsSheetProps {
  readonly visible: boolean;
  readonly nickname: string;
  readonly onClose: () => void;
  readonly onLogout: () => Promise<void>;
}

/** Apresenta o nickname local e a ação de logout com confirmação. */
export function SettingsSheet({
  visible,
  nickname,
  onClose,
  onLogout,
}: SettingsSheetProps) {
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  /** Pede confirmação e solicita à sessão que remova o perfil local guardado. */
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
          <Text style={styles.title}>Settings</Text>
          <Text style={styles.profileLabel}>Player</Text>
          <Text style={styles.nickname}>{nickname}</Text>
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
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: COLORS.overlay,
  },
  sheet: {
    minHeight: 280,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    backgroundColor: COLORS.darkBlue,
    paddingHorizontal: 26,
    paddingTop: 12,
    paddingBottom: 22,
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    marginBottom: 22,
    borderRadius: 4,
    backgroundColor: COLORS.sheetHandle,
  },
  title: {
    color: COLORS.white,
    fontFamily: FONTS.bold,
    fontSize: 24,
  },
  profileLabel: {
    marginTop: 24,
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
  logoutButton: {
    minHeight: 54,
    marginTop: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.white,
    borderRadius: 14,
  },
  logoutButtonPressed: {
    backgroundColor: COLORS.buttonPressed,
  },
  disabledButton: {
    opacity: 0.6,
  },
  logoutText: {
    color: COLORS.white,
    fontFamily: FONTS.bold,
    fontSize: 17,
  },
});