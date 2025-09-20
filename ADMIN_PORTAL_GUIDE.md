# Grilli Restaurant Admin Portal Guide

## 🚀 Quick Start

### Option 1: Start Everything at Once
1. Double-click `start-all-services.bat`
2. This will start both backend and frontend servers
3. Admin portal will open automatically

### Option 2: Start Services Separately
1. **Backend Server**: Double-click `start-server.bat`
2. **Frontend Server**: Double-click `start-frontend.bat`
3. **Admin Portal**: Go to `http://localhost:8000/admin.html`

### Option 3: Keep Server Running (Recommended)
1. Double-click `keep-server-running.bat`
2. This will automatically restart the server if it stops
3. Open another window and run `start-frontend.bat`

## 🔧 Admin Portal Features

### 📊 Dashboard
- Real-time statistics
- Order counts, revenue, customer data
- Visual charts and graphs

### 🛒 Order Management
- View all orders from website
- Update order status (pending → confirmed → preparing → ready → delivered)
- View detailed order information
- Customer details for each order

### 🍽️ Menu Management
- View all menu items
- Make items available/unavailable
- Edit menu item details
- Delete menu items
- Manage categories

### 👥 Customer Management
- View all registered customers
- Customer order history
- Customer reservation history
- Edit customer information

### 📅 Reservation Management
- View all table reservations
- Confirm or cancel reservations
- Customer details for each reservation
- Date and time management

## 🛠️ Troubleshooting

### If Admin Portal Stops Working:
1. Check if backend server is running
2. Go to `http://localhost:3000/health` - should show "API is running"
3. If not running, double-click `keep-server-running.bat`

### If Data Not Loading:
1. Check browser console for errors (F12)
2. Make sure MySQL database is running
3. Restart the backend server

### If Frontend Not Loading:
1. Make sure Python is installed
2. Double-click `start-frontend.bat`
3. Go to `http://localhost:8000`

## 📱 URLs
- **Main Website**: http://localhost:8000
- **Admin Portal**: http://localhost:8000/admin.html
- **Backend API**: http://localhost:3000
- **Health Check**: http://localhost:3000/health

## 🎯 Admin Portal Sections

1. **Dashboard** - Overview and statistics
2. **Orders** - Manage all customer orders
3. **Menu Management** - Control menu items
4. **Reservations** - Manage table bookings
5. **Customers** - View customer database
6. **Customer Feedback** - Manage reviews
7. **Reports** - Business analytics
8. **Settings** - System configuration

## ✅ Success Indicators
- Backend server shows "Server running on port 3000"
- Frontend server shows "Serving HTTP on 0.0.0.0 port 8000"
- Admin portal loads without errors
- Data appears in all sections
- You can click buttons and see changes

## 🔄 Keeping Services Running
The `keep-server-running.bat` script will automatically restart the backend server if it stops. This is the most reliable way to keep your admin portal working continuously.
