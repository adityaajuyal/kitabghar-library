// Enhanced Admin panel JavaScript for library management system
// Handles authentication, request management, book management, Excel export, and mobile-friendly UI

// Global variables
let currentRequests = [];
let currentBooks = [];
let isLoggedIn = false;
let currentAction = null; // For confirmation dialogs
let editingBookId = null; // For editing book copies

// Admin credentials (stored client-side for demo purposes)
const ADMIN_PASSWORD = 'admin123';

// DOM loaded event listener
document.addEventListener('DOMContentLoaded', function() {
    initializeAdminPanel();
});

/**
 * Initialize admin panel functionality
 */
function initializeAdminPanel() {
    // Check if already logged in
    checkAuthStatus();
    
    // Setup event listeners
    setupEventListeners();
    
    if (isLoggedIn) {
        loadAdminData();
    }
}

/**
 * Check authentication status from sessionStorage
 */
function checkAuthStatus() {
    isLoggedIn = sessionStorage.getItem('adminLoggedIn') === 'true';
    updateUIBasedOnAuth();
}

/**
 * Update UI based on authentication status
 */
function updateUIBasedOnAuth() {
    const loginSection = document.getElementById('loginSection');
    const adminDashboard = document.getElementById('adminDashboard');
    const logoutBtn = document.getElementById('logoutBtn');
    
    if (isLoggedIn) {
        loginSection.style.display = 'none';
        adminDashboard.style.display = 'block';
        logoutBtn.style.display = 'inline-block';
    } else {
        loginSection.style.display = 'block';
        adminDashboard.style.display = 'none';
        logoutBtn.style.display = 'none';
    }
}

/**
 * Setup all event listeners
 */
function setupEventListeners() {
    // Login form submission
    const loginForm = document.getElementById('adminLoginForm');
    loginForm.addEventListener('submit', handleLogin);
    
    // Add book form submission
    const newBookForm = document.getElementById('newBookForm');
    newBookForm.addEventListener('submit', handleAddBook);
}

/**
 * Handle admin login
 * @param {Event} e - Form submission event
 */
function handleLogin(e) {
    e.preventDefault();
    
    const passwordField = document.getElementById('adminPassword');
    const password = passwordField.value;
    const errorElement = document.getElementById('loginError');
    
    // Clear previous errors
    errorElement.textContent = '';
    
    // Validate password
    if (password === ADMIN_PASSWORD) {
        // Set authentication status
        isLoggedIn = true;
        sessionStorage.setItem('adminLoggedIn', 'true');
        
        // Update UI and load data
        updateUIBasedOnAuth();
        loadAdminData();
        
        // Clear login form
        passwordField.value = '';
        showAdminMessage('Login successful!', 'success');
        
    } else {
        errorElement.textContent = 'Invalid password. Please try again.';
        passwordField.value = '';
    }
}

/**
 * Handle admin logout
 */
function logout() {
    isLoggedIn = false;
    sessionStorage.removeItem('adminLoggedIn');
    updateUIBasedOnAuth();
    showAdminMessage('Logged out successfully.', 'success');
}

/**
 * Load admin dashboard data
 */
async function loadAdminData() {
    try {
        await loadBooks();
        loadRequests();
        updateDashboardStats();
        displayRequests();
        displayBooks();
    } catch (error) {
        console.error('Error loading admin data:', error);
        showAdminMessage('Error loading data. Please refresh the page.', 'error');
    }
}

/**
 * Load books data from localStorage or JSON file, then migrate to library_books key
 */
async function loadBooks() {
    try {
        // Try library_books key first (new format with copies)
        let storedBooks = localStorage.getItem('library_books');
        if (storedBooks) {
            currentBooks = JSON.parse(storedBooks);
        } else {
            // Try old libraryBooks key or JSON file
            storedBooks = localStorage.getItem('libraryBooks');
            if (storedBooks) {
                currentBooks = JSON.parse(storedBooks);
                // Migrate: add copies field if missing
                currentBooks = currentBooks.map(book => ({
                    ...book,
                    copies: book.copies || 1,
                    available: book.available !== false
                }));
            } else {
                // Fallback to JSON file
                const response = await fetch('books.json');
                if (response.ok) {
                    currentBooks = await response.json();
                    // Add copies field to JSON data
                    currentBooks = currentBooks.map(book => ({
                        ...book,
                        copies: 1,
                        available: book.available !== false
                    }));
                } else {
                    throw new Error('Failed to load books');
                }
            }
            // Save to new key
            localStorage.setItem('library_books', JSON.stringify(currentBooks));
        }
    } catch (error) {
        console.error('Error loading books:', error);
        currentBooks = [];
    }
}

/**
 * Load requests from localStorage (using library_requests key)
 */
function loadRequests() {
    try {
        currentRequests = JSON.parse(localStorage.getItem('library_requests') || '[]');
    } catch (error) {
        console.error('Error loading requests:', error);
        currentRequests = [];
    }
}

/**
 * Refresh requests data and update display
 */
function refreshRequests() {
    loadRequests();
    updateDashboardStats();
    displayRequests();
    showAdminMessage('Requests refreshed!', 'success');
}

/**
 * Update dashboard statistics
 */
function updateDashboardStats() {
    const today = new Date().toDateString();
    const approvedToday = currentRequests.filter(req => {
        return req.status === 'approved' && 
               req.approvedAt && 
               new Date(req.approvedAt).toDateString() === today;
    }).length;
    
    document.getElementById('totalBooks').textContent = currentBooks.length;
    document.getElementById('pendingRequests').textContent = 
        currentRequests.filter(req => req.status === 'pending').length;
    document.getElementById('totalRequests').textContent = currentRequests.length;
    document.getElementById('approvedToday').textContent = approvedToday;
}

/**
 * Display requests in both table and mobile card formats
 */
function displayRequests() {
    displayRequestsTable();
    displayRequestsCards();
}

/**
 * Display requests in table format (desktop)
 */
function displayRequestsTable() {
    const tbody = document.getElementById('requestsTableBody');
    
    if (currentRequests.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="no-data">No requests found</td></tr>';
        return;
    }
    
    tbody.innerHTML = currentRequests.map(request => `
        <tr>
            <td>${escapeHtml(request.id.substring(0, 10))}...</td>
            <td>${escapeHtml(request.name)}</td>
            <td>${escapeHtml(request.erp)}</td>
            <td>${escapeHtml(request.phone)}</td>
            <td>${escapeHtml(request.bookTitle || 'N/A')}</td>
            <td>${formatDate(request.issueDate)}</td>
            <td>${formatDateTime(request.requestedAt)}</td>
            <td><span class="status-badge status-${request.status}">${capitalizeFirst(request.status)}</span></td>
            <td>
                ${request.status === 'pending' ? `
                    <button class="action-btn approve" onclick="updateRequestStatus('${request.id}', 'approved')">Approve</button>
                    <button class="action-btn reject" onclick="updateRequestStatus('${request.id}', 'rejected')">Reject</button>
                ` : ''}
                <button class="action-btn delete" onclick="deleteRequest('${request.id}')">Delete</button>
            </td>
        </tr>
    `).join('');
}

/**
 * Display requests as mobile-friendly cards
 */
function displayRequestsCards() {
    const container = document.getElementById('requestsCards');
    
    if (currentRequests.length === 0) {
        container.innerHTML = '<div class="no-requests">No requests found</div>';
        return;
    }
    
    container.innerHTML = currentRequests.map(request => `
        <div class="request-mobile-card">
            <div class="card-header">
                <div class="card-title">${escapeHtml(request.name)}</div>
                <span class="status-badge status-${request.status}">${capitalizeFirst(request.status)}</span>
            </div>
            <div class="card-body">
                <div class="card-row">
                    <span class="card-label">ERP:</span>
                    <span class="card-value">${escapeHtml(request.erp)}</span>
                </div>
                <div class="card-row">
                    <span class="card-label">Phone:</span>
                    <span class="card-value">${escapeHtml(request.phone)}</span>
                </div>
                <div class="card-row">
                    <span class="card-label">Book:</span>
                    <span class="card-value">${escapeHtml(request.bookTitle || 'N/A')}</span>
                </div>
                <div class="card-row">
                    <span class="card-label">Issue Date:</span>
                    <span class="card-value">${formatDate(request.issueDate)}</span>
                </div>
                <div class="card-row">
                    <span class="card-label">Requested:</span>
                    <span class="card-value">${formatDateTime(request.requestedAt)}</span>
                </div>
            </div>
            <div class="card-actions">
                ${request.status === 'pending' ? `
                    <button class="action-btn approve" onclick="updateRequestStatus('${request.id}', 'approved')">Approve</button>
                    <button class="action-btn reject" onclick="updateRequestStatus('${request.id}', 'rejected')">Reject</button>
                ` : ''}
                <button class="action-btn delete" onclick="deleteRequest('${request.id}')">Delete</button>
            </div>
        </div>
    `).join('');
}

/**
 * Display books in both table and mobile card formats
 */
function displayBooks() {
    displayBooksTable();
    displayBooksCards();
}

/**
 * Display books in table format (desktop)
 */
function displayBooksTable() {
    const tbody = document.getElementById('booksTableBody');
    
    if (currentBooks.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="no-data">No books found</td></tr>';
        return;
    }
    
    tbody.innerHTML = currentBooks.map(book => `
        <tr>
            <td>${escapeHtml(book.id.toString())}</td>
            <td>${escapeHtml(book.title)}</td>
            <td>${escapeHtml(book.author)}</td>
            <td>${escapeHtml(book.category)}</td>
            <td>${book.copies || 1}</td>
            <td>
                <span class="availability ${book.available ? 'available' : 'unavailable'}">
                    ${book.available ? 'Yes' : 'No'}
                </span>
            </td>
            <td>${escapeHtml(book.isbn || 'N/A')}</td>
            <td>
                <button class="action-btn" onclick="editBookCopies('${book.id}')">Edit Copies</button>
                <button class="action-btn" onclick="toggleBookAvailability('${book.id}')">
                    ${book.available ? 'Mark Unavailable' : 'Mark Available'}
                </button>
                <button class="action-btn delete" onclick="deleteBook('${book.id}')">Delete</button>
            </td>
        </tr>
    `).join('');
}

/**
 * Display books as mobile-friendly cards
 */
function displayBooksCards() {
    const container = document.getElementById('booksCards');
    
    if (currentBooks.length === 0) {
        container.innerHTML = '<div class="no-requests">No books found</div>';
        return;
    }
    
    container.innerHTML = currentBooks.map(book => `
        <div class="book-mobile-card">
            <div class="card-header">
                <div class="card-title">${escapeHtml(book.title)}</div>
                <span class="availability ${book.available ? 'available' : 'unavailable'}">
                    ${book.available ? '✅ Available' : '❌ Unavailable'}
                </span>
            </div>
            <div class="card-body">
                <div class="card-row">
                    <span class="card-label">Author:</span>
                    <span class="card-value">${escapeHtml(book.author)}</span>
                </div>
                <div class="card-row">
                    <span class="card-label">Category:</span>
                    <span class="card-value">${escapeHtml(book.category)}</span>
                </div>
                <div class="card-row">
                    <span class="card-label">Copies:</span>
                    <span class="card-value">${book.copies || 1}</span>
                </div>
                <div class="card-row">
                    <span class="card-label">ISBN:</span>
                    <span class="card-value">${escapeHtml(book.isbn || 'N/A')}</span>
                </div>
            </div>
            <div class="card-actions">
                <button class="action-btn" onclick="editBookCopies('${book.id}')">Edit Copies</button>
                <button class="action-btn" onclick="toggleBookAvailability('${book.id}')">
                    ${book.available ? 'Unavailable' : 'Available'}
                </button>
                <button class="action-btn delete" onclick="deleteBook('${book.id}')">Delete</button>
            </div>
        </div>
    `).join('');
}

/**
 * Show/hide tabs
 * @param {string} tabName - Name of tab to show
 */
function showTab(tabName) {
    // Hide all tab contents
    const tabContents = document.querySelectorAll('.tab-content');
    tabContents.forEach(tab => tab.classList.remove('active'));
    
    // Remove active class from all tab buttons
    const tabButtons = document.querySelectorAll('.tab-btn');
    tabButtons.forEach(btn => btn.classList.remove('active'));
    
    // Show selected tab
    document.getElementById(tabName + 'Tab').classList.add('active');
    
    // Add active class to clicked button
    event.target.classList.add('active');
}

/**
 * Update request status with confirmation and timestamp
 * @param {string} requestId - Request ID
 * @param {string} status - New status (approved/rejected)
 */
function updateRequestStatus(requestId, status) {
    const request = currentRequests.find(req => req.id === requestId);
    if (!request) return;
    
    const actionText = status === 'approved' ? 'approve' : 'reject';
    showConfirmationDialog(
        `${capitalizeFirst(actionText)} Request`,
        `Are you sure you want to ${actionText} this request?`,
        `Student: ${request.name}\nBook: ${request.bookTitle}\nERP: ${request.erp}`,
        () => {
            try {
                const requestIndex = currentRequests.findIndex(req => req.id === requestId);
                if (requestIndex !== -1) {
                    currentRequests[requestIndex].status = status;
                    currentRequests[requestIndex][status + 'At'] = new Date().toISOString();
                    localStorage.setItem('library_requests', JSON.stringify(currentRequests));
                    
                    displayRequests();
                    updateDashboardStats();
                    showAdminMessage(`Request ${status} successfully!`, 'success');
                }
            } catch (error) {
                console.error('Error updating request status:', error);
                showAdminMessage('Error updating request status.', 'error');
            }
        }
    );
}

/**
 * Delete a request with confirmation
 * @param {string} requestId - Request ID to delete
 */
function deleteRequest(requestId) {
    const request = currentRequests.find(req => req.id === requestId);
    if (!request) return;
    
    showConfirmationDialog(
        'Delete Request',
        'Are you sure you want to delete this request?',
        `Student: ${request.name}\nBook: ${request.bookTitle}\nERP: ${request.erp}\n\nThis action cannot be undone.`,
        () => {
            try {
                currentRequests = currentRequests.filter(req => req.id !== requestId);
                localStorage.setItem('library_requests', JSON.stringify(currentRequests));
                
                displayRequests();
                updateDashboardStats();
                showAdminMessage('Request deleted successfully!', 'success');
            } catch (error) {
                console.error('Error deleting request:', error);
                showAdminMessage('Error deleting request.', 'error');
            }
        }
    );
}

/**
 * Show/hide add book form
 */
function showAddBookForm() {
    document.getElementById('addBookForm').style.display = 'block';
    document.getElementById('bookTitle').focus();
}

function hideAddBookForm() {
    document.getElementById('addBookForm').style.display = 'none';
    document.getElementById('newBookForm').reset();
}

/**
 * Handle adding new book
 * @param {Event} e - Form submission event
 */
function handleAddBook(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const newBook = {
        id: generateBookId(),
        title: formData.get('title').trim(),
        author: formData.get('author').trim(),
        category: formData.get('category').trim(),
        copies: parseInt(formData.get('copies')) || 1,
        isbn: formData.get('isbn').trim(),
        description: formData.get('description').trim(),
        available: true
    };
    
    // Basic validation
    if (!newBook.title || !newBook.author || !newBook.category) {
        showAdminMessage('Please fill in all required fields.', 'error');
        return;
    }
    
    if (newBook.copies < 1) {
        showAdminMessage('Number of copies must be at least 1.', 'error');
        return;
    }
    
    try {
        currentBooks.push(newBook);
        localStorage.setItem('library_books', JSON.stringify(currentBooks));
        
        // Also update the old key for compatibility
        localStorage.setItem('libraryBooks', JSON.stringify(currentBooks));
        
        displayBooks();
        updateDashboardStats();
        hideAddBookForm();
        showAdminMessage('Book added successfully!', 'success');
        
    } catch (error) {
        console.error('Error adding book:', error);
        showAdminMessage('Error adding book.', 'error');
    }
}

/**
 * Generate unique book ID
 * @returns {number} - Unique book ID
 */
function generateBookId() {
    const maxId = currentBooks.reduce((max, book) => Math.max(max, book.id || 0), 0);
    return maxId + 1;
}

/**
 * Edit book copies
 * @param {string} bookId - Book ID
 */
function editBookCopies(bookId) {
    const book = currentBooks.find(b => b.id == bookId);
    if (!book) return;
    
    editingBookId = bookId;
    document.getElementById('editCopiesInput').value = book.copies || 1;
    document.getElementById('bookEditInfo').textContent = 
        `Editing copies for: ${book.title} by ${book.author}`;
    document.getElementById('editCopiesModal').style.display = 'flex';
}

/**
 * Save book copies changes
 */
function saveBookCopies() {
    const newCopies = parseInt(document.getElementById('editCopiesInput').value);
    
    if (!newCopies || newCopies < 1) {
        showAdminMessage('Number of copies must be at least 1.', 'error');
        return;
    }
    
    try {
        const bookIndex = currentBooks.findIndex(book => book.id == editingBookId);
        if (bookIndex !== -1) {
            currentBooks[bookIndex].copies = newCopies;
            localStorage.setItem('library_books', JSON.stringify(currentBooks));
            localStorage.setItem('libraryBooks', JSON.stringify(currentBooks));
            
            displayBooks();
            closeEditCopiesModal();
            showAdminMessage('Book copies updated successfully!', 'success');
        }
    } catch (error) {
        console.error('Error updating book copies:', error);
        showAdminMessage('Error updating book copies.', 'error');
    }
}

/**
 * Close edit copies modal
 */
function closeEditCopiesModal() {
    document.getElementById('editCopiesModal').style.display = 'none';
    editingBookId = null;
}

/**
 * Toggle book availability
 * @param {string} bookId - Book ID
 */
function toggleBookAvailability(bookId) {
    try {
        const bookIndex = currentBooks.findIndex(book => book.id == bookId);
        if (bookIndex !== -1) {
            currentBooks[bookIndex].available = !currentBooks[bookIndex].available;
            localStorage.setItem('library_books', JSON.stringify(currentBooks));
            localStorage.setItem('libraryBooks', JSON.stringify(currentBooks));
            
            displayBooks();
            showAdminMessage('Book availability updated!', 'success');
        }
    } catch (error) {
        console.error('Error updating book availability:', error);
        showAdminMessage('Error updating book availability.', 'error');
    }
}

/**
 * Delete a book with confirmation (only if no pending/approved requests)
 * @param {string} bookId - Book ID to delete
 */
function deleteBook(bookId) {
    const book = currentBooks.find(b => b.id == bookId);
    if (!book) return;
    
    // Check for pending or approved requests for this book
    const activeRequests = currentRequests.filter(req => 
        req.bookId == bookId && (req.status === 'pending' || req.status === 'approved')
    );
    
    if (activeRequests.length > 0) {
        showAdminMessage(
            `Cannot delete book. There are ${activeRequests.length} pending/approved requests for this book.`,
            'error'
        );
        return;
    }
    
    showConfirmationDialog(
        'Delete Book',
        'Are you sure you want to delete this book?',
        `Title: ${book.title}\nAuthor: ${book.author}\nCopies: ${book.copies}\n\nThis action cannot be undone.`,
        () => {
            try {
                currentBooks = currentBooks.filter(book => book.id != bookId);
                localStorage.setItem('library_books', JSON.stringify(currentBooks));
                localStorage.setItem('libraryBooks', JSON.stringify(currentBooks));
                
                displayBooks();
                updateDashboardStats();
                showAdminMessage('Book deleted successfully!', 'success');
            } catch (error) {
                console.error('Error deleting book:', error);
                showAdminMessage('Error deleting book.', 'error');
            }
        }
    );
}

/**
 * Export requests to Excel using SheetJS
 */
function exportToExcel() {
    try {
        if (currentRequests.length === 0) {
            showAdminMessage('No requests to export.', 'error');
            return;
        }
        
        // Prepare data for export
        const exportData = currentRequests.map(request => ({
            'Request ID': request.id,
            'Name': request.name,
            'ERP ID': request.erp,
            'Phone': request.phone,
            'Email': request.email || 'N/A',
            'Book Title': request.bookTitle,
            'Issue Date': formatDate(request.issueDate),
            'Return Date': request.returnDate ? formatDate(request.returnDate) : 'N/A',
            'Status': capitalizeFirst(request.status),
            'Requested At': formatDateTime(request.requestedAt),
            'Approved At': request.approvedAt ? formatDateTime(request.approvedAt) : 'N/A',
            'Rejected At': request.rejectedAt ? formatDateTime(request.rejectedAt) : 'N/A'
        }));
        
        // Create workbook and worksheet
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.json_to_sheet(exportData);
        
        // Add worksheet to workbook
        XLSX.utils.book_append_sheet(wb, ws, 'Library Requests');
        
        // Generate file name as specified
        const fileName = 'library_requests.xlsx';
        
        // Save file
        XLSX.writeFile(wb, fileName);
        
        showAdminMessage('Requests exported successfully!', 'success');
        
    } catch (error) {
        console.error('Error exporting to Excel:', error);
        showAdminMessage('Error exporting data. Please make sure you have an internet connection for SheetJS.', 'error');
    }
}

/**
 * Show confirmation dialog
 * @param {string} title - Dialog title
 * @param {string} message - Dialog message
 * @param {string} details - Additional details
 * @param {Function} onConfirm - Callback function on confirm
 */
function showConfirmationDialog(title, message, details, onConfirm) {
    currentAction = onConfirm;
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalMessage').textContent = message;
    document.getElementById('modalDetails').textContent = details;
    document.getElementById('confirmationModal').style.display = 'flex';
}

/**
 * Close confirmation dialog
 */
function closeConfirmationModal() {
    document.getElementById('confirmationModal').style.display = 'none';
    currentAction = null;
}

/**
 * Confirm and execute the current action
 */
function confirmAction() {
    if (currentAction) {
        currentAction();
        closeConfirmationModal();
    }
}

/**
 * Display admin message
 * @param {string} message - Message text
 * @param {string} type - Message type (success/error)
 */
function showAdminMessage(message, type) {
    const container = document.getElementById('adminMessageContainer');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.textContent = message;
    
    container.innerHTML = '';
    container.appendChild(messageDiv);
    
    // Auto-hide message after 5 seconds
    setTimeout(() => {
        messageDiv.remove();
    }, 5000);
    
    // Scroll to message
    messageDiv.scrollIntoView({ behavior: 'smooth' });
}

/**
 * Format date for display
 * @param {string} dateString - Date string
 * @returns {string} - Formatted date
 */
function formatDate(dateString) {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString();
}

/**
 * Format date and time for display
 * @param {string} dateString - Date string
 * @returns {string} - Formatted date and time
 */
function formatDateTime(dateString) {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString();
}

/**
 * Escape HTML to prevent XSS attacks
 * @param {string} text - Text to escape
 * @returns {string} - Escaped text
 */
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text.toString();
    return div.innerHTML;
}

/**
 * Capitalize first letter of a string
 * @param {string} str - String to capitalize
 * @returns {string} - Capitalized string
 */
function capitalizeFirst(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
}

// Event listeners for modal close
document.addEventListener('click', function(event) {
    const confirmModal = document.getElementById('confirmationModal');
    const editModal = document.getElementById('editCopiesModal');
    
    if (event.target === confirmModal) {
        closeConfirmationModal();
    }
    if (event.target === editModal) {
        closeEditCopiesModal();
    }
});

// Event listener for escape key to close modals
document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') {
        closeConfirmationModal();
        closeEditCopiesModal();
    }
});