#!/bin/bash

echo "🚀 Starting FlameSwift with Performance Optimizations..."
echo "=================================================="

# Clear all caches for fresh start
echo "🧹 Clearing caches..."
rm -rf .metro-cache
rm -rf node_modules/.cache
rm -rf .expo
rm -rf .metro
npx expo install --fix

# Clear Expo Go cache on device (user needs to do this manually)
echo "📱 Please clear Expo Go cache on your device:"
echo "   1. Open Expo Go"
echo "   2. Go to Settings → Clear Cache"
echo "   3. Restart Expo Go"
echo ""

# Start with optimized settings
echo "⚡ Starting with performance optimizations..."
echo "Features enabled:"
echo "   ✅ Hermes JS Engine"
echo "   ✅ Metro bundler optimizations"
echo "   ✅ Lazy loading for heavy components"
echo "   ✅ Persistent caching"
echo ""

# Start the development server
npx expo start --clear --port 8083 --dev-client

echo ""
echo "🎯 Performance Tips:"
echo "   • Use WiFi instead of mobile data"
echo "   • Close other apps on your device"
echo "   • Keep device and computer on same network"
echo "   • First load may be slower, subsequent loads will be faster"