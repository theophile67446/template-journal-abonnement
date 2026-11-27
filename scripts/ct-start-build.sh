#!/usr/bin/env bash
# Lance le build CT en arriere-plan avec nohup
set -u
rm -f /var/log/ct-build.log
nohup bash /tmp/ct-build-images.sh > /var/log/ct-build.log 2>&1 &
echo "BUILD_PID: $!"
sleep 2
echo "=== log apres 2s ==="
head -20 /var/log/ct-build.log 2>/dev/null
echo "=== processus ==="
ps aux | grep -E 'docker build|ct-build-images' | grep -v grep
