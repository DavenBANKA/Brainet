import { EventEmitter } from 'events';

/** Notifie les clients SSE du flux `/api/public/signups-stream` quand le nombre d’étudiants change. */
export const signupCountEvents = new EventEmitter();
signupCountEvents.setMaxListeners(200);

export function notifySignupCountChanged() {
  signupCountEvents.emit('changed');
}
