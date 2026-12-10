/**
 * DiceRollAudio.ts â€” gere o som contÃ­nuo durante o movimento dos dados.
 *
 * DiceRollScreen inicia o loop quando comeÃ§a um lanÃ§amento e pÃ¡ra-o quando
 * terminam as animaÃ§Ãµes, ocorre uma falha, a app vai para segundo plano ou o
 * jogador sai do ecrÃ£. O som Ã© prÃ©-carregado para reduzir o atraso.
 */
import Sound from 'react-native-sound';
import { Image } from 'react-native';

const DICE_ROLL_SOUND = require('../../assets/audio/dice_roll.wav');

/** PrÃ©-carrega, reproduz em loop e liberta o som local do lanÃ§amento. */
export class DiceRollAudio {
  private sound: Sound | null = null;
  private isLoaded = false;
  private playbackRequested = false;

  /** Carrega o WAV e prepara a mistura de Ã¡udio em iOS. */
  constructor() {
    Sound.setCategory('Playback', true);

    // require() devolve um identificador Metro; o Sound precisa da URI real do asset.
    const soundAsset = Image.resolveAssetSource(DICE_ROLL_SOUND);

    if (!soundAsset?.uri) {
      return;
    }

    const sound = new Sound(soundAsset.uri, '', error => {
      if (error) {
        console.warn('[Audio] Failed to load dice roll sound.', error);
        return;
      }

      this.isLoaded = true;
      sound.setVolume(0.55);

      if (this.playbackRequested) {
        this.startPlayback(sound);
      }
    });

    this.sound = sound;
  }

  /** ComeÃ§a ou agenda o som em loop enquanto as animaÃ§Ãµes estÃ£o a decorrer. */
  playLoop(): void {
    this.playbackRequested = true;

    if (this.isLoaded && this.sound !== null) {
      this.startPlayback(this.sound);
    }
  }

  /** PÃ¡ra o loop sem libertar o som, para permitir lanÃ§amentos seguintes. */
  stop(): void {
    this.playbackRequested = false;
    this.sound?.stop();
  }

  /** Liberta o recurso nativo quando o ecrÃ£ do jogo Ã© destruÃ­do. */
  dispose(): void {
    this.stop();
    this.sound?.release();
    this.sound = null;
    this.isLoaded = false;
  }

  /** Reinicia o ficheiro antes de reproduzir para evitar som sobreposto. */
  private startPlayback(sound: Sound): void {
    sound.stop(() => {
      if (!this.playbackRequested || this.sound !== sound) {
        return;
      }

      sound.setNumberOfLoops(-1);
      sound.play();
    });
  }
}
