# ==============================================================================
# ACM Certificate — us-east-1 (CloudFront zorunluluğu)
# ==============================================================================

provider "aws" {
  alias  = "us_east_1"
  region = "us-east-1"
}

resource "aws_acm_certificate" "cogletta" {
  provider                  = aws.us_east_1
  domain_name               = var.domain_name
  subject_alternative_names = length(var.domain_aliases) > 1 ? slice(var.domain_aliases, 1, length(var.domain_aliases)) : []
  validation_method         = "DNS"

  lifecycle {
    create_before_destroy = true
    ignore_changes        = [subject_alternative_names]
  }
}

resource "aws_acm_certificate_validation" "cogletta" {
  provider        = aws.us_east_1
  certificate_arn = aws_acm_certificate.cogletta.arn

  timeouts {
    create = "45m"
  }
}

# ==============================================================================
# Route53 — Hosted Zone
# ==============================================================================

data "aws_route53_zone" "cogletta" {
  name         = "cogletta.com"
  private_zone = false
}

resource "aws_route53_record" "cert_validation" {
  for_each = {
    for dvo in aws_acm_certificate.cogletta.domain_validation_options : dvo.domain_name => {
      name   = dvo.resource_record_name
      record = dvo.resource_record_value
      type   = dvo.resource_record_type
    }
  }

  zone_id         = data.aws_route53_zone.cogletta.zone_id
  name            = each.value.name
  type            = each.value.type
  records         = [each.value.record]
  ttl             = 60
  allow_overwrite = true
}

# ==============================================================================
# S3 — Frontend bucket
# ==============================================================================

resource "aws_s3_bucket" "frontend" {
  bucket = "${var.project_name}-${var.environment}-frontend"
}

resource "aws_s3_bucket_public_access_block" "frontend" {
  bucket                  = aws_s3_bucket.frontend.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_versioning" "frontend" {
  bucket = aws_s3_bucket.frontend.id
  versioning_configuration { status = "Disabled" }
}

# ==============================================================================
# CloudFront OAC
# ==============================================================================

resource "aws_cloudfront_origin_access_control" "frontend" {
  name                              = "${var.project_name}-${var.environment}-oac"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

resource "aws_s3_bucket_policy" "frontend" {
  bucket = aws_s3_bucket.frontend.id
  depends_on = [
    aws_s3_bucket_public_access_block.frontend,
    aws_cloudfront_distribution.frontend,
  ]

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Sid       = "AllowCloudFrontOAC"
      Effect    = "Allow"
      Principal = { Service = "cloudfront.amazonaws.com" }
      Action    = "s3:GetObject"
      Resource  = "${aws_s3_bucket.frontend.arn}/*"
      Condition = {
        StringEquals = {
          "AWS:SourceArn" = aws_cloudfront_distribution.frontend.arn
        }
      }
    }]
  })
}

# ==============================================================================
# CloudFront Function — URL Rewrite
# ==============================================================================

resource "aws_cloudfront_function" "rewrite" {
  provider = aws.us_east_1
  name     = "${var.project_name}-${var.environment}-rewrite"
  runtime  = "cloudfront-js-2.0"
  publish  = true
  code     = <<-EOT
    async function handler(event) {
      const request = event.request;
      const uri = request.uri;

      function qs() {
        const q = Object.keys(request.querystring).map(function (k) {
          const v = request.querystring[k];
          return v.value ? k + '=' + v.value : k;
        }).join('&');
        return q ? '?' + q : '';
      }
      function redirect(location) {
        return {
          statusCode: 301,
          statusDescription: 'Moved Permanently',
          headers: { location: { value: location } },
        };
      }

      // www -> kok alan adi (301). Google www'yi ayri kopya sayip standart
      // URL olarak secmesin diye tek adres: https://cogletta.com
      const host = request.headers.host && request.headers.host.value;
      if (host && host.indexOf('www.') === 0) {
        return redirect('https://' + host.slice(4) + uri + qs());
      }

      // Uzantisiz ve '/' ile bitmeyen yollar -> sonu '/' olan kanonik adres (301).
      // Statik export (trailingSlash) sayfalari /yol/index.html; tek adres hem
      // Analytics'te ayni sayfanin iki satira bolunmesini hem Google'da
      // kopya URL'yi onler. Dosyalar (.xml, .txt, .jpg, /_next/...) etkilenmez.
      if (!uri.endsWith('/') && !uri.includes('.')) {
        return redirect(uri + '/' + qs());
      }

      if (uri.endsWith('/')) {
        request.uri = uri + 'index.html';
      }

      return request;
    }
  EOT
}

# ==============================================================================
# Dev ortamı arama motorlarına kapalı
# ==============================================================================
# dev.cogletta.com prod'un birebir kopyası (essay'ler, alıntı kartları, lens
# sayfaları). Google/Bing'in dev'i ayrı kopya olarak dizine eklememesi için
# prod dışındaki ortamlarda her yanıta X-Robots-Tag: noindex eklenir.
resource "aws_cloudfront_response_headers_policy" "noindex" {
  count = var.environment == "prod" ? 0 : 1
  name  = "${var.project_name}-${var.environment}-noindex"

  custom_headers_config {
    items {
      header   = "X-Robots-Tag"
      value    = "noindex, nofollow"
      override = true
    }
  }
}

# ==============================================================================
# CloudFront Distribution
# ==============================================================================

resource "aws_cloudfront_distribution" "frontend" {
  enabled             = true
  is_ipv6_enabled     = true
  default_root_object = "index.html"
  aliases             = var.domain_aliases
  price_class         = "PriceClass_100"

  origin {
    domain_name              = aws_s3_bucket.frontend.bucket_regional_domain_name
    origin_id                = "s3-frontend"
    origin_access_control_id = aws_cloudfront_origin_access_control.frontend.id
  }

  default_cache_behavior {
    target_origin_id       = "s3-frontend"
    viewer_protocol_policy = "redirect-to-https"
    allowed_methods        = ["GET", "HEAD", "OPTIONS"]
    cached_methods         = ["GET", "HEAD"]
    compress               = true

    response_headers_policy_id = var.environment == "prod" ? null : aws_cloudfront_response_headers_policy.noindex[0].id

    forwarded_values {
      query_string = false
      cookies { forward = "none" }
    }

    function_association {
      event_type   = "viewer-request"
      function_arn = aws_cloudfront_function.rewrite.arn
    }

    min_ttl     = 0
    default_ttl = 3600
    max_ttl     = 86400
  }

  custom_error_response {
    error_code            = 404
    response_code         = 200
    response_page_path    = "/index.html"
    error_caching_min_ttl = 0
  }

  custom_error_response {
    error_code            = 403
    response_code         = 200
    response_page_path    = "/index.html"
    error_caching_min_ttl = 0
  }

  restrictions {
    geo_restriction { restriction_type = "none" }
  }

  viewer_certificate {
    acm_certificate_arn      = aws_acm_certificate_validation.cogletta.certificate_arn
    ssl_support_method       = "sni-only"
    minimum_protocol_version = "TLSv1.2_2021"
  }

  depends_on = [aws_acm_certificate_validation.cogletta]
}

# ==============================================================================
# Route53 — A records → CloudFront
# ==============================================================================

resource "aws_route53_record" "frontend_aliases" {
  for_each        = toset(var.domain_aliases)
  allow_overwrite = true

  zone_id = data.aws_route53_zone.cogletta.zone_id
  name    = each.value
  type    = "A"

  alias {
    name                   = aws_cloudfront_distribution.frontend.domain_name
    zone_id                = aws_cloudfront_distribution.frontend.hosted_zone_id
    evaluate_target_health = false
  }
}

# ==============================================================================
# Outputs
# ==============================================================================

output "cloudfront_distribution_id" {
  value = aws_cloudfront_distribution.frontend.id
}

output "frontend_bucket_name" {
  value = aws_s3_bucket.frontend.id
}

output "cloudfront_url" {
  value = "https://${aws_cloudfront_distribution.frontend.domain_name}"
}

output "site_url" {
  value = "https://${var.domain_aliases[0]}"
}
