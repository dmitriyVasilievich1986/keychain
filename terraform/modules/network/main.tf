locals {
  name = "${var.name}${var.env}"
}

resource "google_project_service" "compute" {
  project = var.project_id
  service = "compute.googleapis.com"

  disable_on_destroy = false
}

# VPC used only for Cloud Run Direct VPC egress. No Cloud NAT: services routed
# through it reach Google APIs (including *.run.app) via Private Google Access,
# but have no general internet egress.
resource "google_compute_network" "this" {
  project                 = var.project_id
  name                    = local.name
  auto_create_subnetworks = false
  routing_mode            = "REGIONAL"

  depends_on = [google_project_service.compute]
}

resource "google_compute_subnetwork" "this" {
  project       = var.project_id
  name          = "${local.name}-${var.region}"
  region        = var.region
  network       = google_compute_network.this.id
  ip_cidr_range = var.subnet_cidr

  # Lets traffic to Google APIs leave the VPC without a public IP. Requests
  # from Cloud Run to another service's *.run.app URL that go this way count
  # as internal, so they pass an internal-only ingress setting.
  private_ip_google_access = true
}
