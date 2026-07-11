// Day 4: real Firebase Auth + Firestore wiring.
//
// Uses ANONYMOUS auth so "Start the quest" works instantly with no login screen —
// each browser gets a persistent account behind the scenes. Good enough for a
// hackathon demo. If you want real email/password login later, swap
// signInAnonymously for createUserWithEmailAndPassword here.
//
// IMPORTANT ONE-TIME SETUP: In the Firebase console, go to
// Authentication > Sign-in method > Add new provider > Anonymous > Enable.

import { signInAnonymously, signOut, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, linkWithPopup, signInWithCredential } from 'firebase/auth'
import { doc, setDoc, addDoc, collection, getDoc, serverTimestamp } from 'firebase/firestore'
import { auth, db } from './firebase.js'

const STARTING_STATS = { level: 1, xp: 0, xpToNextLevel: 100, coins: 0, streak: 0 }
const googleProvider = new GoogleAuthProvider()

export async function signInOrLinkWithGoogle() {
  try {
    if (auth.currentUser && auth.currentUser.isAnonymous) {
      const result = await linkWithPopup(auth.currentUser, googleProvider)
      return result.user
    } else {
      const result = await signInWithPopup(auth, googleProvider)
      return result.user
    }
  } catch (error) {
    if (error.code === 'auth/credential-already-in-use') {
      const credential = GoogleAuthProvider.credentialFromError(error)
      throw { code: 'auth/credential-already-in-use', credential }
    }
    throw error
  }
}

export async function signInWithExistingGoogleCredential(credential) {
  const result = await signInWithCredential(auth, credential)
  return result.user
}

// Fires whenever the auth state changes (login, logout, page refresh).
export function watchAuthState(callback) {
  return onAuthStateChanged(auth, callback)
}

// Signs the user in anonymously if they aren't already. Firebase persists this
// across page refreshes automatically, so returning users stay logged in.
export async function ensureAnonymousUser() {
  if (auth.currentUser) return auth.currentUser
  const cred = await signInAnonymously(auth)
  return cred.user
}

// Creates the users/{uid} document with starting RPG stats.
export async function createUserProfile(uid, { name, avatar }) {
  const existingProfile = await getUserProfile(uid)
  if (existingProfile) {
    await setDoc(doc(db, 'users', uid), { name, avatar }, { merge: true })
    return
  }

  await setDoc(doc(db, 'users', uid), {
    name,
    avatar,
    ...STARTING_STATS,
    createdAt: serverTimestamp(),
  })
}

export async function getUserProfile(uid) {
  const snap = await getDoc(doc(db, 'users', uid))
  return snap.exists() ? snap.data() : null
}

export async function signOutUser() {
  await signOut(auth)
}

import { addGoal } from './goalService.js'

// Creates a goals/{id} document linked to this user.
export async function createGoal(uid, { title, targetAmount, durationValue, durationUnit, investmentType }) {
  await addGoal(uid, { title, targetAmount, durationValue, durationUnit, investmentType })
}
