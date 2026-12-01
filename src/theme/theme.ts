/**
 * theme.ts — cores e famílias tipográficas partilhadas pelos ecrãs.
 *
 * LoginScreen, HomeScreen, SettingsSheet e RootNavigator importam estes valores
 * para manter o mesmo azul escuro, fundo branco e Montserrat em todo o fluxo.
 */
import { Platform } from 'react-native';

export const COLORS = {
  white: '#FFFFFF',
  black: '#000000',
  darkBlue: '#080D1D',
  textMuted: '#667085',
  border: '#D4D8E1',
  error: '#C62828',
  overlay: 'rgba(0, 0, 0, 0.55)',
  sheetHandle: '#CBD2E1',
  sheetMuted: '#C5CAD7',
  buttonPressed: '#17233F',
  iconPressed: '#EEF1F7',
} as const;

export const FONTS = {
  regular:
    Platform.select({
      android: 'montserrat_regular',
      ios: 'Montserrat-Regular',
    }) ?? 'System',
  bold:
    Platform.select({
      android: 'montserrat_bold',
      ios: 'Montserrat-Bold',
    }) ?? 'System',
  extraBold:
    Platform.select({
      android: 'montserrat_extrabold',
      ios: 'Montserrat-ExtraBold',
    }) ?? 'System',
} as const;