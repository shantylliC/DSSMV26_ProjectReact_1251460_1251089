/**
 * DiceRollScreen.tsx — coordena lançamentos, resumos e perguntas da partida.
 *
 * RootNavigator abre este ecrã quando o jogador toca em Let's Play. O sensor
 * inicia um lançamento; OpenTDB fornece três perguntas enquanto as Lottie
 * decorrem. GameSession controla pontos, streak e os cinco blocos da partida.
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
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import LottieView from 'lottie-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { QuestionPanel } from '../components/QuestionPanel';
import { StreakFlame } from '../components/StreakFlame';
import { DiceRollAudio } from '../data/audio/DiceRollAudio';
import { GameFeedbackEffects } from '../data/audio/GameFeedbackEffects';
import { useAudioSettings } from '../application/AudioSettingsContext';
import { questionRepository } from '../data/network/OpenTdbQuestionRepository';
import { ShakeDetector } from '../data/sensors/ShakeDetector';
import {
  GameSession,
  QUESTIONS_PER_BLOCK,
} from '../domain/GameSession';
import type { Question, Category, QuestionType } from '../domain/Question';
import { COLORS, FONTS } from '../theme/theme';

const DICE_ANIMATION = require('../assets/animations/dice_animation.json');
const SHAKE_INSTRUCTION = 'Shake your phone to roll the dice!';
const IDLE_MOTIVATION =
  'Come on, roll it!' +
  String.fromCharCode(10) +
  'So you can become a Dice Master!';
const LOADING_MESSAGE = 'Loading questions!';
const QUESTION_LOAD_FAILURE =
  'Opsss! The Dices fell of the Table. Try Again!';
const SENSOR_UNAVAILABLE =
  'The accelerometer is unavailable. Tap below to roll the dice.';

const SUMMARY_DURATION_MS = 7000;
const QUESTION_DURATION_MS = 15000;
const ANSWER_FEEDBACK_DURATION_MS = 3000;
const BACKGROUND_TIMEOUT_MS = 10000;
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

type ScreenPhase =
  | 'waiting'
  | 'rolling'
  | 'summary'
  | 'question'
  | 'answerFeedback'
  | 'finished';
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

/** Sorteia uma face entre um e seis sem depender do resultado visual da Lottie. */
function rollDie(): number {
  return Math.floor(Math.random() * 6) + 1;
}

/** Associa a primeira face do dado à categoria enviada à OpenTDB. */
function categoryForDice(number: number): Category {
  return CATEGORY_BY_DICE[number - 1];
}

/** Converte a categoria interna no rótulo em inglês mostrado no resumo. */
function getCategoryLabel(category: Category): string {
  return CATEGORY_LABELS[category];
}

/** Converte o formato interno no rótulo em inglês mostrado no resumo. */
function getQuestionTypeLabel(type: QuestionType): string {
  return type === 'TRUE_FALSE' ? 'True or False' : 'Multiple Choice';
}

/** Reconhece o cancelamento normal de fetch quando o jogador sai do ecrã. */
function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

/** Resultado de domínio passado ao navegador quando a partida termina. */
export interface FinishedGameSummary {
  readonly score: number;
  readonly bestStreak: number;
}

interface DiceRollScreenProps {
  /** Avisa RootNavigator para abrir o leaderboard depois das 15 perguntas. */
  /** Define se esta partida usa os valores e o limite do modo Deus. */
  readonly godModeEnabled: boolean;
  /** Avisa RootNavigator quando a partida chega ao limite configurado de perguntas. */
  readonly onGameFinished: (summary: FinishedGameSummary) => void;
}

/** Apresenta a partida e coordena as camadas visuais, físicas e de rede. */
export function DiceRollScreen({
  godModeEnabled,
  onGameFinished,
}: DiceRollScreenProps) {
  const { width, height } = useWindowDimensions();
  const navigation = useNavigation();
  const { settings: audioSettings } = useAudioSettings();
  const [gameSession] = useState(() => new GameSession(godModeEnabled));
  const [, setSessionRevision] = useState(0);
  const [phase, setPhaseState] = useState<ScreenPhase>('waiting');
  const phaseRef = useRef<ScreenPhase>('waiting');
  const [statusMessage, setStatusMessage] = useState(SHAKE_INSTRUCTION);
  const [sensorAvailable, setSensorAvailable] = useState<boolean | null>(null);
  const [diceResult, setDiceResult] = useState<DiceResult | null>(null);
  const [displayedQuestion, setDisplayedQuestion] = useState<Question | null>(
    null,
  );
  const [appIsActive, setAppIsActive] = useState(
    AppState.currentState === 'active',
  );
  const [secondsRemaining, setSecondsRemaining] = useState(15);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [correctAnswer, setCorrectAnswer] = useState<string | null>(null);

  const attemptIdRef = useRef(0);
  const activeRollRef = useRef<ActiveRoll | null>(null);
  const requestControllerRef = useRef<AbortController | null>(null);
  const detectorRef = useRef<ShakeDetector | null>(null);
  const audioRef = useRef<DiceRollAudio | null>(null);
  const feedbackEffectsRef = useRef<GameFeedbackEffects | null>(null);
  const screenFocusedRef = useRef(false);
  const screenActiveRef = useRef(false);
  const appStateRef = useRef(AppState.currentState);
  const backgroundedAtRef = useRef<number | null>(null);
  const summaryRemainingMsRef = useRef(SUMMARY_DURATION_MS);
  const questionRemainingMsRef = useRef(QUESTION_DURATION_MS);
  const answerFeedbackRemainingMsRef = useRef(ANSWER_FEEDBACK_DURATION_MS);
  const answerLockedRef = useRef(false);
  const completionReportedRef = useRef(false);
  const lastCountdownFeedbackSecondRef = useRef<number | null>(null);
  const questionAnimationRef = useRef<LottieView>(null);
  const answerAnimationRef = useRef<LottieView>(null);
  const startListeningRef = useRef<() => void>(() => undefined);
  const beginRollRef = useRef<() => void>(() => undefined);
  const resetForNextVisitRef = useRef<() => void>(() => undefined);
  const cancelInterruptedRollRef = useRef<() => void>(() => undefined);
  const questionTimeoutHandlerRef = useRef<() => void>(() => undefined);

  /** Força uma nova leitura dos valores guardados dentro da sessão de domínio. */
  const refreshSession = useCallback(() => {
    setSessionRevision(revision => revision + 1);
  }, []);

  /** Atualiza estado e referência síncrona para callbacks do sensor e timers. */
  const setPhase = useCallback((nextPhase: ScreenPhase) => {
    phaseRef.current = nextPhase;
    setPhaseState(nextPhase);
  }, []);

  /** Inicia a pergunta atual depois de o resumo permanecer sete segundos. */
  const startCurrentQuestion = useCallback(() => {
    const nextQuestion = gameSession.getCurrentQuestion();
    if (
      !screenActiveRef.current ||
      nextQuestion === null ||
      !gameSession.startQuestion()
    ) {
      return;
    }

    refreshSession();
    setDisplayedQuestion(nextQuestion);
    answerLockedRef.current = false;
    setSelectedAnswer(null);
    setCorrectAnswer(null);
    questionRemainingMsRef.current = QUESTION_DURATION_MS;
    lastCountdownFeedbackSecondRef.current = null;
    setSecondsRemaining(QUESTION_DURATION_MS / 1000);
    setPhase('question');
  }, [gameSession, refreshSession, setPhase]);

  /** Decide a próxima fase depois dos três segundos de revelação da resposta. */
  const continueAfterAnswer = useCallback(() => {
    const state = gameSession.getState();

    if (state === 'FINISHED') {
      setPhase('finished');
      // A revelação final durou três segundos; envia o resultado só uma vez.
      if (!completionReportedRef.current) {
        completionReportedRef.current = true;
        onGameFinished({
          score: gameSession.getTotalScore(),
          bestStreak: gameSession.getBestStreak(),
        });
      }
      return;
    }

    if (state === 'WAITING_FOR_ROLL') {
      setDiceResult(null);
      setStatusMessage(SHAKE_INSTRUCTION);
      setPhase('waiting');
      startListeningRef.current();
      return;
    }

    if (state === 'IN_BREAK') {
      summaryRemainingMsRef.current = SUMMARY_DURATION_MS;
      setPhase('summary');
    }
  }, [gameSession, onGameFinished, setPhase]);

  /** Penaliza uma pergunta sem resposta e revela a opção correta. */
  const handleQuestionTimeout = useCallback(() => {
    if (answerLockedRef.current || phaseRef.current !== 'question') {
      return;
    }

    const question = gameSession.getCurrentQuestion();
    if (question === null || !gameSession.processTimeout()) {
      return;
    }

    // O zero tem um alarme e vibração mais longos, como na versão Android.
    feedbackEffectsRef.current?.playTimeoutFeedback();
    lastCountdownFeedbackSecondRef.current = null;
    answerLockedRef.current = true;
    questionRemainingMsRef.current = 0;
    answerFeedbackRemainingMsRef.current = ANSWER_FEEDBACK_DURATION_MS;
    setSecondsRemaining(0);
    setSelectedAnswer(null);
    setCorrectAnswer(question.correctAnswer);
    refreshSession();
    setPhase('answerFeedback');
  }, [gameSession, refreshSession, setPhase]);

  /** Regista uma escolha uma única vez, atualiza a sessão e inicia a revelação. */
  const handleAnswerSelected = useCallback(
    (answer: string) => {
      if (answerLockedRef.current || phaseRef.current !== 'question') {
        return;
      }

      const question = gameSession.getCurrentQuestion();
      if (question === null) {
        return;
      }

      answerLockedRef.current = true;
      const remainingSeconds = Math.ceil(
        questionRemainingMsRef.current / 1000,
      );

      const answerWasCorrect = gameSession.processAnswer(
        answer,
        remainingSeconds,
      );
      feedbackEffectsRef.current?.playAnswerFeedback(answerWasCorrect);
      lastCountdownFeedbackSecondRef.current = null;
      refreshSession();
      setSelectedAnswer(answer);
      setCorrectAnswer(question.correctAnswer);
      answerFeedbackRemainingMsRef.current = ANSWER_FEEDBACK_DURATION_MS;
      setPhase('answerFeedback');
    },
    [gameSession, refreshSession, setPhase],
  );

  /** Cancela um bloco parcial se a app for interrompida durante o lançamento. */
  const cancelInterruptedRoll = useCallback(() => {
    if (phaseRef.current !== 'rolling') {
      return;
    }

    attemptIdRef.current += 1;
    requestControllerRef.current?.abort();
    requestControllerRef.current = null;
    activeRollRef.current = null;
    gameSession.cancelBlockLoading();
    refreshSession();
    audioRef.current?.stop();
    questionAnimationRef.current?.pause();
    answerAnimationRef.current?.pause();
    setDiceResult(null);
    setStatusMessage(SHAKE_INSTRUCTION);
    setPhase('waiting');
  }, [gameSession, refreshSession, setPhase]);

  /** Descarta o progresso temporário quando o jogador sai da partida. */
  const resetForNextVisit = useCallback(() => {
    completionReportedRef.current = false;
    attemptIdRef.current += 1;
    requestControllerRef.current?.abort();
    requestControllerRef.current = null;
    activeRollRef.current = null;
    gameSession.reset();
    refreshSession();
    audioRef.current?.stop();
    questionAnimationRef.current?.pause();
    answerAnimationRef.current?.pause();
    summaryRemainingMsRef.current = SUMMARY_DURATION_MS;
    questionRemainingMsRef.current = QUESTION_DURATION_MS;
    answerFeedbackRemainingMsRef.current = ANSWER_FEEDBACK_DURATION_MS;
    answerLockedRef.current = false;
    backgroundedAtRef.current = null;
    setSecondsRemaining(QUESTION_DURATION_MS / 1000);
    setSelectedAnswer(null);
    setCorrectAnswer(null);
    setDisplayedQuestion(null);
    setDiceResult(null);
    setSensorAvailable(null);
    setStatusMessage(SHAKE_INSTRUCTION);
    setPhase('waiting');
  }, [gameSession, refreshSession, setPhase]);

  /** Mostra o resumo só depois de receber três perguntas e terminar as animações. */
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

      if (!gameSession.startNewBlock(currentRoll.questions)) {
        return;
      }

      refreshSession();
      requestControllerRef.current = null;
      activeRollRef.current = null;
      summaryRemainingMsRef.current = SUMMARY_DURATION_MS;
      audioRef.current?.stop();
      setPhase('summary');
    },
    [gameSession, refreshSession, setPhase],
  );

  /** Apresenta a falha e permite repetir o lançamento sem avançar a partida. */
  const handleQuestionLoadFailure = useCallback(
    (attemptId: number) => {
      if (attemptId !== attemptIdRef.current) {
        return;
      }

      requestControllerRef.current = null;
      activeRollRef.current = null;
      gameSession.cancelBlockLoading();
      refreshSession();
      audioRef.current?.stop();
      questionAnimationRef.current?.pause();
      answerAnimationRef.current?.pause();
      setStatusMessage(QUESTION_LOAD_FAILURE);
      setPhase('waiting');
      startListeningRef.current();
    },
    [gameSession, refreshSession, setPhase],
  );

  /** Regista o fim de uma animação sem aceitar eventos de uma tentativa antiga. */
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
      // O som pertence ao movimento visual dos dados, não à espera da rede.
      // Assim que as duas animações terminam, pára mesmo que as perguntas ainda carreguem.
      if (currentRoll.completedAnimations.size === 2) {
        audioRef.current?.stop();
      }
      showSummaryWhenReady(currentRoll.attemptId);
    },
    [showSummaryWhenReady],
  );

  /** Sorteia os dados, inicia animações e pede um bloco de três perguntas. */
  const beginRoll = useCallback(() => {
    if (
      phaseRef.current !== 'waiting' ||
      !screenActiveRef.current ||
      !gameSession.beginBlockLoading()
    ) {
      return;
    }

    refreshSession();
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
    setStatusMessage(LOADING_MESSAGE);
    setSensorAvailable(true);
    setPhase('rolling');
    detectorRef.current?.stop();
    if (audioSettings.soundEffectsEnabled) {
      audioRef.current?.playLoop();
    } else {
      audioRef.current?.stop();
    }

    const controller = new AbortController();
    requestControllerRef.current = controller;

    // A rede e a animação começam em paralelo, sem bloquear a interface.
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
  }, [
    audioSettings.soundEffectsEnabled,
    gameSession,
    handleQuestionLoadFailure,
    refreshSession,
    setPhase,
    showSummaryWhenReady,
  ]);

  /** Inicia o acelerómetro apenas quando a fase atual aguarda um lançamento. */
  const startListening = useCallback(async () => {
    const detector = detectorRef.current;

    if (
      detector === null ||
      !screenActiveRef.current ||
      phaseRef.current !== 'waiting'
    ) {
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

  // Guarda os callbacks atuais para eventos nativos sem recriar a subscrição.
  useEffect(() => {
    beginRollRef.current = beginRoll;
    startListeningRef.current = () => {
      startListening().catch(() => undefined);
    };
    resetForNextVisitRef.current = resetForNextVisit;
    cancelInterruptedRollRef.current = cancelInterruptedRoll;
    questionTimeoutHandlerRef.current = handleQuestionTimeout;
  }, [
    beginRoll,
    cancelInterruptedRoll,
    handleQuestionTimeout,
    resetForNextVisit,
    startListening,
  ]);

  // Pré-carrega o som do lançamento uma vez e liberta o recurso ao sair do ecrã.
  useEffect(() => {
    const audio = new DiceRollAudio();
    audioRef.current = audio;

    return () => {
      audio.dispose();
      audioRef.current = null;
    };
  }, []);

  // Pré-carrega aplausos, vaia e tons; liberta-os ao desmontar a partida.
  useEffect(() => {
    const effects = new GameFeedbackEffects();
    feedbackEffectsRef.current = effects;

    return () => {
      effects.dispose();
      feedbackEffectsRef.current = null;
    };
  }, []);

  // Reflete alterações feitas nas definições sem reconstruir o ecrã.
  useEffect(() => {
    feedbackEffectsRef.current?.setSettings(
      audioSettings.soundEffectsEnabled,
      audioSettings.vibrationEnabled,
    );
  }, [
    audioSettings.soundEffectsEnabled,
    audioSettings.vibrationEnabled,
  ]);

  // Mostra a mensagem motivacional se o jogador ainda não lançou os dados.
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

  // Mantém sete segundos de resumo e pausa a contagem se a app sair do primeiro plano.
  useEffect(() => {
    if (phase !== 'summary' || !appIsActive) {
      return undefined;
    }

    const remainingAtStart = summaryRemainingMsRef.current;
    const startedAt = Date.now();
    const summaryTimer = setTimeout(() => {
      summaryRemainingMsRef.current = 0;
      startCurrentQuestion();
    }, remainingAtStart);

    return () => {
      clearTimeout(summaryTimer);
      summaryRemainingMsRef.current = Math.max(
        0,
        remainingAtStart - (Date.now() - startedAt),
      );
    };
  }, [appIsActive, phase, startCurrentQuestion]);

  // Conta quinze segundos; ao pausar a app, conserva o tempo que ainda restava.
  useEffect(() => {
    if (phase !== 'question' || !appIsActive) {
      return undefined;
    }

    const remainingAtStart = questionRemainingMsRef.current;
    const startedAt = Date.now();
    let lastDisplayedSecond = Math.ceil(remainingAtStart / 1000);

    const questionTimer = setInterval(() => {
      const remainingMs = Math.max(
        0,
        remainingAtStart - (Date.now() - startedAt),
      );
      const remainingSeconds = Math.ceil(remainingMs / 1000);

      questionRemainingMsRef.current = remainingMs;

      // O som e a vibração saem da mesma atualização do contador da pergunta.
      // Há um único toque em cada segundo 3, 2 e 1; o zero usa o alarme longo.
      if (
        remainingSeconds >= 1 &&
        remainingSeconds <= 3 &&
        lastCountdownFeedbackSecondRef.current !== remainingSeconds
      ) {
        lastCountdownFeedbackSecondRef.current = remainingSeconds;
        feedbackEffectsRef.current?.playCountdownTick();
      }
      if (remainingSeconds !== lastDisplayedSecond) {
        lastDisplayedSecond = remainingSeconds;
        setSecondsRemaining(remainingSeconds);
      }

      if (remainingMs <= 0) {
        clearInterval(questionTimer);
        questionTimeoutHandlerRef.current();
      }
    }, 100);

    return () => {
      clearInterval(questionTimer);

      if (!answerLockedRef.current) {
        questionRemainingMsRef.current = Math.max(
          0,
          remainingAtStart - (Date.now() - startedAt),
        );
      }
    };
  }, [appIsActive, phase]);

  // Preserva os três segundos de feedback se a app ficar temporariamente inativa.
  useEffect(() => {
    if (phase !== 'answerFeedback' || !appIsActive) {
      return undefined;
    }

    const remainingAtStart = answerFeedbackRemainingMsRef.current;
    const startedAt = Date.now();
    const feedbackTimer = setTimeout(() => {
      answerFeedbackRemainingMsRef.current = 0;
      continueAfterAnswer();
    }, remainingAtStart);

    return () => {
      clearTimeout(feedbackTimer);
      answerFeedbackRemainingMsRef.current = Math.max(
        0,
        remainingAtStart - (Date.now() - startedAt),
      );
    };
  }, [appIsActive, continueAfterAnswer, phase]);

  // Pausa o sensor no background; uma pergunta fora da app por mais de 10 s expira.
  useEffect(() => {
    const appStateSubscription = AppState.addEventListener(
      'change',
      nextAppState => {
        const wasActive = appStateRef.current === 'active';
        appStateRef.current = nextAppState;
        const isActive = nextAppState === 'active';
        setAppIsActive(isActive);

        if (!isActive) {
          if (wasActive && phaseRef.current === 'question') {
            backgroundedAtRef.current = Date.now();
          }

          screenActiveRef.current = false;
          detectorRef.current?.stop();
          cancelInterruptedRollRef.current();
          return;
        }

        screenActiveRef.current = screenFocusedRef.current;
        const backgroundedAt = backgroundedAtRef.current;
        backgroundedAtRef.current = null;

        if (
          backgroundedAt !== null &&
          phaseRef.current === 'question' &&
          Date.now() - backgroundedAt > BACKGROUND_TIMEOUT_MS
        ) {
          questionTimeoutHandlerRef.current();
        } else if (phaseRef.current === 'waiting') {
          startListeningRef.current();
        }
      },
    );

    return () => appStateSubscription.remove();
  }, []);

  // Ativa o sensor apenas com este ecrã visível e limpa recursos ao sair dele.
  useFocusEffect(
    useCallback(() => {
      screenFocusedRef.current = true;
      screenActiveRef.current = AppState.currentState === 'active';

      const detector = new ShakeDetector();
      detectorRef.current = detector;

      if (screenActiveRef.current) {
        startListening().catch(() => undefined);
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
    }, [startListening]),
  );

  const diceSize = Math.min(width * 0.60, height * 0.39, 300);
  const questionNumber = gameSession.getQuestionNumber();
  const totalQuestionCount = gameSession.getTotalQuestionCount();
  const progressWidth = (questionNumber / totalQuestionCount) * 100;

  return (
    <SafeAreaView style={styles.screen}>
      {phase === 'summary' ? (
        <View style={styles.summaryContent}>
          <Text style={styles.summaryHeading}>Roll Summary</Text>

          <View style={styles.diceSummaryRow}>
            <View style={styles.diceSummaryColumn}>
              <Text style={styles.summaryLabel}>QUESTION</Text>
              <Text style={styles.diceNumber}>
                No. {diceResult?.firstDiceNumber ?? '—'}
              </Text>
              <Text style={styles.summaryValue}>
                {diceResult === null ? '—' : getCategoryLabel(diceResult.category)}
              </Text>
            </View>

            <View style={styles.summaryDivider} />

            <View style={styles.diceSummaryColumn}>
              <Text style={styles.summaryLabel}>ANSWER</Text>
              <Text style={styles.diceNumber}>
                No. {diceResult?.secondDiceNumber ?? '—'}
              </Text>
              <Text style={styles.summaryValue}>
                {diceResult === null
                  ? '—'
                  : getQuestionTypeLabel(diceResult.questionType)}
              </Text>
            </View>
          </View>

          <View style={styles.summaryProgressSection}>
            <View style={styles.progressIndicator}>
              <Text style={styles.questionProgress}>
                Question {questionNumber}/{totalQuestionCount}
              </Text>
              <View
                accessibilityRole="progressbar"
                accessibilityLabel={
                  'Question ' + questionNumber + ' of ' + totalQuestionCount
                }
                accessibilityValue={{
                  min: 0,
                  max: totalQuestionCount,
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
            </View>
          </View>

          <View style={styles.scoreStreakRow}>
            <Text style={styles.scoreText}>
              Score: {gameSession.getTotalScore()}
            </Text>
            <View style={styles.streakGroup}>
              <StreakFlame streak={gameSession.getCurrentStreak()} />
              <Text style={styles.streakText}>
                Streak: {gameSession.getCurrentStreak()}
              </Text>
            </View>
          </View>
        </View>
      ) : phase === 'question' || phase === 'answerFeedback' ? (
        displayedQuestion === null ? (
          <View style={styles.finishedContent}>
            <Text style={styles.finishedHeading}>Question unavailable</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => navigation.goBack()}
              style={({ pressed }) => [
                styles.finishButton,
                pressed ? styles.finishButtonPressed : null,
              ]}>
              <Text style={styles.finishButtonText}>Back to Home</Text>
            </Pressable>
          </View>
        ) : (
          <QuestionPanel
            question={displayedQuestion}
            questionNumber={questionNumber}
            totalQuestionCount={totalQuestionCount}
            secondsRemaining={secondsRemaining}
            selectedAnswer={selectedAnswer}
            correctAnswer={correctAnswer}
            answerLocked={phase === 'answerFeedback'}
            onSelectAnswer={handleAnswerSelected}
          />
        )
      ) : phase === 'finished' ? (
        <View style={styles.finishedContent}>
          <Text style={styles.finishedHeading}>Game complete!</Text>
          <Text style={styles.finishedText}>
            You answered all {totalQuestionCount} questions.
          </Text>
          <View style={styles.finishedStats}>
            <Text style={styles.finishedStat}>
              Score: {gameSession.getTotalScore()}
            </Text>
            <Text style={styles.finishedStat}>
              Best streak: {gameSession.getBestStreak()}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.goBack()}
            style={({ pressed }) => [
              styles.finishButton,
              pressed ? styles.finishButtonPressed : null,
            ]}>
            <Text style={styles.finishButtonText}>Back to Home</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <View style={styles.topSpacer} />
          <View style={styles.rollContent}>
            <Text
              accessibilityLiveRegion="polite"
              style={[
                styles.instruction,
                statusMessage === SHAKE_INSTRUCTION ||
                statusMessage === IDLE_MOTIVATION
                  ? styles.motivationalInstruction
                  : null,
              ]}>
              {statusMessage}
            </Text>

            <View style={styles.diceRow}>
              <View style={[styles.dieColumn, styles.questionDieColumn]}>
                <Text style={[styles.dieLabel, styles.questionDieLabel]}>
                  Question
                </Text>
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

              <View style={[styles.dieColumn, styles.answerDieColumn]}>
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
                <Text style={[styles.dieLabel, styles.answerDieLabel]}>
                  Answer
                </Text>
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
        </>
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
  topSpacer: { height: 56 },
  rollContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  instruction: {
    width: '100%',
    minHeight: 76,
    marginTop: 18,
    color: COLORS.white,
    fontFamily: FONTS.extraBold,
    fontSize: 24,
    lineHeight: 30,
    textAlign: 'center',
    textAlignVertical: 'center',
    paddingHorizontal: 6,
  },
  motivationalInstruction: { fontSize: 27, lineHeight: 35 },
  diceRow: {
    width: '100%',
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    transform: [{ translateY: -28 }],
  },
  dieColumn: { flex: 1, alignItems: 'center' },
  questionDieColumn: { transform: [{ translateY: -64 }] },
  answerDieColumn: { transform: [{ translateY: 56 }] },
  dieLabel: {
    color: COLORS.white,
    fontFamily: FONTS.bold,
    fontSize: 22,
    letterSpacing: 0.5,
  },
  questionDieLabel: { marginBottom: 4 },
  answerDieLabel: { marginTop: 8 },
  invertedDie: { transform: [{ scaleX: -1 }] },
  manualRollButton: {
    minHeight: 48,
    marginBottom: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: COLORS.white,
    paddingHorizontal: 28,
  },
  manualRollButtonPressed: { opacity: 0.8 },
  manualRollButtonText: {
    color: COLORS.darkBlue,
    fontFamily: FONTS.bold,
    fontSize: 17,
  },
  summaryContent: {
    flex: 1,
    paddingHorizontal: 0,
    paddingTop: 16,
    paddingBottom: 8,
  },
  summaryHeading: {
    color: COLORS.white,
    fontFamily: FONTS.extraBold,
    fontSize: 28,
    textAlign: 'center',
  },
  diceSummaryRow: {
    position: 'relative',
    width: '100%',
    flex: 1,
    minHeight: 170,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  diceSummaryColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  summaryDivider: {
    position: 'absolute',
    left: '50%',
    alignSelf: 'center',
    transform: [{ translateX: -1.5 }],
    width: 3,
    height: 118,
    backgroundColor: COLORS.white,
  },
  summaryLabel: {
    marginBottom: 9,
    color: COLORS.white,
    fontFamily: FONTS.bold,
    fontSize: 19,
    letterSpacing: 0.8,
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
  summaryProgressSection: {
    flex: 0.95,
    minHeight: 138,
    justifyContent: 'center',
  },
  progressIndicator: { transform: [{ translateY: -28 }] },
  questionProgress: {
    color: COLORS.white,
    fontFamily: FONTS.extraBold,
    fontSize: 22,
    textAlign: 'center',
  },
  progressTrack: {
    width: '100%',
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
  streakGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 8,
  },
  scoreStreakRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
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
  finishedContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  finishedHeading: {
    color: COLORS.white,
    fontFamily: FONTS.extraBold,
    fontSize: 30,
    textAlign: 'center',
  },
  finishedText: {
    marginTop: 12,
    color: COLORS.white,
    fontFamily: FONTS.regular,
    fontSize: 17,
    textAlign: 'center',
  },
  finishedStats: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 28,
    paddingHorizontal: 8,
  },
  finishedStat: {
    color: COLORS.white,
    fontFamily: FONTS.bold,
    fontSize: 18,
  },
  finishButton: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 34,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    paddingHorizontal: 32,
  },
  finishButtonPressed: { opacity: 0.8 },
  finishButtonText: {
    color: COLORS.darkBlue,
    fontFamily: FONTS.bold,
    fontSize: 17,
  },
});
