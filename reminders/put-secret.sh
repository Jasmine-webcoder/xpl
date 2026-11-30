#!/bin/sh
# Runs during Cloudflare's build (wrangler.jsonc → build.command). If FIREBASE_SERVICE_ACCOUNT was saved as a
# *Build* variable, copy it into the Worker's *runtime* secret, which is where the running sender reads it.
# The value is piped straight to wrangler and never printed.
if [ -n "$FIREBASE_SERVICE_ACCOUNT" ]; then
  if printf '%s' "$FIREBASE_SERVICE_ACCOUNT" | npx wrangler secret put FIREBASE_SERVICE_ACCOUNT; then
    echo "put-secret: runtime secret FIREBASE_SERVICE_ACCOUNT updated from the build variable"
  else
    echo "put-secret: could not copy FIREBASE_SERVICE_ACCOUNT to the runtime secret (add it under Settings → Runtime variables and secrets instead)"
  fi
else
  echo "put-secret: no FIREBASE_SERVICE_ACCOUNT build variable, nothing to copy"
fi
exit 0
