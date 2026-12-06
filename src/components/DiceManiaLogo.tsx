/**
 * DiceManiaLogo.tsx — mostra o logótipo comum da Dice Mania.
 *
 * LoginScreen e HomeScreen usam este componente para partilhar a mesma imagem.
 * Na Home, a descrição é fornecida pelo botão que deteta os cinco toques.
 */
import { Image } from 'react-native';
import type { ImageStyle, StyleProp } from 'react-native';

interface DiceManiaLogoProps {
  /** Permite escolher um tamanho adaptável sem repetir a imagem nos ecrãs. */
  readonly style?: StyleProp<ImageStyle>;
  /** Desativa a descrição quando um botão exterior já descreve o controlo. */
  readonly accessible?: boolean;
}

/** Apresenta o logótipo com uma descrição para leitores de ecrã. */
export function DiceManiaLogo({
  style,
  accessible = true,
}: DiceManiaLogoProps) {
  return (
    <Image
      source={require('../assets/images/game_logo_title.png')}
      style={style}
      resizeMode="contain"
      accessible={accessible}
      accessibilityLabel={accessible ? 'Dice Mania logo' : undefined}
    />
  );
}
