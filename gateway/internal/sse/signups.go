package sse

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"sync/atomic"
	"time"
)

// Signups termine le flux SSE des inscriptions DANS la passerelle.
//
// Gain clé : la passerelle interroge le core-api UNE fois par intervalle
// (quel que soit le nombre de clients connectés) et diffuse les changements à
// tous les abonnés. Côté core-api : une requête légère au lieu d'une par client.
type Signups struct {
	hub        *Hub
	countURL   string
	poll       time.Duration
	httpClient *http.Client
	last       atomic.Int64 // dernier compte connu ; -1 = inconnu
}

// NewSignups construit le diffuseur, ciblant l'endpoint de comptage du core-api.
func NewSignups(coreAPIURL string, poll time.Duration) *Signups {
	s := &Signups{
		hub:        NewHub(),
		countURL:   coreAPIURL + "/api/public/signups-count",
		poll:       poll,
		httpClient: &http.Client{Timeout: 5 * time.Second},
	}
	s.last.Store(-1)
	return s
}

// Run lance la boucle de poll unique amont. S'arrête à l'annulation du contexte.
func (s *Signups) Run(ctx context.Context) {
	ticker := time.NewTicker(s.poll)
	defer ticker.Stop()

	s.tick(ctx) // premier relevé immédiat
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			s.tick(ctx)
		}
	}
}

func (s *Signups) tick(ctx context.Context) {
	n, ok := s.fetch(ctx)
	if !ok {
		return
	}
	if s.last.Swap(int64(n)) != int64(n) {
		s.hub.Broadcast(payload(n))
	}
}

func (s *Signups) fetch(ctx context.Context) (int, bool) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, s.countURL, nil)
	if err != nil {
		return 0, false
	}
	resp, err := s.httpClient.Do(req)
	if err != nil {
		return 0, false
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		io.Copy(io.Discard, resp.Body)
		return 0, false
	}
	var body struct {
		Count int `json:"count"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&body); err != nil {
		return 0, false
	}
	return body.Count, true
}

func payload(n int) []byte {
	return []byte(fmt.Sprintf("data: {\"count\":%d,\"t\":%d}\n\n", n, time.Now().UnixMilli()))
}

// Handler sert le flux SSE à un client unique (même contrat que l'ancien endpoint Node).
func (s *Signups) Handler(w http.ResponseWriter, r *http.Request) {
	flusher, ok := w.(http.Flusher)
	if !ok {
		http.Error(w, "streaming non supporté", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "text/event-stream; charset=utf-8")
	w.Header().Set("Cache-Control", "no-cache, no-transform")
	w.Header().Set("Connection", "keep-alive")
	w.Header().Set("X-Accel-Buffering", "no")
	w.WriteHeader(http.StatusOK)

	ch := s.hub.Subscribe()
	defer s.hub.Unsubscribe(ch)

	// Valeur courante immédiate si déjà connue.
	if last := s.last.Load(); last >= 0 {
		_, _ = w.Write(payload(int(last)))
		flusher.Flush()
	}

	ping := time.NewTicker(25 * time.Second)
	defer ping.Stop()

	ctx := r.Context()
	for {
		select {
		case <-ctx.Done():
			return
		case msg, ok := <-ch:
			if !ok {
				return
			}
			if _, err := w.Write(msg); err != nil {
				return
			}
			flusher.Flush()
		case <-ping.C:
			if _, err := w.Write([]byte(": ping\n\n")); err != nil {
				return
			}
			flusher.Flush()
		}
	}
}
