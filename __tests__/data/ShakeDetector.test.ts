/**
 * Testa o limiar, as unidades, o debounce e a limpeza do acelerómetro.
 * A biblioteca do sensor é simulada; o limiar físico final também exige teste manual.
 */
import { Platform } from 'react-native';
import * as Accelerometer from 'react-native-accelerometer';
import { ShakeDetector } from '../../src/data/sensors/ShakeDetector';

jest.mock('react-native-accelerometer', () => ({
  isAvailable: jest.fn(), setGravityFilter: jest.fn(), setUpdateInterval: jest.fn(),
  startUpdates: jest.fn(), stopUpdates: jest.fn(), addListener: jest.fn(),
}));

const mocks = Accelerometer as jest.Mocked<typeof Accelerometer>;
const gravity = 9.80665;
beforeEach(() => {
  jest.clearAllMocks();
  mocks.isAvailable.mockResolvedValue(true);
  mocks.addListener.mockReturnValue({ remove: jest.fn() } as never);
});

describe('ShakeDetector', () => {
  it('configura atualizações a cada 50 ms e não aceita força igual ao limiar', async () => {
    const detector = new ShakeDetector();
    const onShake = jest.fn();
    await detector.start(onShake);
    expect(mocks.setUpdateInterval).toHaveBeenCalledWith(50);
    const listener = mocks.addListener.mock.calls[0][0] as (data: { x: number; y: number; z: number }) => void;
    const scale = Platform.OS === 'android' ? gravity : 1;
    listener({ x: 2.7 * scale, y: 0, z: 0 });
    expect(onShake).not.toHaveBeenCalled();
    detector.stop();
  });

  it('aceita mais de 2.7 G uma vez e rejeita novos eventos durante 500 ms', async () => {
    const detector = new ShakeDetector();
    const onShake = jest.fn();
    const now = jest.spyOn(Date, 'now').mockReturnValue(1000);
    await detector.start(onShake);
    const listener = mocks.addListener.mock.calls[0][0] as (data: { x: number; y: number; z: number }) => void;
    const scale = Platform.OS === 'android' ? gravity : 1;
    const sample = { x: 2.8 * scale, y: 0, z: 0 };
    listener(sample);
    now.mockReturnValue(1499);
    listener(sample);
    expect(onShake).toHaveBeenCalledTimes(1);
    now.mockReturnValue(1500);
    listener(sample);
    expect(onShake).toHaveBeenCalledTimes(2);
    detector.stop();
  });

  it('indica indisponibilidade e remove a subscrição ao parar', async () => {
    const detector = new ShakeDetector();
    mocks.isAvailable.mockResolvedValue(false);
    await expect(detector.start(jest.fn())).resolves.toBe(false);
    expect(mocks.startUpdates).not.toHaveBeenCalled();
    mocks.isAvailable.mockResolvedValue(true);
    await detector.start(jest.fn());
    detector.stop();
    expect(mocks.stopUpdates).toHaveBeenCalled();
    expect(mocks.addListener.mock.results[0].value.remove).toHaveBeenCalled();
  });
});
