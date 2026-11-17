/* NOVA | Service worker for push notifications.
   It shows notifications when the website is closed. The public Firebase
   settings are passed in through the address (see src/lib/push.ts). */
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

const params = new URL(self.location.href).searchParams;

firebase.initializeApp({
  apiKey: params.get('apiKey'),
  projectId: params.get('projectId'),
  messagingSenderId: params.get('messagingSenderId'),
  appId: params.get('appId'),
});

// Creating this makes Firebase show incoming notification messages by itself
// and open the café page when someone taps one.
firebase.messaging();
