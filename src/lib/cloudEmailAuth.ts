import type { AuthOtpResponse, SignUpRes, AuthResponse } from '@cloudbase/js-sdk/auth';
import { cloudAuth, cloudUser } from './accountRegion';

export type EmailMode = 'login' | 'register' | 'code';
type Verify = NonNullable<NonNullable<AuthOtpResponse['data']>['verifyOtp']>;
type Request =
  | { mode: 'login' | 'register'; email: string; password: string }
  | { mode: 'code'; email: string }
  | { mode: 'verify'; token: string; verify: Verify; registration: boolean };

export async function submitCloudEmail(request: Request) {
  let result: AuthOtpResponse | SignUpRes | AuthResponse;
  if (request.mode === 'verify') {
    const token = request.token.trim();
    if (!token) throw new Error('Missing verification code');
    result = await request.verify({ token });
  } else {
    const email = request.email.trim();
    const client = await cloudAuth();
    if (request.mode === 'code') {
      result = await client.signInWithOtp({ email, options: { shouldCreateUser: false } });
    } else {
      const credentials = { email, password: request.password };
      result = request.mode === 'login'
        ? await client.signInWithPassword(credentials)
        : await client.signUp(credentials);
    }
  }
  if (result.error) throw result.error;
  const data = result.data;
  if (data && 'verifyOtp' in data && data.verifyOtp) {
    return { step: 'verify', verify: data.verifyOtp } as const;
  }
  const account = await cloudUser();
  if (account) return { step: 'signedIn', account } as const;
  if (request.mode === 'register' || (request.mode === 'verify' && request.registration)) {
    return { step: 'login' } as const;
  }
  throw new Error('Session unavailable');
}

export type VerifyEmailCode = Verify;
