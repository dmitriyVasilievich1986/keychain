variable "project_id" {
  description = "GCP project the service runs in."
  type        = string
}

variable "location" {
  description = "Region of the service, e.g. europe-west1."
  type        = string
}

variable "env" {
  description = "Environment suffix appended to the service and service account names, e.g. \"-dev\". Empty for no suffix."
  type        = string
  default     = ""
}

variable "service_name" {
  description = "Base name of the Cloud Run service (and its runtime service account); env is appended to it."
  type        = string
}

variable "image" {
  description = "Container image to deploy, including the tag, e.g. <registry>/keychain-backend:latest."
  type        = string
}

variable "container_port" {
  description = "Port the container listens on."
  type        = number
  default     = 8080
}

variable "health_check_path" {
  description = "HTTP path for the startup and liveness probes."
  type        = string
}

variable "env_vars" {
  description = "Plain environment variables for the container."
  type        = map(string)
  default     = {}
}

variable "secret_env_vars" {
  description = "Environment variables read from Secret Manager: variable name => secret ID. The latest version of each secret is used."
  type        = map(string)
  default     = {}
}

variable "project_roles" {
  description = "Project-level IAM roles granted to the service's runtime service account."
  type        = set(string)
  default     = []
}

variable "cpu" {
  description = "CPU limit of the container."
  type        = string
  default     = "1"
}

variable "memory" {
  description = "Memory limit of the container."
  type        = string
  default     = "512Mi"
}

variable "min_instances" {
  description = "Minimum number of instances. 0 lets the service scale to zero when idle (cold starts, no idle cost)."
  type        = number
  default     = 0
}

variable "max_instances" {
  description = "Maximum number of instances."
  type        = number
  default     = 2
}

variable "allow_unauthenticated" {
  description = "Let anyone on the internet invoke the service (public API)."
  type        = bool
  default     = true
}

variable "iam_propagation_delay" {
  description = "How long to wait after granting the runtime service account its roles before deploying a revision."
  type        = string
  default     = "90s"
}

variable "ingress" {
  description = "Who may reach the service: INGRESS_TRAFFIC_ALL, INGRESS_TRAFFIC_INTERNAL_ONLY (same-project VPC traffic only) or INGRESS_TRAFFIC_INTERNAL_LOAD_BALANCER."
  type        = string
  default     = "INGRESS_TRAFFIC_ALL"

  validation {
    condition     = contains(["INGRESS_TRAFFIC_ALL", "INGRESS_TRAFFIC_INTERNAL_ONLY", "INGRESS_TRAFFIC_INTERNAL_LOAD_BALANCER"], var.ingress)
    error_message = "ingress must be INGRESS_TRAFFIC_ALL, INGRESS_TRAFFIC_INTERNAL_ONLY or INGRESS_TRAFFIC_INTERNAL_LOAD_BALANCER."
  }
}

variable "max_request_concurrency" {
  description = "Maximum concurrent requests one instance handles. With max_instances it caps the service's total throughput."
  type        = number
  default     = 80
}

variable "request_timeout" {
  description = "Maximum time a request may take, e.g. \"30s\"."
  type        = string
  default     = "30s"
}

variable "vpc_egress" {
  description = "Direct VPC egress: route outbound traffic through this network/subnetwork. egress is ALL_TRAFFIC or PRIVATE_RANGES_ONLY. null for no VPC access."
  type = object({
    network    = string
    subnetwork = string
    egress     = string
  })
  default = null
}
