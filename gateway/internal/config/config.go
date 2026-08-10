// Package config charge la configuration de la passerelle depuis l'environnement.
package config

import (
	"os"
	"strconv"
	"time"
)

// Config regroupe les paramètres runtime de la passerelle.
type Config struct {
	Port            string        // port d'écoute de la passerelle
	CoreAPIURL      string        // URL amont du core-api (Node)
	MediaServiceURL string        // URL amont du media-service (Rust)
	SignupsPoll     time.Duration // intervalle de poll du compteur d'inscriptions
	RateLimitRPS    float64       // requêtes/seconde par IP
	RateLimitBurst  int           // rafale autorisée par IP
}

func getenv(key, def string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return def
}

// Load lit l'environnement et applique des valeurs par défaut saines.
func Load() Config {
	pollMs, _ := strconv.Atoi(getenv("SIGNUPS_POLL_MS", "1000"))
	if pollMs < 250 {
		pollMs = 250 // plancher : ne pas marteler l'amont
	}
	rps, _ := strconv.ParseFloat(getenv("RATE_LIMIT_RPS", "50"), 64)
	burst, _ := strconv.Atoi(getenv("RATE_LIMIT_BURST", "100"))

	return Config{
		Port:            getenv("PORT", "8080"),
		CoreAPIURL:      getenv("CORE_API_URL", "http://localhost:5000"),
		MediaServiceURL: getenv("MEDIA_SERVICE_URL", "http://localhost:8090"),
		SignupsPoll:     time.Duration(pollMs) * time.Millisecond,
		RateLimitRPS:    rps,
		RateLimitBurst:  burst,
	}
}
