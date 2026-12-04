/**
 * App.tsx — ponto de entrada visual da aplicação Dice Mania em React Native.
 *
 * Liga três níveis: SafeAreaProvider adapta o conteúdo às zonas seguras;
 * PlayerSessionProvider recupera e guarda o perfil local; RootNavigator escolhe
 * Login ou Home conforme exista um jogador guardado. Não contém regras do jogo
 * nem acede diretamente à memória.
 */
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AudioSettingsProvider } from './src/application/AudioSettingsContext';
import { PlayerSessionProvider } from './src/application/PlayerSessionContext';
import { RootNavigator } from './src/navigation/RootNavigator';

/** Monta a árvore da aplicação e define a cor da barra de estado. */
export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <PlayerSessionProvider>
        <AudioSettingsProvider>
          <RootNavigator />
        </AudioSettingsProvider>
      </PlayerSessionProvider>
    </SafeAreaProvider>
  );
}