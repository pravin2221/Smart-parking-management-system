# 🚗 Smart Parking Management System

A comprehensive smart parking solution built with modern web technologies, featuring role-based access control, real-time slot monitoring, and automated parking management.

## 🌟 Features

### 👤 User Features
- **User Registration & Authentication**: Secure login/signup with role-based access
- **Vehicle Management**: Add and manage multiple vehicles
- **Real-time Parking Search**: Find nearby parking areas with live availability
- **Slot Booking**: Block parking slots for 3 minutes with geo-restriction (500m radius)
- **Booking History**: Track past parking sessions
- **Live Updates**: Real-time slot status via Supabase subscriptions

### 🏢 Owner Features
- **Parking Area Management**: Create and manage parking facilities
- **Slot Configuration**: Automatically generate parking slots
- **Revenue Tracking**: Monitor bookings and earnings
- **Real-time Monitoring**: Live slot occupancy updates

### 👨‍💼 Admin Features
- **System Oversight**: Manage all users, owners, and parking areas
- **Area Assignment**: Assign parking areas to owners
- **Global Monitoring**: View all bookings and system activity
- **User Management**: Admin controls over the entire system

## 🛠️ Tech Stack

### Backend
- **FastAPI**: High-performance async web framework
- **SQLAlchemy**: ORM for database operations
- **SQLite**: Lightweight database (easily switchable to PostgreSQL)
- **Pydantic**: Data validation and serialization
- **Uvicorn**: ASGI server for FastAPI

### Frontend
- **React 18**: Modern UI library with hooks
- **TypeScript**: Type-safe JavaScript
- **Vite**: Fast build tool and dev server
- **Axios**: HTTP client for API calls
- **Supabase**: Real-time database subscriptions
- **Lucide React**: Beautiful icons
- **Tailwind CSS**: Utility-first CSS framework

### Real-time Features
- **Supabase**: Real-time slot status updates
- **WebSocket Support**: Live notifications

## 📁 Project Structure

```
Smart Parking System/
├── backend/                          # FastAPI Backend
│   ├── app/
│   │   ├── main.py                  # FastAPI application
│   │   ├── db/
│   │   │   └── db_connection.py     # Database configuration
│   │   ├── models/
│   │   │   ├── sqlalchemy_models.py # SQLAlchemy models
│   │   │   └── pydantic_schemas.py  # Pydantic schemas
│   │   ├── routes/
│   │   │   ├── user_routes.py       # User endpoints
│   │   │   ├── owner_routes.py      # Owner endpoints
│   │   │   ├── admin_routes.py      # Admin endpoints
│   │   │   └── __init__.py          # Slot & booking routes
│   │   └── services/
│   │       └── parking_service.py   # Business logic
│   ├── requirements.txt             # Python dependencies
│   └── test.db                      # SQLite database
├── Smart Parking System/
│   └── frontend/                    # React Frontend
│       ├── src/
│       │   ├── pages/               # React components
│       │   │   ├── Login.tsx
│       │   │   ├── Register.tsx
│       │   │   ├── UserDashboard.tsx
│       │   │   ├── OwnerDashboard.tsx
│       │   │   └── AdminDashboard.tsx
│       │   ├── services/
│       │   │   └── api.ts           # API service functions
│       │   ├── lib/
│       │   │   └── supabaseClient.ts # Supabase configuration
│       │   └── App.tsx              # Main app component
│       ├── package.json
│       └── tsconfig.json
├── db_schema.sql                    # PostgreSQL schema (reference)
└── sqlite_schema.sql               # SQLite schema (current)
```

## 🚀 Quick Start

### Prerequisites
- **Python 3.8+**
- **Node.js 16+**
- **npm or yarn**

### Backend Setup

1. **Navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Create virtual environment:**
   ```bash
   python -m venv venv
   # Windows
   venv\Scripts\activate
   # Linux/Mac
   source venv/bin/activate
   ```

3. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Start the server:**
   ```bash
   uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   ```

   **API Documentation:** http://localhost:8000/docs

### Frontend Setup

1. **Navigate to frontend directory:**
   ```bash
   cd "Smart Parking System/frontend"
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start development server:**
   ```bash
   npm run dev
   ```

   **Application:** http://localhost:5175

## 🔧 Configuration

### Environment Variables

Create `.env` files in both backend and frontend directories:

**Backend (.env):**
```env
DATABASE_URL=sqlite:///./test.db
SECRET_KEY=your-secret-key-here
SUPABASE_URL=your-supabase-url
SUPABASE_ANON_KEY=your-supabase-anon-key
```

**Frontend (.env):**
```env
VITE_SUPABASE_URL=your-supabase-url
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

### Database Setup

The application uses SQLite by default. To switch to PostgreSQL:

1. Update `DATABASE_URL` in `backend/app/db/db_connection.py`
2. Install PostgreSQL and create a database
3. Run the schema from `db_schema.sql`

## 📊 Database Schema

### Core Tables

- **Users**: Customer accounts
- **Owners**: Parking facility owners
- **Vehicle**: User vehicles
- **Parking_Area**: Parking facilities
- **Slot**: Individual parking spaces
- **Booking**: Parking reservations
- **Entry_Exit_Log**: Parking session records

### Key Relationships

```
Users (1) ──── (N) Vehicle
Users (1) ──── (N) Booking
Owners (1) ──── (N) Parking_Area
Parking_Area (1) ──── (N) Slot
Slot (1) ──── (N) Booking
Booking (1) ──── (1) Entry_Exit_Log
```

## 🔐 Authentication & Roles

### User Roles
- **User**: Can book parking slots
- **Owner**: Can manage parking areas
- **Admin**: Full system access

### Default Admin Account
- **Email**: `admin@parking.com`
- **Password**: `admin123`

## 🌐 API Endpoints

### Authentication
- `POST /api/users/login` - User login
- `POST /api/owners/login` - Owner/Admin login
- `POST /api/users/register` - User registration
- `POST /api/owners/register` - Owner registration

### User Operations
- `GET /api/users/parking/nearby` - Get nearby parking
- `POST /api/users/vehicle/add` - Add vehicle
- `GET /api/vehicles/user/{user_id}` - Get user vehicles
- `GET /api/bookings/active/{user_id}` - Get active booking
- `GET /api/bookings/history/{user_id}` - Get booking history

### Parking Operations
- `GET /api/slots/area/{area_id}` - Get slots in area
- `POST /api/slots/block` - Block a parking slot
- `POST /api/entry-exit/entry` - Record entry
- `POST /api/entry-exit/exit` - Record exit

### Admin Operations
- `GET /api/admin/parking/all` - Get all parking areas
- `POST /api/admin/parking/create` - Create parking area
- `PUT /api/admin/parking/{area_id}/update-slots` - Update slot count
- `GET /api/admin/bookings/all` - Get all bookings

## 🎨 UI Features

### Design System
- **Glassmorphism**: Modern frosted glass effects
- **Dark Theme**: Professional dark color scheme
- **Responsive**: Mobile-first design
- **Animations**: Smooth transitions and micro-interactions

### Key Components
- **Role-based Dashboards**: Different interfaces for each user type
- **Real-time Updates**: Live slot status indicators
- **Interactive Maps**: Location-based parking discovery
- **Modal Forms**: Clean data entry interfaces

## 🔄 Real-time Features

### Supabase Integration
- **Slot Status Updates**: Live availability changes
- **Booking Notifications**: Instant booking confirmations
- **Cross-tab Sync**: Consistent state across browser tabs

### WebSocket Support
- **Live Monitoring**: Real-time parking area status
- **Instant Alerts**: Booking and payment notifications

## 🧪 Testing

### API Testing
```bash
# Test user registration
curl -X POST "http://localhost:8000/api/users/register" \
  -H "Content-Type: application/json" \
  -d '{"first_name":"Test","last_name":"User","email":"test@example.com","phone_number":"1234567890","password":"password123","latitude":12.9716,"longitude":77.5946}'
```

### Frontend Testing
```bash
cd "Smart Parking System/frontend"
npm run build  # Check for TypeScript errors
npm run preview  # Test production build
```

## 🚀 Deployment

### Backend Deployment
```bash
# Using Docker
docker build -t smart-parking-backend .
docker run -p 8000:8000 smart-parking-backend

# Using Railway/Render/Heroku
# Set environment variables and deploy
```

### Frontend Deployment
```bash
npm run build
# Deploy dist/ folder to Netlify, Vercel, or any static host
```

### Database Deployment
- **SQLite**: File-based (development)
- **PostgreSQL**: Cloud database (production)
- **Supabase**: Real-time database service

## 🤝 Contributing

1. **Fork the repository**
2. **Create a feature branch:**
   ```bash
   git checkout -b feature/amazing-feature
   ```
3. **Commit changes:**
   ```bash
   git commit -m 'Add amazing feature'
   ```
4. **Push to branch:**
   ```bash
   git push origin feature/amazing-feature
   ```
5. **Open a Pull Request**

### Development Guidelines
- Follow TypeScript/React best practices
- Write clear commit messages
- Test API endpoints thoroughly
- Maintain consistent code style
- Update documentation for new features

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **FastAPI** for the excellent web framework
- **Supabase** for real-time database capabilities
- **React** for the powerful UI library
- **Tailwind CSS** for the utility-first styling approach

## 📞 Support

For support, email support@smartparking.com or create an issue in this repository.

---

**Built with ❤️ for smarter parking solutions**