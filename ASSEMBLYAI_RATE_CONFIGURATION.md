# Assembly AI Rate Configuration

This guide explains how to update the Assembly AI pricing rate without redeploying your application.

## Overview

The Assembly AI rate is now configured via an Amplify environment variable `NEXT_PUBLIC_ASSEMBLYAI_RATE_PER_MINUTE`. This allows you to update pricing instantly through the AWS Amplify Console.

- **Default Rate:** $0.025 per minute
- **Environment Variable:** `NEXT_PUBLIC_ASSEMBLYAI_RATE_PER_MINUTE`
- **Frontend:** Automatically reads and uses this value for cost calculations

## How It Works

1. **Lambda Worker** → Returns raw duration metrics (durationSeconds, durationMinutes)
2. **Frontend Service** → Reads `NEXT_PUBLIC_ASSEMBLYAI_RATE_PER_MINUTE` from environment
3. **Frontend Console** → Calculates and displays: `estimatedCost = durationMinutes × ratePerMinute`

## Setting the Rate in AWS Amplify Console

### Step 1: Navigate to Amplify Console
1. Go to [AWS Amplify Console](https://console.aws.amazon.com/amplify)
2. Select your app: **vfp-studio**
3. Click **Deployments** → **App settings** → **Environment variables**

### Step 2: Add or Update the Variable
- **Variable Name:** `NEXT_PUBLIC_ASSEMBLYAI_RATE_PER_MINUTE`
- **Value:** `0.025` (or your desired rate)
- Click **Save**

Example values:
- `0.025` = $0.025 per minute (current standard)
- `0.020` = $0.020 per minute (if Assembly AI offers a discount)
- `0.030` = $0.030 per minute (if rates increase)

### Step 3: Redeploy
Click **Redeploy this version** to apply the new environment variable to your frontend build.

⏱️ **Redeployment takes 2-5 minutes**

## Testing the Rate Change

Once deployed, the console log will show the new rate:

```javascript
🎯 [ASSEMBLY AI TOKENS] 
{
  durationMinutes: 0.75,
  estimatedCost: "$0.0188 (at $0.025/min)",
  ...
}
```

The `at $X.XXX/min` shows your current configured rate.

## Environment Variable Priority

The frontend uses this priority order:
1. **Amplify environment variable** `NEXT_PUBLIC_ASSEMBLYAI_RATE_PER_MINUTE`
2. **Local .env.production** (if deploying locally)
3. **Default fallback:** `0.025`

## For Local Development

Create or update `.env.local` in your project root:

```env
NEXT_PUBLIC_ASSEMBLYAI_RATE_PER_MINUTE=0.025
```

Then restart your dev server:
```bash
npm run dev
```

## Code Reference

**Frontend Service** (`src/services/assemblyAIService.js`):
```javascript
const ratePerMinute = parseFloat(process.env.NEXT_PUBLIC_ASSEMBLYAI_RATE_PER_MINUTE || '0.025');
const durationMinutes = aaTokens.durationMinutes;
const estimatedCost = (durationMinutes * ratePerMinute).toFixed(4);
```

**Lambda Worker** (`vfp-transcription-worker/index.js`):
- Only returns: `durationSeconds`, `durationMinutes`
- No hardcoded rate calculation (making it frontend-configurable)

## FAQ

**Q: Do I need to redeploy the Lambda?**  
A: No, only the frontend needs redeployment. The Lambda returns raw duration data.

**Q: Can I change the rate without redeploying?**  
A: No, environment variables are set at build time. You need to redeploy through Amplify Console (takes 2-5 minutes).

**Q: What if I don't set the environment variable?**  
A: The default `0.025` will be used automatically.

**Q: Can I set different rates for different environments?**  
A: Yes! You can create different apps or branches in Amplify, each with their own environment variables.

