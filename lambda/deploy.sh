#!/bin/bash

# Color output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
LAMBDA_FUNCTION_NAME="${1:-vfp-send-creator-email}"
AWS_REGION="${2:-eu-west-3}"
ZIP_FILE="vfp-send-creator-email.zip"

echo -e "${YELLOW}📧 Lambda Deployment Script${NC}"
echo "Function: $LAMBDA_FUNCTION_NAME"
echo "Region: $AWS_REGION"
echo ""

# Step 1: Install dependencies
echo -e "${YELLOW}1️⃣  Installing dependencies...${NC}"
if [ ! -d "node_modules" ]; then
  npm install
  if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Failed to install dependencies${NC}"
    exit 1
  fi
else
  echo "✅ node_modules already exists"
fi

# Step 2: Create ZIP file
echo -e "${YELLOW}2️⃣  Creating ZIP file...${NC}"
rm -f "$ZIP_FILE"
zip -r "$ZIP_FILE" . -x "*.git*" "*.md" "deploy.sh" "*.zip" "*.DS_Store" ".env*"
if [ $? -ne 0 ]; then
  echo -e "${RED}❌ Failed to create ZIP file${NC}"
  exit 1
fi
echo -e "${GREEN}✅ Created $ZIP_FILE ($(du -h $ZIP_FILE | cut -f1))${NC}"

# Step 3: Upload to Lambda
echo -e "${YELLOW}3️⃣  Uploading to AWS Lambda...${NC}"
aws lambda update-function-code \
  --function-name "$LAMBDA_FUNCTION_NAME" \
  --region "$AWS_REGION" \
  --zip-file "fileb://$ZIP_FILE"

if [ $? -eq 0 ]; then
  echo -e "${GREEN}✅ Successfully deployed!${NC}"
  echo ""
  echo -e "${YELLOW}📋 Function Details:${NC}"
  aws lambda get-function-configuration \
    --function-name "$LAMBDA_FUNCTION_NAME" \
    --region "$AWS_REGION" \
    --query '{FunctionName:FunctionName,Runtime:Runtime,LastModified:LastModified,CodeSha256:CodeSha256}' \
    --output table
else
  echo -e "${RED}❌ Deployment failed${NC}"
  exit 1
fi

echo ""
echo -e "${GREEN}🎉 Deployment complete!${NC}"
