output "network_id" {
  description = "ID of the VPC network."
  value       = google_compute_network.this.id
}

output "subnetwork_id" {
  description = "ID of the subnetwork with Private Google Access."
  value       = google_compute_subnetwork.this.id
}
