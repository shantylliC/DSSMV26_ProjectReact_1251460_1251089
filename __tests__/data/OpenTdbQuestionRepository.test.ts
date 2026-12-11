/**
 * Testa tradução, validação, cancelamento e timeout dos pedidos OpenTDB.
 * fetch é substituído por respostas controladas; nenhum pedido real é enviado.
 */
import { OpenTdbQuestionRepository } from '../../src/data/network/OpenTdbQuestionRepository';

const originalFetch = globalThis.fetch;
const repository = new OpenTdbQuestionRepository();
const apiQuestion = { question: 'Is 2 &amp; 2 equal to 4?', correct_answer: 'True', incorrect_answers: ['False'] };
const response = (body: unknown, ok = true, status = 200) => ({ ok, status, json: async () => body, text: async () => '' }) as Response;
afterEach(() => { globalThis.fetch = originalFetch; jest.useRealTimers(); jest.restoreAllMocks(); });

describe('OpenTdbQuestionRepository', () => {
  it.each([
    ['ART', 25], ['SCIENCE', 17], ['HISTORY', 23], ['CINEMA', 11], ['VIDEOGAMES', 15], ['MUSIC', 12],
  ] as const)('converte a categoria %s para o código %i', async (category, categoryId) => {
    const fetchMock = jest.fn().mockResolvedValue(response({ response_code: 0, results: [apiQuestion, apiQuestion, apiQuestion] }));
    globalThis.fetch = fetchMock as typeof fetch;
    await repository.getQuestions(category, 'TRUE_FALSE', 3, new AbortController().signal);
    expect(String(fetchMock.mock.calls[0][0])).toContain('category=' + categoryId);
  });

  it('pede um bloco de três, descodifica HTML e preserva a resposta correta', async () => {
    const originalIncorrectAnswers = [...apiQuestion.incorrect_answers];
    const fetchMock = jest.fn().mockResolvedValue(response({ response_code: 0, results: [apiQuestion, apiQuestion, apiQuestion] }));
    globalThis.fetch = fetchMock as typeof fetch;
    const questions = await repository.getQuestions('SCIENCE', 'TRUE_FALSE', 3, new AbortController().signal);
    expect(String(fetchMock.mock.calls[0][0])).toContain('amount=3');
    expect(String(fetchMock.mock.calls[0][0])).toContain('type=boolean');
    expect(questions).toHaveLength(3);
    expect(questions[0].text).toBe('Is 2 & 2 equal to 4?');
    expect(questions[0].answers).toEqual(expect.arrayContaining(['True', 'False']));
    expect(questions[0].correctAnswer).toBe('True');
    expect(apiQuestion.incorrect_answers).toEqual(originalIncorrectAnswers);
  });

  it('mapeia escolha múltipla e encaminha o sinal de cancelamento ao fetch', async () => {
    const fetchMock = jest.fn().mockResolvedValue(response({ response_code: 0, results: [{ ...apiQuestion, incorrect_answers: ['No', 'Maybe', 'Later'] }] }));
    globalThis.fetch = fetchMock as typeof fetch;
    const controller = new AbortController();
    const questions = await repository.getQuestions('CINEMA', 'MULTIPLE_CHOICE', 1, controller.signal);
    expect(String(fetchMock.mock.calls[0][0])).toContain('type=multiple');
    expect((fetchMock.mock.calls[0][1] as RequestInit).signal).toBeInstanceOf(AbortSignal);
    expect(questions[0].answers).toHaveLength(4);
  });

  it('rejeita quantidade inválida, resposta HTTP falhada, código API e bloco incompleto', async () => {
    await expect(repository.getQuestions('SCIENCE', 'TRUE_FALSE', 0, new AbortController().signal)).rejects.toThrow('positive integer');
    globalThis.fetch = jest.fn().mockResolvedValue(response({}, false, 503)) as typeof fetch;
    await expect(repository.getQuestions('SCIENCE', 'TRUE_FALSE', 3, new AbortController().signal)).rejects.toThrow('HTTP 503');
    globalThis.fetch = jest.fn().mockResolvedValue(response({ response_code: 1, results: [] })) as typeof fetch;
    await expect(repository.getQuestions('SCIENCE', 'TRUE_FALSE', 3, new AbortController().signal)).rejects.toThrow('could not provide');
    globalThis.fetch = jest.fn().mockResolvedValue(response({ response_code: 0, results: [] })) as typeof fetch;
    await expect(repository.getQuestions('SCIENCE', 'TRUE_FALSE', 3, new AbortController().signal)).rejects.toThrow('incomplete');
  });

  it('converte cancelamento do ecrã num AbortError', async () => {
    globalThis.fetch = jest.fn((_url, init) => new Promise((_resolve, reject) => {
      (init?.signal as AbortSignal).addEventListener('abort', () => reject(new Error('aborted')), { once: true });
    })) as typeof fetch;
    const controller = new AbortController();
    const pending = repository.getQuestions('SCIENCE', 'TRUE_FALSE', 3, controller.signal).then(() => null, error => error);
    controller.abort();
    expect(await pending).toMatchObject({ name: 'AbortError' });
  });

  it('limita o pedido a 15 segundos e remove o temporizador', async () => {
    jest.useFakeTimers();
    globalThis.fetch = jest.fn((_url, init) => new Promise((_resolve, reject) => {
      (init?.signal as AbortSignal).addEventListener('abort', () => reject(new Error('aborted')), { once: true });
    })) as typeof fetch;
    const pending = repository.getQuestions('SCIENCE', 'TRUE_FALSE', 3, new AbortController().signal).then(() => null, error => error);
    await jest.advanceTimersByTimeAsync(15000);
    const error = await pending;
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toContain('timed out after 15 seconds');
  });
});


