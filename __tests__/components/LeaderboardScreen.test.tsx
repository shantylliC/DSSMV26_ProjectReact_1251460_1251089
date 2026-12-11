/**
 * Testa o estado de carregamento e as decisões de submissão do leaderboard.
 * O repositório remoto é simulado, sem ligar à base de dados real.
 */
jest.mock('../../src/data/network/SupabaseLeaderboardRepository', () => {
  const mockLeaderboardRepository = { submitResult: jest.fn(), getTop10: jest.fn(), getPlayerStats: jest.fn() };
  return { leaderboardRepository: mockLeaderboardRepository, __mockLeaderboardRepository: mockLeaderboardRepository };
});
import React from 'react';
import { Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { LeaderboardScreen } from '../../src/screens/LeaderboardScreen';
import type { GameResult } from '../../src/domain/LeaderboardRepository';

const repository = (jest.requireMock('../../src/data/network/SupabaseLeaderboardRepository') as { __mockLeaderboardRepository: { submitResult: jest.Mock; getTop10: jest.Mock; getPlayerStats: jest.Mock } }).__mockLeaderboardRepository;
const result: GameResult = { playerId: 'player-1', nickname: 'Dice', score: 100, bestStreak: 4 };
let renderer!: ReactTestRenderer.ReactTestRenderer;
function textValues() { return renderer.root.findAllByType(Text).flatMap(node => Array.isArray(node.props.children) ? node.props.children.map(String) : [String(node.props.children)]); }
function makeScreen(gameResult: GameResult | null = null, isGodModeResult = false, onBackToHome = jest.fn()) {
  return <LeaderboardScreen result={gameResult} isGodModeResult={isGodModeResult} onBackToHome={onBackToHome} />;
}

beforeEach(() => { jest.clearAllMocks(); repository.getTop10.mockReturnValue(new Promise(() => undefined)); });

describe('LeaderboardScreen', () => {
  it('apresenta o indicador enquanto espera pelo Top 10', () => {
    act(() => { renderer = ReactTestRenderer.create(makeScreen()); });
    expect(repository.getTop10).toHaveBeenCalledTimes(1);
    expect(textValues()).toContain('Loading leaderboard...');
  });

  it('inicia o envio de uma partida normal antes da consulta ao ranking', () => {
    repository.submitResult.mockReturnValue(new Promise(() => undefined));
    act(() => { renderer = ReactTestRenderer.create(makeScreen(result, false)); });
    expect(repository.submitResult).toHaveBeenCalledWith(result);
    expect(repository.getTop10).not.toHaveBeenCalled();
  });

  it('consulta o ranking mas não envia a pontuação artificial do modo Deus', () => {
    const godResult = { ...result, score: 999999, bestStreak: 15 };
    act(() => { renderer = ReactTestRenderer.create(makeScreen(godResult, true)); });
    expect(repository.submitResult).not.toHaveBeenCalled();
    expect(repository.getTop10).toHaveBeenCalledTimes(1);
  });

  it('expõe uma ação para voltar à Home', () => {
    const onBackToHome = jest.fn();
    act(() => { renderer = ReactTestRenderer.create(makeScreen(null, false, onBackToHome)); });
    const button = renderer.root.findAll(node => node.props.accessibilityRole === 'button' && typeof node.props.onPress === 'function').find(node => node.findAllByType(Text).some(text => text.props.children === 'Back to Home'));
    expect(button).toBeDefined();
    act(() => { button?.props.onPress(); });
    expect(onBackToHome).toHaveBeenCalledTimes(1);
  });
});
