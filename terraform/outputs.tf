output "backend_repository_url" {
  description = "Registry path to push to and pull from, without the image name."
  value       = module.artifact_registry.repository_url
}

output "backend_image" {
  description = "Full keychain-backend image name (append :<tag>); GitHub repository variable GCP_BACKEND_IMAGE."
  value       = module.artifact_registry.images["keychain-backend"]
}

output "frontend_image" {
  description = "Full keychain-frontend image name (append :<tag>); GitHub repository variable GCP_FRONTEND_IMAGE."
  value       = module.artifact_registry.images["keychain-frontend"]
}

output "firestore_database_name" {
  description = "Firestore database ID for the backend config (db.*.db_name)."
  value       = module.firestore.database_name
}

output "firestore_collections" {
  description = "Firestore collection names for the backend config (db.*.collection_name)."
  value       = module.firestore.collections
}

output "github_workload_identity_provider" {
  description = "GitHub repository variable GCP_WORKLOAD_IDENTITY_PROVIDER."
  value       = module.github_actions.workload_identity_provider
}

output "github_service_account" {
  description = "GitHub repository variable GCP_SERVICE_ACCOUNT."
  value       = module.github_actions.service_account_email
}

output "backend_url" {
  description = "URL of the backend Cloud Run service. Internal-only: from the internet it returns 404; use frontend_url."
  value       = module.cloud_run_backend.url
}

output "frontend_url" {
  description = "Public HTTPS URL of the app: the frontend, with the API proxied under /keychain."
  value       = module.cloud_run_frontend.url
}

output "backend_secret_ids" {
  description = "Secret Manager secrets that need a value before the backend can start."
  value       = values(module.secrets.secret_ids)
}

output "icons_bucket" {
  description = "Cloud Storage bucket holding the item icons; upload them with gcloud storage cp."
  value       = module.icons_bucket.name
}

output "icons_url" {
  description = "Public base URL of the item icons; GitHub repository variable GCP_IMAGES_HOST (baked into the frontend bundle as VITE_IMAGES_HOST)."
  value       = module.icons_bucket.url
}
