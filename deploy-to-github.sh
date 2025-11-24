#!/bin/bash

# Deploy to GitHub Script
# This script helps you push the project to GitHub

set -e

echo "================================================"
echo "Exam God Cheatsheet Generator - GitHub Deployment"
echo "================================================"
echo ""

# Check if we're in the right directory
if [ ! -f "README.md" ]; then
    echo "Error: Please run this script from the project root directory"
    exit 1
fi

# Check if git is initialized
if [ ! -d ".git" ]; then
    echo "Initializing Git repository..."
    git init
    echo "✓ Git repository initialized"
else
    echo "✓ Git repository already initialized"
fi

# Check git status
echo ""
echo "Current git status:"
git status --short

# Add all files
echo ""
echo "Adding files to git..."
git add .
echo "✓ Files added"

# Create commit
echo ""
echo "Creating commit..."
git commit -m "Initial commit: Exam God Cheatsheet Generator v0.3.0

Complete AI-powered PDF cheatsheet generation system

Features:
- Backend: FastAPI + PyMuPDF + Doubao LLM integration
- Frontend: Next.js 14 + TypeScript + Tailwind CSS
- 5 knowledge block types (text, code, table, equation, list)
- Intelligent PDF parsing and content structuring
- Interactive block-based editor
- Comprehensive documentation

Phase 1-3 Complete (60% of roadmap)

Tech Stack:
- Python 3.13, FastAPI, PyMuPDF, Doubao LLM
- Next.js 14, TypeScript, Tailwind CSS

Co-authored-by: factory-droid[bot] <138933559+factory-droid[bot]@users.noreply.github.com>" || echo "Note: Commit may already exist or was skipped"

# Add remote repository
echo ""
echo "Adding remote repository..."
REMOTE_URL="https://github.com/Barca0412/cheat_sheet_gen.git"

# Check if remote already exists
if git remote | grep -q "origin"; then
    echo "Remote 'origin' already exists, updating URL..."
    git remote set-url origin $REMOTE_URL
else
    echo "Adding remote 'origin'..."
    git remote add origin $REMOTE_URL
fi
echo "✓ Remote repository configured: $REMOTE_URL"

# Push to GitHub
echo ""
echo "================================================"
echo "Ready to push to GitHub!"
echo "================================================"
echo ""
echo "Repository: https://github.com/Barca0412/cheat_sheet_gen"
echo "Branch: main"
echo ""
echo "To complete the push, run:"
echo ""
echo "  git branch -M main"
echo "  git push -u origin main"
echo ""
echo "Or if you prefer force push (use carefully):"
echo ""
echo "  git branch -M main"
echo "  git push -u origin main --force"
echo ""
echo "Note: Make sure the GitHub repository exists before pushing."
echo "      Create it at: https://github.com/new"
echo ""
