/**
 * LeaderboardScreen.tsx — apresenta o Top 10 global e o resultado da partida.
 *
 * RootNavigator abre este ecrã manualmente a partir da Home ou depois da
 * pergunta 15. Neste segundo caso, o ecrã envia o resultado uma vez, carrega
 * o ranking e confirma se o ID do jogador ficou entre os dez primeiros.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type {
  GameResult,
  LeaderboardPlayer,
} from '../domain/LeaderboardRepository';
import { leaderboardRepository } from '../data/network/SupabaseLeaderboardRepository';
import { COLORS, FONTS } from '../theme/theme';

interface LeaderboardScreenProps {
  /** Resultado opcional; null significa que abriu o ranking pela Home. */
  readonly result: GameResult | null;
  /** Evita enviar ao ranking o resultado artificial de uma partida de teste. */
  readonly isGodModeResult: boolean;
  /** Volta à Home, que é a primeira rota da sessão autenticada local. */
  readonly onBackToHome: () => void;
}

const TROPHY_COLORS = ['#E0B43C', '#C2CBD6', '#B87545'] as const;
const LOAD_ERROR =
  "The Positions for the Dice Master's are not Available. Try Again!";

/** Desenha uma taça em código para manter as cores iguais em Android/iOS. */
function TrophyBadge({ color, place }: { color: string; place: number }) {
  return (
    <View
      accessible
      accessibilityLabel={'Place ' + place + ' trophy'}
      style={styles.trophy}>
      <View
        style={[styles.trophyHandle, styles.trophyHandleLeft, { borderColor: color }]}
      />
      <View
        style={[styles.trophyHandle, styles.trophyHandleRight, { borderColor: color }]}
      />
      <View style={[styles.trophyCup, { backgroundColor: color }]} />
      <View style={[styles.trophyStem, { backgroundColor: color }]} />
      <View style={[styles.trophyBase, { backgroundColor: color }]} />
    </View>
  );
}

/** Desenha uma linha com lugar, troféu quando aplicável, nickname e pontuação. */
function LeaderboardRow({
  player,
  index,
}: {
  player: LeaderboardPlayer;
  index: number;
}) {
  const place = index + 1;
  const trophyColor = TROPHY_COLORS[index];
  return (
    <View style={styles.playerRow}>
      {trophyColor !== undefined ? (
        <TrophyBadge color={trophyColor} place={place} />
      ) : (
        <View style={styles.rankBadge}>
          <Text style={styles.rankText}>{place}.</Text>
        </View>
      )}
      {trophyColor !== undefined ? (
        <Text style={styles.topRankText}>{place}.</Text>
      ) : null}
      <Text numberOfLines={1} style={styles.nickname}>
        {player.nickname}
      </Text>
      <Text style={styles.separator}>-</Text>
      <Text style={styles.score}>{player.score} pts</Text>
    </View>
  );
}

/** Carrega e mostra os jogadores sem bloquear o ecrã durante a rede. */
export function LeaderboardScreen({
  result,
  isGodModeResult,
  onBackToHome,
}: LeaderboardScreenProps) {
  const [players, setPlayers] = useState<readonly LeaderboardPlayer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const submissionSucceeded = useRef(false);

  /** Envia primeiro o resultado e depois pede o Top 10 atualizado. */
  const loadLeaderboard = useCallback(async () => {
    setIsLoading(true);
    setHasError(false);
    try {
      if (result !== null && !isGodModeResult && !submissionSucceeded.current) {
        await leaderboardRepository.submitResult(result);
        submissionSucceeded.current = true;
      }
      const top10 = await leaderboardRepository.getTop10();
      setPlayers(top10.slice(0, 10));
    } catch {
      // A mensagem pública é clara, sem expor detalhes técnicos do servidor.
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, [isGodModeResult, result]);

  /** Faz o primeiro carregamento quando o ecrã abre. */
  useEffect(() => {
    void loadLeaderboard();
  }, [loadLeaderboard]);

  const playerReachedTop10 =
    result !== null && players.some(player => player.id === result.playerId);

  return (
    <SafeAreaView style={styles.screen}>
      <Text style={styles.heading}>Leaderboard</Text>
      <Text style={styles.subheading}>TOP 10 · ALL TIME</Text>

      {result !== null && !isLoading && !hasError ? (
        <View style={styles.resultMessage}>
          <Text style={styles.resultMessageText}>
            {playerReachedTop10
              ? 'You are a Dice Master!'
              : 'Keep it up, you have to roll your Dices better!'}
          </Text>
        </View>
      ) : null}

      <View style={styles.content}>
        {isLoading ? (
          <View style={styles.centeredState}>
            <ActivityIndicator size="large" color={COLORS.white} />
            <Text style={styles.stateText}>Loading leaderboard...</Text>
          </View>
        ) : hasError ? (
          <View style={styles.centeredState}>
            <Text accessibilityLiveRegion="polite" style={styles.stateText}>
              {LOAD_ERROR}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => void loadLeaderboard()}
              style={({ pressed }) => [
                styles.actionButton,
                pressed ? styles.actionButtonPressed : null,
              ]}>
              <Text style={styles.actionButtonText}>Try Again</Text>
            </Pressable>
          </View>
        ) : players.length === 0 ? (
          <View style={styles.centeredState}>
            <Text style={styles.stateText}>
              No scores yet. Be the first Dice Master!
            </Text>
          </View>
        ) : (
          <FlatList
            accessibilityLabel="Top 10 leaderboard"
            contentContainerStyle={styles.listContent}
            data={players}
            keyExtractor={player => player.id}
            renderItem={({ item, index }) => (
              <LeaderboardRow player={item} index={index} />
            )}
          />
        )}
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={onBackToHome}
        style={({ pressed }) => [
          styles.actionButton,
          styles.homeButton,
          pressed ? styles.actionButtonPressed : null,
        ]}>
        <Text style={styles.actionButtonText}>Back to Home</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.darkBlue,
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 16,
  },
  heading: {
    color: COLORS.white,
    fontFamily: FONTS.extraBold,
    fontSize: 29,
    textAlign: 'center',
  },
  subheading: {
    marginTop: 3,
    marginBottom: 16,
    color: '#D5DBE8',
    fontFamily: FONTS.bold,
    fontSize: 13,
    letterSpacing: 1.1,
    textAlign: 'center',
  },
  resultMessage: {
    marginBottom: 12,
    borderRadius: 12,
    backgroundColor: '#17233F',
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  resultMessageText: {
    color: COLORS.white,
    fontFamily: FONTS.bold,
    fontSize: 17,
    textAlign: 'center',
  },
  content: {
    flex: 1,
    minHeight: 0,
  },
  listContent: {
    paddingBottom: 8,
  },
  playerRow: {
    minHeight: 70,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1.5,
    borderBottomColor: COLORS.white,
    paddingHorizontal: 4,
    paddingVertical: 8,
  },
  trophy: {
    width: 34,
    height: 36,
    alignItems: 'center',
    justifyContent: 'flex-start',
    marginRight: 4,
  },
  trophyCup: {
    width: 19,
    height: 15,
    borderBottomLeftRadius: 9,
    borderBottomRightRadius: 9,
    zIndex: 1,
  },
  trophyHandle: {
    position: 'absolute',
    top: 3,
    width: 9,
    height: 10,
    borderWidth: 2,
    borderRadius: 6,
  },
  trophyHandleLeft: { left: 0, borderRightWidth: 0 },
  trophyHandleRight: { right: 0, borderLeftWidth: 0 },
  trophyStem: { width: 5, height: 6 },
  trophyBase: { width: 15, height: 4, borderRadius: 2 },
  rankBadge: {
    width: 34,
    alignItems: 'center',
    marginRight: 4,
  },
  rankText: {
    color: COLORS.white,
    fontFamily: FONTS.extraBold,
    fontSize: 17,
  },
  topRankText: {
    width: 25,
    color: COLORS.white,
    fontFamily: FONTS.extraBold,
    fontSize: 16,
    textAlign: 'center',
  },
  nickname: {
    flex: 1,
    minWidth: 0,
    color: COLORS.white,
    fontFamily: FONTS.bold,
    fontSize: 19,
  },
  separator: {
    marginHorizontal: 8,
    color: COLORS.white,
    fontFamily: FONTS.regular,
    fontSize: 19,
  },
  score: {
    color: TROPHY_COLORS[0],
    fontFamily: FONTS.bold,
    fontSize: 19,
  },
  centeredState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  stateText: {
    marginTop: 12,
    color: COLORS.white,
    fontFamily: FONTS.bold,
    fontSize: 17,
    textAlign: 'center',
  },
  actionButton: {
    minHeight: 50,
    minWidth: 140,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: COLORS.white,
    paddingHorizontal: 24,
  },
  homeButton: { marginTop: 14 },
  actionButtonPressed: { opacity: 0.78 },
  actionButtonText: {
    color: COLORS.darkBlue,
    fontFamily: FONTS.bold,
    fontSize: 16,
  },
});
