#!/bin/bash
set -e

source /home/ubuntu/metaverse.env

if [ -z "$GIT_USERNAME" ] || [ -z "$GIT_TOKEN" ] || [ -z "$GIT_REPO" ]; then
  echo "ERROR: GIT_USERNAME, GIT_TOKEN, and GIT_REPO environment variables must be set."
  echo "Add them to ~/.bashrc (or ~/.profile), e.g.:"
  echo '  export GIT_USERNAME="your_github_username"'
  echo '  export GIT_TOKEN="your_github_personal_access_token"'
  echo '  export GIT_REPO="Kurukshetran/Metaverse-TFG"'
  exit 1
fi

APP_DIR="${DEPLOY_PATH:-/home/ubuntu/apps/Metaverse-TFG}"

cd "$APP_DIR"

echo "Pulling latest code from git..."
git pull "https://${GIT_USERNAME}:${GIT_TOKEN}@github.com/${GIT_REPO}.git"

echo "Installing frontend dependencies..."
npm install

echo "Installing backend dependencies..."
cd backend
npm install
cd ..

echo "Stopping existing PM2 processes..."
pm2 delete tfg-new 2>/dev/null || true
pm2 delete tfg-new-backend 2>/dev/null || true

echo "Starting frontend..."
pm2 start "npm run dev -- --host 0.0.0.0" --name tfg-new --cwd "$APP_DIR"

echo "Starting backend..."
pm2 start "npm run dev" --name tfg-new-backend --cwd "$APP_DIR/backend"

echo "Saving PM2 process list..."
pm2 save

echo "Deployment complete."
