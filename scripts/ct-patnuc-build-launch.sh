#!/usr/bin/env bash
# Lance le build patnuc en arriere-plan
set -u
rm -f /var/log/ct-patnuc-build.log
nohup bash /tmp/ct-patnuc-build.sh > /var/log/ct-patnuc-build.log 2>&1 &
echo "PID: $!"
sleep 2
head -15 /var/log/ct-patnuc-build.log
