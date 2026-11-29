// Commande gateway : passerelle Brainet (reverse proxy + hub SSE + rate-limit).
//
// Rôle (Phase 1) : bord du système, sans déplacer de logique métier.
//   - proxifie tout /api/* (et le reste) vers le core-api Node ;
//   - termine le flux SSE des inscriptions EN Go (offload des connexions concurrentes) ;
//   - applique un rate-limiting par IP.
package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/brainet/gateway/internal/config"
	"github.com/brainet/gateway/internal/proxy"
	"github.com/brainet/gateway/internal/ratelimit"
	"github.com/brainet/gateway/internal/sse"
)

func main() {
	cfg := config.Load()

	rp, err := proxy.New(cfg.CoreAPIURL)
	if err != nil {
		log.Fatalf("proxy core-api: %v", err)
	}

	rpMedia, err := proxy.New(cfg.MediaServiceURL)
	if err != nil {
		log.Fatalf("proxy media-service: %v", err)
	}

	// Diffuseur SSER des inscriptions : une boucle de poll amont partagée.
	signups := sse.NewSignups(cfg.CoreAPIURL, cfg.SignupsPoll)
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	go signups.Run(ctx)

	limiter := ratelimit.New(cfg.RateLimitRPS, cfg.RateLimitBurst)

	mux := http.NewServeMux()

	// Santé de la passerelle elle-même (non proxifiée).
	mux.HandleFunc("/healthz", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"status":"OK","service":"gateway"}`))
	})

	// SSE terminé dans la passerelle (décharge le core-api des connexions concurrentes).
	mux.HandleFunc("/api/public/signups-stream", signups.Handler)

	// Pipeline média → media-service (Rust).
	// Le media-service n'est exposé publiquement que si MEDIA_PUBLIC=true :
	// sinon n'importe qui pourrait l'utiliser comme service de compression gratuit.
	if os.Getenv("MEDIA_PUBLIC") == "true" {
		mux.Handle("/media/", rpMedia)
	}

	// Tout le reste → core-api. Le proxy est streaming, donc /api/flux (SSE) passe aussi.
	mux.Handle("/", rp)

	handler := limiter.Middleware(mux)

	srv := &http.Server{
		Addr:              ":" + cfg.Port,
		Handler:           handler,
		ReadHeaderTimeout: 10 * time.Second,
		// Pas de WriteTimeout : les connexions SSE sont longue durée.
	}

	go func() {
		log.Printf("gateway à l'écoute sur :%s → core-api %s · media %s", cfg.Port, cfg.CoreAPIURL, cfg.MediaServiceURL)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("listen: %v", err)
		}
	}()

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, syscall.SIGINT, syscall.SIGTERM)
	<-stop

	log.Println("arrêt de la passerelle…")
	cancel()
	shutdownCtx, c := context.WithTimeout(context.Background(), 5*time.Second)
	defer c()
	_ = srv.Shutdown(shutdownCtx)
}
