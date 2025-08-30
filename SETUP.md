# 🚀 Complete Setup Guide - Green Hydrogen Subsidy System

This guide will walk you through setting up the complete Green Hydrogen Subsidy Management System on your local machine.

## 📋 Prerequisites Checklist

Before starting, ensure you have the following installed:

- [ ] **Python 3.9+** - [Download Python](https://www.python.org/downloads/)
- [ ] **Node.js 16+** - [Download Node.js](https://nodejs.org/)
- [ ] **MongoDB** - [Download MongoDB](https://www.mongodb.com/try/download/community)
- [ ] **Git** - [Download Git](https://git-scm.com/downloads)
- [ ] **Code Editor** - VS Code recommended

## 🗂️ Project Structure

```
Green-Hydrogen-Subsidy-/
├── backend/                 # Flask backend API
│   ├── app.py              # Main Flask application
│   ├── requirements.txt    # Python dependencies
│   ├── env.example        # Environment variables template
│   └── uploads/           # Document uploads directory
├── frontend/               # React frontend application
│   ├── src/                # Source code
│   ├── public/             # Public assets
│   ├── package.json        # Node.js dependencies
│   └── tailwind.config.js  # Tailwind CSS configuration
├── README.md               # Project overview
├── SETUP.md                # This setup guide
├── LICENSE                 # MIT License
└── .gitignore             # Git ignore rules
```

## 🔧 Step-by-Step Setup

### Step 1: Clone the Repository

```bash
# Clone the repository
git clone https://github.com/SmitKadia/Green-Hydrogen-Subsidy-.git

# Navigate to project directory
cd Green-Hydrogen-Subsidy-
```

### Step 2: Backend Setup

#### 2.1 Navigate to Backend Directory
```bash
cd backend
```

#### 2.2 Create Virtual Environment
```bash
# Create virtual environment
python -m venv .venv

# Activate virtual environment
# On Windows:
.venv\Scripts\activate

# On macOS/Linux:
source .venv/bin/activate
```

#### 2.3 Install Python Dependencies
```bash
# Upgrade pip
python -m pip install --upgrade pip

# Install requirements
pip install -r requirements.txt
```

#### 2.4 Configure Environment Variables
```bash
# Copy environment template
cp env.example .env

# Edit .env file with your configuration
# Use any text editor or:
# On Windows:
notepad .env

# On macOS/Linux:
nano .env
```

**Required Environment Variables:**
```env
MONGODB_URI=mongodb://localhost:27017/subsidy_system
JWT_SECRET_KEY=your-super-secret-jwt-key-here
ENCRYPTION_KEY=your-32-byte-encryption-key-here
FLASK_ENV=development
FLASK_DEBUG=1
```

**Generate Encryption Key:**
```python
# Run this in Python to generate a 32-byte key
import secrets
print(secrets.token_hex(32))
```

#### 2.5 Start MongoDB
```bash
# Start MongoDB service
# On Windows:
net start MongoDB

# On macOS:
brew services start mongodb-community

# On Linux:
sudo systemctl start mongod

# Verify MongoDB is running
mongo --version
```

#### 2.6 Start Backend Server
```bash
# Make sure virtual environment is activated
python app.py
```

**Expected Output:**
```
✅ Connected to MongoDB successfully!
🚀 Starting Automated Subsidy System...
✅ No admin required - system runs automatically!
🔍 KYC verification: Automatic based on data completeness
🔍 Subsidy approval: Automatic based on eligibility checks
🎯 System ready for automated operation
 * Running on http://127.0.0.1:5000
```

### Step 3: Frontend Setup

#### 3.1 Navigate to Frontend Directory
```bash
# Open new terminal and navigate to project root
cd Green-Hydrogen-Subsidy-
cd frontend
```

#### 3.2 Install Node.js Dependencies
```bash
# Install dependencies
npm install

# Verify installation
npm list --depth=0
```

#### 3.3 Start Frontend Development Server
```bash
npm start
```

**Expected Output:**
```
Compiled successfully!

You can now view subsidy-payout-frontend in the browser.

  Local:            http://localhost:3000
  On Your Network:  http://192.168.x.x:3000

Note that the development build is not optimized.
To create a production build, use npm run build.
```

## 🌐 Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000
- **MongoDB**: mongodb://localhost:27017

## 🧪 Test the System

### 1. Create a Test User
1. Navigate to http://localhost:3000
2. Click "Register" and create a test account
3. Verify email and login

### 2. Complete KYC
1. Go to KYC section
2. Upload test documents (Aadhaar, PAN, Bank Passbook, Address Proof)
3. Wait for automatic verification

### 3. Apply for Subsidy
1. Navigate to "Apply Subsidy"
2. Select a subsidy type
3. Fill out the application form
4. Submit and check the calculation bar

### 4. Admin Dashboard (Optional)
1. Manually update user role to 'admin' in MongoDB
2. Access /admin route to see government analytics

## 🔍 Troubleshooting

### Common Issues

#### Backend Issues

**MongoDB Connection Error:**
```bash
# Check if MongoDB is running
mongo --version

# Start MongoDB service
# Windows: net start MongoDB
# macOS: brew services start mongodb-community
# Linux: sudo systemctl start mongod
```

**Port Already in Use:**
```bash
# Check what's using port 5000
netstat -ano | findstr :5000

# Kill the process or change port in app.py
```

**Missing Dependencies:**
```bash
# Reinstall requirements
pip install -r requirements.txt --force-reinstall
```

#### Frontend Issues

**Node Modules Issues:**
```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

**Port Already in Use:**
```bash
# Check what's using port 3000
netstat -ano | findstr :3000

# Kill the process or change port
# Create .env file in frontend directory:
PORT=3001
```

### Debug Mode

**Backend Debug:**
```bash
# Set environment variable
set FLASK_DEBUG=1  # Windows
export FLASK_DEBUG=1  # macOS/Linux

# Start with debug
python app.py
```

**Frontend Debug:**
```bash
# Open browser developer tools
# Check Console tab for errors
# Check Network tab for API calls
```

## 📱 API Testing

### Test Backend Endpoints

**Health Check:**
```bash
curl http://localhost:5000/api/health
```

**User Registration:**
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"password123"}'
```

**Get Subsidy Stats:**
```bash
# First get JWT token from login
curl -X GET http://localhost:5000/api/subsidy/stats \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## 🚀 Production Deployment

### Backend Deployment
```bash
# Install production dependencies
pip install gunicorn

# Start with gunicorn
gunicorn -w 4 -b 0.0.0.0:5000 app:app

# Or use systemd service
sudo systemctl enable subsidy-backend
sudo systemctl start subsidy-backend
```

### Frontend Deployment
```bash
# Build production version
npm run build

# Serve with nginx
# Copy build/ folder to nginx html directory
```

### Environment Variables for Production
```env
FLASK_ENV=production
FLASK_DEBUG=0
MONGODB_URI=mongodb://production-mongo-uri
JWT_SECRET_KEY=production-secret-key
ENCRYPTION_KEY=production-encryption-key
```

## 📚 Additional Resources

- [Flask Documentation](https://flask.palletsprojects.com/)
- [React Documentation](https://reactjs.org/docs/)
- [MongoDB Documentation](https://docs.mongodb.com/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)

## 🆘 Getting Help

If you encounter issues:

1. **Check the logs** - Both backend and frontend provide detailed error messages
2. **Verify prerequisites** - Ensure all required software is installed
3. **Check environment variables** - Verify .env file configuration
4. **Create an issue** - Use the GitHub issues page
5. **Check troubleshooting section** - Common solutions above

## ✅ Setup Verification

After completing setup, verify:

- [ ] Backend server running on http://localhost:5000
- [ ] Frontend server running on http://localhost:3000
- [ ] MongoDB connection successful
- [ ] User registration working
- [ ] KYC upload functional
- [ ] Subsidy application form accessible
- [ ] Calculation bar displaying correctly

---

**🎉 Congratulations! Your Green Hydrogen Subsidy System is now running locally!**

**Next Steps:**
1. Explore the application features
2. Test different subsidy types
3. Check the admin dashboard
4. Customize for your specific needs
5. Deploy to production when ready
