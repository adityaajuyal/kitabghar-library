// Enhanced User interface JavaScript for library management system
// Handles book display, search functionality, form validation, request submission, and user request tracking

// Global variables to store books data
let booksData = [];
let filteredBooks = [];

// DOM loaded event listener
document.addEventListener('DOMContentLoaded', function() {
    loadBooks();
    initializeForm();
    setTodayAsIssueDate();
});

/**
 * Load books data from JSON file and localStorage
 * Priority: localStorage > books.json
 */
async function loadBooks() {
    try {
        // First try to load from localStorage (for admin-added books)
        const storedBooks = localStorage.getItem('libraryBooks');
        if (storedBooks) {
            booksData = JSON.parse(storedBooks);
        } else {
            // Fallback to loading from JSON file
            const response = await fetch('books.json');
            if (response.ok) {
                booksData = await response.json();
                // Store in localStorage for consistency
                localStorage.setItem('libraryBooks', JSON.stringify(booksData));
            } else {
                throw new Error('Failed to load books data');
            }
        }
        
        filteredBooks = [...booksData];
        displayBooks(filteredBooks);
        populateBookSelect(booksData);
        
    } catch (error) {
        console.error('Error loading books:', error);
        showMessage('Error loading books data. Please try again later.', 'error');
    }
}

/**
 * Display books in the grid layout
 * @param {Array} books - Array of book objects to display
 */
function displayBooks(books) {
    const container = document.getElementById('booksContainer');
    
    if (!books || books.length === 0) {
        container.innerHTML = '<p class="no-books">No books found matching your search.</p>';
        return;
    }
    
    container.innerHTML = books.map(book => `
        <div class="book-card">
            <div class="book-title">${escapeHtml(book.title)}</div>
            <div class="book-author">by ${escapeHtml(book.author)}</div>
            <div class="book-category">${escapeHtml(book.category)}</div>
            <div class="book-description">${escapeHtml(book.description || 'No description available.')}</div>
            <div class="availability ${book.available ? 'available' : 'unavailable'}">
                ${book.available ? '✅ Available' : '❌ Not Available'}
            </div>
        </div>
    `).join('');
}

/**
 * Populate the book selection dropdown with available books
 * @param {Array} books - Array of available books
 */
function populateBookSelect(books) {
    const select = document.getElementById('selectedBook');
    const availableBooks = books.filter(book => book.available);
    
    // Clear existing options except the first one
    select.innerHTML = '<option value="">Choose a book...</option>';
    
    availableBooks.forEach(book => {
        const option = document.createElement('option');
        option.value = book.id;
        option.textContent = `${book.title} by ${book.author}`;
        select.appendChild(option);
    });
}

/**
 * Search functionality for books
 * Searches in title, author, and category fields
 */
function searchBooks() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase().trim();
    
    if (!searchTerm) {
        filteredBooks = [...booksData];
    } else {
        filteredBooks = booksData.filter(book => 
            book.title.toLowerCase().includes(searchTerm) ||
            book.author.toLowerCase().includes(searchTerm) ||
            book.category.toLowerCase().includes(searchTerm) ||
            (book.description && book.description.toLowerCase().includes(searchTerm))
        );
    }
    
    displayBooks(filteredBooks);
}

/**
 * Set today's date as the default issue date
 */
function setTodayAsIssueDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('issueDate').value = today;
}

/**
 * Initialize form event listeners and validation
 */
function initializeForm() {
    const form = document.getElementById('bookRequestForm');
    const searchInput = document.getElementById('searchInput');
    
    // Form submission handler
    form.addEventListener('submit', handleFormSubmission);
    
    // Search input handler (search on Enter key)
    searchInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            searchBooks();
        }
    });
    
    // Real-time validation for form fields
    const fields = ['studentName', 'studentERP', 'studentPhone', 'studentEmail', 'selectedBook', 'returnDate'];
    fields.forEach(fieldId => {
        const field = document.getElementById(fieldId);
        if (field) {
            field.addEventListener('blur', () => validateField(fieldId));
            field.addEventListener('input', () => clearFieldError(fieldId));
        }
    });
    
    // Return date validation - should be after issue date
    const returnDateField = document.getElementById('returnDate');
    returnDateField.addEventListener('change', validateReturnDate);
}

/**
 * Handle form submission with validation
 * @param {Event} e - Form submission event
 */
function handleFormSubmission(e) {
    e.preventDefault();
    
    // Validate all required fields
    const isValid = validateForm();
    
    if (isValid) {
        const formData = collectFormData();
        submitBookRequest(formData);
    }
}

/**
 * Validate the entire form
 * @returns {boolean} - True if form is valid
 */
function validateForm() {
    let isValid = true;
    
    // Validate each required field
    isValid = validateField('studentName') && isValid;
    isValid = validateField('studentERP') && isValid;
    isValid = validateField('studentPhone') && isValid;
    isValid = validateField('studentEmail') && isValid; // Optional but validate format if provided
    isValid = validateField('selectedBook') && isValid;
    isValid = validateReturnDate() && isValid;
    
    return isValid;
}

/**
 * Validate individual form field
 * @param {string} fieldId - ID of the field to validate
 * @returns {boolean} - True if field is valid
 */
function validateField(fieldId) {
    const field = document.getElementById(fieldId);
    const value = field.value.trim();
    let isValid = true;
    let errorMessage = '';
    
    // Clear previous error state
    clearFieldError(fieldId);
    
    switch (fieldId) {
        case 'studentName':
            if (!value) {
                errorMessage = 'Full name is required';
                isValid = false;
            } else if (value.length < 2) {
                errorMessage = 'Name must be at least 2 characters long';
                isValid = false;
            } else if (!/^[a-zA-Z\s]+$/.test(value)) {
                errorMessage = 'Name should only contain letters and spaces';
                isValid = false;
            }
            break;
            
        case 'studentERP':
            if (!value) {
                errorMessage = 'ERP ID is required';
                isValid = false;
            } else if (!/^\d{5,10}$/.test(value)) {
                errorMessage = 'ERP ID must be 5-10 digits';
                isValid = false;
            }
            break;
            
        case 'studentPhone':
            if (!value) {
                errorMessage = 'Phone number is required';
                isValid = false;
            } else if (!/^\d{10,11}$/.test(value)) {
                errorMessage = 'Phone number must be 10-11 digits';
                isValid = false;
            }
            break;
            
        case 'studentEmail':
            // Email is optional, but validate format if provided
            if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
                errorMessage = 'Please enter a valid email address';
                isValid = false;
            }
            break;
            
        case 'selectedBook':
            if (!value) {
                errorMessage = 'Please select a book';
                isValid = false;
            }
            break;
    }
    
    if (!isValid) {
        showFieldError(fieldId, errorMessage);
    }
    
    return isValid;
}

/**
 * Validate return date (should be after issue date)
 * @returns {boolean} - True if return date is valid
 */
function validateReturnDate() {
    const issueDateField = document.getElementById('issueDate');
    const returnDateField = document.getElementById('returnDate');
    const issueDate = new Date(issueDateField.value);
    const returnDate = new Date(returnDateField.value);
    
    clearFieldError('returnDate');
    
    // Return date is optional, but if provided should be after issue date
    if (returnDateField.value && returnDate <= issueDate) {
        showFieldError('returnDate', 'Return date must be after issue date');
        return false;
    }
    
    return true;
}

/**
 * Show error message for a specific field
 * @param {string} fieldId - Field ID
 * @param {string} message - Error message
 */
function showFieldError(fieldId, message) {
    const field = document.getElementById(fieldId);
    const errorElement = document.getElementById(getErrorElementId(fieldId));
    
    field.classList.add('error');
    if (errorElement) {
        errorElement.textContent = message;
    }
}

/**
 * Clear error state for a specific field
 * @param {string} fieldId - Field ID
 */
function clearFieldError(fieldId) {
    const field = document.getElementById(fieldId);
    const errorElement = document.getElementById(getErrorElementId(fieldId));
    
    field.classList.remove('error');
    if (errorElement) {
        errorElement.textContent = '';
    }
}

/**
 * Get error element ID for a field
 * @param {string} fieldId - Field ID
 * @returns {string} - Error element ID
 */
function getErrorElementId(fieldId) {
    const mapping = {
        'studentName': 'nameError',
        'studentERP': 'erpError',
        'studentPhone': 'phoneError',
        'studentEmail': 'emailError',
        'selectedBook': 'bookError',
        'issueDate': 'issueDateError',
        'returnDate': 'returnDateError'
    };
    return mapping[fieldId] || fieldId + 'Error';
}

/**
 * Collect form data into a request object
 * @returns {Object} - Form data object
 */
function collectFormData() {
    const selectedBookId = document.getElementById('selectedBook').value;
    const selectedBook = booksData.find(book => book.id == selectedBookId);
    
    return {
        id: generateRequestId(),
        name: document.getElementById('studentName').value.trim(),
        erp: document.getElementById('studentERP').value.trim(),
        phone: document.getElementById('studentPhone').value.trim(),
        email: document.getElementById('studentEmail').value.trim() || null,
        bookId: selectedBookId,
        bookTitle: selectedBook ? selectedBook.title : '',
        issueDate: document.getElementById('issueDate').value,
        returnDate: document.getElementById('returnDate').value || null,
        status: 'pending',
        requestedAt: new Date().toISOString()
    };
}

/**
 * Submit book request to localStorage under key "library_requests"
 * @param {Object} requestData - Request data object
 */
function submitBookRequest(requestData) {
    try {
        // Get existing requests from localStorage
        const existingRequests = JSON.parse(localStorage.getItem('library_requests') || '[]');
        
        // Check for duplicate requests (same ERP and book with pending status)
        const isDuplicate = existingRequests.some(request => 
            request.erp === requestData.erp && 
            request.bookId === requestData.bookId &&
            request.status === 'pending'
        );
        
        if (isDuplicate) {
            showMessage('You already have a pending request for this book.', 'error');
            return;
        }
        
        // Add new request
        existingRequests.push(requestData);
        localStorage.setItem('library_requests', JSON.stringify(existingRequests));
        
        // Show confirmation modal instead of message
        showConfirmationModal(requestData);
        
        // Reset form
        document.getElementById('bookRequestForm').reset();
        setTodayAsIssueDate(); // Reset issue date to today
        
    } catch (error) {
        console.error('Error submitting request:', error);
        showMessage('Error submitting request. Please try again.', 'error');
    }
}

/**
 * Show confirmation modal with request details
 * @param {Object} requestData - Request data object
 */
function showConfirmationModal(requestData) {
    const modal = document.getElementById('confirmationModal');
    const modalMessage = document.getElementById('modalMessage');
    const requestDetails = document.getElementById('requestDetails');
    
    modalMessage.textContent = `Your book request has been submitted successfully!`;
    
    // Populate request details
    requestDetails.innerHTML = `
        <p><strong>Request ID:</strong> ${requestData.id}</p>
        <p><strong>Student:</strong> ${requestData.name} (${requestData.erp})</p>
        <p><strong>Book:</strong> ${requestData.bookTitle}</p>
        <p><strong>Issue Date:</strong> ${formatDate(requestData.issueDate)}</p>
        ${requestData.returnDate ? `<p><strong>Expected Return:</strong> ${formatDate(requestData.returnDate)}</p>` : ''}
        <p><strong>Status:</strong> Pending Review</p>
        <p><strong>Note:</strong> You will be contacted once your request is processed.</p>
    `;
    
    modal.style.display = 'flex';
}

/**
 * Close confirmation modal
 */
function closeModal() {
    document.getElementById('confirmationModal').style.display = 'none';
}

/**
 * Load user's requests based on ERP ID
 */
function loadMyRequests() {
    const erpId = document.getElementById('erpSearch').value.trim();
    const container = document.getElementById('myRequestsContainer');
    
    if (!erpId) {
        showMessage('Please enter your ERP ID to view requests.', 'error');
        return;
    }
    
    try {
        const allRequests = JSON.parse(localStorage.getItem('library_requests') || '[]');
        const userRequests = allRequests.filter(request => request.erp === erpId);
        
        if (userRequests.length === 0) {
            container.innerHTML = '<div class="no-requests">No requests found for this ERP ID.</div>';
            return;
        }
        
        // Sort requests by date (newest first)
        userRequests.sort((a, b) => new Date(b.requestedAt) - new Date(a.requestedAt));
        
        container.innerHTML = userRequests.map(request => `
            <div class="request-card">
                <div class="request-header">
                    <span class="request-id">Request ID: ${request.id}</span>
                    <span class="status-badge status-${request.status}">${capitalizeFirst(request.status)}</span>
                </div>
                <div class="request-info">
                    <div><strong>Book:</strong> ${escapeHtml(request.bookTitle)}</div>
                    <div><strong>Issue Date:</strong> ${formatDate(request.issueDate)}</div>
                    ${request.returnDate ? `<div><strong>Expected Return:</strong> ${formatDate(request.returnDate)}</div>` : ''}
                    <div><strong>Requested On:</strong> ${formatDateTime(request.requestedAt)}</div>
                </div>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('Error loading user requests:', error);
        container.innerHTML = '<div class="no-requests">Error loading requests. Please try again.</div>';
    }
}

/**
 * Generate unique request ID
 * @returns {string} - Unique request ID
 */
function generateRequestId() {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `REQ${timestamp}${random}`;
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
 * Display message to user
 * @param {string} message - Message text
 * @param {string} type - Message type (success/error)
 */
function showMessage(message, type) {
    const container = document.getElementById('messageContainer');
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
 * Capitalize first letter of a string
 * @param {string} str - String to capitalize
 * @returns {string} - Capitalized string
 */
function capitalizeFirst(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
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

// Event listener for modal close on outside click
document.addEventListener('click', function(event) {
    const modal = document.getElementById('confirmationModal');
    if (event.target === modal) {
        closeModal();
    }
});

// Event listener for escape key to close modal
document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') {
        closeModal();
    }
});