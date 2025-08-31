# Razorpay Integration Guide

## Overview
This project now includes Razorpay payment integration for subsidy applications. Users must pay an application processing fee before their subsidy application is submitted.

## Features
- **Automatic Fee Calculation**: Calculates processing fee based on subsidy type and amount
- **Secure Payment**: Uses Razorpay's secure payment gateway
- **Payment Verification**: Verifies payment before processing application
- **User-Friendly**: Shows fee breakdown and payment modal

## Setup Instructions

### 1. Backend Setup

#### Install Dependencies
```bash
cd backend
pip install razorpay
```

#### Environment Configuration
Create a `.env` file in the backend directory:
```env
# Razorpay Configuration
RAZORPAY_KEY_ID=rzp_test_YourTestKeyId
RAZORPAY_KEY_SECRET=YourTestKeySecret

# For production:
# RAZORPAY_KEY_ID=rzp_live_YourLiveKeyId
# RAZORPAY_KEY_SECRET=YourLiveKeySecret
```

#### Get Razorpay Keys
1. Sign up at [Razorpay Dashboard](https://dashboard.razorpay.com/)
2. Go to Settings → API Keys
3. Generate a new key pair
4. Use test keys for development, live keys for production

### 2. Frontend Setup

#### Install Dependencies
```bash
cd frontend
npm install razorpay
```

#### Update Razorpay Key
In each subsidy form component, update the Razorpay key:
```javascript
const options = {
  key: 'rzp_test_YourActualTestKeyId', // Replace with your actual key
  // ... other options
};
```

## How It Works

### 1. Fee Calculation
When user fills the form and clicks "Calculate Fee & Proceed":
- Backend calculates application fee based on subsidy type
- Base fee: ₹500
- Processing fee: 0.5% of estimated subsidy amount
- Maximum total fee: ₹2000

### 2. Payment Flow
1. **Calculate Fee**: Shows fee breakdown modal
2. **Create Order**: Backend creates Razorpay order
3. **Payment**: User completes payment via Razorpay
4. **Verification**: Backend verifies payment signature
5. **Application**: Creates subsidy application in database

### 3. API Endpoints

#### Calculate Fee
```
POST /api/payment/calculate-fee
Body: { subsidy_type, form_data }
```

#### Create Order
```
POST /api/payment/create-order
Body: { subsidy_type, form_data }
```

#### Verify Payment
```
POST /api/payment/verify
Body: { razorpay_payment_id, razorpay_order_id, razorpay_signature, subsidy_type, form_data }
```

## Fee Structure

| Subsidy Type | Base Fee | Processing Fee | Max Total |
|--------------|----------|----------------|-----------|
| Hydrogen Plant | ₹500 | 0.5% of subsidy | ₹2000 |
| Solar Energy | ₹500 | 0.5% of subsidy | ₹2000 |
| EV Charging | ₹500 | 0.5% of subsidy | ₹2000 |
| Waste to Energy | ₹500 | 0.5% of subsidy | ₹2000 |

## Security Features

1. **Payment Signature Verification**: Ensures payment authenticity
2. **JWT Authentication**: All payment endpoints require valid user session
3. **Duplicate Prevention**: Prevents multiple applications for same subsidy type
4. **Amount Validation**: Validates payment amounts on server side

## Testing

### Test Cards (Razorpay Test Mode)
- **Success**: 4111 1111 1111 1111
- **Failure**: 4000 0000 0000 0002
- **CVV**: Any 3 digits
- **Expiry**: Any future date

### Test Mode vs Live Mode
- **Development**: Use test keys and test cards
- **Production**: Use live keys and real payment methods

## Troubleshooting

### Common Issues

1. **Payment Not Processing**
   - Check Razorpay key configuration
   - Verify network connectivity
   - Check browser console for errors

2. **Fee Calculation Errors**
   - Ensure all form fields are filled
   - Check backend calculation functions
   - Verify subsidy amount calculations

3. **Payment Verification Failed**
   - Check payment signature verification
   - Ensure all payment data is received
   - Verify Razorpay webhook configuration

### Debug Mode
Enable debug logging in backend:
```python
import logging
logging.basicConfig(level=logging.DEBUG)
```

## Production Checklist

- [ ] Replace test keys with live keys
- [ ] Configure webhook endpoints
- [ ] Set up SSL certificates
- [ ] Test payment flow thoroughly
- [ ] Monitor payment success rates
- [ ] Set up error logging and alerts

## Support

For Razorpay-specific issues:
- [Razorpay Documentation](https://razorpay.com/docs/)
- [Razorpay Support](https://razorpay.com/support/)

For application-specific issues:
- Check backend logs
- Verify database connections
- Test API endpoints individually
