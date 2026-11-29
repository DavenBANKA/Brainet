package ratelimit

import (
	"net/http/httptest"
	"testing"
)

func TestClientIP(t *testing.T) {
	cases := []struct {
		name, cf, xff, remote, want string
	}{
		{"cloudflare", "203.0.113.7", "1.1.1.1, 172.70.1.1", "10.0.0.2:1234", "203.0.113.7"},
		{"xff spoofé : on garde la dernière entrée", "", "6.6.6.6, 198.51.100.4", "10.0.0.2:1234", "198.51.100.4"},
		{"cf invalide ignoré", "pas-une-ip", "198.51.100.4", "10.0.0.2:1234", "198.51.100.4"},
		{"sans en-tête", "", "", "192.0.2.9:5555", "192.0.2.9"},
	}
	for _, c := range cases {
		r := httptest.NewRequest("GET", "/", nil)
		r.RemoteAddr = c.remote
		if c.cf != "" {
			r.Header.Set("CF-Connecting-IP", c.cf)
		}
		if c.xff != "" {
			r.Header.Set("X-Forwarded-For", c.xff)
		}
		if got := clientIP(r); got != c.want {
			t.Errorf("%s: clientIP = %q, attendu %q", c.name, got, c.want)
		}
	}
}
