# =========================================================
# MinIO (S3 object storage) - dibangun dari SOURCE RESMI github.com/minio/minio
#
# Kenapa build sendiri? Sejak Oktober 2025 MinIO berhenti menerbitkan image
# Docker resmi untuk edisi komunitas (minio/minio di Docker Hub sudah tidak ada,
# quay.io/minio butuh login). Rilis terakhir hanya tersedia dalam bentuk source.
# Build pertama butuh beberapa menit; setelah itu di-cache oleh Docker.
# =========================================================
FROM golang:1.24-alpine AS build

ARG MINIO_RELEASE=RELEASE.2025-10-15T17-29-55Z

RUN apk add --no-cache git
RUN git clone --depth 1 --branch "${MINIO_RELEASE}" https://github.com/minio/minio /src
WORKDIR /src
RUN CGO_ENABLED=0 go build -trimpath -ldflags "-s -w" -o /out/minio .

FROM alpine:3.22
RUN apk add --no-cache ca-certificates wget
COPY --from=build /out/minio /usr/bin/minio

EXPOSE 9000 9001
VOLUME ["/data"]

HEALTHCHECK --interval=10s --timeout=3s --retries=5 \
    CMD wget -q -O /dev/null http://127.0.0.1:9000/minio/health/live || exit 1

ENTRYPOINT ["minio"]
CMD ["server", "/data", "--console-address", ":9001"]
