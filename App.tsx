/**
 * App.tsx — ponto de entrada visual da aplicação Dice Mania em React Native.
 *
 * SafeAreaProvider adapta o ecrã às zonas seguras; os Providers de sessão,
 * modo Deus e áudio partilham o respetivo estado; RootNavigator escolhe e liga
 * os ecrãs. As regras do jogo e o acesso à rede ficam noutras camadas.
 */
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AudioSettingsProvider } from './src/application/AudioSettingsContext';
import { DebugModeProvider } from './src/application/DebugModeContext';
import { PlayerSessionProvider } from './src/application/PlayerSessionContext';
import { RootNavigator } from './src/navigation/RootNavigator';

/** Monta a árvore de Providers e define a cor da barra de estado. */
export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <PlayerSessionProvider>
        <DebugModeProvider>
          <AudioSettingsProvider>
            <RootNavigator />
          </AudioSettingsProvider>
        </DebugModeProvider>
      </PlayerSessionProvider>
    </SafeAreaProvider>
  );
}
