output "bucket_name" {
  description = "Name of the provisioned S3 bucket hosting the portal."
  value       = aws_s3_bucket.website.id
}

output "bucket_arn" {
  description = "ARN of the provisioned S3 bucket."
  value       = aws_s3_bucket.website.arn
}

output "website_endpoint" {
  description = "S3 static website hosting endpoint."
  value       = aws_s3_bucket_website_configuration.website.website_endpoint
}

output "website_url" {
  description = "Public HTTP URL of the deployed web application."
  value       = "http://${aws_s3_bucket_website_configuration.website.website_endpoint}"
}

output "github_actions_role_arn" {
  description = "IAM Role ARN to configure in GitHub repository variable AWS_ROLE_ARN for OIDC deployment."
  value       = aws_iam_role.github_actions_deploy.arn
}

output "api_endpoint" {
  description = "Public API Gateway HTTP API base URL for the serverless backend."
  value       = aws_apigatewayv2_api.http_api.api_endpoint
}

output "lambda_function_name" {
  description = "Name of the AWS Lambda backend function."
  value       = aws_lambda_function.api.function_name
}
