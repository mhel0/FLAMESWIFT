@echo off
echo 🚀 Starting FlameSwift with Performance Optimizations...
echo ==================================================
echo.

echo 🧹 Clearing caches...
if exist .metro-cache rmdir /s /q .metro-cache
if exist node_modules\.cache rmdir /s /q node_modules\.cache
if exist .expo rmdir /s /q .expo
if exist .metro rmdir /s /q .metro
npx expo install --fix
echo.

echo 📱 Please clear Expo Go cache on your device:
echo    1. Open Expo Go
echo    2. Go to Settings → Clear Cache
echo    3. Restart Expo Go
echo.

echo ⚡ Starting with performance optimizations...
echo Features enabled:
echo    ✅ Hermes JS Engine
echo    ✅ Metro bundler optimizations
echo    ✅ Lazy loading for heavy components
echo    ✅ Persistent caching
echo.

echo 🎯 Performance Tips:
echo    • Use WiFi instead of mobile data
echo    • Close other apps on your device
echo    • Keep device and computer on same network
echo    • First load may be slower, subsequent loads will be faster
echo.

npx expo start --clear --port 8083 --dev-client

pause