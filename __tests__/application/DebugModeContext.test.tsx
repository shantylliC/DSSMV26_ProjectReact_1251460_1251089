/**
 * Testa restauração e alternância persistida do modo Deus no Provider.
 * O repositório é simulado; a gravação falhada não altera o estado visível.
 */
jest.mock('../../src/data/local/AsyncStorageDebugModeRepository', () => {
  const mockDebugModeRepository = { isGodModeEnabled: jest.fn(), saveGodModeEnabled: jest.fn() };
  return { debugModeRepository: mockDebugModeRepository, __mockDebugModeRepository: mockDebugModeRepository };
});
import React from 'react';
import { Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { DebugModeProvider, useDebugMode } from '../../src/application/DebugModeContext';

const repository = (jest.requireMock('../../src/data/local/AsyncStorageDebugModeRepository') as { __mockDebugModeRepository: { isGodModeEnabled: jest.Mock; saveGodModeEnabled: jest.Mock } }).__mockDebugModeRepository;
let mode: ReturnType<typeof useDebugMode> | undefined;
function Probe() { mode = useDebugMode(); return <Text>{mode.isGodModeEnabled ? 'god' : 'normal'}</Text>; }
let renderer: ReactTestRenderer.ReactTestRenderer;
beforeEach(() => { jest.clearAllMocks(); repository.isGodModeEnabled.mockResolvedValue(false); repository.saveGodModeEnabled.mockResolvedValue(undefined); mode = undefined; });
async function mount() { await act(async () => { renderer = ReactTestRenderer.create(<DebugModeProvider><Probe /></DebugModeProvider>); await Promise.resolve(); }); return renderer; }

describe('DebugModeProvider', () => {
  it('restaura a preferência gravada no dispositivo', async () => {
    repository.isGodModeEnabled.mockResolvedValue(true);
    await mount();
    expect(mode?.isGodModeEnabled).toBe(true);
    expect(mode?.isInitializing).toBe(false);
  });
  it('grava a nova preferência antes de a publicar no estado', async () => {
    await mount();
    let enabled!: boolean;
    await act(async () => { enabled = await mode!.toggleGodMode(); });
    expect(repository.saveGodModeEnabled).toHaveBeenCalledWith(true);
    expect(enabled).toBe(true);
    expect(mode?.isGodModeEnabled).toBe(true);
  });
  it('mantém o estado anterior quando a gravação falha', async () => {
    await mount();
    repository.saveGodModeEnabled.mockRejectedValueOnce(new Error('storage error'));
    await expect(mode!.toggleGodMode()).rejects.toThrow('storage error');
    expect(mode?.isGodModeEnabled).toBe(false);
  });
});
