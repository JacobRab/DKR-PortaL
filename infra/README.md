# Infrastructure (Phase 6 — not built yet)

This folder is a placeholder for the AWS deployment infrastructure. It is intentionally empty of
working IaC during Phases 0–5: all local development runs against Docker Compose
(`../docker-compose.yml`), never against real AWS resources.

## Planned architecture (Phase 6)

IaC will be written in **AWS CDK (TypeScript)**, kept in this folder, structured roughly as:

```
infra/
├── bin/           # CDK app entrypoint
├── lib/
│   ├── network-stack.ts       # VPC, subnets, security groups
│   ├── data-stack.ts          # RDS Postgres, ElastiCache Redis, S3 bucket
│   ├── api-stack.ts           # ECS Fargate service + task definition, ALB, target group
│   ├── email-stack.ts         # SES domain/identity, inbound receipt rule (Phase 2+)
│   └── web-stack.ts           # Static hosting/CDN for the web app (or serve via the same ALB)
├── cdk.json
└── package.json
```

### Target topology

- **Compute**: ECS Fargate running the `apps/api` container, behind an Application Load Balancer
  (ALB). The `apps/web` build output is either served as a static site (S3 + CloudFront) or from
  the same ECS service — decide at Phase 6 based on caching/CDN needs.
- **Database**: RDS for PostgreSQL (Multi-AZ for production), replacing the local
  `postgres` Compose service.
- **Cache/Queues**: ElastiCache for Redis, replacing the local `redis` Compose service — same
  BullMQ queues, same code, different connection endpoint via env var.
- **File storage**: S3 bucket, replacing the local `minio` Compose service. The application's
  `StorageService` (`apps/api/src/storage`) already talks to any S3-compatible endpoint purely
  through env-configured credentials/endpoint — switching from MinIO to real S3 requires no code
  changes, only different env values (see `apps/api/.env.example`).
- **Email**: AWS SES for outbound mail (replacing local Mailhog) and, per the
  `EmailIngestionService` interface (`apps/api/src/email-ingestion`), an SES inbound receipt rule
  → S3 → Lambda pipeline as a production-grade alternative to the Phase 2 IMAP-polling MVP —
  implementing the same interface, so ticket/domain logic doesn't change.
- **Secrets**: AWS Secrets Manager or SSM Parameter Store for JWT secrets, DB credentials, etc.
  (never committed, unlike the local `.env.example` defaults).
- **CI/CD**: extend `.github/workflows/ci.yml` with a deploy job (or a separate
  `deploy.yml` workflow) that builds/pushes container images and updates the ECS service on merge
  to `main`, gated behind the existing lint/typecheck/test/build checks.

## Why this is deferred

Per the project roadmap, Phase 0 only needs local dev parity (Docker Compose) and a stable
storage/queue abstraction that AWS can later slot into without application code changes. Building
real AWS infrastructure now would be premature — there's no deployed environment to target yet,
and requirements (traffic, HA needs, budget) will be clearer once Phases 1–5 are built out.
