resource "random_id" "bucket_suffix" {
  byte_length = 4
}

locals {
  resolved_bucket_name = coalesce(
    var.bucket_name,
    "${var.project_name}-${var.environment}-${random_id.bucket_suffix.hex}"
  )
}

resource "aws_s3_bucket" "website" {
  bucket        = local.resolved_bucket_name
  force_destroy = false

  tags = {
    Name = "${var.project_name}-${var.environment}-website"
  }
}

resource "aws_s3_bucket_versioning" "website" {
  bucket = aws_s3_bucket.website.id

  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_public_access_block" "website" {
  bucket = aws_s3_bucket.website.id

  # Keep ACLs blocked while permitting the explicit read-only bucket policy for static website hosting.
  block_public_acls       = true
  ignore_public_acls      = true
  block_public_policy     = false
  restrict_public_buckets = false
}

resource "aws_s3_bucket_website_configuration" "website" {
  bucket = aws_s3_bucket.website.id

  index_document {
    suffix = "index.html"
  }

  error_document {
    key = "error.html"
  }
}

data "aws_iam_policy_document" "website_public_read" {
  statement {
    sid     = "PublicReadGetObject"
    effect  = "Allow"
    actions = ["s3:GetObject"]

    principals {
      type        = "*"
      identifiers = ["*"]
    }

    resources = ["${aws_s3_bucket.website.arn}/*"]
  }
}

resource "aws_s3_bucket_policy" "website" {
  bucket = aws_s3_bucket.website.id
  policy = data.aws_iam_policy_document.website_public_read.json

  depends_on = [aws_s3_bucket_public_access_block.website]
}
