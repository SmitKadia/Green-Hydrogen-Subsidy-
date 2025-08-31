# 🏛️ SubsidyPay - Government Subsidy Management System

A comprehensive web application for managing renewable energy subsidies, government certifications, and subsidy applications with integrated payment processing and verification systems.

## 🌟 Features

### **User Management**
- User registration and authentication
- KYC verification system
- Role-based access control (User, Government, Admin)
- Secure JWT authentication

### **Subsidy Management**
- Multiple subsidy types support:
  - 🏭 Hydrogen Plant Subsidies
  - ☀️ Solar Energy Projects
  - ⚡ EV Charging Infrastructure
  - ♻️ Waste to Energy Solutions
- Automated fee calculation
- Application tracking and status management
- Document upload and verification

### **Certificate Verification**
- Government certificate verification system
- Support for 20+ certificate types:
  - Environmental certificates (Pollution NOC, Environmental Clearance)
  - Energy certificates (Energy Clearance, Electrical Safety)
  - Business certificates (GST, MSME, Factory License)
  - Waste management certificates
- Real-time verification against master database

### **Government Panel**
- Comprehensive dashboard for government officials
- Application approval/rejection workflow
- System monitoring and analytics
- User management and oversight
- Certificate database management

### **Payment Integration**
- Razorpay payment gateway integration
- Automated fee calculation
- Payment verification and tracking
- Transaction history management

## 🚀 Technology Stack

### **Backend**
- **Python Flask** - Web framework
- **MongoDB** - NoSQL database
- **PyMongo** - MongoDB driver
- **JWT** - Authentication
- **bcrypt** - Password hashing
- **cryptography** - Data encryption

### **Frontend**
- **React.js** - User interface
- **Tailwind CSS** - Styling
- **Lucide React** - Icons
- **React Router** - Navigation
- **Axios** - HTTP client
- **React Hot Toast** - Notifications

### **Infrastructure**
- **MongoDB Atlas** - Cloud database
- **GitHub** - Version control
- **Responsive Design** - Mobile-first approach

## 📋 Prerequisites

- Python 3.8+
- Node.js 16+
- MongoDB 5.0+
- Git

## 🛠️ Installation

### **1. Clone the Repository**
```bash
git clone https://github.com/yourusername/subsidypay.git
cd subsidypay
```

### **2. Backend Setup**
```bash
# Navigate to backend directory
cd backend

# Create virtual environment
python -m venv .venv

# Activate virtual environment
# Windows
.venv\Scripts\activate
# Linux/Mac
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Set environment variables
export FLASK_APP=app.py
export FLASK_ENV=development
export MONGODB_URI=mongodb://localhost:27017/subsidy_system

# Run the application
python app.py
```

### **3. Frontend Setup**
```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start development server
npm start
```

### **4. Database Setup**
```bash
# MongoDB should be running on localhost:27017
# The application will automatically create collections and sample data
```

## 🔐 Default Login Credentials

### **Regular Users**
- **Jaimin Patel** (Sample Data)
  - Email: `jaimin@example.com`
  - Password: `jaimin123`
  - Role: User
  - KYC: Verified

### **Government Officials**
- **Government Official**
  - Email: `gov@subsidy.gov.in`
  - Password: `gov123456`
  - Role: Government
  - Access: Government Panel

### **Other Sample Users**
- **Rajesh Kumar**: `rajesh@example.com` / `rajesh123`
- **Priya Sharma**: `priya@example.com` / `priya123`
- **Amit Singh**: `amit@example.com` / `amit123`

## 📱 Application URLs

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000
- **Login**: http://localhost:3000/login
- **Dashboard**: http://localhost:3000/dashboard
- **Government Panel**: http://localhost:3000/government
- **Certificate Verification**: http://localhost:3000/certificates

## 🏗️ Project Structure

```
subsidypay/
├── backend/                 # Flask backend
│   ├── app.py             # Main application file
│   ├── requirements.txt   # Python dependencies
│   └── config.py          # Configuration settings
├── frontend/              # React frontend
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── contexts/      # React contexts
│   │   ├── services/      # API services
│   │   └── App.js         # Main app component
│   ├── package.json       # Node.js dependencies
│   └── public/            # Static files
├── .gitignore             # Git ignore file
└── README.md              # Project documentation
```

## 🔧 Configuration

### **Environment Variables**
Create a `.env` file in the backend directory:

```env
FLASK_APP=app.py
FLASK_ENV=development
MONGODB_URI=mongodb://localhost:27017/subsidy_system
JWT_SECRET_KEY=your-secret-key-here
RAZORPAY_KEY_ID=your-razorpay-key
RAZORPAY_KEY_SECRET=your-razorpay-secret
```

### **MongoDB Configuration**
- Database: `subsidy_system`
- Collections: `users`, `subsidies`, `certifications`, `payments`

## 📊 Sample Data

The application comes with comprehensive sample data including:
- 6+ sample users with different roles
- 6+ sample subsidy applications
- 20+ certificate types
- Sample government certificates
- Mock payment transactions

## 🧪 Testing

### **Backend Testing**
```bash
cd backend
python -m pytest tests/
```

### **Frontend Testing**
```bash
cd frontend
npm test
```

## 🚀 Deployment

### **Backend Deployment**
```bash
# Production
export FLASK_ENV=production
gunicorn -w 4 -b 0.0.0.0:5000 app:app
```

### **Frontend Deployment**
```bash
cd frontend
npm run build
# Deploy build/ folder to your hosting service
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
- Create an issue in the GitHub repository
- Contact: support@subsidypay.gov.in
- Documentation: [Wiki](https://github.com/yourusername/subsidypay/wiki)

## 🙏 Acknowledgments

- Government of India for renewable energy initiatives
- Open source community for amazing tools and libraries
- Contributors and developers who made this project possible

---

**Made with ❤️ for a Sustainable Future**

*This project is part of the Government of India's initiative to promote renewable energy adoption through streamlined subsidy management.*
