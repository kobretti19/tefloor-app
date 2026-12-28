FROM alpine:3.20
COPY backup.sh /backup.sh
RUN chmod +x /backup.sh \
    && echo "0 2 * * * /backup.sh >> /var/log/backup.log 2>&1" | crontab -
CMD ["crond", "-f", "-l", "2"]
