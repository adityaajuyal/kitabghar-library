# Kitabghar Backend API

Backend server for the Kitabghar Library Management System built with Node.js, Express, and MongoDB.

## 🚀 Setup Instructions

### Prerequisites
- Node.js (version 16 or higher)
- MongoDB (local installation or cloud service like MongoDB Atlas)

### 1. Install MongoDB (Choose One Option)

#### Option A: Local Installation (Windows)
1. Download MongoDB Community Server from: https://www.mongodb.com/try/download/community
2. Install MongoDB following the installer
3. Start MongoDB service:
   ```powershell
   net start MongoDB
   ```

#### Option B: MongoDB Atlas (Cloud - Recommended)
1. Create free account at: https://cloud.mongodb.com/
2. Create a new cluster
3. Get connection string and update `.env` file:
   ```
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/libraryDB
   ```

#### Option C: Docker (if you have Docker)
```powershell
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

### 2. Install Dependencies
```powershell
cd backend
npm install
```

### 3. Environment Setup
The `.env` file is already created with:
```
MONGODB_URI=mongodb://localhost:27017/libraryDB
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

### 4. Start the Server

#### Development Mode (with auto-restart)
```powershell
npm run dev
```

#### Production Mode
```powershell
npm start
```

## 📚 API Endpoints

### Books
- `GET /books` - Get all books
- `POST /books` - Add new book
- `PATCH /books/:id` - Update book (copies, availability)
- `DELETE /books/:id` - Delete book (only if no active requests)

### Requests
- `GET /requests` - Get all requests
- `POST /requests` - Create new request
- `PATCH /requests/:id` - Update request status (approve/reject)
- `DELETE /requests/:id` - Delete request

### Export
- `GET /export` - Download Excel file of all requests

### Health
- `GET /health` - Server and database status

## 🔧 Testing the API

Once the server is running, test endpoints:

### Health Check
```powershell
curl http://localhost:5000/health
```

### Get All Books
```powershell
curl http://localhost:5000/books
```

### Add a Book
```powershell
curl -X POST http://localhost:5000/books -H "Content-Type: application/json" -d '{"title":"Sample Book","author":"Sample Author","copies":3}'
```

## 📝 Database Models

### Book Schema
```javascript
{
  title: String (required),
  author: String (required),
  copies: Number (min: 1, default: 1),
  category: String (default: 'General'),
  isbn: String,
  description: String,
  available: Boolean (default: true),
  timestamps: true
}
```

### Request Schema
```javascript
{
  name: String (required),
  erp: String (required),
  phone: String (required),
  email: String (required),
  bookId: ObjectId (ref: 'Book'),
  bookTitle: String (required),
  issueDate: Date (required),
  returnDate: Date,
  status: Enum ['pending', 'approved', 'rejected'],
  requestedAt: Date (default: now),
  approvedAt: Date,
  rejectedAt: Date,
  message: String,
  timestamps: true
}
```

## 🌐 CORS Configuration

The server is configured to accept requests from any origin. For production, update CORS settings in `server.js` to restrict to your frontend domain.

## 🔒 Security Notes

- This is a development setup with basic validation
- For production, add authentication middleware
- Implement rate limiting
- Use environment variables for sensitive data
- Enable HTTPS
- Add input sanitization

## 🐛 Troubleshooting

### MongoDB Connection Issues
1. Ensure MongoDB is running: `mongod --version`
2. Check connection string in `.env`
3. For Atlas, ensure IP is whitelisted

### Port Issues
If port 5000 is in use, change in `.env`:
```
PORT=3001
```

### Dependencies Issues
```powershell
rm node_modules -Recurse -Force
rm package-lock.json
npm install
```

## 📊 Server Logs

The server provides detailed logging:
- ✅ Successful operations
- ❌ Error messages with details
- 🚀 Server startup information
- 📚 Health check status

## 🔄 Integration with Frontend

Update your frontend JavaScript to call the API:

```javascript
// Example: Fetch books
const response = await fetch('http://localhost:5000/books');
const data = await response.json();

// Example: Create request
const response = await fetch('http://localhost:5000/requests', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    name: 'Student Name',
    erp: '12345',
    phone: '1234567890',
    email: 'student@example.com',
    bookId: 'book_object_id',
    bookTitle: 'Book Title',
    issueDate: '2025-09-28'
  })
});
```