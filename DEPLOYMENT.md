# Deployment Guide

## Deploying to GitHub

### Quick Deployment

The project includes a deployment script to simplify GitHub deployment.

#### Step 1: Ensure GitHub Repository Exists

Make sure you have created the repository at:
https://github.com/Barca0412/cheat_sheet_gen

If not, create it at: https://github.com/new

**Important**: Do NOT initialize the repository with README, .gitignore, or license (we already have these).

#### Step 2: Run Deployment Script

```bash
cd /Users/barca/Dev/some_ideas/Cheat_sheet_gen
./deploy-to-github.sh
```

This script will:
1. Initialize git repository (if not already done)
2. Add all files to git
3. Create initial commit
4. Configure remote repository
5. Show you the final push commands

#### Step 3: Complete the Push

After running the script, execute:

```bash
git branch -M main
git push -u origin main
```

Or if you need to force push (repository already has content):

```bash
git branch -M main
git push -u origin main --force
```

---

### Manual Deployment (Alternative)

If you prefer to do it manually:

```bash
# 1. Initialize git (if not done)
git init

# 2. Add all files
git add .

# 3. Create commit
git commit -m "Initial commit: Exam God Cheatsheet Generator v0.3.0"

# 4. Add remote
git remote add origin https://github.com/Barca0412/cheat_sheet_gen.git

# 5. Push to GitHub
git branch -M main
git push -u origin main
```

---

### Troubleshooting

#### Issue: Authentication Failed

**Solution**: Configure GitHub authentication

Option 1 - Personal Access Token (Recommended):
1. Go to https://github.com/settings/tokens
2. Click "Generate new token (classic)"
3. Select scopes: `repo` (full control)
4. Copy the token
5. Use token as password when prompted

Option 2 - SSH:
```bash
# Generate SSH key
ssh-keygen -t ed25519 -C "your_email@example.com"

# Add to GitHub
cat ~/.ssh/id_ed25519.pub
# Copy and add at: https://github.com/settings/keys

# Use SSH URL
git remote set-url origin git@github.com:Barca0412/cheat_sheet_gen.git
```

#### Issue: Remote Already Exists

```bash
# Update remote URL
git remote set-url origin https://github.com/Barca0412/cheat_sheet_gen.git

# Verify
git remote -v
```

#### Issue: Push Rejected (Non-Fast-Forward)

```bash
# If you're sure you want to overwrite remote
git push -u origin main --force

# Or merge remote changes first
git pull origin main --allow-unrelated-histories
git push -u origin main
```

#### Issue: Large Files Warning

If you see warnings about large files:
```bash
# Check file sizes
find . -type f -size +10M

# If needed, add to .gitignore and remove from git
git rm --cached path/to/large/file
echo "path/to/large/file" >> .gitignore
git commit --amend
```

---

### After Successful Push

1. **Visit Repository**: https://github.com/Barca0412/cheat_sheet_gen

2. **Verify Files**: Check that all files are present:
   - ✓ README.md (professional format)
   - ✓ backend/ directory
   - ✓ frontend/ directory
   - ✓ docs/ directory
   - ✓ .gitignore
   - ✓ LICENSE (add if needed)

3. **Configure Repository**:
   - Add description: "AI-powered PDF cheatsheet generator"
   - Add topics: `ai`, `pdf`, `cheatsheet`, `fastapi`, `nextjs`, `llm`, `education`
   - Enable Issues and Discussions

4. **Add Repository Badges** (optional):
   
   Edit README.md to update badges with actual links:
   ```markdown
   [![GitHub Stars](https://img.shields.io/github/stars/Barca0412/cheat_sheet_gen?style=social)](https://github.com/Barca0412/cheat_sheet_gen/stargazers)
   [![GitHub Forks](https://img.shields.io/github/forks/Barca0412/cheat_sheet_gen?style=social)](https://github.com/Barca0412/cheat_sheet_gen/network/members)
   [![GitHub Issues](https://img.shields.io/github/issues/Barca0412/cheat_sheet_gen)](https://github.com/Barca0412/cheat_sheet_gen/issues)
   ```

5. **Create GitHub Pages** (optional):
   - Go to Settings → Pages
   - Source: Deploy from a branch
   - Branch: main, /docs
   - Your docs will be at: https://barca0412.github.io/cheat_sheet_gen

6. **Add LICENSE**:
   ```bash
   # If not already added
   echo "MIT License..." > LICENSE
   git add LICENSE
   git commit -m "Add MIT license"
   git push
   ```

---

### Continuous Deployment

#### Set Up GitHub Actions (Future)

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy

on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Deploy to server
        run: echo "Deploy steps here"
```

---

### Production Deployment

#### Deploy Backend (Heroku Example)

```bash
# Install Heroku CLI
# brew install heroku/brew/heroku

heroku login
heroku create exam-god-cheatsheet-api
git subtree push --prefix backend heroku main
```

#### Deploy Frontend (Vercel)

```bash
# Install Vercel CLI
npm i -g vercel

cd frontend
vercel login
vercel --prod
```

---

## Next Steps

After deployment:

1. **Star the repository** to show support
2. **Share with friends** who might find it useful
3. **Open issues** for bugs or feature requests
4. **Submit pull requests** for contributions
5. **Write blog post** about the project (optional)

---

## Contact

- GitHub: https://github.com/Barca0412
- Issues: https://github.com/Barca0412/cheat_sheet_gen/issues
- Discussions: https://github.com/Barca0412/cheat_sheet_gen/discussions

---

**Happy Deploying!**
