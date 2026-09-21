// Package sse implémente un hub de diffusion Server-Sent Events.
package sse

import "sync"

// Hub diffuse des messages octets à tous les abonnés connectés.
type Hub struct {
	mu   sync.RWMutex
	subs map[chan []byte]struct{}
}

// NewHub crée un hub vide.
func NewHub() *Hub {
	return &Hub{subs: make(map[chan []byte]struct{})}
}

// Subscribe enregistre un nouvel abonné et retourne son canal de réception.
func (h *Hub) Subscribe() chan []byte {
	ch := make(chan []byte, 8)
	h.mu.Lock()
	h.subs[ch] = struct{}{}
	h.mu.Unlock()
	return ch
}

// Unsubscribe retire un abonné et ferme son canal.
func (h *Hub) Unsubscribe(ch chan []byte) {
	h.mu.Lock()
	if _, ok := h.subs[ch]; ok {
		delete(h.subs, ch)
		close(ch)
	}
	h.mu.Unlock()
}

// Broadcast envoie msg à tous les abonnés (non bloquant : les lents sont ignorés).
func (h *Hub) Broadcast(msg []byte) {
	h.mu.RLock()
	for ch := range h.subs {
		select {
		case ch <- msg:
		default: // consommateur trop lent : on saute ce message pour lui
		}
	}
	h.mu.RUnlock()
}

// Count retourne le nombre d'abonnés actifs.
func (h *Hub) Count() int {
	h.mu.RLock()
	defer h.mu.RUnlock()
	return len(h.subs)
}
