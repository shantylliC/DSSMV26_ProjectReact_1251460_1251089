/**
 * QuestionPanel.tsx — apresenta a pergunta, o relógio e as opções de resposta.
 *
 * DiceRollScreen controla o temporizador e a sessão. Este componente limita-se
 * à interface, envia a opção escolhida ao callback e revela as cores de feedback.
 */
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { Question } from '../domain/Question';
import { COLORS, FONTS } from '../theme/theme';

interface QuestionPanelProps {
  readonly question: Question;
  readonly questionNumber: number;
  readonly totalQuestionCount: number;
  readonly secondsRemaining: number;
  readonly selectedAnswer: string | null;
  readonly correctAnswer: string | null;
  readonly answerLocked: boolean;
  readonly onSelectAnswer: (answer: string) => void;
}

/** Desenha os dados da pergunta sem assumir as regras do jogo. */
export function QuestionPanel({
  question,
  questionNumber,
  totalQuestionCount,
  secondsRemaining,
  selectedAnswer,
  correctAnswer,
  answerLocked,
  onSelectAnswer,
}: QuestionPanelProps) {
  const timerIsUrgent = secondsRemaining <= 3;

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.questionNumber}>
          Question {questionNumber} of {totalQuestionCount}
        </Text>
        <Text
          accessibilityLabel={secondsRemaining + ' seconds remaining'}
          accessibilityLiveRegion="polite"
          style={[styles.timer, timerIsUrgent ? styles.timerUrgent : null]}>
          {secondsRemaining}s
        </Text>
      </View>

      <ScrollView
        style={styles.questionArea}
        contentContainerStyle={styles.questionContent}
        showsVerticalScrollIndicator={false}>
        <Text accessibilityLiveRegion="polite" style={styles.questionText}>
          {question.text}
        </Text>
      </ScrollView>

      <View style={styles.answersContainer}>
        {question.answers.map((answer, index) => {
          const isCorrect = answerLocked && answer === correctAnswer;
          const isIncorrect = answerLocked && answer !== correctAnswer;
          const answerStyle = isCorrect
            ? styles.correctAnswer
            : isIncorrect
              ? styles.incorrectAnswer
              : styles.answerButton;
          const answerTextStyle =
            isCorrect || isIncorrect ? styles.feedbackAnswerText : null;

          return (
            <Pressable
              key={questionNumber + '-' + index + '-' + answer}
              accessibilityRole="button"
              accessibilityLabel={answer}
              accessibilityState={{
                disabled: answerLocked,
                selected: selectedAnswer === answer,
              }}
              disabled={answerLocked}
              onPress={() => onSelectAnswer(answer)}
              style={({ pressed }) => [
                styles.answerButtonBase,
                answerStyle,
                pressed && !answerLocked ? styles.answerPressed : null,
              ]}>
              <Text style={[styles.answerText, answerTextStyle]}>{answer}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 8,
  },
  header: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  questionNumber: {
    flex: 1,
    color: COLORS.white,
    fontFamily: FONTS.bold,
    fontSize: 19,
    paddingRight: 10,
  },
  timer: {
    color: COLORS.white,
    fontFamily: FONTS.extraBold,
    fontSize: 25,
  },
  timerUrgent: { color: '#FF5A5F' },
  questionArea: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minHeight: 0,
    marginTop: 0,
  },
  questionContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
    paddingVertical: 4,
  },
  questionText: {
    color: COLORS.white,
    fontFamily: FONTS.bold,
    fontSize: 27,
    lineHeight: 35,
    textAlign: 'center',
    textAlignVertical: 'center',
  },
  answersContainer: {
    flexGrow: 2,
    flexShrink: 1,
    flexBasis: 0,
    minHeight: 0,
    justifyContent: 'space-evenly',
    paddingTop: 6,
    paddingBottom: 4,
  },
  answerButtonBase: {
    flex: 1,
    minHeight: 60,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 5,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  answerButton: { backgroundColor: '#E65378' },
  answerPressed: { opacity: 0.78 },
  correctAnswer: { backgroundColor: '#168A45' },
  incorrectAnswer: { backgroundColor: '#C62828' },
  answerText: {
    color: COLORS.darkBlue,
    fontFamily: FONTS.bold,
    fontSize: 24,
    lineHeight: 32,
    textAlign: 'center',
  },
  feedbackAnswerText: { color: COLORS.white },
});

