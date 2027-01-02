import { createRemoteJWKSet } from 'jose';
import { handle, type Env } from './api';

const google = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));

export default { fetch: (request: Request, env: Env) => handle(request, env, google) } satisfies ExportedHandler<Env>;
