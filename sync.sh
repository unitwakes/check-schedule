#!/bin/sh
# Copy the checker from cron-mcp (same code as cron.unitwakes.dev). Run before tagging a release.
set -e
for f in gha cron explain utc convert dialect; do cp ../cron-mcp/src/$f.js src/$f.js; done
echo synced
