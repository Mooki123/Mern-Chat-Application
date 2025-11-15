# 💬 Fullstack Chat Application

A modern, real-time chat application built with the MERN stack (MongoDB, Express, React, Node.js) featuring real-time messaging, user authentication, profile management, and image sharing capabilities.

## ✨ Features

- 🔐 **User Authentication** - Secure signup and login with JWT tokens
- 💬 **Real-time Messaging** - Instant messaging using Socket.IO
- 👥 **User Management** - View and chat with other users
- 📸 **Image Sharing** - Send images in chat messages via Cloudinary
- 🎨 **Modern UI** - Beautiful, responsive design with Tailwind CSS and DaisyUI
- 🌓 **Theme Support** - Dark and light theme modes
- 👤 **Profile Management** - Update profile picture and user information
- 🔒 **Protected Routes** - Secure authentication middleware
- ⚡ **Fast Performance** - Built with Vite for optimal development and production builds

## 🛠️ Tech Stack

### Frontend

- **React 18** - UI library
- **Vite** - Build tool and dev server
- **React Router DOM** - Client-side routing
- **Zustand** - State management
- **Socket.IO Client** - Real-time communication
- **Axios** - HTTP client
- **Tailwind CSS** - Utility-first CSS framework
- **DaisyUI** - Tailwind CSS component library
- **Lucide React** - Icon library
- **React Hot Toast** - Toast notifications

### Backend

- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database (via Mongoose)
- **Socket.IO** - Real-time bidirectional communication
- **JWT** - Authentication tokens
- **bcryptjs** - Password hashing
- **Cloudinary** - Image upload and storage
- **Cookie Parser** - Cookie handling
- **CORS** - Cross-origin resource sharing

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v16 or higher)
- **npm** or **yarn**
- **MongoDB** (local installation or MongoDB Atlas account)
- **Cloudinary** account (for image uploads)

## 🚀 Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd fullstack-chat-app-master
   ```

2. **Install backend dependencies**

   ```bash
   cd backend
   npm install
   ```

3. **Install frontend dependencies**
   ```bash
   cd ../frontend
   npm install
   ```

## ⚙️ Environment Variables

Create a `.env` file in the `backend` directory with the following variables:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# MongoDB Connection
MONGODB_URI=your_mongodb_connection_string

# JWT Secret
JWT_SECRET=your_jwt_secret_key

# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

### Getting Environment Variables

1. **MongoDB URI**:

   - Local: `mongodb://localhost:27017/chat-app`
   - Atlas: Get connection string from MongoDB Atlas dashboard

2. **JWT Secret**: Generate a random string (e.g., use `openssl rand -base64 32`)

3. **Cloudinary**:
   - Sign up at [cloudinary.com](https://cloudinary.com)
   - Get your credentials from the dashboard

## 🏃 Running the Application

### Development Mode

1. **Start the backend server**

   ```bash
   cd backend
   npm run dev
   ```

   The backend will run on `http://localhost:5000`

2. **Start the frontend development server** (in a new terminal)
   ```bash
   cd frontend
   npm run dev
   ```
   The frontend will run on `http://localhost:5173`

### Production Mode

1. **Build the frontend**

   ```bash
   cd frontend
   npm run build
   ```

2. **Start the backend** (serves both API and frontend)
   ```bash
   cd backend
   npm start
   ```

## 📁 Project Structure

```
fullstack-chat-app-master/
├── backend/
│   ├── src/
│   │   ├── controllers/      # Request handlers
│   │   │   ├── auth.controller.js
│   │   │   └── message.controller.js
│   │   ├── lib/              # Utility libraries
│   │   │   ├── cloudinary.js
│   │   │   ├── db.js
│   │   │   ├── socket.js
│   │   │   └── utils.js
│   │   ├── middleware/        # Custom middleware
│   │   │   └── auth.middleware.js
│   │   ├── models/           # MongoDB models
│   │   │   ├── message.model.js
│   │   │   └── user.model.js
│   │   ├── routes/           # API routes
│   │   │   ├── auth.route.js
│   │   │   └── message.route.js
│   │   ├── seeds/            # Database seeds
│   │   │   └── user.seed.js
│   │   └── index.js          # Entry point
│   ├── package.json
│   └── .env                  # Environment variables (create this)
│
└── frontend/
    ├── src/
    │   ├── components/       # React components
    │   │   ├── ChatContainer.jsx
    │   │   ├── ChatHeader.jsx
    │   │   ├── MessageInput.jsx
    │   │   ├── Navbar.jsx
    │   │   ├── Sidebar.jsx
    │   │   └── skeletons/    # Loading skeletons
    │   ├── pages/            # Page components
    │   │   ├── HomePage.jsx
    │   │   ├── LoginPage.jsx
    │   │   ├── SignUpPage.jsx
    │   │   ├── ProfilePage.jsx
    │   │   └── SettingsPage.jsx
    │   ├── store/            # Zustand stores
    │   │   ├── useAuthStore.js
    │   │   ├── useChatStore.js
    │   │   └── useThemeStore.js
    │   ├── lib/              # Utility functions
    │   │   ├── axios.js
    │   │   └── utils.js
    │   ├── constants/        # Constants
    │   ├── App.jsx           # Main app component
    │   └── main.jsx          # Entry point
    ├── public/               # Static assets
    ├── package.json
    └── vite.config.js
```

## 🔌 API Endpoints

### Authentication

- `POST /api/auth/signup` - Register a new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/check` - Check authentication status
- `PUT /api/auth/update-profile` - Update user profile (protected)

### Messages

- `GET /api/messages/:id` - Get messages between users
- `POST /api/messages/send/:id` - Send a message (protected)

## 🎯 Key Features Explained

### Real-time Communication

The app uses Socket.IO for real-time messaging, allowing instant message delivery without page refreshes.

### Authentication Flow

- JWT tokens stored in HTTP-only cookies for security
- Protected routes on both frontend and backend
- Automatic token validation on each request

### Image Upload

- Images are uploaded to Cloudinary
- Supports profile pictures and message images
- Automatic optimization and CDN delivery

\
\lude it.
