# 🌱 Green Hydrogen Subsidy Management System

A comprehensive, automated government subsidy management system for green energy projects including Hydrogen Plants, Solar Energy, EV Charging Infrastructure, and Waste-to-Energy projects.

## 🚀 Features

### ✨ Core Functionality
- **Automated KYC Verification** - AI-powered document validation and fraud detection
- **Smart Subsidy Application** - Unified form for multiple subsidy types
- **Address-Based Duplicate Detection** - Prevents fraud through location analysis
- **Real-time Calculation Bar** - Shows total subsidies received by users
- **Admin Dashboard** - Comprehensive government subsidy analysis and monitoring

### 🏭 Supported Subsidy Types
1. **Hydrogen Plant Subsidy** - Up to ₹1 Crore with green energy bonuses
2. **Solar Energy Subsidy** - Up to ₹5 Lakhs for various solar projects
3. **EV Charging Infrastructure** - Up to ₹3 Lakhs for charging stations
4. **Waste to Energy** - Up to ₹8 Lakhs for waste processing plants

### 🔒 Security Features
- JWT-based authentication
- Encrypted sensitive data storage
- Role-based access control (User/Admin)
- Address similarity detection (70% threshold)
- Contract period validation (2-3 years)

### 📊 Analytics & Reporting
- User subsidy statistics dashboard
- Government subsidy distribution analysis
- Monthly trends and patterns
- Top beneficiaries tracking
- Address duplicate prevention metrics

## 🛠️ Technology Stack

### Backend
- **Python 3.9+** with Flask framework
- **MongoDB** for data storage
- **Flask-JWT-Extended** for authentication
- **Flask-CORS** for cross-origin requests
- **Cryptography** for data encryption
- **PyMongo** for database operations

### Frontend
- **React 18** with modern hooks
- **Tailwind CSS** for responsive design
- **React Router** for navigation
- **Axios** for API communication
- **Lucide React** for icons
- **React Hot Toast** for notifications

### Infrastructure
- **MongoDB** database
- **Virtual Environment** for Python dependencies
- **Node.js** for frontend development

## 📋 Prerequisites

Before running this application, make sure you have:

- **Python 3.9+** installed
- **Node.js 16+** and npm installed
- **MongoDB** running locally or accessible
- **Git** for version control

## 🚀 Quick Start

### 1. Clone the Repository
```bash
git clone https://github.com/SmitKadia/Green-Hydrogen-Subsidy-.git
cd Green-Hydrogen-Subsidy-
```

### 2. Backend Setup
```bash
# Navigate to backend directory
cd backend

# Create virtual environment
python -m venv .venv

# Activate virtual environment
# On Windows:
.venv\Scripts\activate
# On macOS/Linux:
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Set environment variables (create .env file)
cp env.example .env
# Edit .env with your configuration

# Start the backend server
python app.py
```

### 3. Frontend Setup
```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start the development server
npm start
```

### 4. Access the Application
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000

## 🔧 Configuration

### Environment Variables
Create a `.env` file in the backend directory:

```env
MONGODB_URI=mongodb://localhost:27017/subsidy_system
JWT_SECRET_KEY=your-secret-key-here
ENCRYPTION_KEY=your-32-byte-encryption-key
FLASK_ENV=development
```

### MongoDB Setup
1. Install MongoDB locally or use MongoDB Atlas
2. Create a database named `subsidy_system`
3. The application will automatically create required collections

## 📱 Application Structure

### Backend API Endpoints

#### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile

#### KYC Management
- `POST /api/kyc/upload` - Upload KYC documents
- `GET /api/kyc/status` - Check KYC status
- `POST /api/kyc/verify` - Verify KYC documents

#### Subsidy Management
- `POST /api/subsidy/apply` - Apply for subsidy
- `GET /api/subsidy/all` - Get all user subsidies
- `GET /api/subsidy/stats` - Get user subsidy statistics
- `GET /api/subsidy/types` - Get available subsidy types

#### Admin Endpoints
- `GET /api/admin/stats` - Get comprehensive admin statistics
- `GET /api/admin/users` - Get all users
- `GET /api/admin/subsidies` - Get all subsidies

### Frontend Components

#### Core Components
- **Dashboard** - User overview and quick actions
- **SubsidyForm** - Unified subsidy application form
- **SubsidySelection** - Choose subsidy type
- **KYCForm** - KYC verification form
- **AdminDashboard** - Government subsidy analysis

#### Features
- **Calculation Bar** - Real-time subsidy statistics
- **Address Duplicate Detection** - Fraud prevention
- **Responsive Design** - Mobile-friendly interface
- **Real-time Updates** - Live data synchronization

## 🔍 Key Features Explained

### 1. Automated KYC Verification
The system automatically validates uploaded documents:
- **Aadhaar Card** - Identity verification
- **PAN Card** - Tax identification
- **Bank Passbook** - Financial verification
- **Address Proof** - Location validation

### 2. Address-Based Duplicate Detection
Prevents fraud through intelligent analysis:
- **70% Similarity Threshold** - Detects similar addresses
- **Contract Period Validation** - Checks 2-3 year periods
- **Geographic Proximity** - Analyzes location patterns
- **Automatic Rejection** - Blocks duplicate applications

### 3. Real-time Calculation Bar
Shows users their total subsidy benefits:
- **Total Applications** - All submitted applications
- **Total Amount Received** - Sum of approved subsidies
- **Approved Subsidies** - Successfully processed applications
- **Pending Applications** - Under review applications

### 4. Admin Dashboard
Comprehensive government oversight:
- **Total Users** - Registered users count
- **Total Subsidies Distributed** - Government spending
- **Address Duplicates Prevented** - Fraud prevention metrics
- **Monthly Trends** - Distribution patterns
- **Top Beneficiaries** - Major subsidy recipients

## 📊 Database Schema

### Users Collection
```json
{
  "_id": "ObjectId",
  "name": "string",
  "email": "string",
  "phone": "string",
  "aadhaar": "encrypted_string",
  "pan": "encrypted_string",
  "address": "string",
  "kyc_status": "pending|verified|rejected",
  "role": "user|admin",
  "created_at": "datetime"
}
```

### Subsidies Collection
```json
{
  "_id": "ObjectId",
  "user_id": "ObjectId",
  "subsidy_type": "hydrogen_plant|solar_energy|ev_charging|waste_to_energy",
  "form_data": "object",
  "status": "pending|approved|rejected",
  "subsidy_amount": "number",
  "validation_score": "number",
  "applied_date": "datetime",
  "approved_date": "datetime"
}
```

## 🧪 Testing

### Backend Testing
```bash
cd backend
python -m pytest tests/
```

### Frontend Testing
```bash
cd frontend
npm test
```

## 🚀 Deployment

### Production Backend
```bash
# Install production dependencies
pip install gunicorn

# Start with gunicorn
gunicorn -w 4 -b 0.0.0.0:5000 app:app
```

### Production Frontend
```bash
# Build production version
npm run build

# Serve with nginx or similar
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👨‍💻 Author

**Smit Kadia**
- GitHub: [@SmitKadia](https://github.com/SmitKadia)
- Project: [Green Hydrogen Subsidy](https://github.com/SmitKadia/Green-Hydrogen-Subsidy-)

## 🙏 Acknowledgments

- Government subsidy schemes and policies
- Green energy initiatives and sustainability goals
- Modern web development technologies and frameworks
- Open source community contributions

## 📞 Support

For support and questions:
- Create an issue in the GitHub repository
- Contact: smit.kadia@example.com
- Documentation: [Wiki](https://github.com/SmitKadia/Green-Hydrogen-Subsidy-/wiki)

---

**⭐ Star this repository if you find it helpful!**

**🌱 Together, let's build a sustainable future with green energy subsidies!**
