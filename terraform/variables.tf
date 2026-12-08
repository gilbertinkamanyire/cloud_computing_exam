variable "aws_region" {
  description = "AWS region where the portal infrastructure will be provisioned."
  type        = string
  default     = "us-east-1"
}

variable "project_name" {
  description = "Short project identifier used for naming and tagging resources."
  type        = string
  default     = "horizon-portal"
}

variable "environment" {
  description = "Deployment environment label (e.g., dev, staging, prod)."
  type        = string
  default     = "prod"
}

variable "bucket_name" {
  description = "Optional explicit S3 bucket name. Leave null to auto-generate a globally unique name."
  type        = string
  default     = null
}

variable "github_repository" {
  description = "GitHub repository in 'owner/repo' format allowed to assume the OIDC deployment role."
  type        = string

  validation {
    condition     = can(regex("^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$", var.github_repository))
    error_message = "github_repository must be in 'owner/repo' format."
  }
}

variable "github_branch" {
  description = "Git branch allowed to trigger automated deployments via OIDC."
  type        = string
  default     = "main"
}

variable "create_oidc_provider" {
  description = "Set to false if the AWS account already has an IAM OIDC provider for token.actions.githubusercontent.com."
  type        = bool
  default     = true
}
