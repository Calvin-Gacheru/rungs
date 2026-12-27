// This phone's side of reminders: permission, and the address the push service gives us. account.js shows the controls.
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const able = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export const blocked = () => 'Notification' in window && Notification.permission === 'denied';
const ready = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(() => no(new Error('Rungs is still being saved to this phone. Try again in a minute')), 10000))]);
export async function current() { if (!able()) return null; const r = await navigator.serviceWorker.getRegistration(); return (await r?.pushManager.getSubscription()) || null; }
// Must start from a tap, or phones refuse to ask.
export async function subscribe(getKey) {
  if (await Notification.requestPermission() !== 'granted') return null;
  const reg = await ready(), key = await getKey(), old = await reg.pushManager.getSubscription();
  if (old && old.options.applicationServerKey && b64(old.options.applicationServerKey) === key) return old;
  await old?.unsubscribe(); return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: un64(key) });
}
// Workout alerts have done their job once the app is back on screen.
export async function clearAlerts() { try { const r = await navigator.serviceWorker.getRegistration(); for (const n of await r.getNotifications()) if (n.tag?.startsWith('timer')) n.close(); } catch {} }
export const address = s => ({ endpoint: s.endpoint, p256dh: b64(s.getKey('p256dh')), auth: b64(s.getKey('auth')) });
