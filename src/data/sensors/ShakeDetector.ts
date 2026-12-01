/**
 * ShakeDetector.ts â€” abstrai o acelerÃ³metro das plataformas mÃ³veis.
 *
 * DiceRollScreen ativa esta classe apenas enquanto estÃ¡ visÃ­vel. Ela converte
 * as leituras do acelerÃ³metro para G, aplica o limite de 2.7 G e um debounce
 * de 500 ms, e chama o callback uma Ãºnica vez por abanÃ£o aceite.
 */
import { Platform } from 'react-native';
import * as Accelerometer from 'react-native-accelerometer';

import type { AccelerometerData } from 'react-native-accelerometer';

const EARTH_GRAVITY = 9.80665;
const SHAKE_THRESHOLD_G = 2.7;
const SHAKE_DEBOUNCE_MS = 500;
const SENSOR_UPDATE_INTERVAL_MS = 50;

interface SensorSubscription {
  remove(): void;
}

/** Gere o inÃ­cio, filtragem e paragem do sensor de movimento. */
export class ShakeDetector {
  private subscription: SensorSubscription | null = null;
  private lastAcceptedShakeAt = 0;

  /** ComeÃ§a a observar o acelerÃ³metro; devolve false se nÃ£o estiver disponÃ­vel. */
  async start(onShake: () => void): Promise<boolean> {
    if (this.subscription !== null) {
      return true;
    }

    const isAvailable = await Accelerometer.isAvailable();

    if (!isAvailable) {
      return false;
    }

    // MantÃ©m a gravidade na leitura, tal como o sensor usado na versÃ£o Android.
    Accelerometer.setGravityFilter(false);
    Accelerometer.setUpdateInterval(SENSOR_UPDATE_INTERVAL_MS);
    Accelerometer.startUpdates();

    this.subscription = Accelerometer.addListener(
      (measurement: AccelerometerData) => {
        this.handleMeasurement(measurement, onShake);
      },
    );

    return true;
  }

  /** Remove a subscriÃ§Ã£o para poupar bateria quando o ecrÃ£ deixa de a usar. */
  stop(): void {
    this.subscription?.remove();
    this.subscription = null;
    Accelerometer.stopUpdates();
  }

  /** Mede a forÃ§a total e comunica sÃ³ abanÃµes acima do limite e do debounce. */
  private handleMeasurement(
    measurement: AccelerometerData,
    onShake: () => void,
  ): void {
    const magnitude = Math.sqrt(
      measurement.x * measurement.x +
        measurement.y * measurement.y +
        measurement.z * measurement.z,
    );

    // Android fornece m/sÂ²; CoreMotion no iOS fornece a leitura em G.
    const forceInG =
      Platform.OS === 'android' ? magnitude / EARTH_GRAVITY : magnitude;
    const now = Date.now();

    if (
      forceInG <= SHAKE_THRESHOLD_G ||
      now - this.lastAcceptedShakeAt < SHAKE_DEBOUNCE_MS
    ) {
      return;
    }

    this.lastAcceptedShakeAt = now;
    onShake();
  }
}
