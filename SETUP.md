# 🚀 LPG E-commerce System Setup Guide

## Step-by-Step Setup Instructions

This guide will walk you through setting up the LPG E-commerce mobile application from scratch after downloading it from GitHub.

---

## 📋 Prerequisites Checklist

Before you begin, ensure you have the following installed:

### Required Software
- ✅ **Node.js 18+** - [Download from nodejs.org](https://nodejs.org/)
- ✅ **npm** (comes with Node.js)
- ✅ **Expo CLI** - Install globally: `npm install -g @expo/cli`
- ✅ **Supabase Account** - [Create free account at supabase.com](https://supabase.com)

### System Requirements
- ✅ **Windows 10/11, macOS, or Linux**
- ✅ **At least 4GB RAM**
- ✅ **Stable internet connection**

---

## 📁 Step 1: Download and Extract the Project

### Option A: Download ZIP from GitHub
1. Go to the GitHub repository
2. Click the **"Code"** button (green)
3. Select **"Download ZIP"**
4. Extract the ZIP file to your desired location

### Option B: Clone with Git
```bash
# Open Command Prompt/Terminal and run:
git clone https://github.com/your-username/lpg-ecommerce.git
cd lpg-ecommerce
```

---

## 🔧 Step 2: Install Dependencies

### Frontend Dependencies
```bash
# Navigate to the project root directory
cd CapstoneProject-main

# Install all frontend dependencies
npm install
```

### Backend Dependencies
```bash
# Navigate to backend directory
cd backend

# Install backend dependencies
npm install

# Go back to root directory
cd ..
```

**Expected Output:**
```
added XXX packages from YYY contributors and audited ZZZ packages in A.Bs
```

---

## 🗄️ Step 3: Set Up Supabase Database

### 3.1 Create Supabase Project
1. Go to [supabase.com](https://supabase.com)
2. Click **"Start your project"**
3. Sign up/Login to your account
4. Click **"New project"**
5. Fill in project details:
   - **Name:** `lpg-ecommerce` (or any name you prefer)
   - **Database Password:** Choose a strong password
   - **Region:** Select the closest region to you
6. Click **"Create new project"**
7. **Wait 2-3 minutes** for the project to be fully set up

### 3.2 Run Database Migration
1. In your Supabase dashboard, click **"SQL Editor"** in the left sidebar
2. Click **"New query"**
3. Copy the entire contents of `supabase-schema.sql` file
4. Paste it into the SQL Editor
5. Click **"Run"** button
6. You should see a success message

### 3.3 Get API Credentials
1. In Supabase dashboard, click **"Settings"** (gear icon) in left sidebar
2. Click **"API"** in the settings menu
3. Copy these values (you'll need them in Step 4):
   - **Project URL**
   - **anon/public key**
   - **service_role key** (for backend)

---

## ⚙️ Step 4: Configure Environment Variables

### 4.1 Create Frontend Environment File
1. In the project root (`CapstoneProject-main/`), create a new file named `.env`
2. Copy and paste this content:

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
EXPO_PUBLIC_API_URL=http://localhost:3000
```

3. Replace the placeholder values with your actual Supabase credentials

### 4.2 Create Backend Environment File
1. Navigate to `backend/` directory
2. Create a new file named `.env`
3. Copy and paste this content:

```env
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
JWT_SECRET=your-super-secret-jwt-key-here-make-it-long-and-random
JWT_EXPIRES_IN=7d
PORT=3000
NODE_ENV=development
```

4. Replace all placeholder values with your actual credentials

---

## 🚀 Step 5: Start the Development Servers

### 5.1 Start Backend Server (Terminal 1)
```bash
# Navigate to backend directory
cd backend

# Start the backend server
npm run dev
```

**Expected Output:**
```
Server is running on port 3000
Connected to Supabase successfully
```

### 5.2 Start Frontend Server (Terminal 2)
```bash
# In a new terminal, navigate to project root
cd CapstoneProject-main

# Start the Expo development server
npm start
```

**Expected Output:**
```
Expo Developer Tools is running!
Local:   http://localhost:8081
```

---

## 📱 Step 6: Run the Application

### Option A: Use Expo Go App (Recommended)
1. **Install Expo Go** on your phone:
   - [iOS App Store](https://apps.apple.com/app/expo-go/id982107779)
   - [Google Play Store](https://play.google.com/store/apps/details?id=host.exp.exponent)

2. **Scan QR Code:**
   - Your terminal will show a QR code
   - Scan it with Expo Go app
   - The app will load on your phone

### Option B: Use Android Emulator
```bash
# In the Expo terminal, press 'a' to open Android emulator
npm start
# Then press 'a' when prompted
```

### Option C: Use iOS Simulator (macOS only)
```bash
# In the Expo terminal, press 'i' to open iOS simulator
npm start
# Then press 'i' when prompted
```

---

## 🧪 Step 7: Test the Application

### 7.1 Test Admin Login
1. Open the app on your device/emulator
2. Click **"Login"**
3. Use these credentials:
   - **Username:** `admin`
   - **Password:** `admin123`
4. You should be redirected to the admin dashboard

### 7.2 Test Customer Registration
1. Go back to login screen
2. Click **"Sign Up"**
3. Fill in the registration form:
   - Phone number, email, name, address
   - Create a password
4. Complete the signup process
5. Login with your new customer account

### 7.3 Test Basic Functionality
1. **Browse Products:** Check if products display correctly
2. **Add to Cart:** Try adding items to cart
3. **Navigation:** Test the drawer menu navigation
4. **Chat:** Try the customer support chat

---

## 🔧 Step 8: Troubleshooting Common Issues

### Issue 1: "Unable to resolve module" errors
**Solution:**
```bash
# Clear Metro cache
npx expo start --clear

# Or reset the project
npm run reset-project
```

### Issue 2: Database connection errors
**Solution:**
1. Check your `.env` files have correct Supabase credentials
2. Verify the database migration ran successfully
3. Check Supabase project is active and not paused

### Issue 3: App won't load on device
**Solution:**
1. Make sure your phone and computer are on the same WiFi network
2. Check firewall settings
3. Try using a different network or mobile hotspot

### Issue 4: Backend server won't start
**Solution:**
```bash
# Check if port 3000 is available
netstat -ano | findstr :3000

# Kill process using port 3000 if needed
# Then restart backend
cd backend && npm run dev
```

### Issue 5: Authentication not working
**Solution:**
1. Clear Expo secure store:
```bash
npx expo install expo-secure-store
```
2. Restart the app completely
3. Check JWT secret in backend `.env` file

---

## 📊 Step 9: Add Sample Data (Optional)

### Add Sample Products
1. Login as admin (`admin` / `admin123`)
2. Go to **"Products"** section
3. Click **"Add Product"**
4. Add sample LPG products:
   - Name: "Solane 11kg"
   - Weight: "11"
   - Price: "900"
   - Description: "Premium LPG cylinder"
   - Upload an image

### Add More Admin Users
```sql
-- Run this in Supabase SQL Editor
INSERT INTO admins (username, password_hash) VALUES
('admin2', '$2b$10$your-hashed-password-here');
```

---

## 🚀 Step 10: Production Deployment

### Deploy Backend
```bash
# Build for production
cd backend
npm run build

# Deploy to services like Railway, Render, or Heroku
# Update frontend .env with production API URL
```

### Build Mobile App
```bash
# Build for Android
npx expo build:android

# Build for iOS (requires Apple Developer account)
npx expo build:ios
```

---

## 📞 Support & Help

### Getting Help
1. **Check the logs:** Look for error messages in terminal
2. **Verify configurations:** Double-check all `.env` files
3. **Test connections:** Ensure Supabase is accessible
4. **Check versions:** Verify Node.js and npm versions

### Useful Commands
```bash
# Check Node.js version
node --version

# Check npm version
npm --version

# Check Expo CLI version
expo --version

# Clear all caches
npx expo start --clear
npm cache clean --force
```

### Common File Locations
- **Frontend config:** `CapstoneProject-main/.env`
- **Backend config:** `CapstoneProject-main/backend/.env`
- **Database schema:** `CapstoneProject-main/supabase-schema.sql`
- **App entry point:** `CapstoneProject-main/App.tsx`

---

## ✅ Success Checklist

- ✅ Project downloaded and extracted
- ✅ Dependencies installed successfully
- ✅ Supabase project created and configured
- ✅ Database migration completed
- ✅ Environment variables configured
- ✅ Backend server running on port 3000
- ✅ Frontend development server running
- ✅ App loads on device/emulator
- ✅ Admin login works (`admin` / `admin123`)
- ✅ Customer registration works
- ✅ Products display correctly
- ✅ Navigation works properly

**🎉 Congratulations! Your LPG E-commerce system is now fully set up and running!**

---

*Last updated: December 2024*
*For additional support, please check the main README.md file or create an issue on GitHub.*