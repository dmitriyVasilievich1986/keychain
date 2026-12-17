output "repository_id" {
  description = "ID of the repository."
  value       = google_artifact_registry_repository.this.repository_id
}

output "repository_url" {
  description = "Registry path to push to and pull from, without the image name."
  value       = local.repository_url
}

output "images" {
  description = "Full image names (append :<tag>), keyed by image name."
  value       = { for name in var.image_names : name => "${local.repository_url}/${name}" }
}
