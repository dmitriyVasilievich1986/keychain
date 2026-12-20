variable "project_id" {
  description = "GCP project the bucket is created in."
  type        = string
}

variable "name" {
  description = "Bucket name. Bucket names are global across all of Cloud Storage, so include something unique such as the project ID."
  type        = string
}

variable "location" {
  description = "Location of the bucket, e.g. europe-west1. Cannot be changed after creation."
  type        = string
}

variable "public_read" {
  description = "Let anyone read objects by URL (without listing the bucket)."
  type        = bool
  default     = false
}

variable "force_destroy" {
  description = "Let `terraform destroy` delete the bucket even when it still holds objects."
  type        = bool
  default     = false
}
