# 🔑 Amplify + Gemini API Key Configuration Guide

## Problem Summary

When migrating from **Lambda (vfp-api-lambda)** to **Next.js API routes on Amplify**, the `GEMINI_API_KEY` environment variable was not accessible in the application at runtime, causing all Gemini API calls to fail with:

```
{
  "error": "Configuration error",
  "details": "GEMINI_API_KEY environment variable not set in Amplify"
}
```

## Root Cause

Amplify's environment variables are **only available during the build phase**, not at runtime. When Next.js application code tried to read `process.env.GEMINI_API_KEY`, it was `undefined` because:

1. ❌ Environment variables set in Amplify Console are not automatically available to running containers
2. ❌ Reading env vars at **module load time** doesn't work (they're only in build context)
3. ❌ Reading env vars in **request handlers** also fails (container doesn't have them)
4. ❌ `.env.local` and `.env` files don't work on published Amplify builds

## Solution

The key insight: **Create a `.env.production` file during the build process** with the environment variable baked in. Next.js automatically loads this file at runtime.

### Implementation Steps

#### 1. Update `amplify.yml` Build Spec

Modify `amplify.yml` to create `.env.production` during the build phase:

```yaml
version: 1
applications:
  - appRoot: vfp-gen
    frontend:
      phases:
        preBuild:
          commands:
            - npm install
        build:
          commands:
            - echo "Building with environment variables..."
            - echo "GEMINI_API_KEY length:$(if [ -z \"$GEMINI_API_KEY\" ]; then echo 'NOT SET'; else echo ${#GEMINI_API_KEY}; fi)"
            - |
              if [ -z "$GEMINI_API_KEY" ]; then
                echo "ERROR: GEMINI_API_KEY not set during build"
              else
                echo "Creating .env.production with GEMINI_API_KEY"
                echo "GEMINI_API_KEY=$GEMINI_API_KEY" > .env.production
              fi
            - npm run build

      artifacts:
        baseDirectory: .next
        files:
          - '**/*'

      cache:
        paths:
          - node_modules/**/*
          - .next/cache/**/*
```

**Key points:**
- The `if [ -z "$GEMINI_API_KEY" ]` check verifies the variable exists during build
- `echo "GEMINI_API_KEY=$GEMINI_API_KEY" > .env.production` creates the file with the key
- This file is then available when Next.js starts up

#### 2. Set Environment Variable in Amplify Console

1. Go to AWS Amplify Console → Your App → App settings → Environment variables
2. Add: `GEMINI_API_KEY` = `<your-gemini-api-key>`
3. Make sure it applies to "All branches" or your specific branch
4. **Do NOT use `NEXT_PUBLIC_` prefix** — this must be private for security

#### 3. Read in Next.js at Request Time

In your API route, read the environment variable **only inside the handler function** (not at module scope):

```javascript
export default async function handler(req, res) {
  // ✅ CORRECT: Read at request time
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  
  if (!GEMINI_API_KEY) {
    return res.status(500).json({ 
      error: 'Configuration error',
      details: 'GEMINI_API_KEY not available'
    });
  }
  
  // Use GEMINI_API_KEY here
  const response = await fetch(`https://generativelanguage.googleapis.com/v1/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`, {
    // ... rest of fetch
  });
}
```

**DO NOT do this:**
```javascript
// ❌ WRONG: Module-level reads don't work on Amplify
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

export default async function handler(req, res) {
  // GEMINI_API_KEY will be undefined here
}
```

#### 4. Trigger Rebuild and Deploy

After updating `amplify.yml`:

```bash
git add amplify.yml
git commit -m "Configure GEMINI_API_KEY via .env.production"
git push origin dev
```

Amplify will automatically detect the change and rebuild. Check the build logs to confirm:
- `GEMINI_API_KEY length:39` (should show the key length)
- `Creating .env.production with GEMINI_API_KEY` (should show success)

## Testing

1. After deployment completes, test your API route
2. If successful, the Gemini API call should work
3. If it fails, check:
   - Amplify build logs (did the key get picked up?)
   - Browser DevTools Network tab (what's in the error response?)
   - Verify the API key is valid and has Gemini API enabled

## Key Lessons Learned

| ❌ What Doesn't Work | ✅ What Works |
|---|---|
| Setting env vars only in Amplify console | Set in Amplify console + create `.env.production` in build |
| Reading at module load time | Reading inside request handlers |
| Using `NEXT_PUBLIC_` prefix for secrets | Keep secrets without prefix, only use `NEXT_PUBLIC_` for public data |
| Relying on `.env.local` in production | Bake into `.env.production` during build |
| Lambda environment setup (different platform) | Amplify-specific buildspec configuration |

## Troubleshooting

### "GEMINI_API_KEY environment variable not set in Amplify"

**Check 1:** Is the env var set in Amplify console?
- Go to App settings → Environment variables
- Confirm `GEMINI_API_KEY` exists and has a value

**Check 2:** Did the build pick it up?
- Go to Deployments → Click latest build
- Search logs for `GEMINI_API_KEY length:`
- Should show a number (e.g., `GEMINI_API_KEY length:39`)

**Check 3:** Is `.env.production` being created?
- Search build logs for: `Creating .env.production with GEMINI_API_KEY`
- Should say "Creating .env.production" (not "ERROR")

**Check 4:** Is the code reading it correctly?
- Must read `process.env.GEMINI_API_KEY` **inside the handler function**
- Not at module/file scope

### Build logs show "ERROR: GEMINI_API_KEY not set during build"

The environment variable is not available to Amplify's build process.

**Solution:**
1. Go to Amplify console → App settings → Environment variables
2. Check that `GEMINI_API_KEY` is actually set (not empty string)
3. If it's set, try removing it and re-adding it
4. Trigger a new build by pushing an empty commit:
   ```bash
   git commit --allow-empty -m "Trigger rebuild"
   git push origin dev
   ```

## Reference

**File:** `amplify.yml`
**Lines:** 11-18 (the critical `.env.production` creation block)

**How it works:**
1. Amplify passes `GEMINI_API_KEY` env var during build
2. Our build script creates `.env.production` file containing the key
3. Next.js automatically loads `.env.production` at runtime
4. Application code can then read `process.env.GEMINI_API_KEY`

This is the **only reliable way** to use secret API keys with Next.js on Amplify.

---

**Last updated:** January 11, 2026
**Status:** ✅ Working
**Commit:** Tag this with `amplify-gemini-setup`
