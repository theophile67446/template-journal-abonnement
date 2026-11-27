#!/usr/bin/env bash
# Lance le demarrage budget en arriere-plan
set -u
rm -f /var/log/ct-budget.log
nohup bash /tmp/ct-budget-start.sh > /var/log/ct-budget.log 2>&1 &
echo "PID: $!"
sleep 2
head -20 /var/log/ct-budget.log
