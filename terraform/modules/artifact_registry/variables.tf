variable "project_id" {
  description = "GCP project the repository is created in."
  type        = string
}

variable "location" {
  description = "Region of the repository, e.g. europe-west1."
  type        = string
}

variable "repository_id" {
  description = "ID of the Artifact Registry repository."
  type        = string
}

variable "description" {
  description = "Human-readable description of the repository."
  type        = string
  default     = ""
}

variable "image_names" {
  description = "Image (package) names stored in the repository; the cleanup policy keeps the recent versions of each."
  type        = list(string)
}

variable "keep_recent_versions" {
  description = "Number of most recent image versions the cleanup policy always keeps."
  type        = number
  default     = 10
}

variable "untagged_image_retention_days" {
  description = "Untagged images (e.g. replaced by a newer push of the same tag) are deleted after this many days."
  type        = number
  default     = 7
}
