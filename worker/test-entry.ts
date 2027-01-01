/* For the tests only, and never deployed: the same server, trusting a key the test made. */
import { createLocalJWKSet } from 'jose';
import { handle, type Env } from './api';

export default { fetch: (request: Request, env: Env & { TEST_KEYS: string }) => handle(request, env, createLocalJWKSet(JSON.parse(env.TEST_KEYS))) };
