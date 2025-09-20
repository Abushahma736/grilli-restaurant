# Grilli Restaurant - Full Stack Web Application

A complete restaurant management system with frontend, backend API, and MySQL database integration.

## 🏗️ Project Structure

```
grilli-restaurant/
├── frontend/                 # Frontend files
│   ├── index.html           # Main restaurant website
│   ├── admin.html           # Admin portal
│   ├── favicon.svg          # Website icon
│   └── assets/              # Static assets
│       ├── css/             # Stylesheets
│       ├── js/              # JavaScript files
│       └── images/          # Images and icons
├── backend/                 # Backend API
│   ├── server.js            # Main server file
│   ├── package.json         # Node.js dependencies
│   ├── .env                 # Environment variables
│   ├── config/              # Configuration files
│   │   └── database.js      # Database connection
│   ├── middleware/          # Express middleware
│   │   └── auth.js          # Authentication middleware
│   └── routes/              # API routes
│       ├── auth.js          # Authentication routes
│       └── feedback.js      # Feedback management routes
├── database/                # Database files
│   └── restaurant_schema.sql # MySQL database schema
├── docs/                    # Documentation
│   └── MYSQL_SETUP_GUIDE.md # Database setup guide
└── README.md               # This file
```

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- MySQL Server
- Python 3.x (for frontend server)

### 1. Database Setup
1. Open MySQL Workbench
2. Run the SQL script: `database/restaurant_schema.sql`
3. Verify database `grilli_restaurant` is created

### 2. Backend Setup
```bash
cd backend
npm install
# Update .env file with your MySQL credentials
npm start
```
Backend will run on: `http://localhost:3000`

### 3. Frontend Setup
```bash
cd frontend
python -m http.server 8000
```
Frontend will run on: `http://localhost:8000`

## 🌐 Access URLs

- **Main Website**: http://localhost:8000/index.html
- **Admin Portal**: http://localhost:8000/admin.html
- **API Health**: http://localhost:3000/health
- **API Base**: http://localhost:3000/api

## 🎯 Features

### Frontend
- ✅ Responsive restaurant website
- ✅ User authentication (login/register)
- ✅ Menu browsing with categories
- ✅ Shopping cart functionality
- ✅ Table reservations
- ✅ Customer feedback system
- ✅ Payment integration (Credit Card, PayPal, Cash, QR Code)
- ✅ Order tracking
- ✅ Admin portal for management

### Backend API
- ✅ RESTful API with Express.js
- ✅ MySQL database integration
- ✅ JWT authentication
- ✅ Password hashing with bcrypt
- ✅ Input validation
- ✅ Rate limiting and security
- ✅ CORS configuration

### Database
- ✅ User management
- ✅ Menu and categories
- ✅ Orders and order items
- ✅ Reservations
- ✅ Customer feedback
- ✅ Admin users

## 🔧 Configuration

### Environment Variables (.env)
```env
# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=grilli_restaurant

# Server Configuration
PORT=3000
NODE_ENV=development

# JWT Secret
JWT_SECRET=your_super_secret_jwt_key_here
```

## 📊 API Endpoints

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

## 🛠️ Development

### Running in Development Mode
```bash
# Backend with auto-restart
cd backend
npm run dev

# Frontend
cd frontend
python -m http.server 8000
```

### Database Schema
The database includes the following tables:
- `users` - Customer accounts
- `categories` - Menu categories
- `menu_items` - Individual menu items
- `orders` - Customer orders
- `order_items` - Items within orders
- `reservations` - Table bookings
- `feedback` - Customer reviews
- `admin_users` - Admin accounts

## 🔒 Security Features

- Password hashing with bcrypt
- JWT token authentication
- Rate limiting
- CORS protection
- Input validation
- SQL injection prevention
- Helmet security headers

## 📝 License

This project is licensed under the MIT License.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## 📞 Support

For support, email: booking@restaurant.com
