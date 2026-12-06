/**
 * StreakFlame.tsx — desenha a chama do streak com a mesma silhueta do Android.
 *
 * DiceRollScreen apresenta este ícone ao lado do streak no resumo. O ícone é
 * branco e transparente, por isso o tintColor pode variar sem criar cópias da
 * imagem. A cor segue os tons idle, warm e hot definidos no projeto Android.
 */
import { Image, StyleSheet } from 'react-native';

const MAX_STREAK_FLAME_LEVEL = 15;
const IDLE_COLOR = '#8591A3';
const WARM_COLOR = '#FFD180';
const HOT_COLOR = '#FF3D00';

/** Converte a cor hexadecimal num trio de canais RGB. */
function getRgbChannels(color: string): readonly number[] {
  return [
    Number.parseInt(color.slice(1, 3), 16),
    Number.parseInt(color.slice(3, 5), 16),
    Number.parseInt(color.slice(5, 7), 16),
  ];
}

/**
 * Interpola entre o tom quente e o intenso com a mesma progressão visual
 * gamma-corrected usada pelo ArgbEvaluator na versão Android.
 */
function getFlameColor(streak: number): string {
  if (streak <= 0) return IDLE_COLOR;

  const intensity =
    Math.min(streak, MAX_STREAK_FLAME_LEVEL) / MAX_STREAK_FLAME_LEVEL;
  const start = getRgbChannels(WARM_COLOR);
  const end = getRgbChannels(HOT_COLOR);
  const channels = start.map((startChannel, index) => {
    const endChannel = end[index];
    const startLinear = Math.pow(startChannel / 255, 2.2);
    const endLinear = Math.pow(endChannel / 255, 2.2);
    const interpolatedLinear =
      startLinear + (endLinear - startLinear) * intensity;
    return Math.round(Math.pow(interpolatedLinear, 1 / 2.2) * 255);
  });

  return (
    '#' +
    channels
      .map(channel => channel.toString(16).padStart(2, '0'))
      .join('')
  );
}

interface StreakFlameProps {
  /** Streak atual; zero usa cinzento e 15 ou mais usa o tom mais intenso. */
  readonly streak: number;
}

/** Mostra a chama colorida de acordo com o streak atual do jogador. */
export function StreakFlame({ streak }: StreakFlameProps) {
  const visibleLevel = Math.min(Math.max(streak, 0), MAX_STREAK_FLAME_LEVEL);

  return (
    <Image
      source={require('../assets/images/streak_flame.png')}
      style={[styles.icon, { tintColor: getFlameColor(streak) }]}
      resizeMode="contain"
      accessible
      accessibilityLabel={
        'Streak flame. Intensity ' +
        visibleLevel +
        ' of ' +
        MAX_STREAK_FLAME_LEVEL
      }
    />
  );
}

const styles = StyleSheet.create({
  icon: {
    width: 28,
    height: 28,
  },
});
