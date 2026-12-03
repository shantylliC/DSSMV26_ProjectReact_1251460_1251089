/**
 * RulesSheet.tsx — explica ao jogador como lançar os dados e responder.
 *
 * HomeScreen abre e fecha este painel pelo botão de ajuda. O conteúdo explica
 * as categorias, os formatos, os blocos de perguntas e o efeito do streak.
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
              Roll the dice, answer questions and build your streak!
            </Text>

            <Text style={styles.sectionTitle}>1. Start a game</Text>
            <Text style={styles.ruleText}>
              Tap Let's Play! and shake your phone to roll both dice.
            </Text>

            <Text style={styles.sectionTitle}>2. Read the dice</Text>
            <Text style={styles.ruleText}>
              The Question die chooses the topic: 1 Art, 2 Science & Nature,
              3 History, 4 Film, 5 Video Games and 6 Music.
            </Text>
            <Text style={styles.ruleText}>
              The Answer die chooses the format: 1-3 True or False; 4-6
              Multiple Choice.
            </Text>

            <Text style={styles.sectionTitle}>3. Answer questions</Text>
            <Text style={styles.ruleText}>
              Each roll prepares a block of three questions. Correct answers
              give points and increase your streak. An incorrect answer or a
              timeout resets your streak.
            </Text>

            <Text style={styles.sectionTitle}>4. Finish the game</Text>
            <Text style={styles.ruleText}>
              Complete five blocks of three questions (15 questions total).
              Roll again after each block.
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