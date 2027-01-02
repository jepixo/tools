/* The only file that knows Firebase. It is loaded when someone goes to sign in, or was signed in before,
   so that the tools themselves never talk to anyone. These values name the project; they are not secrets. */
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, sendSignInLinkToEmail, signInWithEmailLink, signInWithPopup, signOut } from 'firebase/auth';
import type { Who } from './account';

const auth = getAuth(initializeApp({
  apiKey: 'AIzaSyCSCvKakhaEGAwqC8FycqLASxM_4W3V1_g',
  authDomain: 'jepixo-suite.firebaseapp.com',
  projectId: 'jepixo-suite',
  appId: '1:865457680780:web:30bc2dd75d6739354ee6a9',
}));

export const watch = (on: (who: Who | null) => void) => onAuthStateChanged(auth, (u) => on(u && { uid: u.uid, name: u.displayName ?? '', email: u.email ?? '', photo: u.photoURL ?? '' }));
/** Has to be called straight from a click, or the browser holds the window back. */
export const google = () => signInWithPopup(auth, new GoogleAuthProvider());
export const sendLink = (email: string, language: string) => {
  auth.languageCode = language;
  // The link comes back to the front page, wherever it was asked from.
  return sendSignInLinkToEmail(auth, email, { url: `${location.origin}/`, handleCodeInApp: true });
};
export const openLink = (email: string, link: string) => signInWithEmailLink(auth, email, link);
export const leave = () => signOut(auth);
/** Proof of who is signed in, for the server. */
export const token = async () => { await auth.authStateReady(); return auth.currentUser?.getIdToken(); };
