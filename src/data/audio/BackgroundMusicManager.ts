/**
 * BackgroundMusicManager.ts — gere a música ambiente da aplicação.
 *
 * AudioSettingsProvider inicia ou pausa esta classe conforme a preferência e o
 * AppState. Usa o mesmo WAV de música ambiente que existe em res/raw no Android.
 */
import { Image } from 'react-native';
import Sound from 'react-native-sound';

const BACKGROUND_MUSIC = require('../../assets/audio/background_music.wav');

/** Prepara uma faixa em loop sem bloquear o carregamento dos ecrãs. */
export class BackgroundMusicManager {
  private music: Sound | null = null;
  private isLoaded = false;
  private playbackAllowed = false;
  private disposed = false;

  /** Escolhe a categoria de reprodução usada também pela aplicação Android. */
  constructor() {
    Sound.setCategory('Playback', true);
  }

  /** Liga ou suspende a faixa conforme a app esteja ativa e a opção esteja ligada. */
  setPlaybackAllowed(allowed: boolean): void {
    if (this.disposed) {
      return;
    }

    this.playbackAllowed = allowed;

    if (!allowed) {
      this.music?.pause();
      return;
    }

    this.loadMusicIfNeeded();
    this.startIfReady();
  }

  /** Liberta o leitor quando a árvore principal da aplicação é desmontada. */
  dispose(): void {
    this.disposed = true;
    this.playbackAllowed = false;
    this.music?.stop();
    this.music?.release();
    this.music = null;
    this.isLoaded = false;
  }

  /** Carrega o WAV apenas uma vez; o callback pode ocorrer depois de uma pausa. */
  private loadMusicIfNeeded(): void {
    if (this.music !== null || this.disposed) {
      return;
    }

    const asset = Image.resolveAssetSource(BACKGROUND_MUSIC);
    if (!asset?.uri) {
      return;
    }

    const music = new Sound(asset.uri, '', error => {
      if (error || this.disposed || this.music !== music) {
        if (error) {
          console.warn('[Audio] Failed to load background music.', error);
        }
        if (this.music === music) {
          this.music = null;
          this.isLoaded = false;
        }
        music.release();
        return;
      }

      this.isLoaded = true;
      music.setVolume(0.18);
      music.setNumberOfLoops(-1);
      this.startIfReady();
    });

    this.music = music;
  }

  /** Inicia a faixa só quando terminou de carregar e continua autorizada. */
  private startIfReady(): void {
    if (
      this.disposed ||
      !this.playbackAllowed ||
      !this.isLoaded ||
      this.music === null ||
      this.music.isPlaying()
    ) {
      return;
    }

    this.music.play();
  }
}
