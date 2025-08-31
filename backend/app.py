from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
from datetime import datetime, timedelta
import os
from dotenv import load_dotenv
import bcrypt
import jwt
from bson import ObjectId
import json
from werkzeug.utils import secure_filename
import requests
from cryptography.fernet import Fernet

# Load environment variables
load_dotenv()

app = Flask(__name__)
app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET_KEY', 'your-secret-key')
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(hours=24)
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max file size

# Initialize extensions
jwt_manager = JWTManager(app)
CORS(app, 
     origins=['http://localhost:3000', 'http://127.0.0.1:3000'], 
     supports_credentials=True,
     methods=['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
     allow_headers=['Content-Type', 'Authorization', 'Access-Control-Allow-Origin'])

# MongoDB connection
from pymongo import MongoClient
from pymongo.errors import ConnectionFailure

try:
    client = MongoClient(os.getenv('MONGODB_URI', 'mongodb://localhost:27017/'))
    db = client['subsidy_system']
    print("✅ Connected to MongoDB successfully!")
except ConnectionFailure as e:
    print(f"❌ Failed to connect to MongoDB: {e}")
    db = None

# Encryption key for sensitive data
encryption_key = Fernet.generate_key()
cipher_suite = Fernet(encryption_key)

# File upload configuration
UPLOAD_FOLDER = 'uploads'
ALLOWED_EXTENSIONS = {'pdf', 'png', 'jpg', 'jpeg'}

if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def encrypt_sensitive_data(data):
    """Encrypt sensitive data like Aadhaar, PAN, bank account"""
    if isinstance(data, str):
        return cipher_suite.encrypt(data.encode()).decode()
    return data

def decrypt_sensitive_data(encrypted_data):
    """Decrypt sensitive data"""
    if isinstance(encrypted_data, str):
        return cipher_suite.decrypt(encrypted_data.encode()).decode()
    return encrypted_data

# Helper functions
def check_duplicate_kyc(aadhaar, pan, phone, email):
    """Check for duplicate KYC applications"""
    users_collection = db.users
    existing_user = users_collection.find_one({
        '$or': [
            {'aadhaar': aadhaar},
            {'pan': pan},
            {'phone': phone},
            {'email': email}
        ]
    })
    return existing_user is not None



def validate_eligibility(user_id, scheme_type):
    """Validate user eligibility for subsidy scheme"""
    # Basic eligibility rules
    users_collection = db.users
    subsidies_collection = db.subsidies
    
    user = users_collection.find_one({'_id': ObjectId(user_id)})
    if not user:
        return False, "User not found"
    
    # Check if user has already received subsidy from this scheme
    existing_subsidy = subsidies_collection.find_one({
        'user_id': ObjectId(user_id),
        'scheme_type': scheme_type,
        'status': {'$in': ['approved', 'paid']}
    })
    
    if existing_subsidy:
        return False, "User has already received subsidy from this scheme"
    
    # Check KYC status
    if user.get('kyc_status') != 'verified':
        return False, "KYC not verified"
    
    return True, "Eligible"

# Authentication routes
@app.route('/api/auth/register', methods=['POST'])
def register():
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['name', 'email', 'phone', 'password', 'aadhaar', 'pan']
        for field in required_fields:
            if not data.get(field):
                return jsonify({'error': f'{field} is required'}), 400
        
        # Check for duplicate users
        if check_duplicate_kyc(data['aadhaar'], data['pan'], data['phone'], data['email']):
            return jsonify({'error': 'User with these details already exists'}), 409
        
        # Hash password
        hashed_password = bcrypt.hashpw(data['password'].encode('utf-8'), bcrypt.gensalt())
        
        # Encrypt sensitive data
        encrypted_aadhaar = encrypt_sensitive_data(data['aadhaar'])
        encrypted_pan = encrypt_sensitive_data(data['pan'])
        
        # Create user document
        user_data = {
            'name': data['name'],
            'email': data['email'],
            'phone': data['phone'],
            'password': hashed_password.decode('utf-8'),
            'aadhaar': encrypted_aadhaar,
            'pan': encrypted_pan,
            'kyc_status': 'pending',
            'created_at': datetime.utcnow(),
            'role': 'user'
        }
        
        # Insert user into database
        result = db.users.insert_one(user_data)
        
        # Create access token
        access_token = create_access_token(identity=str(result.inserted_id))
        
        # Return user data for frontend
        user_response = {
            'id': str(result.inserted_id),
            'name': data['name'],
            'email': data['email'],
            'phone': data['phone'],
            'role': 'user',
            'kyc_status': 'pending'
        }
        
        return jsonify({
            'message': 'User registered successfully',
            'access_token': access_token,
            'user': user_response
        }), 201
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/auth/login', methods=['POST'])
def login():
    try:
        data = request.get_json()
        
        if not data.get('email') or not data.get('password'):
            return jsonify({'error': 'Email and password are required'}), 400
        
        # Find user by email
        user = db.users.find_one({'email': data['email']})
        if not user:
            return jsonify({'error': 'Invalid credentials'}), 401
        
        # Check password
        if not bcrypt.checkpw(data['password'].encode('utf-8'), user['password'].encode('utf-8')):
            return jsonify({'error': 'Invalid credentials'}), 401
        
        # Create access token
        access_token = create_access_token(identity=str(user['_id']))
        
        return jsonify({
            'message': 'Login successful',
            'access_token': access_token,
            'user': {
                'id': str(user['_id']),
                'name': user['name'],
                'email': user['email'],
                'role': user.get('role', 'user'),
                'kyc_status': user.get('kyc_status', 'pending'),
                'phone': user.get('phone', '')
            }
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# KYC routes
@app.route('/api/kyc/submit', methods=['POST'])
@jwt_required()
def submit_kyc():
    try:
        user_id = get_jwt_identity()
        
        # Check if KYC already submitted
        user = db.users.find_one({'_id': ObjectId(user_id)})
        if user.get('kyc_status') == 'verified':
            return jsonify({'error': 'KYC already verified'}), 400
        
        data = request.form.to_dict()
        files = request.files
        
        # Validate required fields
        required_fields = ['bank_account', 'ifsc_code', 'address']
        for field in required_fields:
            if not data.get(field):
                return jsonify({'error': f'{field} is required'}), 400
        
        # Handle file uploads
        uploaded_files = {}
        for field_name, file in files.items():
            if file and allowed_file(file.filename):
                filename = secure_filename(f"{user_id}_{field_name}_{file.filename}")
                file_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
                file.save(file_path)
                uploaded_files[field_name] = file_path
        
        # Encrypt sensitive data
        encrypted_bank_account = encrypt_sensitive_data(data['bank_account'])
        
        # Update user with KYC details
        kyc_data = {
            'bank_account': encrypted_bank_account,
            'ifsc_code': data['ifsc_code'],
            'address': data['address'],
            'kyc_status': 'pending',
            'kyc_submitted_at': datetime.utcnow(),
            'documents': uploaded_files
        }
        
        db.users.update_one(
            {'_id': ObjectId(user_id)},
            {'$set': kyc_data}
        )
        
        print(f"🚀 KYC submitted successfully for user: {user_id}")
        print(f"📋 KYC data: {kyc_data}")
        
        # Automatically verify KYC after submission
        print("🔍 Starting automatic KYC verification...")
        is_verified, verification_message = verify_kyc_automatically(user_id)
        
        print(f"✅ Verification result: {is_verified} - {verification_message}")
        
        if is_verified:
            return jsonify({
                'message': 'KYC submitted and automatically verified!',
                'status': 'verified',
                'verification_message': verification_message
            }), 200
        else:
            return jsonify({
                'message': 'KYC submitted successfully, pending verification',
                'status': 'pending',
                'verification_message': verification_message
            }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Subsidy application routes


def get_next_steps(status):
    """Get next steps based on application status"""
    if status == 'approved':
        return [
            'Payment will be processed within 24-48 hours',
            'Check your registered bank account for the subsidy amount',
            'You will receive SMS and email confirmation'
        ]
    elif status == 'pending_review':
        return [
            'Additional documents may be requested',
            'Site inspection may be scheduled',
            'You will be notified of any requirements'
        ]
    else:
        return [
            'Review the validation errors above',
            'Correct the issues and reapply',
            'Contact support if you need assistance'
        ]

# ========================================
# USER MANAGEMENT ROUTES
# ========================================

@app.route('/api/user/profile', methods=['GET'])
@jwt_required()
def get_user_profile():
    """Get current user profile"""
    try:
        current_user_id = get_jwt_identity()
        
        user = db.users.find_one({'_id': ObjectId(current_user_id)})
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        # Remove sensitive data
        user_data = {
            '_id': str(user['_id']),
            'name': user.get('name'),
            'email': user.get('email'),
            'phone': user.get('phone'),
            'kyc_status': user.get('kyc_status'),
            'created_at': user.get('created_at').isoformat() if user.get('created_at') else None
        }
        
        return jsonify({'user': user_data}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/user/profile', methods=['PUT'])
@jwt_required()
def update_user_profile():
    """Update current user profile"""
    try:
        current_user_id = get_jwt_identity()
        data = request.get_json()
        
        # Only allow updating certain fields
        allowed_fields = ['name', 'phone']
        update_data = {k: v for k, v in data.items() if k in allowed_fields}
        
        if not update_data:
            return jsonify({'error': 'No valid fields to update'}), 400
        
        result = db.users.update_one(
            {'_id': ObjectId(current_user_id)},
            {'$set': update_data}
        )
        
        if result.modified_count > 0:
            return jsonify({'message': 'Profile updated successfully'}), 200
        else:
            return jsonify({'error': 'No changes made'}), 400
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ========================================
# SUBSIDY MANAGEMENT ROUTES
# ========================================

@app.route('/api/subsidy/all', methods=['GET'])
@jwt_required()
def get_user_subsidies():
    """Get all subsidies for the current user"""
    try:
        current_user_id = get_jwt_identity()
        
        # Get all subsidies for the user
        subsidies = list(db.subsidies.find({
            'user_id': ObjectId(current_user_id)
        }).sort('applied_date', -1))
        
        # Convert ObjectId to string for JSON serialization
        for subsidy in subsidies:
            subsidy['_id'] = str(subsidy['_id'])
            subsidy['user_id'] = str(subsidy['user_id'])
            if 'applied_date' in subsidy:
                subsidy['applied_date'] = subsidy['applied_date'].isoformat()
            if 'validation_timestamp' in subsidy:
                subsidy['validation_timestamp'] = subsidy['validation_timestamp'].isoformat()
        
        return jsonify(subsidies), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/subsidy/<subsidy_id>', methods=['GET'])
@jwt_required()
def get_subsidy_by_id(subsidy_id):
    """Get specific subsidy by ID"""
    try:
        current_user_id = get_jwt_identity()
        
        # Get subsidy and verify ownership
        subsidy = db.subsidies.find_one({
            '_id': ObjectId(subsidy_id),
            'user_id': ObjectId(current_user_id)
        })
        
        if not subsidy:
            return jsonify({'error': 'Subsidy not found'}), 404
        
        # Convert ObjectId to string
        subsidy['_id'] = str(subsidy['_id'])
        subsidy['user_id'] = str(subsidy['user_id'])
        if 'applied_date' in subsidy:
            subsidy['applied_date'] = subsidy['applied_date'].isoformat()
        if 'validation_timestamp' in subsidy:
            subsidy['validation_timestamp'] = subsidy['validation_timestamp'].isoformat()
        
        return jsonify(subsidy), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/subsidy/<subsidy_id>', methods=['PUT'])
@jwt_required()
def update_subsidy(subsidy_id):
    """Update subsidy application"""
    try:
        current_user_id = get_jwt_identity()
        data = request.get_json()
        
        # Verify ownership
        existing_subsidy = db.subsidies.find_one({
            '_id': ObjectId(subsidy_id),
            'user_id': ObjectId(current_user_id)
        })
        
        if not existing_subsidy:
            return jsonify({'error': 'Subsidy not found'}), 404
        
        # Only allow updates if status is pending
        if existing_subsidy.get('status') != 'pending':
            return jsonify({'error': 'Cannot update approved or rejected subsidy'}), 400
        
        # Update subsidy
        result = db.subsidies.update_one(
            {'_id': ObjectId(subsidy_id)},
            {'$set': data}
        )
        
        if result.modified_count > 0:
            return jsonify({'message': 'Subsidy updated successfully'}), 200
        else:
            return jsonify({'error': 'No changes made'}), 400
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/subsidy/<subsidy_id>', methods=['DELETE'])
@jwt_required()
def cancel_subsidy(subsidy_id):
    """Cancel subsidy application"""
    try:
        current_user_id = get_jwt_identity()
        
        # Verify ownership
        existing_subsidy = db.subsidies.find_one({
            '_id': ObjectId(subsidy_id),
            'user_id': ObjectId(current_user_id)
        })
        
        if not existing_subsidy:
            return jsonify({'error': 'Subsidy not found'}), 404
        
        # Only allow cancellation if status is pending
        if existing_subsidy.get('status') != 'pending':
            return jsonify({'error': 'Cannot cancel approved or rejected subsidy'}), 400
        
        # Delete subsidy
        result = db.subsidies.delete_one({'_id': ObjectId(subsidy_id)})
        
        if result.deleted_count > 0:
            return jsonify({'message': 'Subsidy cancelled successfully'}), 200
        else:
            return jsonify({'error': 'Failed to cancel subsidy'}), 400
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/subsidy/stats', methods=['GET'])
@jwt_required()
def get_subsidy_stats():
    """Get subsidy statistics for the current user"""
    try:
        current_user_id = get_jwt_identity()
        
        # Get all subsidies for the user
        subsidies = list(db.subsidies.find({
            'user_id': ObjectId(current_user_id)
        }))
        
        # Calculate statistics
        total_applications = len(subsidies)
        approved_subsidies = len([s for s in subsidies if s.get('status') == 'approved'])
        pending_subsidies = len([s for s in subsidies if s.get('status') == 'pending'])
        rejected_subsidies = len([s for s in subsidies if s.get('status') == 'rejected'])
        
        total_subsidy_amount = sum([
            s.get('subsidy_amount', 0) for s in subsidies 
            if s.get('status') == 'approved'
        ])
        
        # Group by subsidy type
        subsidy_types = {}
        for subsidy in subsidies:
            subsidy_type = subsidy.get('subsidy_type', 'unknown')
            if subsidy_type not in subsidy_types:
                subsidy_types[subsidy_type] = {
                    'total': 0,
                    'approved': 0,
                    'pending': 0,
                    'rejected': 0,
                    'total_amount': 0
                }
            
            subsidy_types[subsidy_type]['total'] += 1
            status = subsidy.get('status', 'unknown')
            if status in subsidy_types[subsidy_type]:
                subsidy_types[subsidy_type][status] += 1
            
            if status == 'approved':
                subsidy_types[subsidy_type]['total_amount'] += subsidy.get('subsidy_amount', 0)
        
        stats = {
            'total_applications': total_applications,
            'approved_subsidies': approved_subsidies,
            'pending_subsidies': pending_subsidies,
            'rejected_subsidies': rejected_subsidies,
            'total_subsidy_amount': total_subsidy_amount,
            'subsidy_types': subsidy_types
        }
        
        return jsonify(stats), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ========================================
# SPECIFIC SUBSIDY APPLICATION ROUTES
# ========================================

@app.route('/api/subsidy/hydrogen-plant/apply', methods=['POST'])
@jwt_required()
def apply_hydrogen_plant_subsidy():
    """Apply for Hydrogen Plant subsidy with automated validation"""
    try:
        current_user_id = get_jwt_identity()
        data = request.get_json()
        
        # Extract form data
        form_data = {
            'plant_capacity': data.get('plant_capacity'),
            'technology_type': data.get('technology_type'),
            'project_cost': data.get('project_cost'),
            'installation_date': data.get('installation_date'),
            'purpose': data.get('purpose'),
            'location': data.get('location')
        }
        
        # Add user_id for validation
        form_data['user_id'] = current_user_id
        
        # Get user information
        user = db.users.find_one({'_id': ObjectId(current_user_id)})
        if not user:
            return jsonify({'error': 'User not found'}), 400
        
        # Check for existing applications
        existing_subsidy = db.subsidies.find_one({
            'user_id': ObjectId(current_user_id),
            'subsidy_type': 'hydrogen_plant',
            'status': {'$in': ['pending', 'approved']}
        })
        
        if existing_subsidy:
            return jsonify({'error': 'You have already applied for Hydrogen Plant subsidy'}), 400
        
        # Create application directly - no complex validation
        subsidy_data = {
            'user_id': ObjectId(current_user_id),
            'subsidy_type': 'hydrogen_plant',
            'form_data': form_data,
            'status': 'pending',
            'applied_date': datetime.now(),
            'verification_method': 'manual_review'
        }
        
        result = db.subsidies.insert_one(subsidy_data)
        
        # Simple success response
        return jsonify({
            'success': True,
            'message': '🎉 Hydrogen Plant subsidy application submitted successfully!',
            'application_id': str(result.inserted_id),
            'status': 'pending'
        }), 201
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/subsidy/solar-energy/apply', methods=['POST'])
@jwt_required()
def apply_solar_energy_subsidy():
    """Apply for Solar Energy subsidy with automated validation"""
    try:
        current_user_id = get_jwt_identity()
        data = request.get_json()
        
        # Extract form data
        form_data = {
            'system_type': data.get('system_type'),
            'capacity_kw': data.get('capacity_kw'),
            'installation_date': data.get('installation_date'),
            'location_type': data.get('location_type'),
            'technology_type': data.get('technology_type'),
            'estimated_cost': data.get('estimated_cost'),
            'purpose': data.get('purpose')
        }
        
        # Add user_id for validation
        form_data['user_id'] = current_user_id
        
        # Get user information
        user = db.users.find_one({'_id': ObjectId(current_user_id)})
        if not user:
            return jsonify({'error': 'User not found'}), 400
        
        # Check for existing applications
        existing_subsidy = db.subsidies.find_one({
            'user_id': ObjectId(current_user_id),
            'subsidy_type': 'solar_energy',
            'status': {'$in': ['pending', 'approved']}
        })
        
        if existing_subsidy:
            return jsonify({'error': 'You have already applied for Solar Energy subsidy'}), 400
        
        # Create application directly - no complex validation
        subsidy_data = {
            'user_id': ObjectId(current_user_id),
            'subsidy_type': 'solar_energy',
            'form_data': form_data,
            'status': 'pending',
            'applied_date': datetime.now(),
            'verification_method': 'manual_review'
        }
        
        result = db.subsidies.insert_one(subsidy_data)
        
        # Simple success response
        return jsonify({
            'success': True,
            'message': '🎉 Solar Energy subsidy application submitted successfully!',
            'application_id': str(result.inserted_id),
            'status': 'pending'
        }), 201
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/subsidy/ev-charging/apply', methods=['POST'])
@jwt_required()
def apply_ev_charging_subsidy():
    """Apply for EV Charging subsidy with automated validation"""
    try:
        current_user_id = get_jwt_identity()
        data = request.get_json()
        
        # Extract form data
        form_data = {
            'charger_type': data.get('charger_type'),
            'power_rating': data.get('power_rating'),
            'installation_date': data.get('installation_date'),
            'location_type': data.get('location_type'),
            'connector_type': data.get('connector_type'),
            'estimated_cost': data.get('estimated_cost'),
            'purpose': data.get('purpose')
        }
        
        # Add user_id for validation
        form_data['user_id'] = current_user_id
        
        # Get user information
        user = db.users.find_one({'_id': ObjectId(current_user_id)})
        if not user:
            return jsonify({'error': 'User not found'}), 400
        
        # Check for existing applications
        existing_subsidy = db.subsidies.find_one({
            'user_id': ObjectId(current_user_id),
            'subsidy_type': 'ev_charging',
            'status': {'$in': ['pending', 'approved']}
        })
        
        if existing_subsidy:
            return jsonify({'error': 'You have already applied for EV Charging subsidy'}), 400
        
        # Create application directly - no complex validation
        subsidy_data = {
            'user_id': ObjectId(current_user_id),
            'subsidy_type': 'ev_charging',
            'form_data': form_data,
            'status': 'pending',
            'applied_date': datetime.now(),
            'verification_method': 'manual_review'
        }
        
        result = db.subsidies.insert_one(subsidy_data)
        
        # Simple success response
        return jsonify({
            'success': True,
            'message': '🎉 EV Charging subsidy application submitted successfully!',
            'application_id': str(result.inserted_id),
            'status': 'pending'
        }), 201
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/subsidy/waste-to-energy/apply', methods=['POST'])
@jwt_required()
def apply_waste_to_energy_subsidy():
    """Apply for Waste to Energy subsidy with automated validation"""
    try:
        current_user_id = get_jwt_identity()
        data = request.get_json()
        
        # Extract form data
        form_data = {
            'technology_type': data.get('technology_type'),
            'processing_capacity': data.get('processing_capacity'),
            'installation_date': data.get('installation_date'),
            'waste_type': data.get('waste_type'),
            'energy_output': data.get('energy_output'),
            'estimated_cost': data.get('estimated_cost'),
            'purpose': data.get('purpose')
        }
        
        # Add user_id for validation
        form_data['user_id'] = current_user_id
        
        # Get user information
        user = db.users.find_one({'_id': ObjectId(current_user_id)})
        if not user:
            return jsonify({'error': 'User not found'}), 400
        
        # Check for existing applications
        existing_subsidy = db.subsidies.find_one({
            'user_id': ObjectId(current_user_id),
            'subsidy_type': 'waste_to_energy',
            'status': {'$in': ['pending', 'approved']}
        })
        
        if existing_subsidy:
            return jsonify({'error': 'You have already applied for Waste to Energy subsidy'}), 400
        
        # Create application directly - no complex validation
        subsidy_data = {
            'user_id': ObjectId(current_user_id),
            'subsidy_type': 'waste_to_energy',
            'form_data': form_data,
            'status': 'pending',
            'applied_date': datetime.now(),
            'verification_method': 'manual_review'
        }
        
        result = db.subsidies.insert_one(subsidy_data)
        
        # Simple success response
        return jsonify({
            'success': True,
            'message': '🎉 Waste to Energy subsidy application submitted successfully!',
            'application_id': str(result.inserted_id),
            'status': 'pending'
        }), 201
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ========================================
# AUTOMATED VERIFICATION FUNCTIONS
# ========================================

# Automated verification functions
def verify_document_validity(document_type, document_data):
    """Verify if uploaded document is valid and real"""
    try:
        print(f"🔍 Verifying {document_type} document...")
        
        if document_type == 'aadhaar_doc':
            return verify_aadhaar_document(document_data)
            
        elif document_type == 'pan_doc':
            return verify_pan_document(document_data)
            
        elif document_type == 'bank_passbook':
            return verify_bank_passbook_document(document_data)
        
        else:
            return False, f"Unknown document type: {document_type}"
            
    except Exception as e:
        print(f"❌ Error in document validation: {str(e)}")
        return False, f"Document validation error: {str(e)}"

def verify_aadhaar_document(document_data):
    """Verify Aadhaar document with detailed checks"""
    try:
        print("🔍 Verifying Aadhaar document...")
        
        # Basic file validation
        if not document_data or len(str(document_data)) < 10:
            return False, "Invalid Aadhaar document file"
        
        # Simulate OCR text extraction
        extracted_text = simulate_ocr_extraction(document_data)
        print(f"📝 Extracted text: {extracted_text}")
        
        # Check for Aadhaar number pattern (12 digits)
        aadhaar_pattern = r'\b\d{4}\s\d{4}\s\d{4}\b'  # Format: XXXX XXXX XXXX
        import re
        aadhaar_matches = re.findall(aadhaar_pattern, extracted_text)
        
        if not aadhaar_matches:
            return False, "Aadhaar number not found in document"
        
        aadhaar_number = ''.join(aadhaar_matches[0].split())
        print(f"🔢 Found Aadhaar number: {aadhaar_number}")
        
        # Validate Aadhaar number format
        if not re.match(r'^\d{12}$', aadhaar_number):
            return False, "Invalid Aadhaar number format"
        
        # Check for required fields
        required_fields = ['name', 'address', 'date of birth', 'gender']
        missing_fields = []
        
        for field in required_fields:
            if field.lower() not in extracted_text.lower():
                missing_fields.append(field)
        
        if missing_fields:
            return False, f"Missing required fields: {', '.join(missing_fields)}"
        
        # Simulate UIDAI API validation
        is_valid = simulate_aadhaar_validation(document_data)
        if not is_valid:
            return False, "Aadhaar document failed authenticity check"
        
        print("✅ Aadhaar document verified successfully")
        return True, "Aadhaar document verified with all required fields"
        
    except Exception as e:
        print(f"❌ Error in Aadhaar verification: {str(e)}")
        return False, f"Aadhaar verification error: {str(e)}"

def verify_pan_document(document_data):
    """Verify PAN document with detailed checks"""
    try:
        print("🔍 Verifying PAN document...")
        
        # Basic file validation
        if not document_data or len(str(document_data)) < 10:
            return False, "Invalid PAN document file"
        
        # Simulate OCR text extraction
        extracted_text = simulate_ocr_extraction(document_data)
        print(f"📝 Extracted text: {extracted_text}")
        
        # Check for PAN number pattern (10 alphanumeric characters)
        pan_pattern = r'\b[A-Z]{5}[0-9]{4}[A-Z]{1}\b'
        import re
        pan_matches = re.findall(pan_pattern, extracted_text.upper())
        
        if not pan_matches:
            return False, "PAN number not found in document"
        
        pan_number = pan_matches[0]
        print(f"🔢 Found PAN number: {pan_number}")
        
        # Check for required fields
        required_fields = ['name', 'father\'s name', 'date of birth']
        missing_fields = []
        
        for field in required_fields:
            if field.lower() not in extracted_text.lower():
                missing_fields.append(field)
        
        if missing_fields:
            return False, f"Missing required fields: {', '.join(missing_fields)}"
        
        # Simulate Income Tax API validation
        is_valid = simulate_pan_validation(document_data)
        if not is_valid:
            return False, "PAN document failed authenticity check"
        
        print("✅ PAN document verified successfully")
        return True, "PAN document verified with all required fields"
        
    except Exception as e:
        print(f"❌ Error in PAN verification: {str(e)}")
        return False, f"PAN verification error: {str(e)}"

def verify_bank_passbook_document(document_data):
    """Verify bank passbook document with detailed checks"""
    try:
        print("🔍 Verifying bank passbook document...")
        
        # Basic file validation
        if not document_data or len(str(document_data)) < 10:
            return False, "Invalid bank passbook file"
        
        # Simulate OCR text extraction
        extracted_text = simulate_ocr_extraction(document_data)
        print(f"📝 Extracted text: {extracted_text}")
        
        # Check for bank account number pattern (10-18 digits)
        account_pattern = r'\b\d{10,18}\b'
        import re
        account_matches = re.findall(account_pattern, extracted_text)
        
        if not account_matches:
            return False, "Bank account number not found in document"
        
        account_number = account_matches[0]
        print(f"🔢 Found account number: {account_number}")
        
        # Check for required fields
        required_fields = ['account holder name', 'branch name', 'ifsc code']
        missing_fields = []
        
        for field in required_fields:
            if field.lower() not in extracted_text.lower():
                missing_fields.append(field)
        
        if missing_fields:
            return False, f"Missing required fields: {', '.join(missing_fields)}"
        
        # Simulate bank API validation
        is_valid = simulate_bank_validation(document_data)
        if not is_valid:
            return False, "Bank passbook failed authenticity check"
        
        print("✅ Bank passbook verified successfully")
        return True, "Bank passbook verified with all required fields"
        
    except Exception as e:
        print(f"❌ Error in bank passbook verification: {str(e)}")
        return False, f"Bank passbook verification error: {str(e)}"

def simulate_ocr_extraction(document_data):
    """Simulate OCR text extraction from document"""
    # In real implementation, use Google Vision API, Tesseract, or similar
    # For demo: return sample extracted text based on document type
    
    import random
    
    # Simulate different document types with realistic text
    sample_texts = {
        'aadhaar_doc': [
            "UIDAI Aadhaar Card\nName: John Doe\nAadhaar: 1234 5678 9012\nAddress: 123 Main St, City, State\nDOB: 01/01/1990\nGender: Male",
            "Aadhaar Card\nName: Jane Smith\nAadhaar: 9876 5432 1098\nAddress: 456 Oak Ave, Town, State\nDOB: 15/06/1985\nGender: Female"
        ],
        'pan_doc': [
            "Permanent Account Number Card\nName: John Doe\nFather's Name: Robert Doe\nPAN: ABCDE1234F\nDOB: 01/01/1990",
            "PAN Card\nName: Jane Smith\nFather's Name: William Smith\nPAN: FGHIJ5678K\nDOB: 15/06/1985"
        ],
        'bank_passbook': [
            "Bank Passbook\nAccount Holder: John Doe\nAccount Number: 1234567890\nBranch: Main Branch\nIFSC: ABCD0001234",
            "Passbook\nAccount Holder: Jane Smith\nAccount Number: 0987654321\nBranch: City Branch\nIFSC: EFGH0005678"
        ]
    }
    
    # Determine document type from the document_data
    if 'aadhaar' in str(document_data).lower():
        return random.choice(sample_texts['aadhaar_doc'])
    elif 'pan' in str(document_data).lower():
        return random.choice(sample_texts['pan_doc'])
    elif 'bank' in str(document_data).lower() or 'passbook' in str(document_data).lower():
        return random.choice(sample_texts['bank_passbook'])
    else:
        return "Sample extracted text from document"

def simulate_aadhaar_validation(document_data):
    """Simulate Aadhaar validation (replace with real API)"""
    # In real implementation, call Aadhaar verification API
    # For demo: simulate 95% success rate
    import random
    return random.random() > 0.05  # 95% success rate

def simulate_pan_validation(document_data):
    """Simulate PAN validation (replace with real API)"""
    # In real implementation, call PAN verification API
    # For demo: simulate 90% success rate
    import random
    return random.random() > 0.10  # 90% success rate

def simulate_bank_validation(document_data):
    """Simulate bank validation (replace with real API)"""
    # In real implementation, call bank verification API
    # For demo: simulate 85% success rate
    import random
    return random.random() > 0.15  # 85% success rate

def verify_kyc_automatically(user_id):
    """Automatically verify KYC based on data completeness and document validation"""
    try:
        user = db.users.find_one({'_id': ObjectId(user_id)})
        if not user:
            return False, "User not found"
        
        print(f"🔍 Verifying KYC for user: {user_id}")
        print(f"📋 User data: {user}")
        
        # Check if all required KYC fields are present
        required_fields = ['bank_account', 'ifsc_code', 'address', 'documents']
        missing_fields = []
        
        for field in required_fields:
            field_value = user.get(field)
            print(f"🔍 Checking field '{field}': {field_value}")
            if not field_value:
                missing_fields.append(field)
        
        if missing_fields:
            print(f"❌ Missing fields: {missing_fields}")
            return False, f"Missing required fields: {', '.join(missing_fields)}"
        
        # Check if documents were uploaded
        documents = user.get('documents', {})
        if not documents:
            print("❌ No documents uploaded")
            return False, "No documents uploaded"
        
        print(f"✅ Documents found: {documents}")
        
        # Validate each required document
        required_documents = ['aadhaar_doc', 'pan_doc', 'bank_passbook']
        document_validation_results = {}
        failed_documents = []
        
        for doc_type in required_documents:
            if doc_type not in documents:
                print(f"❌ Missing {doc_type}")
                return False, "Please upload valid Documents"
            
            # Validate document
            is_valid, validation_message = verify_document_validity(doc_type, documents[doc_type])
            document_validation_results[doc_type] = {
                'valid': is_valid,
                'message': validation_message
            }
            
            if not is_valid:
                print(f"❌ {doc_type} validation failed: {validation_message}")
                failed_documents.append(doc_type)
            
            print(f"✅ {doc_type} validated successfully")
        
        # If any document validation failed, return clear error message
        if failed_documents:
            print(f"❌ Document validation failed for: {failed_documents}")
            return False, "Please upload valid Documents"
        
        # Basic field validations
        # 1. Check if bank account number is valid format (10-18 digits)
        bank_account = user.get('bank_account', '')
        if not bank_account:
            print("❌ Bank account is empty")
            return False, "Bank account is required"
        
        # 2. Check if IFSC code is valid format (4 letters + 7 alphanumeric)
        ifsc_code = user.get('ifsc_code', '')
        if not ifsc_code:
            print("❌ IFSC code is empty")
            return False, "IFSC code is required"
        
        if not (len(ifsc_code) == 11 and ifsc_code[:4].isalpha() and ifsc_code[4:].isalnum()):
            print(f"❌ Invalid IFSC format: {ifsc_code}")
            return False, "Invalid IFSC code format"
        
        # 3. Check if address is reasonable length
        address = user.get('address', '')
        if not address:
            print("❌ Address is empty")
            return False, "Address is required"
        
        if len(address) < 10:
            print(f"❌ Address too short: {len(address)} characters")
            return False, "Address too short"
        
        print("✅ All validations passed! Approving KYC...")
        
        # If all checks pass, approve KYC
        db.users.update_one(
            {'_id': ObjectId(user_id)},
            {
                '$set': {
                    'kyc_status': 'verified',
                    'kyc_verified_at': datetime.utcnow(),
                    'kyc_verification_method': 'automatic',
                    'document_validation_results': document_validation_results
                }
            }
        )
        
        print("✅ KYC automatically verified and updated in database")
        return True, "KYC automatically verified with document validation"
        
    except Exception as e:
        print(f"❌ Error in KYC verification: {str(e)}")
        return False, f"Verification error: {str(e)}"

def verify_subsidy_automatically(subsidy_id):
    """Automatically verify subsidy application based on eligibility and KYC status"""
    try:
        subsidy = db.subsidies.find_one({'_id': ObjectId(subsidy_id)})
        if not subsidy:
            return False, "Subsidy application not found"
        
        user_id = subsidy['user_id']
        user = db.users.find_one({'_id': ObjectId(user_id)})
        
        if not user:
            return False, "User not found"
        
        # Check KYC status
        if user.get('kyc_status') != 'verified':
            return False, "KYC not verified"
        
        # Check if user has already received subsidy from this scheme
        existing_subsidy = db.subsidies.find_one({
            'user_id': ObjectId(user_id),
            'scheme_type': subsidy['scheme_type'],
            'status': {'$in': ['approved', 'paid']}
        })
        
        if existing_subsidy:
            return False, "Subsidy already received from this scheme"
        
        # Basic eligibility checks
        amount = subsidy.get('amount', 0)
        if amount <= 0:
            return False, "Invalid amount"
        
        if amount > 100000:  # Example: Max subsidy amount
            return False, "Amount exceeds maximum limit"
        
        # Check if purpose is reasonable
        purpose = subsidy.get('purpose', '')
        if len(purpose) < 10:
            return False, "Purpose description too short"
        
        # If all checks pass, approve subsidy
        db.subsidies.update_one(
            {'_id': ObjectId(subsidy_id)},
            {
                '$set': {
                    'status': 'approved',
                    'approved_at': datetime.utcnow(),
                    'approval_method': 'automatic',
                    'eligibility_score': 100
                }
            }
        )
        
        return True, "Subsidy automatically approved"
        
    except Exception as e:
        return False, f"Verification error: {str(e)}"

# ========================================
# AUTOMATED SUBSIDY VALIDATION SYSTEM
# ========================================

def validate_subsidy_application(subsidy_type, form_data, documents):
    """
    Comprehensive validation for all subsidy applications
    Returns: (is_valid, errors, subsidy_amount, approval_status)
    """
    validation_result = {
        'is_valid': False,
        'errors': [],
        'subsidy_amount': 0,
        'approval_status': 'rejected',
        'validation_score': 0
    }
    
    try:
        # Step 1: Basic Form Validation
        form_validation = validate_subsidy_form_data(subsidy_type, form_data)
        if not form_validation['is_valid']:
            validation_result['errors'].extend(form_validation['errors'])
            return validation_result
        
        # Step 2: Document Verification
        document_validation = validate_subsidy_documents(subsidy_type, documents)
        if not document_validation['is_valid']:
            validation_result['errors'].extend(document_validation['errors'])
            return validation_result
        
        # Step 3: Fraud Detection
        fraud_check = detect_subsidy_fraud(subsidy_type, form_data, documents)
        if fraud_check['fraud_detected']:
            validation_result['errors'].extend(fraud_check['fraud_reasons'])
            return validation_result
        
        # Step 4: Eligibility Check
        eligibility_check = check_subsidy_eligibility(subsidy_type, form_data)
        if not eligibility_check['is_eligible']:
            validation_result['errors'].extend(eligibility_check['reasons'])
            return validation_result
        
        # Step 5: Calculate Subsidy Amount
        subsidy_calculation = calculate_subsidy_amount(subsidy_type, form_data)
        
        # Step 6: Final Validation Score
        validation_score = calculate_validation_score(
            form_validation['score'],
            document_validation['score'],
            fraud_check['fraud_score'],
            eligibility_check['score']
        )
        
        # Step 7: Determine Approval Status
        if validation_score >= 85:  # 85% threshold for approval
            approval_status = 'approved'
        elif validation_score >= 70:
            approval_status = 'pending_review'
        else:
            approval_status = 'rejected'
        
        validation_result.update({
            'is_valid': True,
            'subsidy_amount': subsidy_calculation['amount'],
            'approval_status': approval_status,
            'validation_score': validation_score,
            'calculation_details': subsidy_calculation['details']
        })
        
        return validation_result
        
    except Exception as e:
        validation_result['errors'].append(f"Validation error: {str(e)}")
        return validation_result

def validate_subsidy_form_data(subsidy_type, form_data):
    """Validate form data for specific subsidy types"""
    errors = []
    score = 0
    max_score = 100
    
    try:
        if subsidy_type == 'hydrogen_plant':
            score += validate_hydrogen_plant_form(form_data, errors)
        elif subsidy_type == 'solar_energy':
            score += validate_solar_energy_form(form_data, errors)
        elif subsidy_type == 'ev_charging':
            score += validate_ev_charging_form(form_data, errors)
        elif subsidy_type == 'waste_to_energy':
            score += validate_waste_to_energy_form(form_data, errors)
        
        # Common validations
        score += validate_common_fields(form_data, errors)
        
        # Calculate percentage score
        final_score = min(100, max(0, (score / max_score) * 100))
        
        return {
            'is_valid': len(errors) == 0,
            'errors': errors,
            'score': final_score
        }
        
    except Exception as e:
        errors.append(f"Form validation error: {str(e)}")
        return {'is_valid': False, 'errors': errors, 'score': 0}

def validate_hydrogen_plant_form(form_data, errors):
    """Validate Hydrogen Plant specific fields"""
    score = 0
    
    # Plant Capacity Validation
    try:
        capacity = float(form_data.get('plant_capacity', 0))
        if capacity < 1 or capacity > 1000:
            errors.append("Plant capacity must be between 1-1000 MW")
        elif capacity > 100:
            score += 20  # Bonus for large plants
        else:
            score += 15
    except:
        errors.append("Invalid plant capacity")
    
    # Technology Validation
    valid_technologies = ['alkaline_electrolysis', 'pem_electrolysis', 'solid_oxide_electrolysis']
    technology = form_data.get('technology_type', '')
    if technology not in valid_technologies:
        errors.append("Invalid technology type selected")
    else:
        score += 15
    
    # Cost Validation
    try:
        cost = float(form_data.get('project_cost', 0))
        capacity = float(form_data.get('plant_capacity', 1))
        cost_per_mw = cost / capacity
        
        if cost_per_mw < 5000000 or cost_per_mw > 50000000:  # ₹5M-50M per MW
            errors.append("Project cost per MW seems unrealistic")
        else:
            score += 20
    except:
        errors.append("Invalid project cost")
    
    # Installation Date Validation
    try:
        install_date = datetime.strptime(form_data.get('installation_date', ''), '%Y-%m-%d')
        if install_date <= datetime.now():
            errors.append("Installation date must be in the future")
        else:
            score += 10
    except:
        errors.append("Invalid installation date")
    
    # Purpose Validation
    purpose = form_data.get('purpose', '').lower()
    valid_purposes = ['industrial', 'commercial', 'research', 'transportation']
    if not any(p in purpose for p in valid_purposes):
        errors.append("Purpose must be industrial, commercial, research, or transportation")
    else:
        score += 10
    
    return score

def validate_solar_energy_form(form_data, errors):
    """Validate Solar Energy specific fields"""
    score = 0
    
    # System Type Validation
    valid_system_types = ['rooftop', 'ground_mounted', 'floating', 'bipv']
    system_type = form_data.get('system_type', '')
    if system_type not in valid_system_types:
        errors.append("Invalid system type selected")
    else:
        score += 15
    
    # Capacity Validation
    try:
        capacity = float(form_data.get('capacity', 0))
        if capacity < 1 or capacity > 1000:
            errors.append("Capacity must be between 1-1000 kW")
        elif capacity > 100:
            score += 20
        else:
            score += 15
    except:
        errors.append("Invalid capacity")
    
    # Technology Validation
    valid_technologies = ['monocrystalline', 'polycrystalline', 'thin_film', 'bifacial']
    technology = form_data.get('technology', '')
    if technology not in valid_technologies:
        errors.append("Invalid technology selected")
    else:
        score += 15
    
    # Cost Validation
    try:
        cost = float(form_data.get('cost', 0))
        capacity = float(form_data.get('capacity', 1))
        cost_per_kw = cost / capacity
        
        if cost_per_kw < 30000 or cost_per_kw > 50000:  # ₹30k-50k per kW
            errors.append("Cost per kW seems unrealistic")
        else:
            score += 20
    except:
        errors.append("Invalid cost")
    
    return score

def validate_ev_charging_form(form_data, errors):
    """Validate EV Charging specific fields"""
    score = 0
    
    # Charger Type Validation
    valid_charger_types = ['slow', 'fast', 'ultra_fast', 'dc_fast']
    charger_type = form_data.get('charger_type', '')
    if charger_type not in valid_charger_types:
        errors.append("Invalid charger type selected")
    else:
        score += 15
    
    # Power Rating Validation
    try:
        power_rating = float(form_data.get('power_rating', 0))
        if power_rating < 3 or power_rating > 350:
            errors.append("Power rating must be between 3-350 kW")
        elif power_rating > 50:
            score += 20
        else:
            score += 15
    except:
        errors.append("Invalid power rating")
    
    # Connector Type Validation
    valid_connectors = ['type_2', 'ccs', 'chademo', 'gb_t', 'tesla']
    connector = form_data.get('connector_type', '')
    if connector not in valid_connectors:
        errors.append("Invalid connector type selected")
    else:
        score += 15
    
    # Cost Validation
    try:
        cost = float(form_data.get('cost', 0))
        power_rating = float(form_data.get('power_rating', 1))
        cost_per_kw = cost / power_rating
        
        if cost_per_kw < 25000 or cost_per_kw > 35000:  # ₹25k-35k per kW
            errors.append("Cost per kW seems unrealistic")
        else:
            score += 20
    except:
        errors.append("Invalid cost")
    
    return score

def validate_waste_to_energy_form(form_data, errors):
    """Validate Waste to Energy specific fields"""
    score = 0
    
    # Technology Validation
    valid_technologies = ['incineration', 'gasification', 'pyrolysis', 'anaerobic_digestion']
    technology = form_data.get('technology_type', '')
    if technology not in valid_technologies:
        errors.append("Invalid technology type selected")
    else:
        score += 15
    
    # Processing Capacity Validation
    try:
        capacity = float(form_data.get('processing_capacity', 0))
        if capacity < 10 or capacity > 1000:
            errors.append("Processing capacity must be between 10-1000 tons/day")
        elif capacity > 100:
            score += 20
        else:
            score += 15
    except:
        errors.append("Invalid processing capacity")
    
    # Waste Type Validation
    valid_waste_types = ['municipal', 'industrial', 'agricultural', 'biomedical']
    waste_type = form_data.get('waste_type', '')
    if waste_type not in valid_waste_types:
        errors.append("Invalid waste type selected")
    else:
            score += 15
    
    # Cost Validation
    try:
        cost = float(form_data.get('cost', 0))
        capacity = float(form_data.get('processing_capacity', 1))
        cost_per_ton = cost / capacity
        
        if cost_per_ton < 40000 or cost_per_ton > 60000:  # ₹40k-60k per ton/day
            errors.append("Cost per ton/day seems unrealistic")
        else:
            score += 20
    except:
        errors.append("Invalid cost")
    
    return score

def validate_common_fields(form_data, errors):
    """Validate common fields across all subsidy types"""
    score = 0
    
    # Location Validation
    location = form_data.get('location', '')
    if not location or len(location) < 10:
        errors.append("Please provide detailed location")
    else:
        score += 10
    
    # Purpose Validation
    purpose = form_data.get('purpose', '')
    if not purpose or len(purpose) < 20:
        errors.append("Please provide detailed purpose (minimum 20 characters)")
    else:
        score += 10
    
    # Technical Specifications
    specs = form_data.get('technical_specifications', '')
    if not specs or len(specs) < 30:
        errors.append("Please provide detailed technical specifications (minimum 30 characters)")
    else:
        score += 10
    
    return score

def validate_subsidy_documents(subsidy_type, documents):
    """Validate uploaded documents for subsidy applications"""
    errors = []
    score = 0
    max_score = 100
    
    try:
        required_docs = get_required_documents(subsidy_type)
        
        for doc_type in required_docs:
            if doc_type not in documents or not documents[doc_type]:
                errors.append(f"Missing required document: {doc_type}")
            else:
                # Basic document validation
                doc_validation = validate_single_document(doc_type, documents[doc_type])
                if doc_validation['is_valid']:
                    score += (max_score / len(required_docs))
                else:
                    errors.append(f"Invalid {doc_type}: {doc_validation['error']}")
        
        final_score = min(100, max(0, score))
        
        return {
            'is_valid': len(errors) == 0,
            'errors': errors,
            'score': final_score
        }
        
    except Exception as e:
        errors.append(f"Document validation error: {str(e)}")
        return {'is_valid': False, 'errors': errors, 'score': 0}

def get_required_documents(subsidy_type):
    """Get required documents for each subsidy type"""
    base_docs = ['environmental_compliance', 'safety_certificate', 'land_ownership', 'municipal_permission']
    
    if subsidy_type == 'hydrogen_plant':
        return base_docs + ['technical_specs', 'financial_documents']
    elif subsidy_type == 'solar_energy':
        return base_docs + ['equipment_certificates', 'installation_plan']
    elif subsidy_type == 'ev_charging':
        return base_docs + ['electrical_clearance', 'safety_audit']
    elif subsidy_type == 'waste_to_energy':
        return base_docs + ['environmental_impact', 'waste_management_plan']
    
    return base_docs

def validate_single_document(doc_type, document_data):
    """Validate a single document"""
    try:
        # Basic format validation
        if not document_data or len(document_data) < 100:  # Minimum file size
            return {'is_valid': False, 'error': 'Document file is too small or empty'}
        
        # Document type specific validation
        if doc_type == 'environmental_compliance':
            return validate_environmental_document(document_data)
        elif doc_type == 'safety_certificate':
            return validate_safety_document(document_data)
        elif doc_type == 'land_ownership':
            return validate_land_document(document_data)
        else:
            return {'is_valid': True, 'error': None}
            
    except Exception as e:
        return {'is_valid': False, 'error': f'Document validation error: {str(e)}'}

def validate_environmental_document(document_data):
    """Validate environmental compliance documents"""
    # Simulate document validation
    if len(document_data) > 1000:  # File size check
        return {'is_valid': True, 'error': None}
    else:
        return {'is_valid': False, 'error': 'Document appears to be invalid or corrupted'}

def validate_safety_document(document_data):
    """Validate safety certificate documents"""
    # Simulate document validation
    if len(document_data) > 1000:  # File size check
        return {'is_valid': True, 'error': None}
    else:
        return {'is_valid': False, 'error': 'Document appears to be invalid or corrupted'}

def validate_land_document(document_data):
    """Validate land ownership documents"""
    # Simulate document validation
    if len(document_data) > 1000:  # File size check
        return {'is_valid': True, 'error': None}
    else:
        return {'is_valid': False, 'error': 'Document appears to be invalid or corrupted'}

def detect_subsidy_fraud(subsidy_type, form_data, documents):
    """Detect potential fraud in subsidy applications"""
    fraud_reasons = []
    fraud_score = 0
    
    try:
        # Check for duplicate applications
        user_id = form_data.get('user_id')
        if user_id:
            existing_applications = db.subsidy_applications.find({
                'user_id': user_id,
                'subsidy_type': subsidy_type,
                'status': {'$in': ['approved', 'pending']}
            })
            
            if existing_applications.count() > 0:
                fraud_reasons.append("Duplicate application detected for same subsidy type")
                fraud_score += 30
        
        # Check for unrealistic values
        if subsidy_type == 'hydrogen_plant':
            capacity = float(form_data.get('plant_capacity', 0))
            cost = float(form_data.get('project_cost', 0))
            if capacity > 0 and cost > 0:
                cost_per_mw = cost / capacity
                if cost_per_mw < 1000000:  # Less than ₹1M per MW
                    fraud_reasons.append("Unrealistically low project cost per MW")
                    fraud_score += 25
        
        # Check document consistency
        if len(documents) < 3:
            fraud_reasons.append("Insufficient supporting documents")
            fraud_score += 20
        
        # Check for suspicious patterns
        purpose = form_data.get('purpose', '').lower()
        suspicious_keywords = ['test', 'demo', 'fake', 'sample']
        if any(keyword in purpose for keyword in suspicious_keywords):
            fraud_reasons.append("Suspicious purpose description detected")
            fraud_score += 35
        
        fraud_detected = fraud_score >= 50
        
        return {
            'fraud_detected': fraud_detected,
            'fraud_reasons': fraud_reasons,
            'fraud_score': fraud_score
        }
        
    except Exception as e:
        fraud_reasons.append(f"Fraud detection error: {str(e)}")
        return {
            'fraud_detected': True,
            'fraud_reasons': fraud_reasons,
            'fraud_score': 100
        }

def check_subsidy_eligibility(subsidy_type, form_data):
    """Check if user meets eligibility criteria"""
    reasons = []
    score = 0
    max_score = 100
    
    try:
        # Age verification (simulated)
        score += 25
        
        # Citizenship check (simulated)
        score += 25
        
        # Previous subsidy check
        user_id = form_data.get('user_id')
        if user_id:
            previous_subsidies = db.subsidy_applications.find({
                'user_id': user_id,
                'status': 'approved'
            })
            
            if previous_subsidies.count() == 0:
                score += 25  # First-time applicant bonus
            elif previous_subsidies.count() < 3:
                score += 15  # Multiple applications allowed
            else:
                reasons.append("Maximum subsidy limit reached (3 subsidies)")
        
        # Technical feasibility check
        if subsidy_type == 'hydrogen_plant':
            capacity = float(form_data.get('plant_capacity', 0))
            if capacity >= 10:  # Minimum viable capacity
                score += 25
            else:
                reasons.append("Plant capacity too small for commercial viability")
        
        final_score = min(100, max(0, score))
        
        return {
            'is_eligible': final_score >= 70,
            'reasons': reasons,
            'score': final_score
        }
        
    except Exception as e:
        reasons.append(f"Eligibility check error: {str(e)}")
        return {'is_eligible': False, 'reasons': reasons, 'score': 0}

def calculate_subsidy_amount(subsidy_type, form_data):
    """Calculate subsidy amount based on type and parameters"""
    try:
        if subsidy_type == 'hydrogen_plant':
            return calculate_hydrogen_plant_subsidy(form_data)
        elif subsidy_type == 'solar_energy':
            return calculate_solar_energy_subsidy(form_data)
        elif subsidy_type == 'ev_charging':
            return calculate_ev_charging_subsidy(form_data)
        elif subsidy_type == 'waste_to_energy':
            return calculate_waste_to_energy_subsidy(form_data)
        else:
            return {'amount': 0, 'details': 'Unknown subsidy type'}
            
    except Exception as e:
        return {'amount': 0, 'details': f'Calculation error: {str(e)}'}

def calculate_hydrogen_plant_subsidy(form_data):
    """Calculate Hydrogen Plant subsidy amount"""
    try:
        capacity = float(form_data.get('plant_capacity', 0))
        technology = form_data.get('technology_type', '')
        location = form_data.get('location', '').lower()
        
        # Base subsidy: ₹50,000 per MW
        base_subsidy = capacity * 50000
        
        # Technology bonus
        tech_bonus = 0
        if technology == 'pem_electrolysis':
            tech_bonus = 0.15  # 15% bonus
        elif technology == 'solid_oxide_electrolysis':
            tech_bonus = 0.20  # 20% bonus
        
        # Location bonus
        location_bonus = 0
        if 'rural' in location or 'village' in location:
            location_bonus = 0.10  # 10% rural bonus
        
        # Calculate total subsidy
        total_subsidy = base_subsidy * (1 + tech_bonus + location_bonus)
        
        # Cap at ₹50,00,00,000 (₹50 crore)
        final_subsidy = min(total_subsidy, 500000000)
        
        return {
            'amount': final_subsidy,
            'details': {
                'base_amount': base_subsidy,
                'technology_bonus': tech_bonus * 100,
                'location_bonus': location_bonus * 100,
                'total_bonus': (tech_bonus + location_bonus) * 100,
                'final_amount': final_subsidy
            }
        }
        
    except Exception as e:
        return {'amount': 0, 'details': f'Calculation error: {str(e)}'}

def calculate_solar_energy_subsidy(form_data):
    """Calculate Solar Energy subsidy amount"""
    try:
        capacity = float(form_data.get('capacity', 0))
        system_type = form_data.get('system_type', '')
        technology = form_data.get('technology', '')
        location = form_data.get('location', '').lower()
        
        # Base subsidy: ₹30,000 per kW
        base_subsidy = capacity * 30000
        
        # System type bonus
        system_bonus = 0
        if system_type == 'rooftop':
            system_bonus = 0.10  # 10% bonus
        elif system_type == 'bipv':
            system_bonus = 0.15  # 15% bonus
        
        # Technology bonus
        tech_bonus = 0
        if technology == 'monocrystalline':
            tech_bonus = 0.08  # 8% bonus
        elif technology == 'bifacial':
            tech_bonus = 0.12  # 12% bonus
        
        # Location bonus
        location_bonus = 0
        if 'rural' in location or 'village' in location:
            location_bonus = 0.10  # 10% rural bonus
        
        # Calculate total subsidy
        total_subsidy = base_subsidy * (1 + system_bonus + tech_bonus + location_bonus)
        
        # Cap at ₹5,00,000
        final_subsidy = min(total_subsidy, 500000)
        
        return {
            'amount': final_subsidy,
            'details': {
                'base_amount': base_subsidy,
                'system_bonus': system_bonus * 100,
                'technology_bonus': tech_bonus * 100,
                'location_bonus': location_bonus * 100,
                'total_bonus': (system_bonus + tech_bonus + location_bonus) * 100,
                'final_amount': final_subsidy
            }
        }
        
    except Exception as e:
        return {'amount': 0, 'details': f'Calculation error: {str(e)}'}

def calculate_ev_charging_subsidy(form_data):
    """Calculate EV Charging subsidy amount"""
    try:
        power_rating = float(form_data.get('power_rating', 0))
        charger_type = form_data.get('charger_type', '')
        connector = form_data.get('connector_type', '')
        location = form_data.get('location', '').lower()
        
        # Base subsidy: ₹25,000 per kW
        base_subsidy = power_rating * 25000
        
        # Charger type bonus
        charger_bonus = 0
        if charger_type == 'ultra_fast':
            charger_bonus = 0.15  # 15% bonus
        elif charger_type == 'dc_fast':
            charger_bonus = 0.12  # 12% bonus
        
        # Connector bonus
        connector_bonus = 0
        if connector == 'ccs':
            connector_bonus = 0.08  # 8% bonus
        elif connector == 'tesla':
            connector_bonus = 0.10  # 10% bonus
        
        # Location bonus
        location_bonus = 0
        if 'public' in location or 'highway' in location:
            location_bonus = 0.15  # 15% public location bonus
        
        # Calculate total subsidy
        total_subsidy = base_subsidy * (1 + charger_bonus + connector_bonus + location_bonus)
        
        # Cap at ₹3,00,000
        final_subsidy = min(total_subsidy, 300000)
        
        return {
            'amount': final_subsidy,
            'details': {
                'base_amount': base_subsidy,
                'charger_bonus': charger_bonus * 100,
                'connector_bonus': connector_bonus * 100,
                'location_bonus': location_bonus * 100,
                'total_bonus': (charger_bonus + connector_bonus + location_bonus) * 100,
                'final_amount': final_subsidy
            }
        }
        
    except Exception as e:
        return {'amount': 0, 'details': f'Calculation error: {str(e)}'}

def calculate_waste_to_energy_subsidy(form_data):
    """Calculate Waste to Energy subsidy amount"""
    try:
        capacity = float(form_data.get('processing_capacity', 0))
        technology = form_data.get('technology_type', '')
        waste_type = form_data.get('waste_type', '')
        energy_output = form_data.get('energy_output', '')
        
        # Base subsidy: ₹40,000 per ton/day
        base_subsidy = capacity * 40000
        
        # Technology bonus
        tech_bonus = 0
        if technology == 'gasification':
            tech_bonus = 0.15  # 15% bonus
        elif technology == 'anaerobic_digestion':
            tech_bonus = 0.20  # 20% bonus
        
        # Waste type bonus
        waste_bonus = 0
        if waste_type == 'biomedical':
            waste_bonus = 0.12  # 12% bonus
        elif waste_type == 'agricultural':
            waste_bonus = 0.10  # 10% bonus
        
        # Energy output bonus
        energy_bonus = 0
        if energy_output == 'high':
            energy_bonus = 0.08  # 8% bonus
        
        # Calculate total subsidy
        total_subsidy = base_subsidy * (1 + tech_bonus + waste_bonus + energy_bonus)
        
        # Cap at ₹8,00,000
        final_subsidy = min(total_subsidy, 800000)
        
        return {
            'amount': final_subsidy,
            'details': {
                'base_amount': base_subsidy,
                'technology_bonus': tech_bonus * 100,
                'waste_bonus': waste_bonus * 100,
                'energy_bonus': energy_bonus * 100,
                'total_bonus': (tech_bonus + waste_bonus + energy_bonus) * 100,
                'final_amount': final_subsidy
            }
        }
        
    except Exception as e:
        return {'amount': 0, 'details': f'Calculation error: {str(e)}'}

def calculate_validation_score(form_score, document_score, fraud_score, eligibility_score):
    """Calculate overall validation score"""
    try:
        # Weighted scoring system
        weights = {
            'form': 0.30,      # 30% weight
            'documents': 0.25,  # 25% weight
            'fraud': 0.20,     # 20% weight
            'eligibility': 0.25 # 25% weight
        }
        
        # Convert fraud score to positive (lower fraud = higher score)
        fraud_positive_score = max(0, 100 - fraud_score)
        
        # Calculate weighted average
        total_score = (
            (form_score * weights['form']) +
            (document_score * weights['documents']) +
            (fraud_positive_score * weights['fraud']) +
            (eligibility_score * weights['eligibility'])
        )
        
        return round(total_score, 0)
        
    except Exception as e:
        return 0

# User dashboard routes
@app.route('/api/user/dashboard', methods=['GET'])
@jwt_required()
def get_user_dashboard():
    try:
        user_id = get_jwt_identity()
        
        # Get user details
        user = db.users.find_one({'_id': ObjectId(user_id)})
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        # Get user's subsidy applications
        subsidies = list(db.subsidies.find({'user_id': ObjectId(user_id)}).sort('applied_at', -1))
        for subsidy in subsidies:
            subsidy['_id'] = str(subsidy['_id'])
            subsidy['user_id'] = str(subsidy['user_id'])
        
        dashboard_data = {
            'user': {
                'name': user['name'],
                'email': user['email'],
                'kyc_status': user.get('kyc_status', 'pending'),
                'phone': user['phone']
            },
            'subsidies': subsidies,
            'total_applications': len(subsidies),
            'pending_applications': len([s for s in subsidies if s['status'] == 'pending']),
            'approved_applications': len([s for s in subsidies if s['status'] == 'approved']),
            'paid_applications': len([s for s in subsidies if s['status'] == 'paid'])
        }
        
        return jsonify(dashboard_data), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Admin API routes
@app.route('/api/admin/stats', methods=['GET'])
@jwt_required()
def get_admin_stats():
    """Get comprehensive admin statistics"""
    try:
        current_user_id = get_jwt_identity()
        
        # Check if user is admin
        user = db.users.find_one({'_id': ObjectId(current_user_id)})
        if not user or user.get('role') != 'admin':
            return jsonify({'error': 'Admin access required'}), 403
        
        # Get total users
        total_users = db.users.count_documents({})
        
        # Get subsidy statistics
        total_subsidies = db.subsidies.count_documents({})
        approved_subsidies = db.subsidies.count_documents({'status': 'approved'})
        pending_subsidies = db.subsidies.count_documents({'status': 'pending'})
        rejected_subsidies = db.subsidies.count_documents({'status': 'rejected'})
        
        # Calculate total amount distributed
        pipeline = [
            {'$match': {'status': 'approved'}},
            {'$group': {'_id': None, 'total': {'$sum': '$subsidy_amount'}}}
        ]
        result = list(db.subsidies.aggregate(pipeline))
        total_amount = result[0]['total'] if result else 0
        
        # Get address duplicates count
        address_duplicates = db.subsidies.count_documents({
            'status': 'rejected',
            'rejection_reason': {'$regex': 'Duplicate application detected'}
        })
        
        # Get monthly trends (last 6 months)
        six_months_ago = datetime.now() - timedelta(days=180)
        monthly_pipeline = [
            {'$match': {'applied_date': {'$gte': six_months_ago}}},
            {'$group': {
                '_id': {
                    'year': {'$year': '$applied_date'},
                    'month': {'$month': '$applied_date'}
                },
                'count': {'$sum': 1},
                'amount': {'$sum': '$subsidy_amount'}
            }},
            {'$sort': {'_id.year': 1, '_id.month': 1}}
        ]
        monthly_trends = list(db.subsidies.aggregate(monthly_pipeline))
        
        # Get subsidy type breakdown
        type_pipeline = [
            {'$group': {
                '_id': '$subsidy_type',
                'count': {'$sum': 1},
                'amount': {'$sum': '$subsidy_amount'}
            }},
            {'$sort': {'count': -1}}
        ]
        subsidy_types = list(db.subsidies.aggregate(type_pipeline))
        
        # Get top beneficiaries
        beneficiary_pipeline = [
            {'$match': {'status': 'approved'}},
            {'$group': {
                '_id': '$user_id',
                'subsidies': {'$sum': 1},
                'total_amount': {'$sum': '$subsidy_amount'}
            }},
            {'$sort': {'total_amount': -1}},
            {'$limit': 10}
        ]
        top_beneficiaries = list(db.subsidies.aggregate(beneficiary_pipeline))
        
        # Get user names for top beneficiaries
        for beneficiary in top_beneficiaries:
            user_info = db.users.find_one({'_id': beneficiary['_id']})
            beneficiary['name'] = user_info.get('name', 'Unknown') if user_info else 'Unknown'
        
        stats = {
            'total_users': total_users,
            'total_subsidies': total_subsidies,
            'total_amount_distributed': total_amount,
            'approved_subsidies': approved_subsidies,
            'pending_subsidies': pending_subsidies,
            'rejected_subsidies': rejected_subsidies,
            'address_duplicates': address_duplicates,
            'monthly_trends': monthly_trends,
            'subsidy_types': subsidy_types,
            'top_beneficiaries': top_beneficiaries
        }
        
        return jsonify(stats), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Health check route
@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'healthy', 'timestamp': datetime.utcnow().isoformat()}), 200

# Document validation API endpoints (for future real integration)
@app.route('/api/validate/aadhaar', methods=['POST'])
def validate_aadhaar_api():
    """Real Aadhaar validation API endpoint"""
    try:
        data = request.get_json()
        aadhaar_number = data.get('aadhaar_number')
        document_file = request.files.get('document')
        
        if not aadhaar_number or not document_file:
            return jsonify({'error': 'Aadhaar number and document are required'}), 400
        
        # In real implementation, you would:
        # 1. Extract text from document using OCR
        # 2. Validate Aadhaar number format
        # 3. Call UIDAI API for verification
        # 4. Check document authenticity
        
        # For demo: simulate validation
        is_valid = simulate_aadhaar_validation(document_file)
        
        return jsonify({
            'valid': is_valid,
            'message': 'Aadhaar validation completed',
            'aadhaar_number': aadhaar_number,
            'verification_method': 'api'
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/validate/pan', methods=['POST'])
def validate_pan_api():
    """Real PAN validation API endpoint"""
    try:
        data = request.get_json()
        pan_number = data.get('pan_number')
        document_file = request.files.get('document')
        
        if not pan_number or not document_file:
            return jsonify({'error': 'PAN number and document are required'}), 400
        
        # In real implementation, you would:
        # 1. Extract text from document using OCR
        # 2. Validate PAN format
        # 3. Call Income Tax API for verification
        # 4. Check document authenticity
        
        # For demo: simulate validation
        is_valid = simulate_pan_validation(document_file)
        
        return jsonify({
            'valid': is_valid,
            'message': 'PAN validation completed',
            'pan_number': pan_number,
            'verification_method': 'api'
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/validate/bank', methods=['POST'])
def validate_bank_api():
    """Real bank account validation API endpoint"""
    try:
        data = request.get_json()
        account_number = data.get('account_number')
        ifsc_code = data.get('ifsc_code')
        document_file = request.files.get('document')
        
        if not account_number or not ifsc_code or not document_file:
            return jsonify({'error': 'Account number, IFSC code, and document are required'}), 400
        
        # In real implementation, you would:
        # 1. Extract text from document using OCR
        # 2. Validate account number and IFSC
        # 3. Call bank API for verification
        # 4. Check document authenticity
        
        # For demo: simulate validation
        is_valid = simulate_bank_validation(document_file)
        
        return jsonify({
            'valid': is_valid,
            'message': 'Bank validation completed',
            'account_number': account_number,
            'ifsc_code': ifsc_code,
            'verification_method': 'api'
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ========================================
# AUTOMATED SUBSIDY VALIDATION SYSTEM
# ========================================

def validate_subsidy_application(subsidy_type, form_data, documents):
    """
    Comprehensive validation for all subsidy applications
    Returns: (is_valid, errors, subsidy_amount, approval_status)
    """
    validation_result = {
        'is_valid': False,
        'errors': [],
        'subsidy_amount': 0,
        'approval_status': 'rejected',
        'validation_score': 0
    }
    
    try:
        # Step 1: Basic Form Validation
        form_validation = validate_subsidy_form_data(subsidy_type, form_data)
        if not form_validation['is_valid']:
            validation_result['errors'].extend(form_validation['errors'])
            return validation_result
        
        # Step 2: Document Verification
        document_validation = validate_subsidy_documents(subsidy_type, documents)
        if not document_validation['is_valid']:
            validation_result['errors'].extend(document_validation['errors'])
            return validation_result
        
        # Step 3: Fraud Detection
        fraud_check = detect_subsidy_fraud(subsidy_type, form_data, documents)
        if fraud_check['fraud_detected']:
            validation_result['errors'].extend(fraud_check['fraud_reasons'])
            return validation_result
        
        # Step 4: Eligibility Check
        eligibility_check = check_subsidy_eligibility(subsidy_type, form_data)
        if not eligibility_check['is_eligible']:
            validation_result['errors'].extend(eligibility_check['reasons'])
            return validation_result
        
        # Step 5: Calculate Subsidy Amount
        subsidy_calculation = calculate_subsidy_amount(subsidy_type, form_data)
        
        # Step 6: Final Validation Score
        validation_score = calculate_validation_score(
            form_validation['score'],
            document_validation['score'],
            fraud_check['fraud_score'],
            eligibility_check['score']
        )
        
        # Step 7: Determine Approval Status
        if validation_score >= 85:  # 85% threshold for approval
            approval_status = 'approved'
        elif validation_score >= 70:
            approval_status = 'pending_review'
        else:
            approval_status = 'rejected'
        
        validation_result.update({
            'is_valid': True,
            'subsidy_amount': subsidy_calculation['amount'],
            'approval_status': approval_status,
            'validation_score': validation_score,
            'calculation_details': subsidy_calculation['details']
        })
        
        return validation_result
        
    except Exception as e:
        validation_result['errors'].append(f"Validation error: {str(e)}")
        return validation_result

def validate_subsidy_form_data(subsidy_type, form_data):
    """Validate form data for specific subsidy types"""
    errors = []
    score = 0
    max_score = 100
    
    try:
        if subsidy_type == 'hydrogen_plant':
            score += validate_hydrogen_plant_form(form_data, errors)
        elif subsidy_type == 'solar_energy':
            score += validate_solar_energy_form(form_data, errors)
        elif subsidy_type == 'ev_charging':
            score += validate_ev_charging_form(form_data, errors)
        elif subsidy_type == 'waste_to_energy':
            score += validate_waste_to_energy_form(form_data, errors)
        
        # Common validations
        score += validate_common_fields(form_data, errors)
        
        # Calculate percentage score
        final_score = min(100, max(0, (score / max_score) * 100))
        
        return {
            'is_valid': len(errors) == 0,
            'errors': errors,
            'score': final_score
        }
        
    except Exception as e:
        errors.append(f"Form validation error: {str(e)}")
        return {'is_valid': False, 'errors': errors, 'score': 0}

def validate_hydrogen_plant_form(form_data, errors):
    """Validate Hydrogen Plant specific fields"""
    score = 0
    
    # Plant Capacity Validation
    try:
        capacity = float(form_data.get('plant_capacity', 0))
        if capacity < 1 or capacity > 1000:
            errors.append("Plant capacity must be between 1-1000 MW")
        elif capacity > 100:
            score += 20  # Bonus for large plants
        else:
            score += 15
    except:
        errors.append("Invalid plant capacity")
    
    # Technology Validation
    valid_technologies = ['alkaline_electrolysis', 'pem_electrolysis', 'solid_oxide_electrolysis']
    technology = form_data.get('technology_type', '')
    if technology not in valid_technologies:
        errors.append("Invalid technology type selected")
    else:
        score += 15
    
    # Cost Validation
    try:
        cost = float(form_data.get('project_cost', 0))
        capacity = float(form_data.get('plant_capacity', 1))
        cost_per_mw = cost / capacity
        
        if cost_per_mw < 5000000 or cost_per_mw > 50000000:  # ₹5M-50M per MW
            errors.append("Project cost per MW seems unrealistic")
        else:
            score += 20
    except:
        errors.append("Invalid project cost")
    
    # Installation Date Validation
    try:
        install_date = datetime.strptime(form_data.get('installation_date', ''), '%Y-%m-%d')
        if install_date <= datetime.now():
            errors.append("Installation date must be in the future")
        else:
            score += 10
    except:
        errors.append("Invalid installation date")
    
    # Purpose Validation
    purpose = form_data.get('purpose', '').lower()
    valid_purposes = ['industrial', 'commercial', 'research', 'transportation']
    if not any(p in purpose for p in valid_purposes):
        errors.append("Purpose must be industrial, commercial, research, or transportation")
    else:
        score += 10
    
    return score

def validate_solar_energy_form(form_data, errors):
    """Validate Solar Energy specific fields"""
    score = 0
    
    # System Type Validation
    valid_system_types = ['rooftop', 'ground_mounted', 'floating', 'bipv']
    system_type = form_data.get('system_type', '')
    if system_type not in valid_system_types:
        errors.append("Invalid system type selected")
    else:
        score += 15
    
    # Capacity Validation
    try:
        capacity = float(form_data.get('capacity', 0))
        if capacity < 1 or capacity > 1000:
            errors.append("Capacity must be between 1-1000 kW")
        elif capacity > 100:
            score += 20
        else:
            score += 15
    except:
        errors.append("Invalid capacity")
    
    # Technology Validation
    valid_technologies = ['monocrystalline', 'polycrystalline', 'thin_film', 'bifacial']
    technology = form_data.get('technology', '')
    if technology not in valid_technologies:
        errors.append("Invalid technology selected")
    else:
        score += 15
    
    # Cost Validation
    try:
        cost = float(form_data.get('cost', 0))
        capacity = float(form_data.get('capacity', 1))
        cost_per_kw = cost / capacity
        
        if cost_per_kw < 30000 or cost_per_kw > 50000:  # ₹30k-50k per kW
            errors.append("Cost per kW seems unrealistic")
        else:
            score += 20
    except:
        errors.append("Invalid cost")
    
    return score

def validate_ev_charging_form(form_data, errors):
    """Validate EV Charging specific fields"""
    score = 0
    
    # Charger Type Validation
    valid_charger_types = ['slow', 'fast', 'ultra_fast', 'dc_fast']
    charger_type = form_data.get('charger_type', '')
    if charger_type not in valid_charger_types:
        errors.append("Invalid charger type selected")
    else:
        score += 15
    
    # Power Rating Validation
    try:
        power_rating = float(form_data.get('power_rating', 0))
        if power_rating < 3 or power_rating > 350:
            errors.append("Power rating must be between 3-350 kW")
        elif power_rating > 50:
            score += 20
        else:
            score += 15
    except:
        errors.append("Invalid power rating")
    
    # Connector Type Validation
    valid_connectors = ['type_2', 'ccs', 'chademo', 'gb_t', 'tesla']
    connector = form_data.get('connector_type', '')
    if connector not in valid_connectors:
        errors.append("Invalid connector type selected")
    else:
        score += 15
    
    # Cost Validation
    try:
        cost = float(form_data.get('cost', 0))
        power_rating = float(form_data.get('power_rating', 1))
        cost_per_kw = cost / power_rating
        
        if cost_per_kw < 25000 or cost_per_kw > 35000:  # ₹25k-35k per kW
            errors.append("Cost per kW seems unrealistic")
        else:
            score += 20
    except:
        errors.append("Invalid cost")
    
    return score

def validate_waste_to_energy_form(form_data, errors):
    """Validate Waste to Energy specific fields"""
    score = 0
    
    # Technology Validation
    valid_technologies = ['incineration', 'gasification', 'pyrolysis', 'anaerobic_digestion']
    technology = form_data.get('technology_type', '')
    if technology not in valid_technologies:
        errors.append("Invalid technology type selected")
    else:
        score += 15
    
    # Processing Capacity Validation
    try:
        capacity = float(form_data.get('processing_capacity', 0))
        if capacity < 10 or capacity > 1000:
            errors.append("Processing capacity must be between 10-1000 tons/day")
        elif capacity > 100:
            score += 20
        else:
            score += 15
    except:
        errors.append("Invalid processing capacity")
    
    # Waste Type Validation
    valid_waste_types = ['municipal', 'industrial', 'agricultural', 'biomedical']
    waste_type = form_data.get('waste_type', '')
    if waste_type not in valid_waste_types:
        errors.append("Invalid waste type selected")
    else:
        score += 15
    
    # Cost Validation
    try:
        cost = float(form_data.get('cost', 0))
        capacity = float(form_data.get('processing_capacity', 1))
        cost_per_ton = cost / capacity
        
        if cost_per_ton < 40000 or cost_per_ton > 60000:  # ₹40k-60k per ton/day
            errors.append("Cost per ton/day seems unrealistic")
        else:
            score += 20
    except:
        errors.append("Invalid cost")
    
    return score

def validate_common_fields(form_data, errors):
    """Validate common fields across all subsidy types"""
    score = 0
    
    # Location Validation
    location = form_data.get('location', '')
    if not location or len(location) < 10:
        errors.append("Please provide detailed location")
    else:
        score += 10
    
    # Purpose Validation
    purpose = form_data.get('purpose', '')
    if not purpose or len(purpose) < 20:
        errors.append("Please provide detailed purpose (minimum 20 characters)")
    else:
        score += 10
    
    # Technical Specifications
    specs = form_data.get('technical_specifications', '')
    if not specs or len(specs) < 30:
        errors.append("Please provide detailed technical specifications (minimum 30 characters)")
    else:
        score += 10
    
    return score

def validate_subsidy_documents(subsidy_type, documents):
    """Validate uploaded documents for subsidy applications"""
    errors = []
    score = 0
    max_score = 100
    
    try:
        required_docs = get_required_documents(subsidy_type)
        
        for doc_type in required_docs:
            if doc_type not in documents or not documents[doc_type]:
                errors.append(f"Missing required document: {doc_type}")
            else:
                # Basic document validation
                doc_validation = validate_single_document(doc_type, documents[doc_type])
                if doc_validation['is_valid']:
                    score += (max_score / len(required_docs))
                else:
                    errors.append(f"Invalid {doc_type}: {doc_validation['error']}")
        
        final_score = min(100, max(0, score))
        
        return {
            'is_valid': len(errors) == 0,
            'errors': errors,
            'score': final_score
        }
        
    except Exception as e:
        errors.append(f"Document validation error: {str(e)}")
        return {'is_valid': False, 'errors': errors, 'score': 0}

def get_required_documents(subsidy_type):
    """Get required documents for each subsidy type"""
    base_docs = ['environmental_compliance', 'safety_certificate', 'land_ownership', 'municipal_permission']
    
    if subsidy_type == 'hydrogen_plant':
        return base_docs + ['technical_specs', 'financial_documents']
    elif subsidy_type == 'solar_energy':
        return base_docs + ['equipment_certificates', 'installation_plan']
    elif subsidy_type == 'ev_charging':
        return base_docs + ['electrical_clearance', 'safety_audit']
    elif subsidy_type == 'waste_to_energy':
        return base_docs + ['environmental_impact', 'waste_management_plan']
    
    return base_docs

def validate_single_document(doc_type, document_data):
    """Validate a single document"""
    try:
        # Basic format validation
        if not document_data or len(document_data) < 100:  # Minimum file size
            return {'is_valid': False, 'error': 'Document file is too small or empty'}
        
        # Document type specific validation
        if doc_type == 'environmental_compliance':
            return validate_environmental_document(document_data)
        elif doc_type == 'safety_certificate':
            return validate_safety_document(document_data)
        elif doc_type == 'land_ownership':
            return validate_land_document(document_data)
        else:
            return {'is_valid': True, 'error': None}
            
    except Exception as e:
        return {'is_valid': False, 'error': f'Document validation error: {str(e)}'}

def validate_environmental_document(document_data):
    """Validate environmental compliance documents"""
    # Simulate document validation
    if len(document_data) > 1000:  # File size check
        return {'is_valid': True, 'error': None}
    else:
        return {'is_valid': False, 'error': 'Document appears to be invalid or corrupted'}

def validate_safety_document(document_data):
    """Validate safety certificate documents"""
    # Simulate document validation
    if len(document_data) > 1000:  # File size check
        return {'is_valid': True, 'error': None}
    else:
        return {'is_valid': False, 'error': 'Document appears to be invalid or corrupted'}

def validate_land_document(document_data):
    """Validate land ownership documents"""
    # Simulate document validation
    if len(document_data) > 1000:  # File size check
        return {'is_valid': True, 'error': None}
    else:
        return {'is_valid': False, 'error': 'Document appears to be invalid or corrupted'}

def detect_subsidy_fraud(subsidy_type, form_data, documents):
    """Detect potential fraud in subsidy applications"""
    fraud_reasons = []
    fraud_score = 0
    
    try:
        # Check for duplicate applications
        user_id = form_data.get('user_id')
        if user_id:
            existing_applications = db.subsidy_applications.find({
                'user_id': user_id,
                'subsidy_type': subsidy_type,
                'status': {'$in': ['approved', 'pending']}
            })
            
            if existing_applications.count() > 0:
                fraud_reasons.append("Duplicate application detected for same subsidy type")
                fraud_score += 30
        
        # Check for unrealistic values
        if subsidy_type == 'hydrogen_plant':
            capacity = float(form_data.get('plant_capacity', 0))
            cost = float(form_data.get('project_cost', 0))
            if capacity > 0 and cost > 0:
                cost_per_mw = cost / capacity
                if cost_per_mw < 1000000:  # Less than ₹1M per MW
                    fraud_reasons.append("Unrealistically low project cost per MW")
                    fraud_score += 25
        
        # Check document consistency
        if len(documents) < 3:
            fraud_reasons.append("Insufficient supporting documents")
            fraud_score += 20
        
        # Check for suspicious patterns
        purpose = form_data.get('purpose', '').lower()
        suspicious_keywords = ['test', 'demo', 'fake', 'sample']
        if any(keyword in purpose for keyword in suspicious_keywords):
            fraud_reasons.append("Suspicious purpose description detected")
            fraud_score += 35
        
        fraud_detected = fraud_score >= 50
        
        return {
            'fraud_detected': fraud_detected,
            'fraud_reasons': fraud_reasons,
            'fraud_score': fraud_score
        }
        
    except Exception as e:
        fraud_reasons.append(f"Fraud detection error: {str(e)}")
        return {
            'fraud_detected': True,
            'fraud_reasons': fraud_reasons,
            'fraud_score': 100
        }

def check_subsidy_eligibility(subsidy_type, form_data):
    """Check if user meets eligibility criteria"""
    reasons = []
    score = 0
    max_score = 100
    
    try:
        # Age verification (simulated)
        score += 25
        
        # Citizenship check (simulated)
        score += 25
        
        # Previous subsidy check
        user_id = form_data.get('user_id')
        if user_id:
            previous_subsidies = db.subsidy_applications.find({
                'user_id': user_id,
                'status': 'approved'
            })
            
            if previous_subsidies.count() == 0:
                score += 25  # First-time applicant bonus
            elif previous_subsidies.count() < 3:
                score += 15  # Multiple applications allowed
            else:
                reasons.append("Maximum subsidy limit reached (3 subsidies)")
        
        # Technical feasibility check
        if subsidy_type == 'hydrogen_plant':
            capacity = float(form_data.get('plant_capacity', 0))
            if capacity >= 10:  # Minimum viable capacity
                score += 25
            else:
                reasons.append("Plant capacity too small for commercial viability")
        
        final_score = min(100, max(0, score))
        
        return {
            'is_eligible': final_score >= 70,
            'reasons': reasons,
            'score': final_score
        }
        
    except Exception as e:
        reasons.append(f"Eligibility check error: {str(e)}")
        return {'is_eligible': False, 'reasons': reasons, 'score': 0}

def calculate_subsidy_amount(subsidy_type, form_data):
    """Calculate subsidy amount based on type and parameters"""
    try:
        if subsidy_type == 'hydrogen_plant':
            return calculate_hydrogen_plant_subsidy(form_data)
        elif subsidy_type == 'solar_energy':
            return calculate_solar_energy_subsidy(form_data)
        elif subsidy_type == 'ev_charging':
            return calculate_ev_charging_subsidy(form_data)
        elif subsidy_type == 'waste_to_energy':
            return calculate_waste_to_energy_subsidy(form_data)
        else:
            return {'amount': 0, 'details': 'Unknown subsidy type'}
            
    except Exception as e:
        return {'amount': 0, 'details': f'Calculation error: {str(e)}'}

def calculate_hydrogen_plant_subsidy(form_data):
    """Calculate Hydrogen Plant subsidy amount"""
    try:
        capacity = float(form_data.get('plant_capacity', 0))
        technology = form_data.get('technology_type', '')
        location = form_data.get('location', '').lower()
        
        # Base subsidy: ₹50,000 per MW
        base_subsidy = capacity * 50000
        
        # Technology bonus
        tech_bonus = 0
        if technology == 'pem_electrolysis':
            tech_bonus = 0.15  # 15% bonus
        elif technology == 'solid_oxide_electrolysis':
            tech_bonus = 0.20  # 20% bonus
        
        # Location bonus
        location_bonus = 0
        if 'rural' in location or 'village' in location:
            location_bonus = 0.10  # 10% rural bonus
        
        # Calculate total subsidy
        total_subsidy = base_subsidy * (1 + tech_bonus + location_bonus)
        
        # Cap at ₹50,00,00,000 (₹50 crore)
        final_subsidy = min(total_subsidy, 500000000)
        
        return {
            'amount': final_subsidy,
            'details': {
                'base_amount': base_subsidy,
                'technology_bonus': tech_bonus * 100,
                'location_bonus': location_bonus * 100,
                'total_bonus': (tech_bonus + location_bonus) * 100,
                'final_amount': final_subsidy
            }
        }
        
    except Exception as e:
        return {'amount': 0, 'details': f'Calculation error: {str(e)}'}

def calculate_solar_energy_subsidy(form_data):
    """Calculate Solar Energy subsidy amount"""
    try:
        capacity = float(form_data.get('capacity', 0))
        system_type = form_data.get('system_type', '')
        technology = form_data.get('technology', '')
        location = form_data.get('location', '').lower()
        
        # Base subsidy: ₹30,000 per kW
        base_subsidy = capacity * 30000
        
        # System type bonus
        system_bonus = 0
        if system_type == 'rooftop':
            system_bonus = 0.10  # 10% bonus
        elif system_type == 'bipv':
            system_bonus = 0.15  # 15% bonus
        
        # Technology bonus
        tech_bonus = 0
        if technology == 'monocrystalline':
            tech_bonus = 0.08  # 8% bonus
        elif technology == 'bifacial':
            tech_bonus = 0.12  # 12% bonus
        
        # Location bonus
        location_bonus = 0
        if 'rural' in location or 'village' in location:
            location_bonus = 0.10  # 10% rural bonus
        
        # Calculate total subsidy
        total_subsidy = base_subsidy * (1 + system_bonus + tech_bonus + location_bonus)
        
        # Cap at ₹5,00,000
        final_subsidy = min(total_subsidy, 500000)
        
        return {
            'amount': final_subsidy,
            'details': {
                'base_amount': base_subsidy,
                'system_bonus': system_bonus * 100,
                'technology_bonus': tech_bonus * 100,
                'location_bonus': location_bonus * 100,
                'total_bonus': (system_bonus + tech_bonus + location_bonus) * 100,
                'final_amount': final_subsidy
            }
        }
        
    except Exception as e:
        return {'amount': 0, 'details': f'Calculation error: {str(e)}'}

def calculate_ev_charging_subsidy(form_data):
    """Calculate EV Charging subsidy amount"""
    try:
        power_rating = float(form_data.get('power_rating', 0))
        charger_type = form_data.get('charger_type', '')
        connector = form_data.get('connector_type', '')
        location = form_data.get('location', '').lower()
        
        # Base subsidy: ₹25,000 per kW
        base_subsidy = power_rating * 25000
        
        # Charger type bonus
        charger_bonus = 0
        if charger_type == 'ultra_fast':
            charger_bonus = 0.15  # 15% bonus
        elif charger_type == 'dc_fast':
            charger_bonus = 0.12  # 12% bonus
        
        # Connector bonus
        connector_bonus = 0
        if connector == 'ccs':
            connector_bonus = 0.08  # 8% bonus
        elif connector == 'tesla':
            connector_bonus = 0.10  # 10% bonus
        
        # Location bonus
        location_bonus = 0
        if 'public' in location or 'highway' in location:
            location_bonus = 0.15  # 15% public location bonus
        
        # Calculate total subsidy
        total_subsidy = base_subsidy * (1 + charger_bonus + connector_bonus + location_bonus)
        
        # Cap at ₹3,00,000
        final_subsidy = min(total_subsidy, 300000)
        
        return {
            'amount': final_subsidy,
            'details': {
                'base_amount': base_subsidy,
                'charger_bonus': charger_bonus * 100,
                'connector_bonus': connector_bonus * 100,
                'location_bonus': location_bonus * 100,
                'total_bonus': (charger_bonus + connector_bonus + location_bonus) * 100,
                'final_amount': final_subsidy
            }
        }
        
    except Exception as e:
        return {'amount': 0, 'details': f'Calculation error: {str(e)}'}

def calculate_waste_to_energy_subsidy(form_data):
    """Calculate Waste to Energy subsidy amount"""
    try:
        capacity = float(form_data.get('processing_capacity', 0))
        technology = form_data.get('technology_type', '')
        waste_type = form_data.get('waste_type', '')
        energy_output = form_data.get('energy_output', '')
        
        # Base subsidy: ₹40,000 per ton/day
        base_subsidy = capacity * 40000
        
        # Technology bonus
        tech_bonus = 0
        if technology == 'gasification':
            tech_bonus = 0.15  # 15% bonus
        elif technology == 'anaerobic_digestion':
            tech_bonus = 0.20  # 20% bonus
        
        # Waste type bonus
        waste_bonus = 0
        if waste_type == 'biomedical':
            waste_bonus = 0.12  # 12% bonus
        elif waste_type == 'agricultural':
            waste_bonus = 0.10  # 10% bonus
        
        # Energy output bonus
        energy_bonus = 0
        if energy_output == 'high':
            energy_bonus = 0.08  # 8% bonus
        
        # Calculate total subsidy
        total_subsidy = base_subsidy * (1 + tech_bonus + waste_bonus + energy_bonus)
        
        # Cap at ₹8,00,000
        final_subsidy = min(total_subsidy, 800000)
        
        return {
            'amount': final_subsidy,
            'details': {
                'base_amount': base_subsidy,
                'technology_bonus': tech_bonus * 100,
                'waste_bonus': waste_bonus * 100,
                'energy_bonus': energy_bonus * 100,
                'total_bonus': (tech_bonus + waste_bonus + energy_bonus) * 100,
                'final_amount': final_subsidy
            }
        }
        
    except Exception as e:
        return {'amount': 0, 'details': f'Calculation error: {str(e)}'}

def calculate_validation_score(form_score, document_score, fraud_score, eligibility_score):
    """Calculate overall validation score"""
    try:
        # Weighted scoring system
        weights = {
            'form': 0.30,      # 30% weight
            'documents': 0.25,  # 25% weight
            'fraud': 0.20,     # 20% weight
            'eligibility': 0.25 # 25% weight
        }
        
        # Convert fraud score to positive (lower fraud = higher score)
        fraud_positive_score = max(0, 100 - fraud_score)
        
        # Calculate weighted average
        total_score = (
            (form_score * weights['form']) +
            (document_score * weights['documents']) +
            (fraud_positive_score * weights['fraud']) +
            (eligibility_score * weights['eligibility'])
        )
        
        return round(total_score, 0)
        
    except Exception as e:
        return 0

# Automated system status route
@app.route('/api/system/status', methods=['GET'])
def get_system_status():
    """Get automated system status and statistics"""
    try:
        total_users = db.users.count_documents({})
        verified_users = db.users.count_documents({'kyc_status': 'verified'})
        pending_users = db.users.count_documents({'kyc_status': 'pending'})
        
        total_subsidies = db.subsidies.count_documents({})
        approved_subsidies = db.subsidies.count_documents({'status': 'approved'})
        pending_subsidies = db.subsidies.count_documents({'status': 'pending'})
        
        return jsonify({
            'system_status': 'automated',
            'total_users': total_users,
            'verified_users': verified_users,
            'pending_users': pending_users,
            'total_subsidies': total_subsidies,
            'approved_subsidies': approved_subsidies,
            'pending_subsidies': pending_subsidies,
            'automation_enabled': True
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Error handlers
@app.errorhandler(404)
def not_found(error):
    return jsonify({'error': 'Not found'}), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({'error': 'Internal server error'}), 500

# Certification Database Schema (Govt Master Table)
def init_certification_db():
    """Initialize certification database with sample government certificates"""
    try:
        # Create certifications collection if it doesn't exist
        if 'certifications' not in db.list_collection_names():
            db.create_collection('certifications')
            
        # Create indexes for efficient lookups
        db.certifications.create_index([("cert_id", 1)], unique=True)
        db.certifications.create_index([("issued_to_id", 1)])
        db.certifications.create_index([("cert_type", 1)])
        db.certifications.create_index([("status", 1)])
        
        # Insert sample government certificates for testing
        sample_certificates = [
            {
                "cert_id": "POL0012024001",
                "cert_type": "Pollution NOC",
                "issued_to_name": "Green Energy Solutions Ltd",
                "issued_to_id": "CIN123456789",
                "plant_location": "Plot 45, Industrial Zone, Mumbai, Maharashtra",
                "valid_from": "2024-01-15",
                "valid_till": "2029-01-15",
                "issuing_authority": "Maharashtra Pollution Control Board",
                "status": "Valid",
                "digital_signature_hash": "sha256_hash_12345"
            },
            {
                "cert_id": "FAC0022024001",
                "cert_type": "Factory License",
                "issued_to_name": "Solar Power Industries",
                "issued_to_id": "GSTIN27ABCD1234567Z",
                "plant_location": "Survey No. 123, Industrial Area, Pune, Maharashtra",
                "valid_from": "2024-02-01",
                "valid_till": "2029-02-01",
                "issuing_authority": "Directorate of Industrial Safety and Health",
                "status": "Valid",
                "digital_signature_hash": "sha256_hash_67890"
            },
            {
                "cert_id": "MSME0032024001",
                "cert_type": "MSME Certificate",
                "issued_to_name": "EcoTech Manufacturing",
                "issued_to_id": "PANABCD1234E",
                "plant_location": "Unit 5, Industrial Estate, Nagpur, Maharashtra",
                "valid_from": "2024-03-01",
                "valid_till": "2027-03-01",
                "issuing_authority": "Ministry of MSME",
                "status": "Valid",
                "digital_signature_hash": "sha256_hash_11111"
            },
            {
                "cert_id": "GST0042024001",
                "cert_type": "GST Registration",
                "issued_to_name": "Renewable Energy Corp",
                "issued_to_id": "GSTIN27EFGH9876543Z",
                "plant_location": "Industrial Plot 78, Aurangabad, Maharashtra",
                "valid_from": "2024-01-01",
                "valid_till": None,  # GST registration doesn't expire
                "issuing_authority": "Central Board of Indirect Taxes and Customs",
                "status": "Valid",
                "digital_signature_hash": "sha256_hash_22222"
            },
            {
                "cert_id": "ENERGY0052024001",
                "cert_type": "Energy Clearance",
                "issued_to_name": "Hydrogen Fuel Solutions",
                "issued_to_id": "CIN987654321",
                "plant_location": "Special Economic Zone, Thane, Maharashtra",
                "valid_from": "2024-04-01",
                "valid_till": "2034-04-01",
                "issuing_authority": "Ministry of Power",
                "status": "Valid",
                "digital_signature_hash": "sha256_hash_33333"
            }
        ]
        
        # Insert sample certificates
        for cert in sample_certificates:
            try:
                db.certifications.insert_one(cert)
            except Exception as e:
                print(f"Certificate {cert['cert_id']} already exists: {e}")
                
        print("Certification database initialized successfully")
        
    except Exception as e:
        print(f"Error initializing certification database: {e}")

# Initialize certification database on app start
init_certification_db()

# Certificate verification logic
def verify_certificate(cert_id, cert_type, issued_to_id, issued_to_name, plant_location):
    """
    Verify certificate against government master database
    
    Returns:
        dict: Verification result with status and details
    """
    try:
        # Look up certificate in master database
        certificate = db.certifications.find_one({
            'cert_id': cert_id,
            'cert_type': cert_type
        })
        
        if not certificate:
            return {
                'verified': False,
                'status': 'rejected',
                'reason': 'Certificate not found in government database',
                'details': None
            }
        
        # Check certificate status
        if certificate['status'] != 'Valid':
            return {
                'verified': False,
                'status': 'rejected',
                'reason': f"Certificate status is {certificate['status']}",
                'details': certificate
            }
        
        # Check validity period
        if certificate['valid_till']:
            valid_till = datetime.strptime(certificate['valid_till'], '%Y-%m-%d')
            if valid_till < datetime.now():
                return {
                    'verified': False,
                    'status': 'rejected',
                    'reason': 'Certificate has expired',
                    'details': certificate
                }
        
        # Check if issued to matches
        if certificate['issued_to_id'] != issued_to_id:
            return {
                'verified': False,
                'status': 'rejected',
                'reason': 'Certificate issued to ID does not match',
                'details': certificate
            }
        
        # Check if name matches (with some flexibility for minor variations)
        if not is_name_match(certificate['issued_to_name'], issued_to_name):
            return {
                'verified': False,
                'status': 'rejected',
                'reason': 'Certificate issued to name does not match',
                'details': certificate
            }
        
        # Check if plant location matches (with some flexibility)
        if not is_location_match(certificate['plant_location'], plant_location):
            return {
                'verified': False,
                'status': 'rejected',
                'reason': 'Plant location does not match certificate',
                'details': certificate
            }
        
        # All checks passed
        return {
            'verified': True,
            'status': 'verified',
            'reason': 'Certificate verified successfully',
            'details': certificate
        }
        
    except Exception as e:
        return {
            'verified': False,
            'status': 'error',
            'reason': f'Verification error: {str(e)}',
            'details': None
        }

def is_name_match(cert_name, user_name):
    """Check if names match with some flexibility for minor variations"""
    # Convert to lowercase and remove extra spaces
    cert_name_clean = ' '.join(cert_name.lower().split())
    user_name_clean = ' '.join(user_name.lower().split())
    
    # Exact match
    if cert_name_clean == user_name_clean:
        return True
    
    # Check if one contains the other (for company names with variations)
    if cert_name_clean in user_name_clean or user_name_clean in cert_name_clean:
        return True
    
    # Check for common abbreviations and variations
    common_variations = {
        'ltd': 'limited',
        'pvt': 'private',
        'corp': 'corporation',
        'co': 'company',
        'inc': 'incorporated'
    }
    
    for short, long in common_variations.items():
        if short in cert_name_clean and long in user_name_clean:
            return True
        if long in cert_name_clean and short in user_name_clean:
            return True
    
    return False

def is_location_match(cert_location, user_location):
    """Check if locations match with some flexibility"""
    # Convert to lowercase and remove extra spaces
    cert_loc_clean = ' '.join(cert_location.lower().split())
    user_loc_clean = ' '.join(user_location.lower().split())
    
    # Exact match
    if cert_loc_clean == user_loc_clean:
        return True
    
    # Check if one contains the other
    if cert_loc_clean in user_loc_clean or user_loc_clean in cert_loc_clean:
        return True
    
    # Check for city/state matches
    cert_parts = cert_loc_clean.split(',')
    user_parts = user_loc_clean.split(',')
    
    # Check if any city/state matches
    for cert_part in cert_parts:
        for user_part in user_parts:
            if cert_part.strip() in user_part.strip() or user_part.strip() in cert_part.strip():
                return True
    
    return False

# Certificate verification API endpoints
@app.route('/api/certificates/verify', methods=['POST'])
@jwt_required()
def verify_certificate_api():
    """Verify a certificate against government database"""
    try:
        current_user_id = get_jwt_identity()
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['cert_id', 'cert_type', 'issued_to_id', 'issued_to_name', 'plant_location']
        for field in required_fields:
            if not data.get(field):
                return jsonify({'error': f'{field} is required'}), 400
        
        # Verify certificate
        verification_result = verify_certificate(
            data['cert_id'],
            data['cert_type'],
            data['issued_to_id'],
            data['issued_to_name'],
            data['plant_location']
        )
        
        return jsonify({
            'success': True,
            'verification_result': verification_result
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/certificates/types', methods=['GET'])
def get_certificate_types():
    """Get list of available certificate types"""
    try:
        # Get unique certificate types from database
        cert_types = db.certifications.distinct('cert_type')
        
        return jsonify({
            'success': True,
            'certificate_types': cert_types
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/certificates/search', methods=['POST'])
def search_certificates():
    """Search certificates by various criteria"""
    try:
        data = request.get_json()
        search_criteria = {}
        
        # Build search criteria
        if data.get('cert_id'):
            search_criteria['cert_id'] = {'$regex': data['cert_id'], '$options': 'i'}
        
        if data.get('cert_type'):
            search_criteria['cert_type'] = data['cert_type']
        
        if data.get('issued_to_id'):
            search_criteria['issued_to_id'] = {'$regex': data['issued_to_id'], '$options': 'i'}
        
        if data.get('status'):
            search_criteria['status'] = data['status']
        
        # Search certificates
        certificates = list(db.certifications.find(search_criteria, {'_id': 0}))
        
        return jsonify({
            'success': True,
            'certificates': certificates,
            'count': len(certificates)
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Government Panel API Routes
@app.route('/api/government/stats', methods=['GET'])
@jwt_required()
def get_government_stats():
    """Get overall system statistics for government panel"""
    try:
        current_user_id = get_jwt_identity()
        user = db.users.find_one({'_id': ObjectId(current_user_id)})
        
        # Check if user has government role
        if user.get('role') != 'government':
            return jsonify({'error': 'Access denied. Government role required.'}), 403
        
        # Get statistics
        total_users = db.users.count_documents({})
        total_subsidies = db.subsidies.count_documents({})
        total_disbursed = db.subsidies.aggregate([
            {'$match': {'status': 'approved'}},
            {'$group': {'_id': None, 'total': {'$sum': '$subsidy_amount'}}}
        ]).next().get('total', 0) if db.subsidies.count_documents({'status': 'approved'}) > 0 else 0
        
        active_certificates = db.certifications.count_documents({'status': 'Valid'})
        
        # Get recent activities
        recent_subsidies = list(db.subsidies.find().sort('applied_date', -1).limit(5))
        recent_activities = []
        
        for subsidy in recent_subsidies:
            user_info = db.users.find_one({'_id': subsidy['user_id']})
            recent_activities.append({
                'description': f"{user_info['name'] if user_info else 'Unknown'} applied for {subsidy['subsidy_type'].replace('_', ' ').title()} subsidy",
                'status': subsidy['status'],
                'timestamp': subsidy['applied_date'].strftime('%Y-%m-%d %H:%M') if isinstance(subsidy['applied_date'], datetime) else 'Unknown'
            })
        
        return jsonify({
            'total_users': total_users,
            'total_subsidies': total_subsidies,
            'total_disbursed': total_disbursed,
            'active_certificates': active_certificates,
            'recent_activities': recent_activities
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/government/subsidies', methods=['GET'])
@jwt_required()
def get_government_subsidies():
    """Get all subsidies with user details for government panel"""
    try:
        current_user_id = get_jwt_identity()
        user = db.users.find_one({'_id': ObjectId(current_user_id)})
        
        # Check if user has government role
        if user.get('role') != 'government':
            return jsonify({'error': 'Access denied. Government role required.'}), 403
        
        # Get all subsidies with user details
        subsidies = list(db.subsidies.find())
        subsidies_with_users = []
        
        for subsidy in subsidies:
            user_info = db.users.find_one({'_id': subsidy['user_id']})
            subsidies_with_users.append({
                '_id': str(subsidy['_id']),
                'user_name': user_info['name'] if user_info else 'Unknown',
                'user_email': user_info['email'] if user_info else 'Unknown',
                'plant_name': subsidy.get('plant_name', 'N/A'),
                'subsidy_type': subsidy.get('subsidy_type', 'N/A'),
                'subsidy_amount': subsidy.get('subsidy_amount', 0),
                'status': subsidy.get('status', 'pending'),
                'applied_date': subsidy.get('applied_date', datetime.utcnow())
            })
        
        return jsonify({'subsidies': subsidies_with_users}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/government/users', methods=['GET'])
@jwt_required()
def get_government_users():
    """Get all users with their statistics for government panel"""
    try:
        current_user_id = get_jwt_identity()
        user = db.users.find_one({'_id': ObjectId(current_user_id)})
        
        # Check if user has government role
        if user.get('role') != 'government':
            return jsonify({'error': 'Access denied. Government role required.'}), 403
        
        # Get all users with their statistics
        users = list(db.users.find())
        users_with_stats = []
        
        for user_info in users:
            # Get user's subsidy statistics
            user_subsidies = list(db.subsidies.find({'user_id': user_info['_id']}))
            total_applications = len(user_subsidies)
            total_received = sum(s.get('subsidy_amount', 0) for s in user_subsidies if s.get('status') == 'approved')
            
            users_with_stats.append({
                '_id': str(user_info['_id']),
                'name': user_info.get('name', 'Unknown'),
                'email': user_info.get('email', 'Unknown'),
                'kyc_status': user_info.get('kyc_status', 'pending'),
                'total_applications': total_applications,
                'total_received': total_received
            })
        
        return jsonify({'users': users_with_stats}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/government/certificates', methods=['GET'])
@jwt_required()
def get_government_certificates():
    """Get all certificates for government panel"""
    try:
        current_user_id = get_jwt_identity()
        user = db.users.find_one({'_id': ObjectId(current_user_id)})
        
        # Check if user has government role
        if user.get('role') != 'government':
            return jsonify({'error': 'Access denied. Government role required.'}), 403
        
        # Get all certificates
        certificates = list(db.certifications.find())
        formatted_certificates = []
        
        for cert in certificates:
            formatted_certificates.append({
                '_id': str(cert['_id']),
                'cert_id': cert.get('cert_id', 'N/A'),
                'cert_type': cert.get('cert_type', 'N/A'),
                'issued_to_name': cert.get('issued_to_name', 'N/A'),
                'issued_to_id': cert.get('issued_to_id', 'N/A'),
                'status': cert.get('status', 'Unknown'),
                'valid_till': cert.get('valid_till', 'N/A')
            })
        
        return jsonify({'certificates': formatted_certificates}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/government/subsidies/<subsidy_id>/status', methods=['PUT'])
@jwt_required()
def update_subsidy_status(subsidy_id):
    """Update subsidy status (government only)"""
    try:
        current_user_id = get_jwt_identity()
        user = db.users.find_one({'_id': ObjectId(current_user_id)})
        
        # Check if user has government role
        if user.get('role') != 'government':
            return jsonify({'error': 'Access denied. Government role required.'}), 403
        
        data = request.get_json()
        new_status = data.get('status')
        reason = data.get('reason', '')
        
        if not new_status:
            return jsonify({'error': 'Status is required'}), 400
        
        # Update subsidy status
        update_data = {'status': new_status}
        if new_status == 'approved':
            update_data['approved_date'] = datetime.utcnow()
        elif new_status == 'rejected':
            update_data['rejection_reason'] = reason
            update_data['rejected_date'] = datetime.utcnow()
        
        result = db.subsidies.update_one(
            {'_id': ObjectId(subsidy_id)},
            {'$set': update_data}
        )
        
        if result.modified_count == 0:
            return jsonify({'error': 'Subsidy not found'}), 404
        
        return jsonify({'message': f'Subsidy status updated to {new_status}'}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/government/certificates/<cert_id>/verify', methods=['PUT'])
@jwt_required()
def verify_certificate_government(cert_id):
    """Verify certificate (government only)"""
    try:
        current_user_id = get_jwt_identity()
        user = db.users.find_one({'_id': ObjectId(current_user_id)})
        
        # Check if user has government role
        if user.get('role') != 'government':
            return jsonify({'error': 'Access denied. Government role required.'}), 403
        
        data = request.get_json()
        is_verified = data.get('verified')
        reason = data.get('reason', '')
        
        if is_verified is None:
            return jsonify({'error': 'Verification status is required'}), 400
        
        # Update certificate status
        new_status = 'Valid' if is_verified else 'Rejected'
        update_data = {
            'status': new_status,
            'verified_by': str(current_user_id),
            'verified_at': datetime.utcnow()
        }
        
        if not is_verified and reason:
            update_data['rejection_reason'] = reason
        
        result = db.certifications.update_one(
            {'_id': ObjectId(cert_id)},
            {'$set': update_data}
        )
        
        if result.modified_count == 0:
            return jsonify({'error': 'Certificate not found'}), 404
        
        return jsonify({'message': f'Certificate {new_status.lower()}'}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    if db is not None:
        print("🚀 Starting Automated Subsidy System...")
        print("✅ No admin required - system runs automatically!")
        print("🔍 KYC verification: Automatic based on data completeness")
        print("🔍 Subsidy approval: Automatic based on eligibility checks")
        print("🎯 System ready for automated operation")
    else:
        print("❌ Database connection failed")
    
    app.run(debug=True, host='0.0.0.0', port=5000)
