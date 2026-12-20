locals {
  firestore_collections = {
    passwords = "password"
    users     = "users"
  }

  # Secret Manager IDs of the backend secrets, keyed by the env variable that reads them.
  backend_secrets = {
    CRYPTOGRAPHY__SECRET_KEY = "keychain-cryptography-secret-key${var.env}"
    AUTH__JWT_SECRET_KEY     = "keychain-jwt-secret-key${var.env}"
  }

  backend_image_name  = "keychain-backend"
  frontend_image_name = "keychain-frontend"

  # Bucket names are global across Cloud Storage, hence the project prefix.
  icons_bucket_name = "${var.project_id}-keychain-icons${var.env}"
}

module "artifact_registry" {
  source = "./modules/artifact_registry"

  project_id                    = var.project_id
  location                      = var.region
  repository_id                 = var.backend_repository_id
  description                   = "Docker images for the Keychain backend and frontend."
  image_names                   = [local.backend_image_name, local.frontend_image_name]
  keep_recent_versions          = var.keep_recent_versions
  untagged_image_retention_days = var.untagged_image_retention_days
}

module "firestore" {
  source = "./modules/firestore"

  project_id    = var.project_id
  location      = var.region
  database_name = var.firestore_database_name
  env           = var.env
  collections   = values(local.firestore_collections)
}

module "github_actions" {
  source = "./modules/github_actions"

  project_id                      = var.project_id
  env                             = var.env
  github_repository               = var.github_repository
  artifact_registry_location      = var.region
  artifact_registry_repository_id = module.artifact_registry.repository_id
}

module "secrets" {
  source = "./modules/secrets"

  project_id = var.project_id
  location   = var.region
  secret_ids = values(local.backend_secrets)
}

# Item icons. The browser loads them straight from Cloud Storage (the
# frontend image is built with VITE_IMAGES_HOST = icons_url), so nginx does
# not serve them. Objects are public by URL; the bucket cannot be listed.
module "icons_bucket" {
  source = "./modules/storage_bucket"

  project_id  = var.project_id
  name        = local.icons_bucket_name
  location    = var.region
  public_read = true
}

module "network" {
  source = "./modules/network"

  project_id = var.project_id
  region     = var.region
  env        = var.env
}

moved {
  from = module.cloud_run
  to   = module.cloud_run_backend
}

module "cloud_run_backend" {
  source = "./modules/cloud_run"

  project_id   = var.project_id
  location     = var.region
  env          = var.env
  service_name = local.backend_image_name
  image        = "${module.artifact_registry.images[local.backend_image_name]}:${var.backend_image_tag}"

  # Reachable only from the project's VPC, i.e. through the frontend's proxy
  # and its rate limits. Requests from the internet get a 404 from Google's
  # edge and are not billed to the service.
  ingress           = "INGRESS_TRAFFIC_INTERNAL_ONLY"
  health_check_path = "/keychain/health"
  min_instances     = var.backend_min_instances
  max_instances     = var.backend_max_instances

  # Overrides for backend/configurations/production.yaml (nested keys use "__").
  env_vars = {
    ENVIRONMENT                    = "production"
    GOOGLE__PROJECT_ID             = var.project_id
    DB__FIRESTORE__DB_NAME         = module.firestore.database_name
    DB__FIRESTORE__COLLECTION_NAME = local.firestore_collections.passwords
    DB__USERS__DB_NAME             = module.firestore.database_name
    DB__USERS__COLLECTION_NAME     = local.firestore_collections.users
  }

  secret_env_vars = {
    for name, id in local.backend_secrets : name => module.secrets.secret_ids[id]
  }

  # Read and write Firestore documents.
  project_roles = ["roles/datastore.user"]
}

module "cloud_run_frontend" {
  source = "./modules/cloud_run"

  project_id        = var.project_id
  location          = var.region
  env               = var.env
  service_name      = local.frontend_image_name
  image             = "${module.artifact_registry.images[local.frontend_image_name]}:${var.frontend_image_tag}"
  container_port    = 8080
  health_check_path = "/healthz"
  memory            = "256Mi"
  min_instances     = var.frontend_min_instances
  max_instances     = var.frontend_max_instances

  # nginx serves static files cheaply; max_instances * concurrency caps the
  # throughput (and so the bill) under a flood. Excess requests get a 429.
  max_request_concurrency = 250
  request_timeout         = "15s"

  # nginx proxies /keychain/ to this host (nginx/config/cloud-run/).
  env_vars = {
    BACKEND_HOST = trimprefix(module.cloud_run_backend.url, "https://")
  }

  # All outbound traffic goes through the VPC, so calls to the backend's
  # *.run.app URL count as internal and pass its internal-only ingress.
  vpc_egress = {
    network    = module.network.network_id
    subnetwork = module.network.subnetwork_id
    egress     = "ALL_TRAFFIC"
  }
}
