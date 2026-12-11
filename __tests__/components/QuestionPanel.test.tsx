/**
 * Testa o conteúdo, acessibilidade e seleção de respostas do painel de pergunta.
 * O teste usa o renderer do React Native sem depender de um telemóvel.
 */
import React from 'react';
import { Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { QuestionPanel } from '../../src/components/QuestionPanel';
import type { Question } from '../../src/domain/Question';

const question: Question = { category: 'SCIENCE', type: 'MULTIPLE_CHOICE', text: 'Which planet is known as the Red Planet?', correctAnswer: 'Mars', answers: ['Venus', 'Mars', 'Jupiter', 'Mercury'] };
function makePanel(overrides: Partial<React.ComponentProps<typeof QuestionPanel>> = {}) {
  return <QuestionPanel question={question} questionNumber={4} totalQuestionCount={15} secondsRemaining={15} selectedAnswer={null} correctAnswer={null} answerLocked={false} onSelectAnswer={jest.fn()} {...overrides} />;
}
function visibleText(renderer: ReactTestRenderer.ReactTestRenderer): string {
  return renderer.root.findAllByType(Text).flatMap(node => Array.isArray(node.props.children) ? node.props.children.map(String) : [String(node.props.children)]).join(' ').replace(/\s+/g, ' ');
}
function buttons(renderer: ReactTestRenderer.ReactTestRenderer) {
  return renderer.root.findAll(node => node.props.accessibilityRole === 'button' && typeof node.props.onPress === 'function');
}

describe('QuestionPanel', () => {
  it('apresenta enunciado, progresso, contador e todas as respostas', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => { renderer = ReactTestRenderer.create(makePanel()); });
    const text = visibleText(renderer);
    expect(text).toContain('Question 4 of 15');
    expect(text).toContain('15 s');
    expect(text).toContain(question.text);
    for (const answer of question.answers) expect(text).toContain(answer);
    expect(buttons(renderer)).toHaveLength(4);
  });

  it('envia a resposta escolhida ao callback e desativa opções após resposta', async () => {
    const onSelectAnswer = jest.fn();
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => { renderer = ReactTestRenderer.create(makePanel({ onSelectAnswer })); });
    await act(async () => { buttons(renderer)[1].props.onPress(); });
    expect(onSelectAnswer).toHaveBeenCalledWith('Mars');
    await act(async () => { renderer.update(makePanel({ answerLocked: true, selectedAnswer: 'Mars', correctAnswer: 'Mars', onSelectAnswer })); });
    expect(buttons(renderer).every(button => button.props.disabled)).toBe(true);
  });

  it('assinala o contador urgente nos últimos três segundos', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => { renderer = ReactTestRenderer.create(makePanel({ secondsRemaining: 3 })); });
    const timer = renderer.root.findAllByType(Text).find(node => node.props.accessibilityLabel === '3 seconds remaining');
    expect(timer).toBeDefined();
    expect(timer?.props.accessibilityLiveRegion).toBe('polite');
  });
});
