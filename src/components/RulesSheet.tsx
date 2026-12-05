/**
 * RulesSheet.tsx — explica ao jogador como lançar os dados e responder.
 *
 * HomeScreen abre e fecha este painel pelo botão de ajuda. Explica os dados,
 * os temas, os formatos, o tempo, a pontuação, o streak e o leaderboard.
 */

/* Dependências React Native usadas para o painel modal e o seu conteúdo rolável. */
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { COLORS, FONTS } from '../theme/theme';

interface RulesSheetProps {
  /** Indica se o painel de regras está visível. */
  readonly visible: boolean;
  /** Fecha o painel quando o jogador toca fora ou no botão de fechar. */
  readonly onClose: () => void;
}

/** Apresenta as regras do jogo num painel inferior com o estilo da Settings. */
export function RulesSheet({ visible, onClose }: RulesSheetProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <View style={styles.modalRoot}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close game rules"
          style={styles.backdrop}
          onPress={onClose}
        />
        <SafeAreaView edges={['bottom']} style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.headingRow}>
            <Text style={styles.title}>How to Play</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close game rules"
              hitSlop={10}
              onPress={onClose}
              style={({ pressed }) => [
                styles.closeButton,
                pressed ? styles.closeButtonPressed : null,
              ]}>
              <Text style={styles.closeText}>×</Text>
            </Pressable>
          </View>

          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.rulesContent}
            showsVerticalScrollIndicator={false}>
            <Text style={styles.intro}>
              Roll the dice to choose a topic and question style, then answer
              quickly to build your score and streak.
            </Text>

            <Text style={styles.sectionTitle}>1. Start a game</Text>
            <Text style={styles.ruleText}>
              Tap Let's Play! and shake your phone. If motion detection is
              unavailable, tap the on-screen roll button.
            </Text>

            <Text style={styles.sectionTitle}>2. Read the dice</Text>
            <Text style={styles.ruleText}>
              The Question die picks the topic: 1 Art, 2 Science & Nature,
              3 History, 4 Film, 5 Video Games, or 6 Music.
            </Text>
            <Text style={styles.ruleText}>
              The Answer die picks the format: 1-3 True or False; 4-6 Multiple
              Choice.
            </Text>

            <Text style={styles.sectionTitle}>3. Answer and score</Text>
            <Text style={styles.ruleText}>
              Each roll loads three questions for the selected topic and format.
              You have 15 seconds to answer each one. The correct answer is
              shown in green and incorrect options in red.
            </Text>
            <Text style={styles.ruleText}>
              A correct answer earns 10 base points, 15 points per second left, and
              25 points for each answer in your streak. Wrong answers and
              timeouts earn no points and reset your current streak.
            </Text>

            <Text style={styles.sectionTitle}>4. Complete the game</Text>
            <Text style={styles.ruleText}>
              A game has five blocks of three questions (15 total). After each
              block, shake again to continue unless you have answered all 15.
              The summary lasts 7 seconds and answer feedback lasts 3 seconds.
            </Text>

            <Text style={styles.sectionTitle}>5. Check the leaderboard</Text>
            <Text style={styles.ruleText}>
              After question 15, your final score and best streak are submitted.
              The all-time leaderboard shows the top 10 players. You appear there if
              your result reaches the top 10.
            </Text>
            <Text style={styles.ruleText}>
              Sound effects, background music, and vibration can be changed in
              Settings.
            </Text>
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: COLORS.overlay,
  },
  sheet: {
    maxHeight: '85%',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    backgroundColor: COLORS.darkBlue,
    paddingHorizontal: 26,
    paddingTop: 12,
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    marginBottom: 18,
    borderRadius: 4,
    backgroundColor: COLORS.sheetHandle,
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    color: COLORS.white,
    fontFamily: FONTS.bold,
    fontSize: 24,
  },
  closeButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
  closeButtonPressed: {
    backgroundColor: COLORS.buttonPressed,
  },
  closeText: {
    color: COLORS.white,
    fontFamily: FONTS.regular,
    fontSize: 32,
    lineHeight: 34,
  },
  scrollArea: {
    marginTop: 12,
  },
  rulesContent: {
    paddingBottom: 28,
  },
  intro: {
    marginBottom: 8,
    color: COLORS.sheetMuted,
    fontFamily: FONTS.regular,
    fontSize: 15,
    lineHeight: 22,
  },
  sectionTitle: {
    marginTop: 18,
    color: COLORS.white,
    fontFamily: FONTS.bold,
    fontSize: 17,
  },
  ruleText: {
    marginTop: 7,
    color: COLORS.white,
    fontFamily: FONTS.regular,
    fontSize: 15,
    lineHeight: 23,
  },
});