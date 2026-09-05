import { cleanup } from '@testing-library/react-native';
import { setupServer } from 'msw/node';
import { jugadorHandlers } from '@spotbook/test-fixtures';

export const server = setupServer(...jugadorHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  cleanup();
});
afterAll(() => server.close());
