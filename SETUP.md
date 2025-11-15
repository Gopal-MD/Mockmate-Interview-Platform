# 🔐 SETUP INSTRUCTIONS - READ BEFORE DEPLOYMENT

## ⚠️ IMPORTANT: API Key Security

This project uses OpenAI API. **NEVER commit your API key to GitHub!**

### 🚀 Quick Setup

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd mockmate
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   # Copy the example file
   cp .env.example .env
   
   # Edit .env file and add your OpenAI API key
   VITE_OPENAI_API_KEY=your_actual_openai_api_key_here
   ```

4. **Get OpenAI API Key**
   - Go to [OpenAI Platform](https://platform.openai.com/api-keys)
   - Create a new API key
   - Add billing information (required for API usage)
   - Copy the key to your `.env` file

5. **Start development**
   ```bash
   npm run dev
   ```

### 🌐 Deployment (Vercel - Recommended)

1. **Push to GitHub** (API key is secure in .env)
2. **Connect to Vercel**
   - Go to [vercel.com](https://vercel.com)
   - Import your GitHub repository
3. **Add Environment Variable in Vercel**
   ```
   Name: VITE_OPENAI_API_KEY
   Value: your_actual_openai_api_key_here
   ```
4. **Deploy** - Your app will be live!

### 📁 File Structure
```
mockmate/
├── .env                    # ⚠️  Local environment (NEVER commit)
├── .env.example           # ✅ Template for setup
├── .gitignore             # ✅ Protects .env from commits
└── src/utils/openaiService.ts  # ✅ Uses environment variables
```

### 🛡️ Security Checklist
- [ ] `.env` file is in `.gitignore`
- [ ] No hardcoded API keys in source code
- [ ] Environment variables set up in deployment platform
- [ ] API key working locally and in production

### 🚨 If You Accidentally Commit API Key
1. **Immediately regenerate** the API key in OpenAI Platform
2. **Remove key from git history**:
   ```bash
   git filter-branch --force --index-filter 'git rm --cached --ignore-unmatch .env' --prune-empty --tag-name-filter cat -- --all
   ```
3. **Update `.env` with new key**

---
**Need help?** Check the main README.md for full project documentation.