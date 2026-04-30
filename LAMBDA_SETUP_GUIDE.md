# AWS Lambda + API Gateway Setup for Secure Email Sending

This guide walks through setting up a Lambda function with an IAM role (no credential storage) to send emails via AWS SES.

## Architecture Overview

```
Frontend (Next.js)
    ↓
API Gateway (REST Endpoint)
    ↓
Lambda Function (IAM Role)
    ↓
AWS SES (Email Service)
```

**Security Benefits:**
- No AWS credentials stored in environment variables
- Permissions managed via IAM role
- Credentials automatically rotated by AWS
- Audit trail via CloudTrail
- Fine-grained permission control

---

## Step 1: Create Lambda Execution Role

### Via AWS Console:

1. Go to **IAM Dashboard** → **Roles** → **Create role**
2. Select **Trusted entity type**: "AWS service"
3. Choose **Service**: Lambda
4. Click **Next**
5. Search for and attach these policies:
   - `AmazonSESFullAccess` (or create custom below)
   - `CloudWatchLogsFullAccess` (for logging)
6. Click **Next**
7. Role name: `vfp-send-email-lambda-role`
8. Create role

### Via AWS CLI:

```bash
# Create trust policy JSON file (save as trust-policy.json)
cat > trust-policy.json << 'EOF'
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Service": "lambda.amazonaws.com"
      },
      "Action": "sts:AssumeRole"
    }
  ]
}
EOF

# Create the role
aws iam create-role \
  --role-name vfp-send-email-lambda-role \
  --assume-role-policy-document file://trust-policy.json

# Attach SES policy
aws iam attach-role-policy \
  --role-name vfp-send-email-lambda-role \
  --policy-arn arn:aws:iam::aws:policy/AmazonSESFullAccess

# Attach CloudWatch Logs policy
aws iam attach-role-policy \
  --role-name vfp-send-email-lambda-role \
  --policy-arn arn:aws:iam::aws:policy/CloudWatchLogsFullAccess
```

---

## Step 2: Create Lambda Function

### Via AWS Console:

1. Go to **Lambda** → **Functions** → **Create function**
2. Choose **Author from scratch**
3. Function name: `vfp-send-creator-email`
4. Runtime: **Node.js 20.x** (or latest)
5. Architecture: x86_64
6. Execution role: Choose existing role → `vfp-send-email-lambda-role`
7. Click **Create function**

### Add Function Code:

Option A (Easiest - via console):
1. In the **Code** tab, replace index.js with code from `/lambda/send-creator-email.js`
2. Click **Deploy**

Option B (via zip upload):
1. Create zip: `zip lambda.zip /lambda/send-creator-email.js`
2. Click **Upload from** → **.zip file**
3. Upload the zip
4. Click **Deploy**

### Configure Environment Variables:

1. Scroll to **Configuration** → **Environment variables**
2. Click **Edit**
3. Add:
   - Key: `ADMIN_EMAIL_ADDRESS` → Value: `admin@amodisc.com` (or your verified SES email)
   - Key: `SES_REGION` → Value: `eu-west-3`
4. Save

### Set Timeout & Memory:

1. In **General configuration**:
   - Memory: **256 MB** (sufficient for email sending)
   - Timeout: **30 seconds** (plenty for SES calls)
2. Click **Save**

---

## Step 3: Create API Gateway Endpoint

### Via AWS Console:

1. Go to **API Gateway** → **APIs**
2. Click **Create API**
3. Choose **REST API** → **Build**
4. API name: `vfp-email-api`
5. Click **Create API**

### Create POST Method:

1. Resources pane: Click `/` (root resource)
2. Click **Create method** → **POST**
3. Integration type: **Lambda function**
4. Lambda function: `vfp-send-creator-email`
5. Click **Create method**

### Enable CORS:

1. Select `/` (root resource)
2. Click **Create method** → **OPTIONS**
3. Integration type: **Mock**
4. Click **Create method**
5. Back to `/` resource → **Enable CORS**
6. Default settings work fine
7. Click **Enable CORS and replace existing CORS headers**

### Deploy API:

1. Click **Deploy API**
2. Stage name: `prod`
3. Click **Deploy**
4. **Copy the Invoke URL** - it will look like:
   ```
   https://abc123xyz.execute-api.eu-west-3.amazonaws.com/prod
   ```

---

## Step 4: Update Frontend to Use Lambda

In [/pages/app/admin/reports.js](pages/app/admin/reports.js), update `handleEmailCreator()`:

Replace this line:
```javascript
const response = await fetch('/api/send-creator-email', {
```

With:
```javascript
const apiGatewayUrl = process.env.NEXT_PUBLIC_EMAIL_API_GATEWAY_URL;
const response = await fetch(apiGatewayUrl, {
```

### Add Environment Variable:

In `/.env.local`:

```bash
# API Gateway endpoint for Lambda email function
NEXT_PUBLIC_EMAIL_API_GATEWAY_URL=https://abc123xyz.execute-api.eu-west-3.amazonaws.com/prod
```

### Update Function Call:

The fetch call remains the same structure - API Gateway handles routing to Lambda:

```javascript
const response = await fetch(apiGatewayUrl, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    to: creatorEmail,
    subject: 'VFP Platform - Content Policy Violation Notice',
    body: emailBody,
    reportId: selectedReport.objectId,
  }),
});
```

---

## Step 5: Remove Next.js Email API (Optional)

Since Lambda is now handling email:

1. Delete `/pages/api/send-creator-email.js` (no longer needed)
2. Remove AWS credentials from `/.env.local`:
   ```bash
   # DELETE these lines:
   AWS_REGION=eu-west-3
   AWS_ACCESS_KEY_ID=YOUR_KEY
   AWS_SECRET_ACCESS_KEY=YOUR_SECRET
   ADMIN_EMAIL_ADDRESS=admin@amodisc.com
   ```

---

## Step 6: Deploy to Amplify

Update your Amplify environment variables:

1. Go to **Amplify Console** → Your app → **Deployments** → **Environment variables**
2. Add:
   - Key: `NEXT_PUBLIC_EMAIL_API_GATEWAY_URL`
   - Value: `https://abc123xyz.execute-api.eu-west-3.amazonaws.com/prod`
3. Redeploy

---

## Testing

### Test Lambda Directly:

1. Go to **Lambda** → **Functions** → `vfp-send-creator-email`
2. Click **Test** tab
3. Create new test event:
```json
{
  "body": "{\"to\": \"test@example.com\", \"subject\": \"Test Email\", \"body\": \"This is a test email from Lambda\"}"
}
```
4. Click **Test**
5. Check CloudWatch Logs for results

### Test API Gateway:

```bash
curl -X POST https://abc123xyz.execute-api.eu-west-3.amazonaws.com/prod \
  -H "Content-Type: application/json" \
  -d '{
    "to": "test@example.com",
    "subject": "Test from API Gateway",
    "body": "Testing Lambda via API Gateway"
  }'
```

### Test from Frontend:

1. Start dev server: `npm run dev`
2. Go to Admin Reports page
3. Click "Email Creator" button
4. Check browser console and Lambda CloudWatch logs

---

## Monitoring

### CloudWatch Logs:

1. Go to **CloudWatch** → **Log groups**
2. Find `/aws/lambda/vfp-send-creator-email`
3. View real-time logs

### CloudWatch Metrics:

1. In **Lambda** → **Functions** → `vfp-send-creator-email`
2. Click **Monitoring** tab
3. View:
   - Invocations (API calls)
   - Duration (execution time)
   - Errors (failed sends)
   - Throttles (rate limits)

### SES Metrics:

1. Go to **SES** → **Reputation dashboard**
2. Track:
   - Bounce rate
   - Complaint rate
   - Delivery rate

---

## Troubleshooting

### "AccessDenied" Error

**Cause:** Lambda role doesn't have SES permissions

**Fix:**
```bash
aws iam attach-role-policy \
  --role-name vfp-send-email-lambda-role \
  --policy-arn arn:aws:iam::aws:policy/AmazonSESFullAccess
```

### "MessageRejected" Error

**Cause:** Recipient email not verified in SES (sandbox mode)

**Fix:**
1. Go to **SES** → **Verified identities** in eu-west-3
2. Add recipient email or request production access
3. Verify in recipient's email inbox

### "InvalidParameterValue" for Environment Variables

**Cause:** Variables not saved properly

**Fix:**
1. Check spelling: `ADMIN_EMAIL_ADDRESS` and `SES_REGION`
2. Values shouldn't have quotes
3. Save and redeploy

### Lambda Timeout

**Cause:** SES call taking too long

**Fix:**
1. Increase Lambda timeout to 60 seconds
2. Check network connectivity
3. Monitor SES API performance

---

## Cost Comparison

| Component | Free Tier | Over Limit |
|-----------|-----------|-----------|
| Lambda | 1M requests/month | $0.20 per 1M requests |
| API Gateway | 1M requests/month | $3.50 per 1M requests |
| SES | 62K emails/month | $0.10 per 1K emails |
| CloudWatch Logs | 5GB ingested/month | $0.50 per GB |

**Example:** 10K emails/month = ~0 cost (all free tier)

---

## Security Best Practices

✅ **Implemented:**
- No credential strings in environment
- IAM role-based permissions
- CloudWatch logging for audit trail
- CORS configuration limits API access

✅ **Recommended:**
- Enable API Gateway request throttling (100 req/sec)
- Monitor CloudWatch for suspicious activity
- Regularly review IAM permissions (principle of least privilege)
- Set up SNS alarms for Lambda errors
- Use VPC endpoints for PrivateLink (advanced)

---

## Additional Resources

- [AWS Lambda SES Integration](https://docs.aws.amazon.com/lambda/latest/dg/services-ses.html)
- [API Gateway CORS](https://docs.aws.amazon.com/apigateway/latest/developerguide/how-to-cors.html)
- [SES Best Practices](https://docs.aws.amazon.com/ses/latest/dg/best-practices.html)
- [Lambda Execution Role](https://docs.aws.amazon.com/lambda/latest/dg/lambda-execution-role.html)
