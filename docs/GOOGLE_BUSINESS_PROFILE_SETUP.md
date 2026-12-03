# Google Business Profile Auto-Posting Setup Guide

This guide explains how to configure Google Cloud OAuth 2.0 and Google Business Profile API access for InfiniteTech AI Poster Studio.

---

## 1. Environment Variables (`backend/.env`)

Add the following variables to `poster-tool/backend/.env` (never commit secrets or expose them to the frontend):

```env
# Google Business Profile OAuth 2.0 & API (Server-side Only)
GOOGLE_CLIENT_ID=your-google-oauth-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-oauth-client-secret
GOOGLE_REDIRECT_URI=http://127.0.0.1:8000/api/google/oauth/callback
GOOGLE_OAUTH_SCOPES="https://www.googleapis.com/auth/business.manage openid email"

# Public HTTPS base URL where uploaded/rendered images are reachable by Google servers
PUBLIC_BASE_URL=https://your-public-https-domain.com

# Frontend URL for OAuth redirect back to the studio UI
FRONTEND_URL=http://localhost:5173
```

---

## 2. Google Cloud Console Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/) and select or create your project.
2. Enable the required official Google Business Profile APIs:
   - **My Business Account Management API** (`mybusinessaccountmanagement.googleapis.com`)
   - **My Business Business Information API** (`mybusinessbusinessinformation.googleapis.com`)
   - **Google My Business API** (`mybusiness.googleapis.com` — used for `accounts.locations.localPosts.create`)
3. Configure the **OAuth consent screen**:
   - Choose **External** (or Internal for Google Workspace).
   - Add scope: `https://www.googleapis.com/auth/business.manage`.
   - Add your Google account (Owner/Manager of the InfiniteTech AI Business Profile) as a Test User while in testing mode.
4. Create **OAuth 2.0 Client ID** credentials:
   - Application type: **Web application**.
   - Authorized redirect URI: `http://127.0.0.1:8000/api/google/oauth/callback` (and your production HTTPS callback URL when deployed).
   - Copy the **Client ID** and **Client Secret** into `backend/.env`.

---

## 3. Requesting Google Business Profile API Access

Google restricts Business Profile API write/read quotas by default (`quota = 0` until approved).

1. Follow Google's official prerequisite & access request process:
   - https://developers.google.com/my-business/content/prereqs
2. Submit the Business Profile API access request form for your Google Cloud Project number.
3. Until Google approves the project, the studio will honestly display `Pending Google API Approval` in **Social Accounts & Auto-Posting** and will never fake successful publishing.

---

## 4. Image Hosting Requirement (`PUBLIC_BASE_URL`)

Google Business Profile's `localPosts.create` API fetches post images via `media[].sourceUrl`, which **must be a publicly accessible HTTPS URL** (JPG or PNG, 10 KB – 5 MB, minimum 250×250 px).

- When running locally (`localhost` / `127.0.0.1`), set `PUBLIC_BASE_URL` to an HTTPS tunnel (e.g., Cloudflare Tunnel or ngrok) or your production HTTPS domain so Google's servers can fetch `/output_posters/...` and `/assets/...` images.
