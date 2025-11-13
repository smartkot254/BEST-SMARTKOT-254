#!/bin/bash

echo "🔧 Starting Tailscale daemon in userspace mode..."

# Create state directory if it doesn't exist
mkdir -p /tmp/tailscale

# Start Tailscale daemon in userspace mode (no root needed!)
tailscaled --tun=userspace-networking \
  --socks5-server=localhost:1055 \
  --outbound-http-proxy-listen=localhost:1055 \
  --state=/tmp/tailscale/tailscale.state &

# Wait for daemon to start
sleep 3

echo "🔐 Authenticating with Tailscale..."

# Check if auth key is provided
if [ -z "$TAILSCALE_AUTH_KEY" ]; then
  echo "⚠️  TAILSCALE_AUTH_KEY not found in environment variables"
  echo "Please add your Tailscale auth key to Replit Secrets"
  echo "Get one from: https://login.tailscale.com/admin/settings/keys"
  exit 1
fi

# Authenticate with Tailscale
tailscale up --auth-key=$TAILSCALE_AUTH_KEY --hostname=smartkot-replit --accept-routes

# Check status
echo "✅ Tailscale status:"
tailscale status

echo "📡 Your Tailscale IP address:"
tailscale ip -4

echo ""
echo "🎯 Tailscale is ready!"
echo "SmartKot backend can now access devices on your Tailscale network"
echo "SOCKS5 proxy available at: localhost:1055"
