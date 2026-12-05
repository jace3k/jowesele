# restic + pg_dump (matching server major 16) + supercronic.
FROM alpine:3.22

ARG SUPERCRONIC_VERSION=v0.2.38
# Set automatically by BuildKit (amd64 / arm64).
ARG TARGETARCH

RUN apk add --no-cache restic postgresql16-client curl tzdata bash ca-certificates \
 && curl -fsSLo /usr/local/bin/supercronic \
      "https://github.com/aptible/supercronic/releases/download/${SUPERCRONIC_VERSION}/supercronic-linux-${TARGETARCH}" \
 && chmod +x /usr/local/bin/supercronic

ENV TZ=Europe/Warsaw
COPY --chmod=755 entrypoint.sh /usr/local/bin/entrypoint.sh
ENTRYPOINT ["entrypoint.sh"]
