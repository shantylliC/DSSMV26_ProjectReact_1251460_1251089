/**
 * DiceManiaLogo.tsx — mostra o logótipo comum da Dice Mania.
 *
 * LoginScreen e HomeScreen usam este componente para partilhar a mesma imagem e
 * descrição acessível. O recurso gráfico foi reutilizado do projeto Android.
 */
import { Image } from 'react-native';
import type { ImageStyle, StyleProp } from 'react-native';

interface DiceManiaLogoProps {
  /** Permite escolher um tamanho adaptável sem repetir a imagem nos ecrãs. */
  readonly style?: StyleProp<ImageStyle>;
}

/** Apresenta o logótipo com uma descrição para leitores de ecrã. */
export function DiceManiaLogo({ style }: DiceManiaLogoProps) {
  return (
    <Image
      source={require('../assets/images/game_logo_title.png')}
      style={style}
      resizeMode="contain"
      accessible
      accessibilityLabel="Dice Mania logo"
    />
  );
}