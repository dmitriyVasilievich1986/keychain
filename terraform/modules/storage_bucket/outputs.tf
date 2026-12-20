output "name" {
  description = "Name of the bucket (gs://<name>)."
  value       = google_storage_bucket.this.name
}

output "url" {
  description = "Public HTTPS URL of the bucket's root, without a trailing slash; objects are at <url>/<object name>."
  value       = "https://storage.googleapis.com/${google_storage_bucket.this.name}"
}
