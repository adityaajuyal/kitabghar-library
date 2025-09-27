# Kitabghar - Library Management System

A simple, responsive library management web application built with vanilla HTML, CSS, and JavaScript. This system allows students to browse and request books while providing administrators with tools to manage the library catalog and handle requests.

## Features

### User Features
- **Book Browsing**: View all available books with detailed information
- **Search Functionality**: Search books by title, author, or category
- **Book Request System**: Submit requests for available books
- **Form Validation**: Client-side validation for all required fields
- **Responsive Design**: Works seamlessly on desktop and mobile devices

### Admin Features
- **Secure Login**: Simple password-based authentication (demo: `admin123`)
- **Dashboard**: Overview of library statistics
- **Request Management**: View, approve, reject, and delete book requests
- **Book Management**: Add new books, toggle availability, delete books
- **Excel Export**: Export book requests to Excel format using SheetJS
- **Persistent Storage**: All data stored in browser's localStorage

## Project Structure

```
Kitabghar/
├── index.html          # Main user interface
├── admin.html          # Admin panel
├── styles.css          # Complete styling for both interfaces
├── user.js            # User functionality and form validation
├── admin.js           # Admin functionality and Excel export
├── books.json         # Sample book data (6 books)
└── README.md          # This file
```

## Getting Started

### Prerequisites
- A modern web browser
- A local web server (recommended for file loading)

### Installation & Setup

1. **Clone or download** all files to a local directory
2. **Start a local web server** (required for JSON file loading):
   
   Using Python 3:
   ```bash
   python -m http.server 8000
   ```
   
   Using Node.js:
   ```bash
   npx serve .
   ```
   
   Using PHP:
   ```bash
   php -S localhost:8000
   ```

3. **Open your browser** and navigate to:
   - User Interface: `http://localhost:8000/index.html`
   - Admin Panel: `http://localhost:8000/admin.html`

### Demo Credentials
- **Admin Password**: `admin123`

## Usage Guide

### For Students
1. Visit the main page (`index.html`)
2. Browse available books or use the search feature
3. Fill out the book request form with:
   - Full Name (required)
   - ERP ID (5-10 digits, required)
   - Phone Number (10-11 digits, required)
   - Select desired book (required)
   - Optional message
4. Submit the request and note your request ID

### For Administrators
1. Visit the admin panel (`admin.html`)
2. Login with the demo password: `admin123`
3. View dashboard statistics
4. **Manage Requests**:
   - View all student requests
   - Approve or reject pending requests
   - Delete completed requests
   - Export requests to Excel format
5. **Manage Books**:
   - Add new books to the catalog
   - Toggle book availability
   - Delete books from the catalog

## Technical Details

### Data Storage
- **localStorage**: All data persists in browser's localStorage
- **books.json**: Initial book data (loaded once, then managed via localStorage)
- **Session Management**: Admin authentication uses sessionStorage

### Key JavaScript Functions

#### User Interface (`user.js`)
- `loadBooks()`: Load and display book catalog
- `searchBooks()`: Filter books by search terms
- `validateForm()`: Comprehensive form validation
- `submitBookRequest()`: Handle form submission

#### Admin Panel (`admin.js`)
- `handleLogin()`: Admin authentication
- `loadAdminData()`: Load requests and books
- `exportToExcel()`: Generate Excel reports using SheetJS
- `updateRequestStatus()`: Approve/reject requests

### Form Validation Rules
- **Name**: Required, minimum 2 characters, letters and spaces only
- **ERP ID**: Required, 5-10 digits only
- **Phone**: Required, 10-11 digits only
- **Book Selection**: Must select an available book

### External Dependencies
- **SheetJS**: CDN-loaded library for Excel export functionality
- **CDN URL**: `https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js`

## Browser Compatibility
- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

## Security Considerations

⚠️ **Important**: This is a demo application with client-side authentication. For production use:
- Implement proper server-side authentication
- Use secure password hashing
- Add HTTPS encryption
- Implement proper input sanitization
- Use a real database instead of localStorage

## Sample Data

The application includes 6 sample books:
1. To Kill a Mockingbird - Harper Lee (Classic Fiction)
2. 1984 - George Orwell (Dystopian Fiction)  
3. The Catcher in the Rye - J.D. Salinger (Coming-of-age Fiction)
4. Pride and Prejudice - Jane Austen (Romance)
5. The Great Gatsby - F. Scott Fitzgerald (American Literature)
6. Dune - Frank Herbert (Science Fiction)

## Customization

### Adding More Books
1. Edit `books.json` to add more sample books, or
2. Use the admin panel to add books dynamically

### Styling
- Modify `styles.css` to customize the appearance
- The design uses CSS Grid and Flexbox for responsive layouts
- Color scheme can be easily changed by updating CSS custom properties

### Functionality
- Extend validation rules in `validateField()` function
- Add more book metadata fields as needed
- Implement additional admin features

## Troubleshooting

### Common Issues

1. **Books not loading**:
   - Ensure you're running a local web server
   - Check browser console for CORS errors

2. **Admin login not working**:
   - Verify password is exactly: `admin123`
   - Check browser console for JavaScript errors

3. **Excel export not working**:
   - Ensure internet connection for SheetJS CDN
   - Check browser console for library loading errors

4. **Form validation issues**:
   - Ensure all required fields meet validation criteria
   - Check browser console for validation errors

## Client-only Deployment

This application is built for client-side deployment and works entirely in the browser without requiring a backend server.

### Data Storage
- **localStorage**: All user requests and book modifications are stored in the browser's localStorage
- **Sample Data**: Initial books are loaded from `books.json`, then managed through localStorage
- **Session Data**: Admin authentication uses sessionStorage for temporary login state

### Reset Sample Data
To restore original sample data:
1. Open browser developer tools (F12)
2. Go to **Application** > **Storage** > **Local Storage**
3. Delete keys: `library_requests` and `library_books`
4. Refresh the page to reload sample books from `books.json`

### Test Excel Export
1. Login to admin panel with password `admin123`
2. Add some test requests through the user interface
3. Navigate to **Requests** tab in admin panel
4. Click **Export to Excel** - file `library_requests.xlsx` will download
5. Requires internet connection for SheetJS CDN

### Deploy to GitHub Pages
```bash
# Create Git repository
git init
git add .
git commit -m "Initial commit: Library Management System"

# Create GitHub repository and push
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
git push -u origin main

# Enable GitHub Pages
# Go to repository Settings > Pages > Source: Deploy from branch (main)
```

**Live URL**: `https://YOUR_USERNAME.github.io/YOUR_REPO_NAME/`

### Mobile-Responsive Features
- **Touch-friendly interface** optimized for smartphones and tablets
- **Responsive design** with mobile-first CSS approach
- **Card-based layouts** for better mobile viewing experience
- **Optimized forms** with mobile-appropriate input types

## Future Enhancements

- User account system with personal request history
- Email notifications for request status updates
- Advanced search with filters and sorting
- Book reservation system
- Integration with external book APIs
- Mobile app version
- Real-time notifications

## License

This project is created for educational purposes and is free to use and modify.

## Support

For questions or issues, please check the browser console for error messages and ensure all files are properly served through a web server.