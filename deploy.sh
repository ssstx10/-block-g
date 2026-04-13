#!/bin/bash
# Block Puzzle Game - Deployment Helper Script for Ubuntu

# --- CONFIGURATION ---
# Please replace these with your actual server details
SERVER_IP="118.196.81.247"  
SERVER_USER="root"          
REMOTE_DIR="/var/www/html/block-puzzle"
# ---------------------

echo "------------------------------------------------"
echo "🚀 Starting deployment to $SERVER_IP..."
echo "------------------------------------------------"

# 1. Create remote directory if it doesn't exist
echo "📂 Creating remote directory at $REMOTE_DIR..."
ssh $SERVER_USER@$SERVER_IP "sudo mkdir -p $REMOTE_DIR && sudo chown $SERVER_USER:$SERVER_USER $REMOTE_DIR"

# 2. Sync files
echo "📤 Uploading files..."
scp -r ./index.html ./css ./js $SERVER_USER@$SERVER_IP:$REMOTE_DIR/

# 3. Finalize permissions for Nginx
echo "🔧 Setting permissions for www-data..."
ssh $SERVER_USER@$SERVER_IP "sudo chown -R www-data:www-data $REMOTE_DIR"

echo "------------------------------------------------"
echo "✅ Deployment Complete!"
echo "Visit your game at: http://$SERVER_IP/block-puzzle"
echo "------------------------------------------------"
