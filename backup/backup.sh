#!/bin/sh
DATE=$(date +%Y-%m-%d_%H-%M)
cp /data/mira.db /backups/mira_${DATE}.db
ls -t /backups/mira_*.db | tail -n +8 | xargs rm -f 2>/dev/null
echo "[$(date)] Backup saved: mira_${DATE}.db"
