// Package proxy fournit un reverse proxy streaming vers le core-api.
package proxy

import (
	"net/http"
	"net/http/httputil"
	"net/url"
)

// New construit un reverse proxy vers l'URL amont donnée.
//
// FlushInterval = -1 force un flush immédiat : indispensable pour laisser
// passer le streaming / SSE (ex. /api/flux) sans bufferisation.
func New(target string) (*httputil.ReverseProxy, error) {
	u, err := url.Parse(target)
	if err != nil {
		return nil, err
	}

	rp := httputil.NewSingleHostReverseProxy(u)
	rp.FlushInterval = -1

	orig := rp.Director
	rp.Director = func(r *http.Request) {
		orig(r)
		r.Host = u.Host
	}

	return rp, nil
}
