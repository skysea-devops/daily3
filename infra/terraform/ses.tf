# ==============================================================================
# SES — cogletta.com domain verification + DKIM
# ==============================================================================

resource "aws_ses_domain_identity" "cogletta" {
  domain = "cogletta.com"
}

resource "aws_ses_domain_dkim" "cogletta" {
  domain = aws_ses_domain_identity.cogletta.domain
}

# Custom MAIL FROM domain — teknik gönderici adresi hizalaması için
resource "aws_ses_domain_mail_from" "cogletta" {
  domain           = aws_ses_domain_identity.cogletta.domain
  mail_from_domain = "mail.cogletta.com"
}

# MAIL FROM MX kaydı
resource "aws_route53_record" "ses_mail_from_mx" {
  allow_overwrite = true
  zone_id         = data.aws_route53_zone.cogletta.zone_id
  name            = "mail.cogletta.com"
  type            = "MX"
  ttl             = 300
  records         = ["10 feedback-smtp.eu-central-1.amazonses.com"]
}

# MAIL FROM SPF kaydı
resource "aws_route53_record" "ses_mail_from_spf" {
  allow_overwrite = true
  zone_id         = data.aws_route53_zone.cogletta.zone_id
  name            = "mail.cogletta.com"
  type            = "TXT"
  ttl             = 300
  records         = ["v=spf1 include:amazonses.com ~all"]
}

# Route53'e DKIM kayıtları ekle (otomatik)
resource "aws_route53_record" "ses_dkim" {
  count           = 3
  allow_overwrite = true
  zone_id         = data.aws_route53_zone.cogletta.zone_id
  name            = "${aws_ses_domain_dkim.cogletta.dkim_tokens[count.index]}._domainkey.cogletta.com"
  type            = "CNAME"
  ttl             = 300
  records         = ["${aws_ses_domain_dkim.cogletta.dkim_tokens[count.index]}.dkim.amazonses.com"]

  lifecycle {
    ignore_changes = all
  }
}

# SES domain verification TXT kaydı
resource "aws_route53_record" "ses_verification" {
  allow_overwrite = true
  zone_id         = data.aws_route53_zone.cogletta.zone_id
  name            = "_amazonses.cogletta.com"
  type            = "TXT"
  ttl             = 300
  records         = [aws_ses_domain_identity.cogletta.verification_token]

  lifecycle {
    ignore_changes = all
  }
}

# MX kaydı — read@cogletta.com'a email alabilmek için
resource "aws_route53_record" "mx" {
  allow_overwrite = true
  zone_id         = data.aws_route53_zone.cogletta.zone_id
  name            = "cogletta.com"
  type            = "MX"
  ttl             = 300
  records         = ["10 inbound-smtp.eu-central-1.amazonaws.com"]

  lifecycle {
    ignore_changes = all
  }
}

# Kok alan adi TXT kayit seti: SPF + arama motoru alan adi dogrulamalari.
# Route53'te kok alan adinda tek bir TXT seti olabilir; tum degerler burada.
# (Onceden ignore_changes = all idi; dogrulama degerleri eklenebilsin diye kaldirildi.
#  dev ve prod ayni kaydi ayni degerlerle yonetir.)
resource "aws_route53_record" "spf" {
  allow_overwrite = true
  zone_id         = data.aws_route53_zone.cogletta.zone_id
  name            = "cogletta.com"
  type            = "TXT"
  ttl             = 300
  records = [
    "v=spf1 include:amazonses.com ~all",
    # Onceden elle eklenmis Google dogrulamasi (baska bir Google hesabi / Workspace) — korunur.
    "google-site-verification=V-aXoiUCmD2En1GVe8jPFbZ-MXdcYtdfqetQ9nl0xQA",
    # Google Search Console (Domain property: cogletta.com), 2026-12-26
    "google-site-verification=41zUWIrp4ch7fmuNUnR4LneYalp46XtAcnE9oPHNI9w",
  ]
}

# DMARC kaydı
resource "aws_route53_record" "dmarc" {
  allow_overwrite = true
  zone_id         = data.aws_route53_zone.cogletta.zone_id
  name            = "_dmarc.cogletta.com"
  type            = "TXT"
  ttl             = 300
  records         = ["v=DMARC1; p=quarantine; rua=mailto:read@cogletta.com"]

  lifecycle {
    ignore_changes = all
  }
}
