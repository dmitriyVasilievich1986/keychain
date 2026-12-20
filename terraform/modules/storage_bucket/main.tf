resource "google_project_service" "storage" {
  project = var.project_id
  service = "storage.googleapis.com"

  # Keep the API enabled on `terraform destroy`; other buckets use it.
  disable_on_destroy = false
}

resource "google_storage_bucket" "this" {
  project  = var.project_id
  name     = var.name
  location = var.location

  storage_class               = "STANDARD"
  uniform_bucket_level_access = true

  # "inherited" lets the public-read grant below take effect; "enforced" would
  # block it. A private bucket keeps "enforced".
  public_access_prevention = var.public_read ? "inherited" : "enforced"

  force_destroy = var.force_destroy

  depends_on = [google_project_service.storage]
}

# Anyone may read an object by its URL. legacyObjectReader grants only
# storage.objects.get, unlike objectViewer, which would also let anyone list
# every object in the bucket.
resource "google_storage_bucket_iam_member" "public_read" {
  count = var.public_read ? 1 : 0

  bucket = google_storage_bucket.this.name
  role   = "roles/storage.legacyObjectReader"
  member = "allUsers"
}
