import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
provider.addScope('https://www.googleapis.com/auth/gmail.send');

// Strict in-memory token storage (never stored in localStorage/sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;

export interface GmailAuthSession {
  signedIn: boolean;
  email: string | null;
  displayName: string | null;
  hasToken: boolean;
}

export function initGmailAuth(
  onUpdate: (session: GmailAuthSession) => void
): () => void {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user && cachedAccessToken) {
      onUpdate({
        signedIn: true,
        email: user.email,
        displayName: user.displayName,
        hasToken: true,
      });
    } else if (!isSigningIn) {
      if (!user) cachedAccessToken = null;
      onUpdate({
        signedIn: Boolean(user),
        email: user?.email || null,
        displayName: user?.displayName || null,
        hasToken: Boolean(cachedAccessToken),
      });
    }
  });
}

export async function signInWithGoogleForGmail(): Promise<GmailAuthSession> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not obtain Gmail authorization token.');
    }
    cachedAccessToken = credential.accessToken;
    return {
      signedIn: true,
      email: result.user.email,
      displayName: result.user.displayName,
      hasToken: true,
    };
  } finally {
    isSigningIn = false;
  }
}

export async function logoutGmail(): Promise<void> {
  await auth.signOut();
  cachedAccessToken = null;
}

export function getGmailAccessToken(): string | null {
  return cachedAccessToken;
}

export function getCurrentGmailUserEmail(): string | null {
  return auth.currentUser?.email || null;
}

export async function dispatchReportViaGmailApi(payload: {
  reportId: string;
  to: string;
  subject: string;
  htmlBody: string;
  textBody: string;
  pdfBase64?: string;
  pdfFilename?: string;
  htmlAttachment?: string;
  htmlFilename?: string;
}): Promise<{ success: boolean; messageId?: string }> {
  const token = cachedAccessToken;
  if (!token) {
    throw new Error('Please sign in with Google to send email via Gmail.');
  }

  const res = await fetch('/api/email/send-gmail', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    if (res.status === 401) {
      cachedAccessToken = null;
    }
    throw new Error(errBody.error || `Failed to send Gmail message (HTTP ${res.status})`);
  }

  return (await res.json()) as { success: boolean; messageId?: string };
}
