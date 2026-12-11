/**
 * Smoke test da árvore principal: simula dependências nativas e perfil local.
 * Não prova o funcionamento físico de áudio, sensores ou uma instalação real.
 */
jest.mock('@react-native-async-storage/async-storage', () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: jest.fn(async (key: string) => values.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => { values.set(key, value); }),
    removeItem: jest.fn(async (key: string) => { values.delete(key); }),
  };
  return { createAsyncStorage: jest.fn(() => storage) };
});
jest.mock('react-native-sound', () => ({
  __esModule: true,
  default: class MockSound {
    static setCategory() {}
    setVolume() {}
    setNumberOfLoops() {}
    setCurrentTime() {}
    isLoaded() { return true; }
    isPlaying() { return false; }
    play() {}
    pause() {}
    stop(callback?: () => void) { callback?.(); }
    release() {}
    constructor(_uri: string, _basePath: string, callback?: (error: Error | null) => void) { callback?.(null); }
  },
}));
jest.mock('react-native-accelerometer', () => ({
  isAvailable: jest.fn(async () => false), setGravityFilter: jest.fn(),
  setUpdateInterval: jest.fn(), startUpdates: jest.fn(), stopUpdates: jest.fn(),
  addListener: jest.fn(() => ({ remove: jest.fn() })),
}));
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import App from '../App';

test('monta a árvore principal da aplicação sem depender de serviços nativos reais', async () => {
  await act(async () => {
    ReactTestRenderer.create(<App />);
    await Promise.resolve();
    await Promise.resolve();
  });
});
