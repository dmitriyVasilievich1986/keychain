# Terraform — GCP infrastructure

Infrastructure for running Keychain on Google Cloud. For now it contains:

- **Artifact Registry** — a Docker repository that stores the `keychain-backend` and
  `keychain-frontend` images, with cleanup policies (keep the 10 most recent versions, delete untagged images after 7 days).
- **Firestore** — the project's `(default)` database (Native mode, delete protection and
  point-in-time recovery on), which is the one eligible for Firestore's free tier. For
  extra environments set `firestore_database_name` (e.g. `keychain`) and `env` (e.g. `-dev`)
  to get a named database such as `keychain-dev`. The `password` and `users` collections are created by
  the backend on its first write; Terraform cannot create empty collections.
- **Cloud Run** — `keychain-frontend` (public; nginx serving the bundle and proxying
  `/keychain/` to the backend) and `keychain-backend` (internal-only ingress).
- **Network** — a VPC + subnet with Private Google Access, used by the frontend's
  Direct VPC egress to reach the internal-only backend.
- **Icons bucket** — a Cloud Storage bucket with the item icons. The browser
  loads them directly from it; anyone can read an icon by its URL, nobody can
  list the bucket.

## Layout

```
terraform/
├── main.tf, variables.tf, outputs.tf   # root config: wires the modules together
├── providers.tf, versions.tf
└── modules/
    ├── artifact_registry/              # Docker repository + cleanup policies
    ├── firestore/                      # Firestore database (password + users collections)
    ├── github_actions/                 # Workload Identity Federation for GitHub Actions
    ├── secrets/                        # Secret Manager secrets (values added outside Terraform)
    ├── cloud_run/                      # Cloud Run service + runtime service account (used twice)
    ├── network/                        # VPC + subnet for Direct VPC egress
    └── storage_bucket/                 # Cloud Storage bucket (item icons, public read)
```

Each piece of infrastructure lives in its own module under `modules/`; the root
config only passes variables in and exposes outputs.

## Prerequisites

- Terraform >= 1.6
- `gcloud` authenticated with an account that can manage the project:

  ```bash
  gcloud auth application-default login
  ```

## Usage

```bash
cd terraform
cp terraform.tfvars.example terraform.tfvars   # set project_id and region
terraform init
terraform plan
terraform apply
```

## Pushing the backend image

```bash
gcloud auth configure-docker <region>-docker.pkg.dev
IMAGE=$(terraform output -raw backend_image)
docker build -t "$IMAGE:latest" ..
docker push "$IMAGE:latest"
```

## State

State is stored locally (`terraform.tfstate`, git-ignored). Move it to a GCS
backend before sharing the setup or running it from CI.

## GitHub Actions

The `github_actions` module lets workflows of `github_repository` sign in to GCP
through Workload Identity Federation (no service account key) and push to the
Artifact Registry repository. After `terraform apply`, set these repository
variables (Settings -> Secrets and variables -> Actions -> Variables):

| Variable | Value |
| --- | --- |
| `GCP_WORKLOAD_IDENTITY_PROVIDER` | `terraform output -raw github_workload_identity_provider` |
| `GCP_SERVICE_ACCOUNT` | `terraform output -raw github_service_account` |
| `GCP_BACKEND_IMAGE` | `terraform output -raw backend_image` |
| `GCP_FRONTEND_IMAGE` | `terraform output -raw frontend_image` |
| `GCP_IMAGES_HOST` | `terraform output -raw icons_url` |

The `push-images` stage of `tag_docker_push.yml` then pushes every release to
Artifact Registry as well as ghcr.io. Leave a `GCP_*_IMAGE` variable unset to skip
that image.

## Cloud Run (backend)

The `cloud_run` module runs `keychain-backend:<backend_image_tag>` (default `latest`)
from Artifact Registry as a Cloud Run service with its own runtime service
account (Firestore read/write, access to the backend secrets). Settings from
`backend/configurations/production.yaml` are overridden with environment variables;
`CRYPTOGRAPHY__SECRET_KEY` and `AUTH__JWT_SECRET_KEY` come from Secret Manager.

Secret values are never stored in Terraform. The first deployment therefore takes
two steps:

```bash
# 1. Create the (empty) secrets first
terraform apply -target=module.secrets

# 2. Add the values (reuse the ones from backend/.env to keep existing data readable)
printf '%s' "<fernet key>" | gcloud secrets versions add keychain-cryptography-secret-key --data-file=-
printf '%s' "<jwt secret>" | gcloud secrets versions add keychain-jwt-secret-key --data-file=-

# 3. Deploy the rest
terraform apply
terraform output backend_url
```

Cloud Run resolves `latest` to an image digest at deploy time; pushing a new
`latest` does not update the running service. Roll out a new image with:

```bash
gcloud run deploy keychain-backend --region <region> --image <backend_image>:latest
```

The backend's ingress is **internal-only**: `backend_url` returns 404 from the
internet. The only way in is the frontend.

## Cloud Run (frontend)

`keychain-frontend:<frontend_image_tag>` is built from `nginx/Dockerfile`
(`--target cloud-run`). nginx serves the bundle and proxies `/keychain/` to the
backend, so the browser only talks to `frontend_url` and the bundle contains no
backend URL. The backend host is passed at deploy time in the `BACKEND_HOST`
environment variable and rendered into the nginx config when the container
starts (`nginx/config/cloud-run/`); the same image works for every environment.

The service uses Direct VPC egress with `ALL_TRAFFIC` through the `network`
module's subnet (Private Google Access on), so its calls to the backend's
`*.run.app` URL count as internal. It has no other internet egress.

```bash
terraform output frontend_url
gcloud run deploy keychain-frontend --region <region> --image <frontend_image>:latest
```

## Item icons

Icons live in the `icons_bucket` bucket, not in the image. The frontend bundle
reads their base URL from `VITE_IMAGES_HOST` at build time: `build_docker.yml`
passes `GCP_IMAGES_HOST` as a build argument to `nginx/Dockerfile`, and without
it the bundle falls back to `/static/i` (served by nginx in docker-compose). The
Cloud Run nginx config has no `/static/i/` location.

Upload icons with a long cache lifetime (Cloud Storage defaults public objects
to `max-age=3600`):

```bash
gcloud storage cp <icons>/* "gs://$(terraform output -raw icons_bucket)/" \
  --cache-control="public, max-age=31536000, immutable"
```

An item's `image_url` is the object name, e.g. `vpn.png` →
`<icons_url>/vpn.png`.

## Cost protection

There is no load balancer, Cloud Armor or CDN in front (they cost a fixed
monthly fee). Instead the bill is bounded by:

1. **Hard caps** — both services run with `max_instances = 1` (by default) and
   CPU billed only while handling requests. The frontend takes at most 250
   concurrent requests; excess requests get a 429.
2. **Rate limits in nginx**, per client IP (`nginx/config/cloud-run/nginx.conf.template`):
   30 r/s for static files, 10 r/s for the API, 5 r/min for login. The limits are
   kept in each instance's memory.
3. **Internal-only backend** — nobody can skip the frontend's limits and call the
   backend (and Firestore) directly.

Icon downloads go straight to Cloud Storage, so nginx's rate limits do not cover
them; they are billed as Cloud Storage egress. Icons are small and cached by
browsers for a year, so this stays negligible in normal use.
