# MySQL Database Setup Guide for Grilli Restaurant

## Prerequisites
- MySQL Server installed and running
- MySQL Workbench installed
- Node.js (v14 or higher) installed

## Step 1: Database Setup

### 1.1 Open MySQL Workbench
1. Launch MySQL Workbench
2. Connect to your MySQL server (usually localhost:3306)
3. Enter your MySQL root password

### 1.2 Create Database
1. Open a new SQL tab
2. Copy and paste the contents of `database/restaurant_schema.sql`
3. Execute the script (Ctrl+Shift+Enter or click the lightning bolt)
4. Verify the database `grilli_restaurant` is created with all tables

### 1.3 Verify Tables
Run this query to verify all tables are created:
```sql
USE grilli_restaurant;
SHOW TABLES;
```

You should see:
- users
- categories
- menu_items
- orders
- order_items
- reservations
- feedback
- admin_users

## Step 2: Backend API Setup

### 2.1 Install Dependencies
```bash
cd backend
npm install
```

### 2.2 Configure Environment
1. Copy `config.env` and rename it to `.env`
2. Update the database credentials:
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_actual_mysql_password
DB_NAME=grilli_restaurant
```

### 2.3 Start the API Server
```bash
# Development mode (with auto-restart)
npm run dev

# Production mode
npm start
```

The API will be available at: `http://localhost:3000`

## Step 3: Test Database Connection

### 3.1 Health Check
Visit: `http://localhost:3000/health`

### 3.2 Test API Endpoints
```bash
# Get feedback (public endpoint)
curl http://localhost:3000/api/feedback/public

# Register a new user
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "firstName": "John",
    "lastName": "Doe"
  }'
```

## Step 4: Update Frontend

### 4.1 Update JavaScript to use API
The frontend needs to be updated to call the API endpoints instead of using localStorage.

### 4.2 CORS Configuration
Make sure your frontend is served from `http://localhost:8000` to match the CORS configuration.

## Database Schema Overview

### Users Table
- Stores customer account information
- Includes authentication data

### Categories Table
- Menu categories (Appetizers, Main Course, etc.)

### Menu Items Table
- Individual menu items with pricing and details

### Orders Table
- Customer orders with status tracking

### Order Items Table
- Individual items within each order

### Reservations Table
- Table booking information

### Feedback Table
- Customer reviews and ratings

### Admin Users Table
- Admin panel access control

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile

### Feedback
- `POST /api/feedback/submit` - Submit feedback (requires auth)
- `GET /api/feedback/public` - Get public feedback
- `GET /api/feedback/admin` - Admin: Get all feedback
- `PUT /api/feedback/admin/:id/approve` - Admin: Approve/disapprove feedback
- `DELETE /api/feedback/admin/:id` - Admin: Delete feedback
- `GET /api/feedback/admin/statistics` - Admin: Get feedback statistics

## Troubleshooting

### Database Connection Issues
1. Check MySQL server is running
2. Verify credentials in `.env` file
3. Ensure database `grilli_restaurant` exists
4. Check firewall settings

### API Issues
1. Verify all dependencies are installed
2. Check port 3000 is not in use
3. Review server logs for errors
4. Test with Postman or curl

### CORS Issues
1. Ensure frontend is served from `http://localhost:8000`
2. Check CORS configuration in `server.js`

## Security Notes

1. Change default admin passwords
2. Use strong JWT secrets in production
3. Enable HTTPS in production
4. Regularly backup your database
5. Keep dependencies updated

## Next Steps

1. Test all API endpoints
2. Update frontend to use API
3. Add more menu items and categories
4. Implement order management
5. Add reservation system
6. Set up admin authentication
