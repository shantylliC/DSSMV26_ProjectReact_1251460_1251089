/**
 * Testa as regras puras do domínio: nickname, pontuação e transições da partida.
 * Não usa rede, armazenamento nem componentes visuais.
 */
import { GameSession, QUESTIONS_PER_BLOCK, TOTAL_QUESTION_COUNT } from '../../src/domain/GameSession';
import { ScoreCalculator } from '../../src/domain/ScoreCalculator';
import { isNicknameValid, normalizeNickname, MAX_NICKNAME_LENGTH } from '../../src/domain/nicknameRules';
import type { Question } from '../../src/domain/Question';

const question: Question = { category: 'SCIENCE', type: 'TRUE_FALSE', text: 'Question?', correctAnswer: 'True', answers: ['True', 'False'] };
const block = (): Question[] => [question, question, question];

describe('nicknameRules', () => {
  it('remove espaços laterais e aceita apenas 1 a 9 caracteres', () => {
    expect(normalizeNickname('  Dice  ')).toBe('Dice');
    expect(isNicknameValid('Player123')).toBe(true);
    expect(isNicknameValid('Player1234')).toBe(false);
    expect(isNicknameValid('   ')).toBe(false);
    expect(MAX_NICKNAME_LENGTH).toBe(9);
  });
});

describe('ScoreCalculator', () => {
  it('aplica a base, o tempo restante e o streak atual', () => {
    expect(ScoreCalculator.calculate(5, 2)).toBe(135);
  });
  it('não atribui pontos quando o tempo terminou ou é inválido', () => {
    expect(ScoreCalculator.calculate(0, 7)).toBe(0);
    expect(ScoreCalculator.calculate(-1, 7)).toBe(0);
  });
});

describe('GameSession', () => {
  it('só inicia o carregamento no estado de espera e exige três perguntas', () => {
    const session = new GameSession();
    expect(session.beginBlockLoading()).toBe(true);
    expect(session.beginBlockLoading()).toBe(false);
    expect(session.startNewBlock(block().slice(0, 2))).toBe(false);
    expect(session.startNewBlock(block())).toBe(true);
    expect(session.getState()).toBe('IN_BREAK');
  });

  it('atualiza pontos e streak, reinicia o streak em erro e timeout', () => {
    const session = new GameSession();
    session.beginBlockLoading();
    session.startNewBlock(block());
    expect(session.startQuestion()).toBe(true);
    expect(session.processAnswer('True', 15)).toBe(true);
    expect(session.getCurrentStreak()).toBe(1);
    expect(session.getBestStreak()).toBe(1);
    expect(session.getTotalScore()).toBe(260);
    expect(session.startQuestion()).toBe(true);
    expect(session.processAnswer('False', 15)).toBe(false);
    expect(session.getCurrentStreak()).toBe(0);
    expect(session.getBestStreak()).toBe(1);
    expect(session.startQuestion()).toBe(true);
    expect(session.processTimeout()).toBe(true);
    expect(session.getCurrentStreak()).toBe(0);
    expect(session.getState()).toBe('WAITING_FOR_ROLL');
  });

  it('termina uma partida normal após cinco blocos de três perguntas', () => {
    const session = new GameSession();
    expect(session.getTotalQuestionCount()).toBe(TOTAL_QUESTION_COUNT);
    for (let blockIndex = 0; blockIndex < TOTAL_QUESTION_COUNT / QUESTIONS_PER_BLOCK; blockIndex += 1) {
      expect(session.beginBlockLoading()).toBe(true);
      expect(session.startNewBlock(block())).toBe(true);
      for (let questionIndex = 0; questionIndex < QUESTIONS_PER_BLOCK; questionIndex += 1) {
        expect(session.startQuestion()).toBe(true);
        expect(session.processAnswer('True', 15)).toBe(true);
      }
    }
    expect(session.getState()).toBe('FINISHED');
    expect(session.getQuestionNumber()).toBe(15);
    expect(session.getBestStreak()).toBe(15);
    expect(session.getTotalScore()).toBe(6525);
  });

  it('limita o modo Deus a um bloco e conserva os valores de teste', () => {
    const session = new GameSession(true);
    expect(session.getTotalQuestionCount()).toBe(3);
    expect(session.getTotalScore()).toBe(999999);
    expect(session.getBestStreak()).toBe(15);
    session.beginBlockLoading();
    session.startNewBlock(block());
    session.startQuestion();
    session.processAnswer('False', 0);
    expect(session.getTotalScore()).toBe(999999);
    expect(session.getCurrentStreak()).toBe(15);
  });
});
