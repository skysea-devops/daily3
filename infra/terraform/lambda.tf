# infra/terraform/lambda.tf
locals {
  lambda_runtime     = "nodejs20.x"
  lambda_timeout     = 10
  lambda_memory_size = 256
  lambda_src_root    = "${path.module}/../../app-backend/lambdas"
}

data "aws_caller_identity" "current" {}

# ==============================================================================
# update-interests
# ==============================================================================

resource "aws_cloudwatch_log_group" "update_interests" {
  name              = "/aws/lambda/${var.project_name}-${var.environment}-update-interests"
  retention_in_days = var.environment == "prod" ? 30 : 14
}

resource "aws_iam_role" "update_interests_lambda_role" {
  name = "${var.project_name}-${var.environment}-update-interests-lambda-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "lambda.amazonaws.com" }
      Action    = "sts:AssumeRole"
    }]
  })
}

resource "aws_iam_role_policy" "update_interests_lambda_policy" {
  name = "${var.project_name}-${var.environment}-update-interests-lambda-policy"
  role = aws_iam_role.update_interests_lambda_role.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid      = "Logging"
        Effect   = "Allow"
        Action   = ["logs:CreateLogGroup", "logs:CreateLogStream", "logs:PutLogEvents"]
        Resource = "${aws_cloudwatch_log_group.update_interests.arn}:*"
      },
      {
        Sid      = "DynamoDB"
        Effect   = "Allow"
        Action   = ["dynamodb:UpdateItem", "dynamodb:GetItem"]
        Resource = aws_dynamodb_table.users.arn
      },
      {
        Sid      = "DynamoReadArticles"
        Effect   = "Allow"
        Action   = ["dynamodb:GetItem"]
        Resource = aws_dynamodb_table.articles.arn
      },
      {
        Sid      = "InvokeGenerateArticles"
        Effect   = "Allow"
        Action   = ["lambda:InvokeFunction"]
        Resource = aws_lambda_function.generate_articles.arn
      },
    ]
  })
}

data "archive_file" "update_interests_lambda_zip" {
  type        = "zip"
  source_dir  = "${local.lambda_src_root}/users/update-interests/dist"
  output_path = "${path.module}/update-interests.zip"
}

resource "aws_lambda_function" "update_interests" {
  function_name    = "${var.project_name}-${var.environment}-update-interests"
  role             = aws_iam_role.update_interests_lambda_role.arn
  runtime          = local.lambda_runtime
  handler          = "index.handler"
  filename         = data.archive_file.update_interests_lambda_zip.output_path
  source_code_hash = data.archive_file.update_interests_lambda_zip.output_base64sha256
  timeout          = local.lambda_timeout
  memory_size      = local.lambda_memory_size

  environment {
    variables = {
      USERS_TABLE_NAME                = aws_dynamodb_table.users.name
      ARTICLES_TABLE_NAME             = aws_dynamodb_table.articles.name
      GENERATE_ARTICLES_FUNCTION_NAME = aws_lambda_function.generate_articles.function_name
      CORS_ORIGIN                     = var.cors_origin
      DEVELOPER_USER_IDS              = var.developer_user_ids
      NODE_OPTIONS                    = "--enable-source-maps"
    }
  }

  depends_on = [aws_cloudwatch_log_group.update_interests]
}

# ==============================================================================
# get-profile
# ==============================================================================

resource "aws_cloudwatch_log_group" "get_profile" {
  name              = "/aws/lambda/${var.project_name}-${var.environment}-get-profile"
  retention_in_days = var.environment == "prod" ? 30 : 14
}

resource "aws_iam_role" "get_profile_lambda_role" {
  name = "${var.project_name}-${var.environment}-get-profile-lambda-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "lambda.amazonaws.com" }
      Action    = "sts:AssumeRole"
    }]
  })
}

resource "aws_iam_role_policy" "get_profile_lambda_policy" {
  name = "${var.project_name}-${var.environment}-get-profile-lambda-policy"
  role = aws_iam_role.get_profile_lambda_role.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid      = "Logging"
        Effect   = "Allow"
        Action   = ["logs:CreateLogGroup", "logs:CreateLogStream", "logs:PutLogEvents"]
        Resource = "${aws_cloudwatch_log_group.get_profile.arn}:*"
      },
      {
        # UpdateItem: suresi dolmus denemeyi ANINDA dusurmek icin (lazy expiry).
        # Yetkilendirme cron'a birakilamaz — bkz. app-backend/shared/entitlements.ts
        Sid      = "DynamoDB"
        Effect   = "Allow"
        Action   = ["dynamodb:GetItem", "dynamodb:UpdateItem"]
        Resource = aws_dynamodb_table.users.arn
      },
    ]
  })
}

data "archive_file" "get_profile_lambda_zip" {
  type        = "zip"
  source_dir  = "${local.lambda_src_root}/users/get-profile/dist"
  output_path = "${path.module}/get-profile.zip"
}

resource "aws_lambda_function" "get_profile" {
  function_name    = "${var.project_name}-${var.environment}-get-profile"
  role             = aws_iam_role.get_profile_lambda_role.arn
  runtime          = local.lambda_runtime
  handler          = "index.handler"
  filename         = data.archive_file.get_profile_lambda_zip.output_path
  source_code_hash = data.archive_file.get_profile_lambda_zip.output_base64sha256
  timeout          = local.lambda_timeout
  memory_size      = local.lambda_memory_size

  environment {
    variables = {
      USERS_TABLE_NAME = aws_dynamodb_table.users.name
      CORS_ORIGIN      = var.cors_origin
      NODE_OPTIONS     = "--enable-source-maps"
    }
  }

  depends_on = [aws_cloudwatch_log_group.get_profile]
}

# ==============================================================================
# generate-articles
# ==============================================================================

resource "aws_cloudwatch_log_group" "generate_articles" {
  name              = "/aws/lambda/${var.project_name}-${var.environment}-generate-articles"
  retention_in_days = var.environment == "prod" ? 30 : 14
}

resource "aws_iam_role" "generate_articles_lambda_role" {
  name = "${var.project_name}-${var.environment}-generate-articles-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "lambda.amazonaws.com" }
      Action    = "sts:AssumeRole"
    }]
  })
}

resource "aws_iam_role_policy" "generate_articles_lambda_policy" {
  name = "${var.project_name}-${var.environment}-generate-articles-policy"
  role = aws_iam_role.generate_articles_lambda_role.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid      = "Logging"
        Effect   = "Allow"
        Action   = ["logs:CreateLogGroup", "logs:CreateLogStream", "logs:PutLogEvents"]
        Resource = "${aws_cloudwatch_log_group.generate_articles.arn}:*"
      },
      {
        # GetItem/UpdateItem: uretim kilidi (idempotency) icin gerekli —
        # koşullu placeholder yazma, bayat kilidi devralma.
        Sid      = "DynamoWriteArticles"
        Effect   = "Allow"
        Action   = ["dynamodb:PutItem", "dynamodb:Query", "dynamodb:GetItem", "dynamodb:UpdateItem"]
        Resource = aws_dynamodb_table.articles.arn
      },
      {
        Sid      = "DynamoReadUsers"
        Effect   = "Allow"
        Action   = ["dynamodb:GetItem"]
        Resource = aws_dynamodb_table.users.arn
      },
      {
        Sid    = "BedrockCrossRegionProfile"
        Effect = "Allow"
        Action = ["bedrock:InvokeModel"]
        Resource = [
          "arn:aws:bedrock:${var.aws_region}:${data.aws_caller_identity.current.account_id}:inference-profile/eu.anthropic.claude-haiku-4-5-20251001-v1:0",
        ]
      },
      {
        Sid    = "BedrockFoundationModels"
        Effect = "Allow"
        Action = ["bedrock:InvokeModel"]
        Resource = [
          "arn:aws:bedrock:eu-*::foundation-model/anthropic.claude-haiku-4-5-20251001-v1:0",
        ]
      },
      {
        Sid      = "SESsendEmail"
        Effect   = "Allow"
        Action   = ["ses:SendEmail", "ses:SendRawEmail"]
        Resource = "*"
      },
    ]
  })
}

data "archive_file" "generate_articles_lambda_zip" {
  type        = "zip"
  source_dir  = "${local.lambda_src_root}/articles/generate-articles/dist"
  output_path = "${path.module}/generate-articles.zip"
}

resource "aws_lambda_function" "generate_articles" {
  function_name    = "${var.project_name}-${var.environment}-generate-articles"
  role             = aws_iam_role.generate_articles_lambda_role.arn
  runtime          = local.lambda_runtime
  handler          = "index.handler"
  filename         = data.archive_file.generate_articles_lambda_zip.output_path
  source_code_hash = data.archive_file.generate_articles_lambda_zip.output_base64sha256
  timeout          = 150
  memory_size      = var.environment == "prod" ? 512 : 256

  environment {
    variables = {
      ARTICLES_TABLE_NAME = aws_dynamodb_table.articles.name
      USERS_TABLE_NAME    = aws_dynamodb_table.users.name
      SES_FROM_EMAIL      = var.ses_from_email
      CORS_ORIGIN         = var.cors_origin
      BEDROCK_REGION      = var.aws_region
      # Free plana gonderilen gunluk e-postadaki Pro davetinin linki icin.
      APP_URL             = var.app_url
      NODE_OPTIONS        = "--enable-source-maps"
    }
  }

  depends_on = [aws_cloudwatch_log_group.generate_articles]
}

# ==============================================================================
# get-articles
# ==============================================================================

resource "aws_cloudwatch_log_group" "get_articles" {
  name              = "/aws/lambda/${var.project_name}-${var.environment}-get-articles"
  retention_in_days = var.environment == "prod" ? 30 : 14
}

resource "aws_iam_role" "get_articles_lambda_role" {
  name = "${var.project_name}-${var.environment}-get-articles-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "lambda.amazonaws.com" }
      Action    = "sts:AssumeRole"
    }]
  })
}

resource "aws_iam_role_policy" "get_articles_lambda_policy" {
  name = "${var.project_name}-${var.environment}-get-articles-policy"
  role = aws_iam_role.get_articles_lambda_role.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid      = "Logging"
        Effect   = "Allow"
        Action   = ["logs:CreateLogGroup", "logs:CreateLogStream", "logs:PutLogEvents"]
        Resource = "${aws_cloudwatch_log_group.get_articles.arn}:*"
      },
      {
        # get-articles hem okur hem generation lock placeholder'ı yazar/tazeler
        Sid      = "DynamoReadWriteArticles"
        Effect   = "Allow"
        Action   = ["dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:UpdateItem"]
        Resource = aws_dynamodb_table.articles.arn
      },
      {
        # UpdateItem: suresi dolmus denemeyi ANINDA dusurmek icin (lazy expiry).
        # Yetkilendirme cron'a birakilamaz — bkz. app-backend/shared/entitlements.ts
        Sid      = "DynamoReadUsers"
        Effect   = "Allow"
        Action   = ["dynamodb:GetItem", "dynamodb:UpdateItem"]
        Resource = aws_dynamodb_table.users.arn
      },
      {
        Sid      = "InvokeGenerateArticles"
        Effect   = "Allow"
        Action   = ["lambda:InvokeFunction"]
        Resource = aws_lambda_function.generate_articles.arn
      },
      {
        # Havuz hazirsa Bedrock'a hic gitmeyen teslimat yoluna yonlendirilir.
        Sid      = "InvokeDeliverDaily"
        Effect   = "Allow"
        Action   = ["lambda:InvokeFunction"]
        Resource = aws_lambda_function.deliver_daily.arn
      },
    ]
  })
}

data "archive_file" "get_articles_lambda_zip" {
  type        = "zip"
  source_dir  = "${local.lambda_src_root}/articles/get-articles/dist"
  output_path = "${path.module}/get-articles.zip"
}

resource "aws_lambda_function" "get_articles" {
  function_name    = "${var.project_name}-${var.environment}-get-articles"
  role             = aws_iam_role.get_articles_lambda_role.arn
  runtime          = local.lambda_runtime
  handler          = "index.handler"
  filename         = data.archive_file.get_articles_lambda_zip.output_path
  source_code_hash = data.archive_file.get_articles_lambda_zip.output_base64sha256
  timeout          = local.lambda_timeout
  memory_size      = local.lambda_memory_size

  environment {
    variables = {
      ARTICLES_TABLE_NAME             = aws_dynamodb_table.articles.name
      USERS_TABLE_NAME                = aws_dynamodb_table.users.name
      GENERATE_ARTICLES_FUNCTION_NAME = aws_lambda_function.generate_articles.function_name
      DELIVER_DAILY_FUNCTION_NAME     = aws_lambda_function.deliver_daily.function_name
      CORS_ORIGIN                     = var.cors_origin
      NODE_OPTIONS                    = "--enable-source-maps"
    }
  }

  depends_on = [aws_cloudwatch_log_group.get_articles]
}

# ==============================================================================
# daily-trigger
# ==============================================================================

resource "aws_cloudwatch_log_group" "daily_trigger" {
  name              = "/aws/lambda/${var.project_name}-${var.environment}-daily-trigger"
  retention_in_days = var.environment == "prod" ? 30 : 14
}

resource "aws_iam_role" "daily_trigger_lambda_role" {
  name = "${var.project_name}-${var.environment}-daily-trigger-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "lambda.amazonaws.com" }
      Action    = "sts:AssumeRole"
    }]
  })
}

resource "aws_iam_role_policy" "daily_trigger_lambda_policy" {
  name = "${var.project_name}-${var.environment}-daily-trigger-policy"
  role = aws_iam_role.daily_trigger_lambda_role.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid      = "Logging"
        Effect   = "Allow"
        Action   = ["logs:CreateLogGroup", "logs:CreateLogStream", "logs:PutLogEvents"]
        Resource = "${aws_cloudwatch_log_group.daily_trigger.arn}:*"
      },
      {
        # UpdateItem: 14 gunluk Pro denemesi bitenleri free'ye dusurmek icin.
        Sid      = "DynamoScanUsers"
        Effect   = "Allow"
        Action   = ["dynamodb:Scan", "dynamodb:UpdateItem"]
        Resource = aws_dynamodb_table.users.arn
      },
      {
        Sid      = "InvokeGenerateArticles"
        Effect   = "Allow"
        Action   = ["lambda:InvokeFunction"]
        Resource = aws_lambda_function.generate_articles.arn
      },
      {
        # Faz A: kategori havuzunu senkron ensure eder
        Sid      = "InvokeGenerateCategoryPicks"
        Effect   = "Allow"
        Action   = ["lambda:InvokeFunction"]
        Resource = aws_lambda_function.generate_category_picks.arn
      },
      {
        # Faz B: havuzlu free kullanıcılara teslimat fan-out'u
        Sid      = "InvokeDeliverDaily"
        Effect   = "Allow"
        Action   = ["lambda:InvokeFunction"]
        Resource = aws_lambda_function.deliver_daily.arn
      },
          {
        # Deneme bittiginde tek bir bilgilendirme e-postasi gonderilir.
        Sid      = "SendTrialEndedEmail"
        Effect   = "Allow"
        Action   = ["ses:SendEmail", "ses:SendRawEmail"]
        Resource = "*"
      },
    ]
  })
}

data "archive_file" "daily_trigger_lambda_zip" {
  type        = "zip"
  source_dir  = "${local.lambda_src_root}/articles/daily-trigger/dist"
  output_path = "${path.module}/daily-trigger.zip"
}

resource "aws_lambda_function" "daily_trigger" {
  function_name    = "${var.project_name}-${var.environment}-daily-trigger"
  role             = aws_iam_role.daily_trigger_lambda_role.arn
  runtime          = local.lambda_runtime
  handler          = "index.handler"
  filename         = data.archive_file.daily_trigger_lambda_zip.output_path
  source_code_hash = data.archive_file.daily_trigger_lambda_zip.output_base64sha256
  timeout          = 600
  memory_size      = 256

  environment {
    variables = {
      USERS_TABLE_NAME                      = aws_dynamodb_table.users.name
      # Deneme sonu bildirimi icin.
      SES_FROM_EMAIL                        = var.ses_from_email
      APP_URL                               = var.app_url
      GENERATE_ARTICLES_FUNCTION_NAME       = aws_lambda_function.generate_articles.function_name
      GENERATE_CATEGORY_PICKS_FUNCTION_NAME = aws_lambda_function.generate_category_picks.function_name
      DELIVER_DAILY_FUNCTION_NAME           = aws_lambda_function.deliver_daily.function_name
      NODE_OPTIONS                          = "--enable-source-maps"
    }
  }

  depends_on = [aws_cloudwatch_log_group.daily_trigger]
}

locals {
  # Her bölge için ayrı cron — hepsi aynı daily-trigger'ı çağırır, region input geçer.
  # Saatler sabit UTC; DST'de yerel saat ±1 kayar (kullanıcıya "her sabah" deniyor).
  #
  # 2026-08-25: hepsi 1.5 saat geri çekildi. 07:00 sınırda bir saatti — erken
  # işe çıkan okur maili kaçırıyor ya da yolda açıyordu. 05:30 kahvaltı/hazırlık
  # saatine denk geliyor ve gün içinde okumak isteyene de zaman bırakıyor.
  #
  # Üretim ~40 saniye sürdüğü için tetikleme ile teslim arasında anlamlı bir
  # gecikme yok; yazılan saat okuyucunun gördüğü saattir.
  daily_schedules = {
    eu      = { cron = "cron(30 2 * * ? *)",  region = "EU" }      # TR 05:30, CET 03:30-04:30
    us_east = { cron = "cron(30 9 * * ? *)",  region = "US_EAST" } # ET ~05:30
    us_west = { cron = "cron(30 12 * * ? *)", region = "US_WEST" } # PT ~05:30
    asia    = { cron = "cron(30 21 * * ? *)", region = "ASIA" }    # CN/SEA/JP ~05:30-06:30
  }

  # Gün 3 aktivasyon e-postası: sabah seçkisiyle aynı anda düşmesin diye
  # her bölgede ~7 saat sonra, yerel öğle saatinde ayrı bir geçiş. Yalnızca
  # e-posta gönderir; havuz üretimi/teslimat yapmaz (task = "onboarding").
  onboarding_schedules = {
    eu      = { cron = "cron(30 9 * * ? *)",  region = "EU" }      # TR 12:30
    us_east = { cron = "cron(30 16 * * ? *)", region = "US_EAST" } # ET ~12:30
    us_west = { cron = "cron(30 19 * * ? *)", region = "US_WEST" } # PT ~12:30
    asia    = { cron = "cron(30 4 * * ? *)",  region = "ASIA" }    # CN/SEA/JP ~12:30-13:30
  }
}

resource "aws_cloudwatch_event_rule" "daily" {
  for_each            = local.daily_schedules
  name                = "${var.project_name}-${var.environment}-daily-${each.key}"
  description         = "Daily article generation for region ${each.value.region}"
  schedule_expression = each.value.cron
}

resource "aws_cloudwatch_event_target" "daily_trigger_target" {
  for_each  = local.daily_schedules
  rule      = aws_cloudwatch_event_rule.daily[each.key].name
  target_id = "daily-trigger-${each.key}"
  arn       = aws_lambda_function.daily_trigger.arn
  input     = jsonencode({ region = each.value.region })
}

resource "aws_lambda_permission" "allow_eventbridge" {
  for_each      = local.daily_schedules
  statement_id  = "AllowEventBridgeInvoke-${each.key}"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.daily_trigger.function_name
  principal     = "events.amazonaws.com"
  source_arn    = aws_cloudwatch_event_rule.daily[each.key].arn
}

resource "aws_cloudwatch_event_rule" "onboarding" {
  for_each            = local.onboarding_schedules
  name                = "${var.project_name}-${var.environment}-onboarding-${each.key}"
  description         = "Day-3 activation emails for region ${each.value.region}"
  schedule_expression = each.value.cron
}

resource "aws_cloudwatch_event_target" "onboarding_target" {
  for_each  = local.onboarding_schedules
  rule      = aws_cloudwatch_event_rule.onboarding[each.key].name
  target_id = "daily-trigger-onboarding-${each.key}"
  arn       = aws_lambda_function.daily_trigger.arn
  input     = jsonencode({ region = each.value.region, task = "onboarding" })
}

resource "aws_lambda_permission" "allow_eventbridge_onboarding" {
  for_each      = local.onboarding_schedules
  statement_id  = "AllowEventBridgeOnboarding-${each.key}"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.daily_trigger.function_name
  principal     = "events.amazonaws.com"
  source_arn    = aws_cloudwatch_event_rule.onboarding[each.key].arn
}









# ==============================================================================
# generate-category-picks
#   Free plan kategori havuzu: kategori başına günde 1 kez RSS + Bedrock ile
#   seçim üretir, CATEGORY#<name>/DATE#<gün> altına yazar. "Ensure" semantiği:
#   bölgesel cron'ların hepsi çağırır, ilk çağrı üretir, sonrakiler hazır
#   seçimi bulup anında döner (DynamoDB conditional-write lock + stale takeover).
# ==============================================================================

resource "aws_cloudwatch_log_group" "generate_category_picks" {
  name              = "/aws/lambda/${var.project_name}-${var.environment}-generate-category-picks"
  retention_in_days = var.environment == "prod" ? 30 : 14
}

resource "aws_iam_role" "generate_category_picks_lambda_role" {
  name = "${var.project_name}-${var.environment}-generate-category-picks-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "lambda.amazonaws.com" }
      Action    = "sts:AssumeRole"
    }]
  })
}

resource "aws_iam_role_policy" "generate_category_picks_lambda_policy" {
  name = "${var.project_name}-${var.environment}-generate-category-picks-policy"
  role = aws_iam_role.generate_category_picks_lambda_role.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid      = "Logging"
        Effect   = "Allow"
        Action   = ["logs:CreateLogGroup", "logs:CreateLogStream", "logs:PutLogEvents"]
        Resource = "${aws_cloudwatch_log_group.generate_category_picks.arn}:*"
      },
      {
        # Get: ready-check, Put: lock + içerik, Update: stale takeover, Query: 7 günlük kategori geçmişi
        Sid      = "DynamoCategoryPool"
        Effect   = "Allow"
        Action   = ["dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:UpdateItem", "dynamodb:Query"]
        Resource = aws_dynamodb_table.articles.arn
      },
      {
        Sid    = "BedrockCrossRegionProfile"
        Effect = "Allow"
        Action = ["bedrock:InvokeModel"]
        Resource = [
          "arn:aws:bedrock:${var.aws_region}:${data.aws_caller_identity.current.account_id}:inference-profile/eu.anthropic.claude-haiku-4-5-20251001-v1:0",
        ]
      },
      {
        Sid    = "BedrockFoundationModels"
        Effect = "Allow"
        Action = ["bedrock:InvokeModel"]
        Resource = [
          "arn:aws:bedrock:eu-*::foundation-model/anthropic.claude-haiku-4-5-20251001-v1:0",
        ]
      },
    ]
  })
}

data "archive_file" "generate_category_picks_lambda_zip" {
  type        = "zip"
  source_dir  = "${local.lambda_src_root}/articles/generate-category-picks/dist"
  output_path = "${path.module}/generate-category-picks.zip"
}

resource "aws_lambda_function" "generate_category_picks" {
  function_name    = "${var.project_name}-${var.environment}-generate-category-picks"
  role             = aws_iam_role.generate_category_picks_lambda_role.arn
  runtime          = local.lambda_runtime
  handler          = "index.handler"
  filename         = data.archive_file.generate_category_picks_lambda_zip.output_path
  source_code_hash = data.archive_file.generate_category_picks_lambda_zip.output_base64sha256
  timeout          = 150 # feed fetch + 2 Bedrock çağrısı; bekleme modunda poll max 100 sn
  memory_size      = var.environment == "prod" ? 512 : 256

  environment {
    variables = {
      ARTICLES_TABLE_NAME = aws_dynamodb_table.articles.name
      BEDROCK_REGION      = var.aws_region
      NODE_OPTIONS        = "--enable-source-maps"
      # Kalici icerik arsivi yalnizca prod'da tutulur (dev'de gereksiz kayit/maliyet yok).
      ARCHIVE_ENABLED     = var.environment == "prod" ? "true" : "false"
    }
  }

  depends_on = [aws_cloudwatch_log_group.generate_category_picks]
}

# ==============================================================================
# deliver-daily
#   Havuzlu free kullanıcı teslimatı: kategori seçimini USER# kaydına kopyalar
#   (dashboard uyumluluğu) ve SES ile kişisel e-postayı gönderir. Bedrock izni
#   YOK — bu Lambda hiçbir koşulda üretim maliyeti oluşturamaz.
# ==============================================================================

resource "aws_cloudwatch_log_group" "deliver_daily" {
  name              = "/aws/lambda/${var.project_name}-${var.environment}-deliver-daily"
  retention_in_days = var.environment == "prod" ? 30 : 14
}

resource "aws_iam_role" "deliver_daily_lambda_role" {
  name = "${var.project_name}-${var.environment}-deliver-daily-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "lambda.amazonaws.com" }
      Action    = "sts:AssumeRole"
    }]
  })
}

resource "aws_iam_role_policy" "deliver_daily_lambda_policy" {
  name = "${var.project_name}-${var.environment}-deliver-daily-policy"
  role = aws_iam_role.deliver_daily_lambda_role.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid      = "Logging"
        Effect   = "Allow"
        Action   = ["logs:CreateLogGroup", "logs:CreateLogStream", "logs:PutLogEvents"]
        Resource = "${aws_cloudwatch_log_group.deliver_daily.arn}:*"
      },
      {
        # Get: kategori seçimi + kullanıcının mevcut kaydı, Put: kullanıcıya kopya
        Sid      = "DynamoReadWriteArticles"
        Effect   = "Allow"
        Action   = ["dynamodb:GetItem", "dynamodb:PutItem"]
        Resource = aws_dynamodb_table.articles.arn
      },
      {
        Sid      = "DynamoReadUsers"
        Effect   = "Allow"
        Action   = ["dynamodb:GetItem"]
        Resource = aws_dynamodb_table.users.arn
      },
      {
        Sid      = "SESsendEmail"
        Effect   = "Allow"
        Action   = ["ses:SendEmail", "ses:SendRawEmail"]
        Resource = "*"
      },
    ]
  })
}

data "archive_file" "deliver_daily_lambda_zip" {
  type        = "zip"
  source_dir  = "${local.lambda_src_root}/articles/deliver-daily/dist"
  output_path = "${path.module}/deliver-daily.zip"
}

resource "aws_lambda_function" "deliver_daily" {
  function_name    = "${var.project_name}-${var.environment}-deliver-daily"
  role             = aws_iam_role.deliver_daily_lambda_role.arn
  runtime          = local.lambda_runtime
  handler          = "index.handler"
  filename         = data.archive_file.deliver_daily_lambda_zip.output_path
  source_code_hash = data.archive_file.deliver_daily_lambda_zip.output_base64sha256
  timeout          = 30 # 2-3 DynamoDB işlemi + 1 SES gönderimi
  memory_size      = 256

  environment {
    variables = {
      ARTICLES_TABLE_NAME = aws_dynamodb_table.articles.name
      USERS_TABLE_NAME    = aws_dynamodb_table.users.name
      SES_FROM_EMAIL      = var.ses_from_email
      NODE_OPTIONS        = "--enable-source-maps"
    }
  }

  depends_on = [aws_cloudwatch_log_group.deliver_daily]
}
