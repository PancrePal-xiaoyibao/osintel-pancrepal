export interface EdgeAccount {
  uid: string;
  email: string;
  displayName: string;
}

export async function edgeEmail(body: Record<string, string>) {
  const response = await fetch('/api/auth', {
    method: 'POST', credentials: 'same-origin', cache: 'no-store', redirect: 'error',
    headers: { 'Content-Type': 'application/json', 'X-OSIntel-Auth': '1' },
    body: JSON.stringify(body), signal: AbortSignal.timeout(15000),
  });
  if (!response.ok || !response.headers.get('Content-Type')?.includes('application/json')) {
    throw new Error(response.status === 429 ? 'limit' : response.status === 401 ? 'rejected' : 'unavailable');
  }
  const result: { account?: EdgeAccount | null; verificationId?: string; revoked?: boolean } = await response.json();
  if (result.account && (!result.account.uid?.startsWith('cloudbase:') || !result.account.email)) {
    throw new Error('Invalid account');
  }
  return result;
}

// Adapt the same-origin API to the three methods used by the existing email form.
// Verification state lives only in this callback and is discarded on cancel.
export function edgeEmailClient() {
  async function challenge(email: string, password?: string) {
    const action = password === undefined ? 'code' : 'register';
    const { verificationId } = await edgeEmail({ action, email });
    if (!verificationId) throw new Error('Missing challenge');
    return { data: {
      async verifyOtp({ token }: { token: string }) {
        await edgeEmail(password === undefined
          ? { action: 'verify', email, verificationId, code: token }
          : { action: 'confirm', email, verificationId, code: token, password });
        return { data: {} };
      },
    } };
  }
  return {
    signInWithPassword: ({ email, password }: { email: string; password: string }) =>
      edgeEmail({ action: 'login', email, password }),
    signInWithOtp: ({ email }: { email: string }) => challenge(email),
    signUp: ({ email, password }: { email: string; password: string }) => challenge(email, password),
    signOut: () => edgeEmail({ action: 'logout' }),
  };
}
