const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const ExcelJS = require('exceljs');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/libraryDB';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// MongoDB Connection
mongoose.connect(MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
.then(() => {
    console.log('✅ Connected to MongoDB (libraryDB)');
})
.catch((error) => {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
});

// Book Schema
const bookSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },
    author: {
        type: String,
        required: true,
        trim: true
    },
    copies: {
        type: Number,
        required: true,
        min: 1,
        default: 1
    },
    category: {
        type: String,
        default: 'General'
    },
    isbn: {
        type: String,
        default: ''
    },
    description: {
        type: String,
        default: ''
    },
    available: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

// Request Schema
const requestSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    erp: {
        type: String,
        required: true,
        trim: true
    },
    phone: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true
    },
    bookId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Book',
        required: true
    },
    bookTitle: {
        type: String,
        required: true
    },
    issueDate: {
        type: Date,
        required: true
    },
    returnDate: {
        type: Date
    },
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending'
    },
    requestedAt: {
        type: Date,
        default: Date.now
    },
    approvedAt: {
        type: Date
    },
    rejectedAt: {
        type: Date
    },
    message: {
        type: String,
        default: ''
    }
}, {
    timestamps: true
});

// Models
const Book = mongoose.model('Book', bookSchema);
const Request = mongoose.model('Request', requestSchema);

// Helper function to format dates
const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString();
};

const formatDateTime = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString();
};

// ========== BOOK ENDPOINTS ==========

// GET /books - Get all books
app.get('/books', async (req, res) => {
    try {
        const books = await Book.find().sort({ createdAt: -1 });
        res.json({
            success: true,
            data: books,
            count: books.length
        });
    } catch (error) {
        console.error('Error fetching books:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching books',
            error: error.message
        });
    }
});

// POST /books - Add new book
app.post('/books', async (req, res) => {
    try {
        const { title, author, copies, category, isbn, description } = req.body;

        // Validation
        if (!title || !author) {
            return res.status(400).json({
                success: false,
                message: 'Title and author are required'
            });
        }

        if (copies && copies < 1) {
            return res.status(400).json({
                success: false,
                message: 'Copies must be at least 1'
            });
        }

        const newBook = new Book({
            title: title.trim(),
            author: author.trim(),
            copies: copies || 1,
            category: category || 'General',
            isbn: isbn || '',
            description: description || '',
            available: true
        });

        const savedBook = await newBook.save();

        res.status(201).json({
            success: true,
            message: 'Book added successfully',
            data: savedBook
        });
    } catch (error) {
        console.error('Error adding book:', error);
        res.status(500).json({
            success: false,
            message: 'Error adding book',
            error: error.message
        });
    }
});

// PATCH /books/:id - Update book copies
app.patch('/books/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { copies, available } = req.body;

        // Validate ObjectId
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid book ID'
            });
        }

        const updateData = {};
        
        if (copies !== undefined) {
            if (copies < 1) {
                return res.status(400).json({
                    success: false,
                    message: 'Copies must be at least 1'
                });
            }
            updateData.copies = copies;
        }

        if (available !== undefined) {
            updateData.available = available;
        }

        const updatedBook = await Book.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        );

        if (!updatedBook) {
            return res.status(404).json({
                success: false,
                message: 'Book not found'
            });
        }

        res.json({
            success: true,
            message: 'Book updated successfully',
            data: updatedBook
        });
    } catch (error) {
        console.error('Error updating book:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating book',
            error: error.message
        });
    }
});

// DELETE /books/:id - Delete book (only if no pending/approved requests)
app.delete('/books/:id', async (req, res) => {
    try {
        const { id } = req.params;

        // Validate ObjectId
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid book ID'
            });
        }

        // Check if book exists
        const book = await Book.findById(id);
        if (!book) {
            return res.status(404).json({
                success: false,
                message: 'Book not found'
            });
        }

        // Check for pending or approved requests
        const activeRequests = await Request.find({
            bookId: id,
            status: { $in: ['pending', 'approved'] }
        });

        if (activeRequests.length > 0) {
            return res.status(409).json({
                success: false,
                message: `Cannot delete book. There are ${activeRequests.length} pending/approved requests for this book.`
            });
        }

        await Book.findByIdAndDelete(id);

        res.json({
            success: true,
            message: 'Book deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting book:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting book',
            error: error.message
        });
    }
});

// ========== REQUEST ENDPOINTS ==========

// GET /requests - Get all requests
app.get('/requests', async (req, res) => {
    try {
        const requests = await Request.find()
            .populate('bookId', 'title author')
            .sort({ createdAt: -1 });
        
        res.json({
            success: true,
            data: requests,
            count: requests.length
        });
    } catch (error) {
        console.error('Error fetching requests:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching requests',
            error: error.message
        });
    }
});

// POST /requests - Create new request
app.post('/requests', async (req, res) => {
    try {
        const { name, erp, phone, email, bookId, bookTitle, issueDate, returnDate, message } = req.body;

        // Validation
        if (!name || !erp || !phone || !email || !bookId || !bookTitle || !issueDate) {
            return res.status(400).json({
                success: false,
                message: 'All required fields must be provided'
            });
        }

        // Validate ObjectId
        if (!mongoose.Types.ObjectId.isValid(bookId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid book ID'
            });
        }

        // Check if book exists and is available
        const book = await Book.findById(bookId);
        if (!book) {
            return res.status(404).json({
                success: false,
                message: 'Book not found'
            });
        }

        if (!book.available) {
            return res.status(400).json({
                success: false,
                message: 'Book is currently unavailable'
            });
        }

        const newRequest = new Request({
            name: name.trim(),
            erp: erp.trim(),
            phone: phone.trim(),
            email: email.trim().toLowerCase(),
            bookId,
            bookTitle: bookTitle.trim(),
            issueDate: new Date(issueDate),
            returnDate: returnDate ? new Date(returnDate) : undefined,
            message: message || '',
            status: 'pending'
        });

        const savedRequest = await newRequest.save();
        
        // Populate book details for response
        await savedRequest.populate('bookId', 'title author');

        res.status(201).json({
            success: true,
            message: 'Request submitted successfully',
            data: savedRequest
        });
    } catch (error) {
        console.error('Error creating request:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating request',
            error: error.message
        });
    }
});

// PATCH /requests/:id - Update request status (approve/reject)
app.patch('/requests/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        // Validate ObjectId
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid request ID'
            });
        }

        // Validate status
        if (!['approved', 'rejected'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Status must be either "approved" or "rejected"'
            });
        }

        const updateData = { status };
        
        // Set timestamp based on status
        if (status === 'approved') {
            updateData.approvedAt = new Date();
        } else if (status === 'rejected') {
            updateData.rejectedAt = new Date();
        }

        const updatedRequest = await Request.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        ).populate('bookId', 'title author');

        if (!updatedRequest) {
            return res.status(404).json({
                success: false,
                message: 'Request not found'
            });
        }

        res.json({
            success: true,
            message: `Request ${status} successfully`,
            data: updatedRequest
        });
    } catch (error) {
        console.error('Error updating request:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating request',
            error: error.message
        });
    }
});

// DELETE /requests/:id - Delete request
app.delete('/requests/:id', async (req, res) => {
    try {
        const { id } = req.params;

        // Validate ObjectId
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid request ID'
            });
        }

        const deletedRequest = await Request.findByIdAndDelete(id);

        if (!deletedRequest) {
            return res.status(404).json({
                success: false,
                message: 'Request not found'
            });
        }

        res.json({
            success: true,
            message: 'Request deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting request:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting request',
            error: error.message
        });
    }
});

// ========== EXCEL EXPORT ENDPOINT ==========

// GET /export - Export requests to Excel
app.get('/export', async (req, res) => {
    try {
        const requests = await Request.find()
            .populate('bookId', 'title author')
            .sort({ createdAt: -1 });

        if (requests.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'No requests found to export'
            });
        }

        // Create workbook and worksheet
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Library Requests');

        // Define columns
        worksheet.columns = [
            { header: 'Request ID', key: 'id', width: 20 },
            { header: 'Name', key: 'name', width: 20 },
            { header: 'ERP ID', key: 'erp', width: 15 },
            { header: 'Phone', key: 'phone', width: 15 },
            { header: 'Email', key: 'email', width: 25 },
            { header: 'Book Title', key: 'bookTitle', width: 30 },
            { header: 'Issue Date', key: 'issueDate', width: 15 },
            { header: 'Return Date', key: 'returnDate', width: 15 },
            { header: 'Status', key: 'status', width: 12 },
            { header: 'Requested At', key: 'requestedAt', width: 20 },
            { header: 'Approved At', key: 'approvedAt', width: 20 },
            { header: 'Rejected At', key: 'rejectedAt', width: 20 },
            { header: 'Message', key: 'message', width: 30 }
        ];

        // Style the header row
        worksheet.getRow(1).eachCell((cell) => {
            cell.font = { bold: true };
            cell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFE3F2FD' }
            };
            cell.border = {
                top: { style: 'thin' },
                left: { style: 'thin' },
                bottom: { style: 'thin' },
                right: { style: 'thin' }
            };
        });

        // Add data rows
        requests.forEach((request) => {
            worksheet.addRow({
                id: request._id.toString(),
                name: request.name,
                erp: request.erp,
                phone: request.phone,
                email: request.email,
                bookTitle: request.bookTitle,
                issueDate: formatDate(request.issueDate),
                returnDate: formatDate(request.returnDate),
                status: request.status.charAt(0).toUpperCase() + request.status.slice(1),
                requestedAt: formatDateTime(request.requestedAt),
                approvedAt: formatDateTime(request.approvedAt),
                rejectedAt: formatDateTime(request.rejectedAt),
                message: request.message || 'N/A'
            });
        });

        // Apply borders to all cells
        worksheet.eachRow((row, rowNumber) => {
            if (rowNumber > 1) {
                row.eachCell((cell) => {
                    cell.border = {
                        top: { style: 'thin' },
                        left: { style: 'thin' },
                        bottom: { style: 'thin' },
                        right: { style: 'thin' }
                    };
                });
            }
        });

        // Set response headers
        const filename = `library_requests_${new Date().toISOString().split('T')[0]}.xlsx`;
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

        // Write to response
        await workbook.xlsx.write(res);
        res.end();

    } catch (error) {
        console.error('Error exporting to Excel:', error);
        res.status(500).json({
            success: false,
            message: 'Error exporting data to Excel',
            error: error.message
        });
    }
});

// ========== HEALTH CHECK & 404 ==========

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        success: true,
        message: 'Kitabghar API is running',
        timestamp: new Date().toISOString(),
        mongodb: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected'
    });
});

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({
        success: false,
        message: 'API endpoint not found',
        availableEndpoints: {
            books: 'GET, POST /books | PATCH, DELETE /books/:id',
            requests: 'GET, POST /requests | PATCH, DELETE /requests/:id',
            export: 'GET /export',
            health: 'GET /health'
        }
    });
});

// Global error handler
app.use((error, req, res, next) => {
    console.error('Unhandled error:', error);
    res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Kitabghar API server running on port ${PORT}`);
    console.log(`📚 Health check: http://localhost:${PORT}/health`);
    console.log(`🔗 MongoDB: ${MONGODB_URI}`);
});

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('\n🛑 Shutting down server...');
    await mongoose.connection.close();
    console.log('✅ MongoDB connection closed');
    process.exit(0);
});