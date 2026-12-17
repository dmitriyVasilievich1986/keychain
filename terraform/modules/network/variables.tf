variable "project_id" {
  description = "GCP project the network is created in."
  type        = string
}

variable "region" {
  description = "Region of the subnetwork, e.g. europe-west1. Must match the Cloud Run services that use it."
  type        = string
}

variable "env" {
  description = "Environment suffix appended to resource names, e.g. \"-dev\". Empty for no suffix."
  type        = string
  default     = ""
}

variable "name" {
  description = "Base name of the network; env is appended to it."
  type        = string
  default     = "keychain"
}

variable "subnet_cidr" {
  description = "IP range of the subnetwork. Direct VPC egress takes addresses from it per instance; /26 covers a few dozen instances."
  type        = string
  default     = "10.10.0.0/26"
}
