/**
 * GameFeedbackEffects.ts — reproduz feedback de respostas, relógio e vibração.
 *
 * DiceRollScreen chama os métodos nos momentos de resposta e timeout. Os sons de
 * resposta vêm da versão Android; os dois tons curtos substituem ToneGenerator.
 */
import { Image, Vibration } from 'react-native';
import Sound from 'react-native-sound';

const CORRECT_APPLAUSE = require('../../assets/audio/correct_applause.mp3');
const WRONG_BOO = require('../../assets/audio/wrong_boo.mp3');
const COUNTDOWN_BEEP = require('../../assets/audio/countdown_beep.wav');
const TIMEOUT_ALARM = require('../../assets/audio/timeout_alarm.wav');

const COUNTDOWN_VIBRATION_MS = 55;
const TIMEOUT_VIBRATION_MS = 550;

/** Gere os quatro sons e respeita as opções escolhidas nas definições. */
export class GameFeedbackEffects {
  private soundEnabled = true;
  private vibrationEnabled = true;
  private disposed = false;
  private readonly applause: Sound | null;
  private readonly boo: Sound | null;
  private readonly countdownBeep: Sound | null;
  private readonly timeoutAlarm: Sound | null;

  /** Pré-carrega os efeitos para reduzir o atraso durante uma pergunta. */
  constructor(soundEnabled = true, vibrationEnabled = true) {
    Sound.setCategory('Playback', true);
    this.soundEnabled = soundEnabled;
    this.vibrationEnabled = vibrationEnabled;
    this.applause = this.loadSound(CORRECT_APPLAUSE, 1);
    this.boo = this.loadSound(WRONG_BOO, 1);
    this.countdownBeep = this.loadSound(COUNTDOWN_BEEP, 0.8);
    this.timeoutAlarm = this.loadSound(TIMEOUT_ALARM, 0.8);
  }

  /** Aplica alterações das definições sem recriar os recursos nativos. */
  setSettings(soundEnabled: boolean, vibrationEnabled: boolean): void {
    this.soundEnabled = soundEnabled;
    this.vibrationEnabled = vibrationEnabled;
  }

  /** Emite o bip e a vibração curta para um dos últimos três segundos. */
  playCountdownTick(): void {
    if (this.disposed) {
      return;
    }

    this.playSynchronizedFeedback(this.countdownBeep, COUNTDOWN_VIBRATION_MS);
  }

  /** Emite o alarme mais longo e vibração de timeout quando o relógio chega a zero. */
  playTimeoutFeedback(): void {
    if (this.disposed) {
      return;
    }

    this.playSynchronizedFeedback(this.timeoutAlarm, TIMEOUT_VIBRATION_MS);
  }

  /** Inicia o bip/alarme e a vibração no mesmo callback nativo. */
  private playSynchronizedFeedback(
    sound: Sound | null,
    vibrationDurationMs: number,
  ): void {
    if (!this.soundEnabled || sound === null || !sound.isLoaded()) {
      this.vibrate(vibrationDurationMs);
      return;
    }

    // Espera o som anterior parar; depois inicia áudio e vibração juntos.
    sound.stop(() => {
      if (this.disposed || !sound.isLoaded()) {
        return;
      }

      sound.setCurrentTime(0);
      if (this.soundEnabled) {
        sound.play();
      }
      this.vibrate(vibrationDurationMs);
    });
  }
  /** Toca aplausos ou vaia conforme o resultado da resposta selecionada. */
  playAnswerFeedback(answerWasCorrect: boolean): void {
    if (this.disposed || !this.soundEnabled) {
      return;
    }

    this.playFromStart(answerWasCorrect ? this.applause : this.boo);
  }

  /** Interrompe sons e liberta os leitores ao terminar o ecrã da partida. */
  dispose(): void {
    if (this.disposed) {
      return;
    }

    this.disposed = true;
    this.releaseSound(this.applause);
    this.releaseSound(this.boo);
    this.releaseSound(this.countdownBeep);
    this.releaseSound(this.timeoutAlarm);
    Vibration.cancel();
  }

  /** Converte um asset do Metro e prepara o respetivo leitor nativo. */
  private loadSound(assetId: number, volume: number): Sound | null {
    const asset = Image.resolveAssetSource(assetId);
    if (!asset?.uri) {
      return null;
    }

    const sound = new Sound(asset.uri, '', error => {
      if (error || this.disposed) {
        if (error) {
          console.warn('[Audio] Failed to load a feedback sound.', error);
        }
        sound.release();
        return;
      }

      sound.setVolume(volume);
    });
    return sound;
  }

  /** Reinicia o ficheiro antes de o tocar, evitando sobreposição de efeitos iguais. */
  private playFromStart(sound: Sound | null): void {
    if (sound === null || !sound.isLoaded()) {
      return;
    }

    sound.stop(() => {
      if (this.disposed || !this.soundEnabled || !sound.isLoaded()) {
        return;
      }

      sound.setCurrentTime(0);
      sound.play();
    });
  }

  /** Usa a API comum do React Native; iOS mantém a duração de vibração do sistema. */
  private vibrate(durationMs: number): void {
    if (this.vibrationEnabled) {
      Vibration.vibrate(durationMs);
    }
  }

  /** Pára e liberta um leitor, se o asset tiver sido resolvido. */
  private releaseSound(sound: Sound | null): void {
    sound?.stop();
    sound?.release();
  }
}
