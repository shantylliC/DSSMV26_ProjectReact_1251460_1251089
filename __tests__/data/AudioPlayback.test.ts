/**
 * Testa resolução de assets e comandos dos gestores de áudio.
 * O teste garante a correção de carregamento; som audível é validado no Android.
 */
jest.mock('../../src/assets/audio/background_music.wav', () => 1);
jest.mock('../../src/assets/audio/dice_roll.wav', () => 2);
jest.mock('../../src/assets/audio/correct_applause.mp3', () => 3);
jest.mock('../../src/assets/audio/wrong_boo.mp3', () => 4);
jest.mock('../../src/assets/audio/countdown_beep.wav', () => 5);
jest.mock('../../src/assets/audio/timeout_alarm.wav', () => 6);
jest.mock('react-native-sound', () => {
  type MockInstance = { setVolume: jest.Mock; stop: jest.Mock; setNumberOfLoops: jest.Mock; play: jest.Mock; release: jest.Mock; pause: jest.Mock; isLoaded: jest.Mock; setCurrentTime: jest.Mock; isPlaying: jest.Mock };
  type MockSoundConstructor = jest.Mock & { instances: MockInstance[]; callbacks: Array<(error: Error | null) => void>; setCategory: jest.Mock };
  const mockSound = jest.fn() as MockSoundConstructor;
  mockSound.instances = [];
  mockSound.callbacks = [];
  mockSound.setCategory = jest.fn();
  mockSound.mockImplementation((_uri, _basePath, callback) => {
    const instance: MockInstance = {
      setVolume: jest.fn(), stop: jest.fn((done?: () => void) => done?.()),
      setNumberOfLoops: jest.fn(), play: jest.fn(), release: jest.fn(), pause: jest.fn(),
      isLoaded: jest.fn(() => true), setCurrentTime: jest.fn(), isPlaying: jest.fn(() => false),
    };
    mockSound.instances.push(instance);
    mockSound.callbacks.push(callback);
    return instance;
  });
  return { __esModule: true, default: mockSound };
});
import { Image, Vibration } from 'react-native';
import Sound from 'react-native-sound';
import { BackgroundMusicManager } from '../../src/data/audio/BackgroundMusicManager';
import { DiceRollAudio } from '../../src/data/audio/DiceRollAudio';
import { GameFeedbackEffects } from '../../src/data/audio/GameFeedbackEffects';

const soundMock = Sound as unknown as jest.Mock & { instances: Array<Record<string, jest.Mock>>; callbacks: Array<(error: Error | null) => void>; setCategory: jest.Mock };
beforeEach(() => { jest.clearAllMocks(); soundMock.instances.length = 0; soundMock.callbacks.length = 0; jest.spyOn(Image, 'resolveAssetSource').mockReturnValue({ uri: 'file:///mock/audio.wav' } as never); jest.spyOn(Vibration, 'vibrate').mockImplementation(() => undefined); });
afterEach(() => { jest.restoreAllMocks(); });

describe('gestores de áudio', () => {
  it('passa a URI resolvida e basePath vazio ao leitor nativo do lançamento', () => {
    const audio = new DiceRollAudio();
    expect(soundMock).toHaveBeenCalledWith('file:///mock/audio.wav', '', expect.any(Function));
    audio.dispose();
  });
  it('carrega a música em loop, toca quando ativa e pausa quando desativada', () => {
    const music = new BackgroundMusicManager();
    music.setPlaybackAllowed(true);
    const sound = soundMock.instances[0];
    soundMock.callbacks[0](null);
    expect(sound.setNumberOfLoops).toHaveBeenCalledWith(-1);
    expect(sound.play).toHaveBeenCalled();
    music.setPlaybackAllowed(false);
    expect(sound.pause).toHaveBeenCalled();
    music.dispose();
  });
  it('aciona os efeitos de resposta correta/incorreta e o bip/vibração do relógio', () => {
    const feedback = new GameFeedbackEffects(true, true);
    feedback.playAnswerFeedback(true);
    feedback.playAnswerFeedback(false);
    feedback.playCountdownTick();
    feedback.playTimeoutFeedback();
    expect(soundMock.instances[0].play).toHaveBeenCalled();
    expect(soundMock.instances[1].play).toHaveBeenCalled();
    expect(soundMock.instances[2].play).toHaveBeenCalled();
    expect(soundMock.instances[3].play).toHaveBeenCalled();
    expect(Vibration.vibrate).toHaveBeenCalledWith(55);
    expect(Vibration.vibrate).toHaveBeenCalledWith(550);
    feedback.dispose();
  });

  it('respeita as opções desligadas de som e vibração', () => {
    const feedback = new GameFeedbackEffects(true, true);
    feedback.setSettings(false, false);
    feedback.playAnswerFeedback(true);
    feedback.playCountdownTick();
    expect(soundMock.instances.every(sound => !sound.play.mock.calls.length)).toBe(true);
    expect(Vibration.vibrate).not.toHaveBeenCalled();
    feedback.dispose();
  });
});



