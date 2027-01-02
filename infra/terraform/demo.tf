# ==============================================================================
# /try/ etkileşimli demo — herkese açık snapshot
# ==============================================================================
#
# export-demo-snapshot Lambda'sı günlük pipeline'ın ürettiği CATEGORY# havuzlarını
# okur, yalnızca editoryal alanları içeren JSON'u frontend bucket'ına yazar:
#   s3://<frontend>/demo-data/latest.json  →  https://<site>/demo-data/latest.json
#
# Maliyet: günde 1 çalıştırma, 9 DynamoDB Query, 1 S3 PutObject. Bedrock yok.
# Ziyaretçi trafiği yalnızca CloudFront + S3'e gider (1 saat önbellek).
#
# Not: frontend deploy'u `aws s3 sync` ile --delete KULLANMADAN yapıldığı için
# demo-data/ deploy'da silinmez.

resource "aws_cloudwatch_log_group" "export_demo_snapshot" {
  name              = "/aws/lambda/${var.project_name}-${var.environment}-export-demo-snapshot"
  retention_in_days = var.environment == "prod" ? 30 : 14
}

resource "aws_iam_role" "export_demo_snapshot_lambda_role" {
  name = "${var.project_name}-${var.environment}-export-demo-snapshot-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "lambda.amazonaws.com" }
      Action    = "sts:AssumeRole"
    }]
  })
}

resource "aws_iam_role_policy" "export_demo_snapshot_lambda_policy" {
  name = "${var.project_name}-${var.environment}-export-demo-snapshot-policy"
  role = aws_iam_role.export_demo_snapshot_lambda_role.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid      = "Logging"
        Effect   = "Allow"
        Action   = ["logs:CreateLogGroup", "logs:CreateLogStream", "logs:PutLogEvents"]
        Resource = "${aws_cloudwatch_log_group.export_demo_snapshot.arn}:*"
      },
      {
        # Yalnızca okuma: CATEGORY#<lens> havuzları. Kullanıcı tablosuna erişim yok.
        Sid      = "DynamoQueryArticles"
        Effect   = "Allow"
        Action   = ["dynamodb:Query"]
        Resource = aws_dynamodb_table.articles.arn
      },
      {
        # Yalnızca demo-data/ altına yazabilir; sitenin geri kalanına dokunamaz.
        Sid      = "WriteDemoSnapshot"
        Effect   = "Allow"
        Action   = ["s3:PutObject"]
        Resource = "${aws_s3_bucket.frontend.arn}/demo-data/*"
      },
    ]
  })
}

data "archive_file" "export_demo_snapshot_lambda_zip" {
  type        = "zip"
  source_dir  = "${local.lambda_src_root}/demo/export-snapshot/dist"
  output_path = "${path.module}/export-demo-snapshot.zip"
}

resource "aws_lambda_function" "export_demo_snapshot" {
  function_name    = "${var.project_name}-${var.environment}-export-demo-snapshot"
  role             = aws_iam_role.export_demo_snapshot_lambda_role.arn
  runtime          = local.lambda_runtime
  handler          = "index.handler"
  filename         = data.archive_file.export_demo_snapshot_lambda_zip.output_path
  source_code_hash = data.archive_file.export_demo_snapshot_lambda_zip.output_base64sha256
  timeout          = 30
  memory_size      = 256

  environment {
    variables = {
      ARTICLES_TABLE_NAME  = aws_dynamodb_table.articles.name
      FRONTEND_BUCKET_NAME = aws_s3_bucket.frontend.bucket
      DEMO_SNAPSHOT_KEY    = "demo-data/latest.json"
      DEMO_DAYS            = "5"
      NODE_OPTIONS         = "--enable-source-maps"
    }
  }

  depends_on = [aws_cloudwatch_log_group.export_demo_snapshot]
}

# EU günlük üretimi 02:30 UTC'de başlar ve tüm lens havuzlarını üretir;
# snapshot ondan sonra alınır. Sonraki bölge cron'ları yeni havuz üretmez.
resource "aws_cloudwatch_event_rule" "export_demo_snapshot" {
  name                = "${var.project_name}-${var.environment}-export-demo-snapshot"
  description         = "Daily public demo snapshot for /try/ (after EU pool generation)"
  schedule_expression = "cron(20 3 * * ? *)"
}

resource "aws_cloudwatch_event_target" "export_demo_snapshot" {
  rule      = aws_cloudwatch_event_rule.export_demo_snapshot.name
  target_id = "export-demo-snapshot"
  arn       = aws_lambda_function.export_demo_snapshot.arn
}

resource "aws_lambda_permission" "export_demo_snapshot_eventbridge" {
  statement_id  = "AllowEventBridgeInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.export_demo_snapshot.function_name
  principal     = "events.amazonaws.com"
  source_arn    = aws_cloudwatch_event_rule.export_demo_snapshot.arn
}
