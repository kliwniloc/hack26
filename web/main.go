package main

import (
	"fmt"
	"io/fs"
	"log"
	"os"

	"github.com/pocketbase/pocketbase"
	"github.com/pocketbase/pocketbase/apis"
	"github.com/pocketbase/pocketbase/core"
)

func main() {
	app := pocketbase.New()

	app.OnServe().BindFunc(func(e *core.ServeEvent) error {
		dist := os.DirFS("dist")
		if _, err := fs.Stat(dist, "index.html"); err != nil {
			return fmt.Errorf("build the landing page with npm run build before serving: %w", err)
		}
		// Donation URLs share the Svelte shell without turning missing assets into HTML.
		donationPage := func(re *core.RequestEvent) error {
			re.Response.Header().Set("Referrer-Policy", "no-referrer")
			return re.FileFS(dist, "index.html")
		}
		e.Router.GET("/donate", donationPage)
		e.Router.GET("/donate/{path...}", donationPage)
		e.Router.GET("/{path...}", apis.Static(dist, false))
		return e.Next()
	})

	if err := app.Start(); err != nil {
		log.Fatal(err)
	}
}
