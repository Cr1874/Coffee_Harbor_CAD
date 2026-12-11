terraform {
  required_providers {
    aws = {
      source = "hashicorp/aws"
    }
  }
}

# Configure the AWS Provider
provider "aws" {
  region = var.aws_region
}

# Fetch the EC2 Instance Connect IP range (lets the console "Connect" button work)
data "aws_ip_ranges" "ec2_instance_connect" {
  services = ["EC2_INSTANCE_CONNECT"]
  regions  = [var.aws_region]
}

# Fetch the latest Ubuntu 26.04 LTS AMI from Canonical
data "aws_ssm_parameter" "ubuntu_ami" {
  name = "/aws/service/canonical/ubuntu/server/26.04/stable/current/amd64/hvm/ebs-gp3/ami-id"
}

# Security group: website (port 80) open to everyone,
# SSH (22) only from AWS's EC2 Instance Connect service
resource "aws_security_group" "server_sg" {
  name        = "harbour-coffee-sg"
  description = "Allow HTTP from anywhere and SSH from EC2 Instance Connect"

  ingress {
    description = "HTTP traffic"
    from_port   = var.app_port
    to_port     = var.app_port
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "SSH traffic"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = data.aws_ip_ranges.ec2_instance_connect.cidr_blocks
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

# Provision an EC2 Instance
resource "aws_instance" "server" {
  ami           = data.aws_ssm_parameter.ubuntu_ami.value
  instance_type = var.instance_type

  # Add security group
  vpc_security_group_ids = [aws_security_group.server_sg.id]

  # 20 GB disk: room for Docker, Postgres, node_modules and the Angular build
  root_block_device {
    volume_size = 20
    volume_type = "gp3"
  }

  # Inject startup script (installs and starts the whole app)
  user_data = templatefile("user_data.tpl", {
    repo_url = var.repo_url
  })

  tags = {
    Name = var.instance_name
  }
}

# Elastic IP created by Terraform, so destroy.yml also releases it
# (the lab version used a manually created one that kept costing credit)
resource "aws_eip" "server_eip" {
  domain = "vpc"

  tags = {
    Name = "harbour-coffee-eip"
  }
}

resource "aws_eip_association" "eip_assoc" {
  instance_id   = aws_instance.server.id
  allocation_id = aws_eip.server_eip.id
}

# Output the public address of the app
output "public_ip" {
  value       = "http://${aws_eip_association.eip_assoc.public_ip}/"
  description = "The public URL of Harbour Coffee"
}