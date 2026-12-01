/**
 * LoginScreen.tsx — formulário de nickname para quem ainda não tem perfil guardado.
 *
 * RootNavigator mostra este ecrã quando não existe jogador local. O formulário valida
 * o nickname e chama onLogin, fornecido pelo PlayerSessionContext através do
 * navegador. Não cria IDs nem escreve diretamente no armazenamento.
 */
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DiceManiaLogo } from '../components/DiceManiaLogo';
import {
  isNicknameValid,
  MAX_NICKNAME_LENGTH,
  normalizeNickname,
} from '../domain/nicknameRules';
import { COLORS, FONTS } from '../theme/theme';

interface LoginScreenProps {
  /** Ação da sessão que guarda o novo perfil local do jogador. */
  readonly onLogin: (nickname: string) => Promise<void>;
}

/** Recolhe e valida o nickname e pede à sessão para o guardar. */
export function LoginScreen({ onLogin }: LoginScreenProps) {
  const [nickname, setNickname] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  /** Atualiza o texto escrito e limpa um erro de validação anterior. */
  const handleNicknameChange = (value: string) => {
    setNickname(value);
    if (errorMessage !== null) {
      setErrorMessage(null);
    }
  };

  /** Rejeita nomes vazios e chama onLogin com o nickname válido e sem espaços externos. */
  const handleSubmit = async () => {
    const cleanNickname = normalizeNickname(nickname);

    if (cleanNickname.length === 0) {
      setErrorMessage('To continue you need to have a Nickname!');
      return;
    }

    if (!isNicknameValid(cleanNickname)) {
      setErrorMessage('Your Nickname can have up to 9 characters.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      await onLogin(cleanNickname);
    } catch {
      setErrorMessage('Could not save your profile. Please try again.');
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.keyboardArea}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled">
          <DiceManiaLogo style={styles.logo} />

          <View style={styles.form}>
            <Text style={styles.label}>Nickname</Text>
            <TextInput
              value={nickname}
              onChangeText={handleNicknameChange}
              maxLength={MAX_NICKNAME_LENGTH}
              placeholder="Enter your nickname (max 9 characters)"
              placeholderTextColor={COLORS.textMuted}
              accessibilityLabel="Nickname"
              accessibilityHint="Enter a nickname with up to 9 characters."
              autoCapitalize="words"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={handleSubmit}
              style={styles.input}
            />

            {errorMessage !== null ? (
              <Text style={styles.errorMessage} accessibilityRole="alert">
                {errorMessage}
              </Text>
            ) : null}

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: isSubmitting }}
              accessibilityHint="Saves this nickname on this device and opens Home."
              disabled={isSubmitting}
              onPress={handleSubmit}
              style={({ pressed }) => [
                styles.loginButton,
                pressed ? styles.loginButtonPressed : null,
                isSubmitting ? styles.loginButtonDisabled : null,
              ]}>
              <Text style={styles.loginButtonText}>
                {isSubmitting ? 'Saving…' : "Let's Play!"}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  keyboardArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
    paddingVertical: 20,
  },
  logo: {
    width: '100%',
    maxWidth: 520,
    height: 340,
  },
  form: {
    width: '100%',
    maxWidth: 520,
  },
  label: {
    marginTop: 26,
    marginBottom: 8,
    color: COLORS.black,
    fontFamily: FONTS.bold,
    fontSize: 25,
  },
  input: {
    minHeight: 56,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    color: COLORS.black,
    fontFamily: FONTS.regular,
    fontSize: 18,
  },
  errorMessage: {
    marginTop: 8,
    color: COLORS.error,
    fontFamily: FONTS.regular,
    fontSize: 14,
  },
  loginButton: {
    minHeight: 64,
    marginTop: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: COLORS.darkBlue,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  loginButtonPressed: {
    opacity: 0.82,
  },
  loginButtonDisabled: {
    opacity: 0.65,
  },
  loginButtonText: {
    color: COLORS.white,
    fontFamily: FONTS.extraBold,
    fontSize: 32,
  },
});