// Browser side of push notifications. No login: the browser keeps an anonymous subscription.
import { api } from '/common.js';

const b64ToBytes = b64 => {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from([...raw].map(c => c.charCodeAt(0)));
};

// Returns '' when notifications can work, otherwise a short reason to show the user.
export function pushProblem() {
  // Check the address first: on a plain http:// address (for example http://192.168.1.5:3000 on a phone) Chrome hides these
  // features completely, so "not supported" would blame the browser when the real reason is the address.
  if (!window.isSecureContext) {
    return 'Notifications cannot be turned on from this address, because it is not secure (they need https:// or localhost). Open the site on the computer at http://localhost:3000 to use them.';
  }
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    return 'This browser does not support notifications.';
  }
  if (Notification.permission === 'denied') {
    return 'Notifications are blocked for this site. Allow them in the browser settings, then try again.';
  }
  return '';
}

async function registration() {
  await navigator.serviceWorker.register('/sw.js');
  return withTimeout(navigator.serviceWorker.ready, 8000, 'The notification service did not start. Reload the page and try again.');
}

// Never leave the user on "Working..." forever.
function withTimeout(promise, ms, message) {
  let timer;
  const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(message)), ms); });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export async function currentSubscription() {
  if (pushProblem() && Notification.permission !== 'granted') return null;
  try { return await (await registration()).pushManager.getSubscription(); } catch { return null; }
}

export async function subscribe(prefs) {
  const problem = pushProblem();
  if (problem) throw new Error(problem);
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('Permission was not given, so notifications are off.');
  const reg = await registration();
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    const { key } = await api('/api/push/key');
    try {
      sub = await withTimeout(
        reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key) }),
        15000, 'Could not reach the browser\'s notification service. Check your internet connection and try again.');
    } catch (e) {
      if (e.name === 'AbortError' || e.name === 'NotSupportedError') {
        throw new Error('This browser could not register for notifications (it may have no push service). Try Chrome or Firefox with internet access.');
      }
      throw e;
    }
  }
  await api('/api/push/subscribe', { method: 'POST', body: JSON.stringify({ subscription: sub.toJSON(), ...prefs }) });
  return sub;
}

export async function unsubscribe() {
  const sub = await currentSubscription();
  if (!sub) return;
  try { await api('/api/push/unsubscribe', { method: 'POST', body: JSON.stringify({ endpoint: sub.endpoint }) }); } catch { /* still unsubscribe locally */ }
  await sub.unsubscribe();
}
