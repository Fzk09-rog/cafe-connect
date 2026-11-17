import { supabase } from './supabase'

const apiKey = import.meta.env.VITE_FIREBASE_API_KEY
const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID
const messagingSenderId = import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID
const appId = import.meta.env.VITE_FIREBASE_APP_ID
const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY

export const isPushConfigured = Boolean(apiKey && projectId && messagingSenderId && appId && vapidKey)

const STORAGE_KEY = 'cafeconnect:push-token'

export type PushSupport = 'ok' | 'unsupported' | 'ios-install' | 'not-configured'

function isIos(): boolean {
  const ua = navigator.userAgent
  const iPadOs = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1
  return /iPhone|iPad|iPod/.test(ua) || iPadOs
}

function isInstalledApp(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean }
  return nav.standalone === true || window.matchMedia('(display-mode: standalone)').matches
}

export function checkPushSupport(): PushSupport {
  if (!isPushConfigured) return 'not-configured'
  // iPhones only receive web notifications once the site is added to the Home Screen.
  if (isIos() && !isInstalledApp()) return 'ios-install'
  const capable =
    'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
  return capable ? 'ok' : 'unsupported'
}

export function notificationPermission(): NotificationPermission | 'unsupported' {
  return 'Notification' in window ? Notification.permission : 'unsupported'
}

function readStoredToken(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function writeStoredToken(value: string | null): void {
  try {
    if (value) window.localStorage.setItem(STORAGE_KEY, value)
    else window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Storage may be blocked in private browsing.
  }
}

export function hasStoredPushToken(): boolean {
  return readStoredToken() !== null && notificationPermission() === 'granted'
}

async function loadMessaging() {
  const [appModule, messagingModule] = await Promise.all([
    import('firebase/app'),
    import('firebase/messaging'),
  ])
  if (!(await messagingModule.isSupported())) return null
  const app = appModule.getApps().length
    ? appModule.getApp()
    : appModule.initializeApp({
        apiKey: apiKey as string,
        projectId: projectId as string,
        messagingSenderId: messagingSenderId as string,
        appId: appId as string,
      })
  return { messaging: messagingModule.getMessaging(app), module: messagingModule }
}

async function registerWorker(): Promise<ServiceWorkerRegistration> {
  const query = new URLSearchParams({
    apiKey: apiKey as string,
    projectId: projectId as string,
    messagingSenderId: messagingSenderId as string,
    appId: appId as string,
  }).toString()
  await navigator.serviceWorker.register(`/firebase-messaging-sw.js?${query}`, { scope: '/' })
  return navigator.serviceWorker.ready
}

async function currentFcmToken(): Promise<string | null> {
  const ctx = await loadMessaging()
  if (!ctx) return null
  const registration = await registerWorker()
  const token = await ctx.module.getToken(ctx.messaging, {
    vapidKey: vapidKey as string,
    serviceWorkerRegistration: registration,
  })
  return token || null
}

async function saveToken(cardToken: string, fcmToken: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('save_push_token', {
    p_token: cardToken,
    p_fcm_token: fcmToken,
  })
  if (error) throw error
  return data === true
}

export type EnableResult =
  | { ok: true }
  | { ok: false; reason: 'denied' | 'dismissed' | 'unsupported' | 'failed' }

export async function enablePush(cardToken: string): Promise<EnableResult> {
  if (checkPushSupport() !== 'ok') return { ok: false, reason: 'unsupported' }
  try {
    const permission = await Notification.requestPermission()
    if (permission === 'denied') return { ok: false, reason: 'denied' }
    if (permission !== 'granted') return { ok: false, reason: 'dismissed' }
    const fcmToken = await currentFcmToken()
    if (!fcmToken) return { ok: false, reason: 'unsupported' }
    const saved = await saveToken(cardToken, fcmToken)
    if (!saved) return { ok: false, reason: 'failed' }
    writeStoredToken(fcmToken)
    return { ok: true }
  } catch {
    return { ok: false, reason: 'failed' }
  }
}

export async function disablePush(cardToken: string): Promise<void> {
  const stored = readStoredToken()
  try {
    const ctx = await loadMessaging()
    if (ctx) await ctx.module.deleteToken(ctx.messaging)
  } catch {
    // The phone may already have dropped it.
  }
  if (stored) {
    try {
      await supabase.rpc('remove_push_token', { p_token: cardToken, p_fcm_token: stored })
    } catch {
      // Best effort: the server also removes dead tokens when it next sends.
    }
  }
  writeStoredToken(null)
}

// Called when the card page opens, so a changed phone token is kept up to date.
export async function refreshPushRegistration(cardToken: string): Promise<boolean> {
  if (checkPushSupport() !== 'ok' || !hasStoredPushToken()) return false
  try {
    const fcmToken = await currentFcmToken()
    if (!fcmToken) return false
    const saved = await saveToken(cardToken, fcmToken)
    if (saved) writeStoredToken(fcmToken)
    return saved
  } catch {
    return false
  }
}

export interface ForegroundMessage {
  title: string
  body: string
}

// Shows messages that arrive while the website is open on screen.
export async function listenForeground(callback: (message: ForegroundMessage) => void): Promise<() => void> {
  const ctx = await loadMessaging()
  if (!ctx) return () => {}
  return ctx.module.onMessage(ctx.messaging, (payload) => {
    callback({
      title: payload.notification?.title ?? '',
      body: payload.notification?.body ?? '',
    })
  })
}
