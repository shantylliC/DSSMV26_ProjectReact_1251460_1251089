/**
 * DiceRollScreen.tsx â€” espera o abanÃ£o, anima os dados e carrega um bloco.
 *
 * RootNavigator abre este ecrÃ£ a partir do botÃ£o Let's Play!. ShakeDetector
 * transforma o acelerÃ³metro num evento de abanÃ£o; os dois LottieView animam em
 * paralelo; OpenTdbQuestionRepository pede trÃªs perguntas sem bloquear a UI.
 * O resumo sÃ³ aparece quando a animaÃ§Ã£o e o pedido terminam. Se a app sair do
 * primeiro plano durante o lanÃ§amento, o pedido e a animaÃ§Ã£o parcial sÃ£o
 * invalidados. O prÃ³ximo passo do projeto React serÃ¡ apresentar as perguntas.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import LottieView from 'lottie-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DiceRollAudio } from '../data/audio/DiceRollAudio';
import { questionRepository } from '../data/network/OpenTdbQuestionRepository';
import { ShakeDetector } from '../data/sensors/ShakeDetector';
import type { Category, Question, QuestionType } from '../domain/Question';
import { COLORS, FONTS } from '../theme/theme';

const DICE_ANIMATION = require('../assets/animations/dice_animation.json');
const SHAKE_INSTRUCTION = 'Shake your phone to roll the dice!';
const IDLE_MOTIVATION = 'Come on, roll it! So you can become a Dice Master!';
const LOADING_MESSAGE = 'Loading questionsâ€¦';
const QUESTION_LOAD_FAILURE =
  'Opsss! The Dices fell of the Table. Try Again!';
const SENSOR_UNAVAILABLE =
  'The accelerometer is unavailable. Tap below to roll the dice.';
const TOTAL_QUESTION_COUNT = 15;
const QUESTIONS_PER_BLOCK = 3;
const SUMMARY_DURATION_MS = 7000;
const IDLE_MESSAGE_DELAY_MS = 15000;

const CATEGORY_BY_DICE: readonly Category[] = [
  'ART',
  'SCIENCE',
  'HISTORY',
  'CINEMA',
  'VIDEOGAMES',
  'MUSIC',
];

const CATEGORY_LABELS: Record<Category, string> = {
  ART: 'Art',
  SCIENCE: 'Science & Nature',
  HISTORY: 'History',
  CINEMA: 'Film',
  VIDEOGAMES: 'Video Games',
  MUSIC: 'Music',
};

type ScreenPhase = 'waiting' | 'rolling' | 'summary' | 'ready';
type AnimationName = 'question' | 'answer';

interface DiceResult {
  readonly attemptId: number;
  readonly firstDiceNumber: number;
  readonly secondDiceNumber: number;
  readonly category: Category;
  readonly questionType: QuestionType;
}

interface ActiveRoll extends DiceResult {
  readonly completedAnimations: Set<AnimationName>;
  questions: Question[] | null;
}

interface DiceRollScreenProps {
  readonly onBack: () => void;
}

/** Sorteia uma face entre um e seis, sem depender do resultado visual da Lottie. */
function rollDie(): number {
  return Math.floor(Math.random() * 6) + 1;
}

/** Associa a primeira face do dado Ã  categoria usada no pedido OpenTDB. */
function categoryForDice(number: number): Category {
  return CATEGORY_BY_DICE[number - 1];
}

/** Converte a categoria interna no rÃ³tulo em inglÃªs mostrado no resumo. */
function getCategoryLabel(category: Category): string {
  return CATEGORY_LABELS[category];
}

/** Converte o formato interno no rÃ³tulo em inglÃªs mostrado no resumo. */
function getQuestionTypeLabel(type: QuestionType): string {
  return type === 'TRUE_FALSE' ? 'True or False' : 'Multiple Choice';
}

/** Reconhece o cancelamento normal de fetch quando o jogador sai do ecrÃ£. */
function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

/** Apresenta o ecrÃ£ de abanÃ£o e coordena sensor, animaÃ§Ã£o, rede e resumo. */
export function DiceRollScreen({ onBack }: DiceRollScreenProps) {
  const { width, height } = useWindowDimensions();
  const [phase, setPhaseState] = useState<ScreenPhase>('waiting');
  const phaseRef = useRef<ScreenPhase>('waiting');
  const [statusMessage, setStatusMessage] = useState(SHAKE_INSTRUCTION);
  const [sensorAvailable, setSensorAvailable] = useState<boolean | null>(null);
  const [diceResult, setDiceResult] = useState<DiceResult | null>(null);
  const [loadedQuestions, setLoadedQuestions] = useState<Question[]>([]);
  const [appIsActive, setAppIsActive] = useState(
    AppState.currentState === 'active',
  );

  const attemptIdRef = useRef(0);
  const activeRollRef = useRef<ActiveRoll | null>(null);
  const requestControllerRef = useRef<AbortController | null>(null);
  const detectorRef = useRef<ShakeDetector | null>(null);
  const audioRef = useRef<DiceRollAudio | null>(null);
  const screenFocusedRef = useRef(false);
  const screenActiveRef = useRef(false);
  const appStateRef = useRef(AppState.currentState);
  const summaryRemainingMsRef = useRef(SUMMARY_DURATION_MS);
  const questionAnimationRef = useRef<LottieView>(null);
  const answerAnimationRef = useRef<LottieView>(null);
  const startListeningRef = useRef<() => void>(() => undefined);
  const beginRollRef = useRef<() => void>(() => undefined);
  const resetForNextVisitRef = useRef<() => void>(() => undefined);
  const cancelInterruptedRollRef = useRef<() => void>(() => undefined);

  /** Atualiza o estado React e a referÃªncia sÃ­ncrona usada pelos callbacks nativos. */
  const setPhase = useCallback((nextPhase: ScreenPhase) => {
    phaseRef.current = nextPhase;
    setPhaseState(nextPhase);
  }, []);

  /** Cancela uma tentativa parcial e deixa a prÃ³xima tentativa comeÃ§ar do zero. */
  const cancelInterruptedRoll = useCallback(() => {
    if (phaseRef.current !== 'rolling') {
      return;
    }

    attemptIdRef.current += 1;
    requestControllerRef.current?.abort();
    requestControllerRef.current = null;
    activeRollRef.current = null;
    audioRef.current?.stop();
    questionAnimationRef.current?.pause();
    answerAnimationRef.current?.pause();
    setDiceResult(null);
    setLoadedQuestions([]);
    setStatusMessage(SHAKE_INSTRUCTION);
    setPhase('waiting');
  }, [setPhase]);

  /** Descarta todo o resultado anterior quando o jogador sai do ecrÃ£ do jogo. */
  const resetForNextVisit = useCallback(() => {
    attemptIdRef.current += 1;
    requestControllerRef.current?.abort();
    requestControllerRef.current = null;
    activeRollRef.current = null;
    audioRef.current?.stop();
    questionAnimationRef.current?.pause();
    answerAnimationRef.current?.pause();
    summaryRemainingMsRef.current = SUMMARY_DURATION_MS;
    setDiceResult(null);
    setLoadedQuestions([]);
    setSensorAvailable(null);
    setStatusMessage(SHAKE_INSTRUCTION);
    setPhase('waiting');
  }, [setPhase]);

  /** Tenta mostrar o resumo apenas quando as duas animaÃ§Ãµes e a rede concluÃ­ram. */
  const showSummaryWhenReady = useCallback(
    (attemptId: number) => {
      const currentRoll = activeRollRef.current;

      if (
        currentRoll === null ||
        currentRoll.attemptId !== attemptId ||
        currentRoll.completedAnimations.size !== 2 ||
        currentRoll.questions === null ||
        phaseRef.current !== 'rolling'
      ) {
        return;
      }

      requestControllerRef.current = null;
      setLoadedQuestions(currentRoll.questions);
      summaryRemainingMsRef.current = SUMMARY_DURATION_MS;
      audioRef.current?.stop();
      setPhase('summary');
    },
    [setPhase],
  );

  /** Mostra a falha e volta a ouvir o sensor para permitir repetir o lanÃ§amento. */
  const handleQuestionLoadFailure = useCallback(
    (attemptId: number) => {
      if (attemptId !== attemptIdRef.current) {
        return;
      }

      requestControllerRef.current = null;
      activeRollRef.current = null;
      audioRef.current?.stop();
      questionAnimationRef.current?.pause();
      answerAnimationRef.current?.pause();
      setStatusMessage(QUESTION_LOAD_FAILURE);
      setPhase('waiting');
      startListeningRef.current();
    },
    [setPhase],
  );

  /** Regista o fim de cada Lottie sem aceitar eventos de uma tentativa antiga. */
  const handleAnimationFinish = useCallback(
    (animationName: AnimationName, wasCancelled?: boolean) => {
      if (wasCancelled || phaseRef.current !== 'rolling') {
        return;
      }

      const currentRoll = activeRollRef.current;

      if (currentRoll === null) {
        return;
      }

      currentRoll.completedAnimations.add(animationName);
      showSummaryWhenReady(currentRoll.attemptId);
    },
    [showSummaryWhenReady],
  );

  /** Sorteia os dados, inicia som/animaÃ§Ãµes e carrega trÃªs perguntas em paralelo. */
  const beginRoll = useCallback(() => {
    if (phaseRef.current !== 'waiting' || !screenActiveRef.current) {
      return;
    }

    const attemptId = attemptIdRef.current + 1;
    attemptIdRef.current = attemptId;

    const firstDiceNumber = rollDie();
    const secondDiceNumber = rollDie();
    const category = categoryForDice(firstDiceNumber);
    const questionType: QuestionType =
      secondDiceNumber <= 3 ? 'TRUE_FALSE' : 'MULTIPLE_CHOICE';

    activeRollRef.current = {
      attemptId,
      firstDiceNumber,
      secondDiceNumber,
      category,
      questionType,
      completedAnimations: new Set<AnimationName>(),
      questions: null,
    };

    setDiceResult({
      attemptId,
      firstDiceNumber,
      secondDiceNumber,
      category,
      questionType,
    });
    setLoadedQuestions([]);
    setStatusMessage(LOADING_MESSAGE);
    setSensorAvailable(true);
    setPhase('rolling');
    detectorRef.current?.stop();
    audioRef.current?.playLoop();

    const controller = new AbortController();
    requestControllerRef.current = controller;

    // A rede e a animaÃ§Ã£o decorrem em paralelo; nenhuma espera pela outra para comeÃ§ar.
    questionRepository
      .getQuestions(
        category,
        questionType,
        QUESTIONS_PER_BLOCK,
        controller.signal,
      )
      .then(questions => {
        const currentRoll = activeRollRef.current;

        if (
          attemptId !== attemptIdRef.current ||
          currentRoll === null ||
          currentRoll.attemptId !== attemptId
        ) {
          return;
        }

        if (questions.length !== QUESTIONS_PER_BLOCK) {
          handleQuestionLoadFailure(attemptId);
          return;
        }

        currentRoll.questions = questions;
        showSummaryWhenReady(attemptId);
      })
      .catch(error => {
        if (isAbortError(error) || attemptId !== attemptIdRef.current) {
          return;
        }

        handleQuestionLoadFailure(attemptId);
      });
  }, [handleQuestionLoadFailure, setPhase, showSummaryWhenReady]);

  /** Inicia ou retoma a escuta do acelerÃ³metro enquanto o ecrÃ£ estÃ¡ ativo. */
  const startListening = useCallback(async () => {
    const detector = detectorRef.current;

    if (detector === null || !screenActiveRef.current) {
      return;
    }

    try {
      const available = await detector.start(() => {
        if (phaseRef.current === 'waiting') {
          beginRollRef.current();
        }
      });

      if (!screenActiveRef.current) {
        detector.stop();
        return;
      }

      setSensorAvailable(available);

      if (!available) {
        setStatusMessage(SENSOR_UNAVAILABLE);
      } else {
        setStatusMessage(currentMessage =>
          currentMessage === SENSOR_UNAVAILABLE
            ? SHAKE_INSTRUCTION
            : currentMessage,
        );
      }
    } catch {
      setSensorAvailable(false);
      setStatusMessage(SENSOR_UNAVAILABLE);
    }
  }, []);

  // Guarda os callbacks atuais para eventos nativos sem recriar a subscriÃ§Ã£o do sensor.
  useEffect(() => {
    beginRollRef.current = beginRoll;
    startListeningRef.current = () => {
      startListening().catch(() => undefined);
    };
    resetForNextVisitRef.current = resetForNextVisit;
    cancelInterruptedRollRef.current = cancelInterruptedRoll;
  }, [
    beginRoll,
    cancelInterruptedRoll,
    resetForNextVisit,
    startListening,
  ]);

  // PrÃ©-carrega o som uma vez; o cleanup liberta o recurso nativo ao destruir o ecrÃ£.
  useEffect(() => {
    const audio = new DiceRollAudio();
    audioRef.current = audio;

    return () => {
      audio.dispose();
      audioRef.current = null;
    };
  }, []);

  // MantÃ©m a mensagem motivacional apenas enquanto se espera pelo primeiro abanÃ£o.
  useEffect(() => {
    if (
      phase !== 'waiting' ||
      statusMessage !== SHAKE_INSTRUCTION ||
      !appIsActive
    ) {
      return undefined;
    }

    const idleTimer = setTimeout(() => {
      setStatusMessage(IDLE_MOTIVATION);
    }, IDLE_MESSAGE_DELAY_MS);

    return () => clearTimeout(idleTimer);
  }, [appIsActive, phase, statusMessage]);

  // Conta os sete segundos do resumo e suspende essa contagem quando a app pausa.
  useEffect(() => {
    if (phase !== 'summary' || !appIsActive) {
      return undefined;
    }

    const remainingAtStart = summaryRemainingMsRef.current;
    const startedAt = Date.now();
    const summaryTimer = setTimeout(() => {
      summaryRemainingMsRef.current = 0;
      setPhase('ready');
    }, remainingAtStart);

    return () => {
      clearTimeout(summaryTimer);
      summaryRemainingMsRef.current = Math.max(
        0,
        remainingAtStart - (Date.now() - startedAt),
      );
    };
  }, [appIsActive, phase, setPhase]);

  // Cancela um lanÃ§amento incompleto se Android/iOS enviar a app para segundo plano.
  useEffect(() => {
    const appStateSubscription = AppState.addEventListener(
      'change',
      nextAppState => {
        appStateRef.current = nextAppState;
        const isActive = nextAppState === 'active';
        setAppIsActive(isActive);

        if (!isActive) {
          screenActiveRef.current = false;
          detectorRef.current?.stop();
          cancelInterruptedRollRef.current();
        } else if (screenFocusedRef.current) {
          screenActiveRef.current = true;
          startListeningRef.current();
        }
      },
    );

    return () => appStateSubscription.remove();
  }, []);

  // Ativa o sensor sÃ³ quando o ecrÃ£ estÃ¡ focado e devolve o foco ao status bar anterior.
  useFocusEffect(
    useCallback(() => {
      screenFocusedRef.current = true;
      screenActiveRef.current = AppState.currentState === 'active';

      const detector = new ShakeDetector();
      detectorRef.current = detector;

      if (screenActiveRef.current) {
        startListeningRef.current();
      }

      StatusBar.setBarStyle('light-content');

      return () => {
        screenFocusedRef.current = false;
        screenActiveRef.current = false;
        detector.stop();

        if (detectorRef.current === detector) {
          detectorRef.current = null;
        }

        resetForNextVisitRef.current();
        audioRef.current?.stop();
        StatusBar.setBarStyle('dark-content');
      };
    }, []),
  );

  const diceSize = Math.min(width * 0.43, height * 0.29, 220);
  const questionNumber = 1;
  const progressWidth = (questionNumber / TOTAL_QUESTION_COUNT) * 100;

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to Home"
          hitSlop={8}
          onPress={onBack}
          style={({ pressed }) => [
            styles.backButton,
            pressed ? styles.backButtonPressed : null,
          ]}>
          <Text style={styles.backButtonText}>â€¹</Text>
        </Pressable>
        <Text style={styles.headerTitle}>DICE ROLL</Text>
        <View style={styles.headerSpacer} />
      </View>

      {phase === 'summary' || phase === 'ready' ? (
        <View style={styles.summaryContent}>
          <Text style={styles.summaryHeading}>Roll Summary</Text>

          <View style={styles.diceSummaryRow}>
            <View style={styles.diceSummaryColumn}>
              <Text style={styles.summaryLabel}>QUESTION</Text>
              <Text style={styles.diceNumber}>
                No. {diceResult?.firstDiceNumber ?? 'â€”'}
              </Text>
              <Text style={styles.summaryValue}>
                {diceResult === null
                  ? 'â€”'
                  : getCategoryLabel(diceResult.category)}
              </Text>
            </View>

            <View style={styles.summaryDivider} />

            <View style={styles.diceSummaryColumn}>
              <Text style={styles.summaryLabel}>ANSWER</Text>
              <Text style={styles.diceNumber}>
                No. {diceResult?.secondDiceNumber ?? 'â€”'}
              </Text>
              <Text style={styles.summaryValue}>
                {diceResult === null
                  ? 'â€”'
                  : getQuestionTypeLabel(diceResult.questionType)}
              </Text>
            </View>
          </View>

          <Text style={styles.questionProgress}>
            Question {questionNumber}/{TOTAL_QUESTION_COUNT}
          </Text>
          <View
            accessibilityRole="progressbar"
            accessibilityLabel={
              'Question ' +
              questionNumber +
              ' of ' +
              TOTAL_QUESTION_COUNT
            }
            accessibilityValue={{
              min: 0,
              max: TOTAL_QUESTION_COUNT,
              now: questionNumber,
            }}
            style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: progressWidth + '%' },
              ]}
            />
          </View>

          <View style={styles.scoreStreakRow}>
            <Text style={styles.scoreText}>Score: 0</Text>
            <Text style={styles.streakText}>Streak: 0</Text>
          </View>

          {phase === 'summary' ? (
            <Text style={styles.blockMessage}>
              {loadedQuestions.length} questions loaded from OpenTDB.
            </Text>
          ) : (
            <Text style={styles.blockMessage}>
              The question screen is the next React step.
            </Text>
          )}
        </View>
      ) : (
        <View style={styles.rollContent}>
          <Text
            accessibilityLiveRegion="polite"
            style={styles.instruction}>
            {statusMessage}
          </Text>

          <View style={styles.diceRow}>
            <View style={[styles.dieColumn, { width: diceSize }]}>
              <Text style={styles.dieLabel}>Question</Text>
              <View
                accessible
                accessibilityLabel="Question die animation"
                style={{ width: diceSize, height: diceSize }}>
                <LottieView
                  key={'question-' + (diceResult?.attemptId ?? 'idle')}
                  ref={questionAnimationRef}
                  source={DICE_ANIMATION}
                  autoPlay={phase === 'rolling'}
                  loop={false}
                  onAnimationFinish={wasCancelled =>
                    handleAnimationFinish('question', wasCancelled)
                  }
                  style={{ width: diceSize, height: diceSize }}
                />
              </View>
            </View>

            <View
              style={[
                styles.dieColumn,
                styles.answerDieColumn,
                { width: diceSize },
              ]}>
              <Text style={styles.dieLabel}>Answer</Text>
              <View
                accessible
                accessibilityLabel="Answer die animation"
                style={{ width: diceSize, height: diceSize }}>
                <LottieView
                  key={'answer-' + (diceResult?.attemptId ?? 'idle')}
                  ref={answerAnimationRef}
                  source={DICE_ANIMATION}
                  autoPlay={phase === 'rolling'}
                  loop={false}
                  onAnimationFinish={wasCancelled =>
                    handleAnimationFinish('answer', wasCancelled)
                  }
                  style={[
                    styles.invertedDie,
                    { width: diceSize, height: diceSize },
                  ]}
                />
              </View>
            </View>
          </View>

          {sensorAvailable === false && phase === 'waiting' ? (
            <Pressable
              accessibilityRole="button"
              onPress={beginRoll}
              style={({ pressed }) => [
                styles.manualRollButton,
                pressed ? styles.manualRollButtonPressed : null,
              ]}>
              <Text style={styles.manualRollButtonText}>Tap to roll</Text>
            </Pressable>
          ) : null}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.darkBlue,
    paddingHorizontal: 16,
  },
  header: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 24,
  },
  backButtonPressed: {
    backgroundColor: COLORS.buttonPressed,
  },
  backButtonText: {
    marginTop: -4,
    color: COLORS.white,
    fontFamily: FONTS.bold,
    fontSize: 40,
  },
  headerTitle: {
    color: COLORS.white,
    fontFamily: FONTS.extraBold,
    fontSize: 17,
    letterSpacing: 1.2,
  },
  headerSpacer: {
    width: 48,
    height: 48,
  },
  rollContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  instruction: {
    minHeight: 76,
    marginTop: 18,
    color: COLORS.white,
    fontFamily: FONTS.extraBold,
    fontSize: 26,
    textAlign: 'center',
    textAlignVertical: 'center',
    paddingHorizontal: 6,
  },
  diceRow: {
    width: '100%',
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-evenly',
    marginTop: 16,
  },
  dieColumn: {
    alignItems: 'center',
  },
  answerDieColumn: {
    marginTop: 98,
  },
  dieLabel: {
    marginBottom: 2,
    color: COLORS.white,
    fontFamily: FONTS.bold,
    fontSize: 16,
  },
  invertedDie: {
    transform: [{ scaleX: -1 }],
  },
  manualRollButton: {
    minHeight: 48,
    marginBottom: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: COLORS.white,
    paddingHorizontal: 28,
  },
  manualRollButtonPressed: {
    opacity: 0.8,
  },
  manualRollButtonText: {
    color: COLORS.darkBlue,
    fontFamily: FONTS.bold,
    fontSize: 17,
  },
  summaryContent: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 6,
    paddingBottom: 28,
  },
  summaryHeading: {
    marginBottom: 28,
    color: COLORS.white,
    fontFamily: FONTS.extraBold,
    fontSize: 28,
    textAlign: 'center',
  },
  diceSummaryRow: {
    minHeight: 132,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
  },
  diceSummaryColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  summaryDivider: {
    width: 3,
    height: 106,
    backgroundColor: COLORS.white,
  },
  summaryLabel: {
    marginBottom: 9,
    color: COLORS.white,
    fontFamily: FONTS.bold,
    fontSize: 16,
    letterSpacing: 0.6,
  },
  diceNumber: {
    color: COLORS.white,
    fontFamily: FONTS.extraBold,
    fontSize: 30,
  },
  summaryValue: {
    minHeight: 46,
    marginTop: 4,
    color: COLORS.white,
    fontFamily: FONTS.bold,
    fontSize: 17,
    textAlign: 'center',
    textAlignVertical: 'center',
  },
  questionProgress: {
    marginTop: 30,
    color: COLORS.white,
    fontFamily: FONTS.extraBold,
    fontSize: 22,
    textAlign: 'center',
  },
  progressTrack: {
    height: 14,
    marginTop: 14,
    overflow: 'hidden',
    borderRadius: 7,
    backgroundColor: '#34405B',
  },
  progressFill: {
    height: '100%',
    borderRadius: 7,
    backgroundColor: COLORS.white,
  },
  scoreStreakRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 28,
  },
  scoreText: {
    color: COLORS.white,
    fontFamily: FONTS.bold,
    fontSize: 20,
    textAlign: 'left',
  },
  streakText: {
    color: COLORS.white,
    fontFamily: FONTS.bold,
    fontSize: 20,
    textAlign: 'right',
  },
  blockMessage: {
    marginTop: 22,
    color: COLORS.white,
    fontFamily: FONTS.regular,
    fontSize: 15,
    textAlign: 'center',
  },
});
