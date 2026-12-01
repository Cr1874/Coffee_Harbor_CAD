variable "aws_region" {
  description = "Primary AWS region"
  type        = string
  default     = "us-east-1"
}

variable "instance_name" {
  description = "Value of the EC2 instance's Name tag"
  type        = string
  default     = "harbour-coffee"
}

variable "instance_type" {
  description = "The EC2 instance's type"
  type        = string
  default     = "t3.small" # 2 GB RAM: enough for Postgres + Angular build
}

variable "app_port" {
  description = "The public HTTP port (Nginx)"
  type        = number
  default     = 80
}

variable "repo_url" {
  description = "Public GitHub repo the server downloads the app from"
  type        = string
  default     = "https://github.com/Cr1874/Coffee_Harbor_CAD.git"
}