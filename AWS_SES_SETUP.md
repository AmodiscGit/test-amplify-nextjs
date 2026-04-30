# AWS SES Setup Guide for Email Notifications

## Overview
This guide helps you set up AWS Simple Email Service (SES) to send creator notification emails from the admin reports dashboard.

## Step 1: Verify Email Address in AWS SES

1. **Go to AWS Console** → Search for "Simple Email Service" (SES)
2. **Select your region** (top right) - must match `AWS_REGION` in your `.env`
3. **Click "Verified identities"** (or "Email Addresses" in older console)
4. **Click "Create identity"** (or "Verify a New Email Address")
5. **Enter the admin email address** you want to send from (e.g., `admin@amodisc.com`)
6. **Click "Verify"**
7. **Check your email inbox** and click the verification link
8. **Status should now show "Verified"** ✅

## Step 2: Get AWS Credentials

### Option A: Using IAM User (Recommended for Production)

1. **Go to IAM** → Users → Click "Create user"
2. **Enter username:** `vfp-studio-ses-sender`
3. **Click "Next"**
4. **Attach policies:**
   - Search for `AmazonSesSendingAccess`
   - Check the box
5. **Click "Next" → "Create user"**
6. **Click the new user → Security credentials**
7. **Create access key:**
   - **Use case:** "Local development" or "Other"
   - Click "Create access key"
8. **Copy and save:**
   - Access Key ID
   - Secret Access Key
   - ⚠️ **Keep these secret!**

### Option B: Using Root/Existing Credentials (Easier for Dev)

Just use your existing AWS credentials if you already have them.

## Step 3: Configure Environment Variables

Add to `.env.local`:

```env
# AWS SES Configuration
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
ADMIN_EMAIL_ADDRESS=admin@amodisc.com
```

**Replace with your actual values!**

### Regions

Common AWS regions:
- `us-east-1` (N. Virginia) - most popular
- `eu-west-1` (Ireland)
- `ap-southeast-1` (Singapore)
- `us-west-2` (Oregon)

## Step 4: Request Production Access (Optional)

By default, SES is in "Sandbox Mode" which means:
- ✅ You can send emails to verified addresses
- ❌ You cannot send to unverified addresses
- ⚠️ Limited to 200 emails/day

**To remove sandbox limitations:**

1. **Go to AWS SES Console**
2. **Look for "Sending limits"** or **"Account dashboard"**
3. **Click "Request production access"** button
4. **Fill out the form:**
   - **Email use case:** "Transactional" 
   - **Website URL:** Your website
   - **Website content:** Brief description
   - **Additional context:** "Sending policy violation notifications to content creators"
5. **Submit**
6. **AWS will review** (usually 24 hours) and email you approval

## Step 5: Test the Setup

1. **Verify another test email** in SES console (so we have a recipient)
2. **Restart the dev server:**
   ```bash
   npm run dev
   ```
3. **Go to Admin Reports page**
4. **Select a report and fill in "Action Taken"**
5. **Click "Email Creator"**
6. **Check the logs** - look for:
   - `📧 Sending email via AWS SES API...`
   - `✅ Email sent successfully. MessageId: ...`
7. **Check the recipient email inbox** for the notification

## Troubleshooting

### "Email validation failed"
- ❌ Recipient email not verified (sandbox mode)
- ✅ Solution: Verify the email in SES console or request production access

### "SES not properly configured"
- ❌ AWS credentials are wrong/missing
- ✅ Check `.env.local` has all 4 variables

### "Email sender not configured"
- ❌ `ADMIN_EMAIL_ADDRESS` not set in `.env.local`
- ✅ Add it and restart dev server

### "Failed to send email"
- Check browser console for detailed error message
- Verify AWS credentials have `AmazonSesSendingAccess` policy
- Ensure email address is verified in SES

### "AccessDenied" error
- ❌ IAM user doesn't have SES permissions
- ✅ Add `AmazonSesSendingAccess` policy to the IAM user

## Costs

- **Free tier:** 62,000 emails/month (first year)
- **After free tier:** $0.10 per 1,000 emails
- **Your volume:** ~100-500 emails/month → **Essentially free**

## Security Best Practices

1. ✅ Never commit `.env.local` to git
2. ✅ Use IAM user credentials (not root AWS account)
3. ✅ Rotate access keys periodically
4. ✅ Use different credentials for different environments (dev/staging/prod)
5. ✅ Monitor SES sending statistics in AWS console

## Monitoring Emails

1. **Go to AWS SES Console**
2. **Check "Sending statistics"** to see:
   - Bounces
   - Complaints
   - Delivery rate
   - Open rates (if configured)

## Next Steps

- Set up SNS notifications for bounces/complaints
- Configure email templating for better formatting
- Add email rate limiting to prevent abuse
- Set up bounce handling to clean up invalid addresses
