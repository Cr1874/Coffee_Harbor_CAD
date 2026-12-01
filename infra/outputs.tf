# Output the public address of the app
output "public_ip" {
  value       = "http://${aws_eip_association.eip_assoc.public_ip}/"
  description = "The public URL of Harbour Coffee"
}