// Common JavaScript functionality shared across all dashboards

// API Configuration
const API_BASE = '../../api/';

// Utility function for API calls
async function apiCall(endpoint, options = {}) {
    try {
        const response = await fetch(API_BASE + endpoint, {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            credentials: 'include', // Include cookies for session management
            ...options
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'API request failed');
        }
        
        return data;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

// Sample Data (kept for fallback/demo purposes)
const sampleSubmissions = [
    { faculty: "Dr. Maria Reyes", course: "CC 105", date: "2023-11-15", rating: 4.2, evaluator: "student" },
    { faculty: "Dr. Maria Reyes", course: "PROGRAMMING 105", date: "2023-11-10", rating: 4.5, evaluator: "student" },
    { faculty: "Prof. John Doe", course: "Algorithms", date: "2023-12-01", rating: 4.1, evaluator: "dean" },
    { faculty: "Dr. Maria Reyes", course: "Database Systems", date: "2023-11-08", rating: 3.8, evaluator: "student" },
    { faculty: "Prof. John Doe", course: "Web Development", date: "2023-11-05", rating: 4.3, evaluator: "student" }
];

// Common utility functions
class DashboardUtils {
    
    // Set up common event listeners
    static setupCommonEventListeners() {
        // Logout button
        const logoutBtn = document.querySelector('.logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', this.handleLogout);
        }
        
        // Tab buttons
        const tabBtns = document.querySelectorAll('.tab-btn');
        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const tabId = btn.getAttribute('data-tab');
                this.switchTab(tabId);
            });
        });
    }
    
    // Handle logout
    static async handleLogout() {
        try {
            await apiCall('auth.php?action=logout', { method: 'POST' });
        } catch (error) {
            console.error('Logout error:', error);
        }
        
        // Clear any stored session data
        sessionStorage.clear();
        localStorage.clear();
        
        // Redirect to main login page
        window.location.href = '../../index.html';
    }
    
    // Switch between tabs
    static switchTab(tabId) {
        // Hide all tab contents
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        
        // Deactivate all tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        
        // Activate the selected tab button
        const activeTabBtn = document.querySelector(`.tab-btn[data-tab="${tabId}"]`);
        if (activeTabBtn) {
            activeTabBtn.classList.add('active');
        }
        
        // Show the selected tab content
        const activeTabContent = document.querySelector(`#${tabId}-tab`);
        if (activeTabContent) {
            activeTabContent.classList.add('active');
        }
    }
    
    // Get current user info from session
    static getCurrentUser() {
        const userInfo = sessionStorage.getItem('currentUser');
        return userInfo ? JSON.parse(userInfo) : null;
    }
    
    // Set current user info
    static setCurrentUser(userInfo) {
        sessionStorage.setItem('currentUser', JSON.stringify(userInfo));
    }
    
    // Format date for display
    static formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }
    
    // Show success message
    static showSuccessMessage(message) {
        // Create or update success message element
        let successDiv = document.getElementById('success-message');
        if (!successDiv) {
            successDiv = document.createElement('div');
            successDiv.id = 'success-message';
            successDiv.className = 'success-message';
            document.body.appendChild(successDiv);
        }
        
        successDiv.textContent = message;
        successDiv.style.display = 'block';
        
        // Auto-hide after 3 seconds
        setTimeout(() => {
            successDiv.style.display = 'none';
        }, 3000);
    }
    
    // Show error message
    static showErrorMessage(message) {
        // Create or update error message element
        let errorDiv = document.getElementById('error-message');
        if (!errorDiv) {
            errorDiv = document.createElement('div');
            errorDiv.id = 'error-message';
            errorDiv.className = 'error-message';
            document.body.appendChild(errorDiv);
        }
        
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
        
        // Auto-hide after 5 seconds
        setTimeout(() => {
            errorDiv.style.display = 'none';
        }, 5000);
    }
    
    // Initialize dashboard with user info
    static async initializeDashboard(userRole) {
        try {
            // Check authentication status
            const response = await apiCall('auth.php?action=check');
            if (!response.authenticated) {
                window.location.href = '../../index.html';
                return;
            }
            
            const user = response.user;
            
            // Set user name in dashboard
            const nameElement = document.getElementById(`${userRole}-name`);
            if (nameElement) {
                nameElement.textContent = user.name || `${user.first_name} ${user.last_name}`;
            }
            
            // Set department for dean
            if (userRole === 'dean') {
                const deptElement = document.getElementById('dean-dept');
                if (deptElement) {
                    deptElement.textContent = user.department || 'Computer Science';
                }
            }
            
            // Store user info for quick access
            sessionStorage.setItem('currentUser', JSON.stringify(user));
            
        } catch (error) {
            console.error('Authentication check failed:', error);
            window.location.href = '../../index.html';
            return;
        }
        
        // Set up common event listeners
        this.setupCommonEventListeners();
        
        // Activate first tab by default
        const firstTab = document.querySelector('.tab-btn');
        if (firstTab) {
            const tabId = firstTab.getAttribute('data-tab');
            this.switchTab(tabId);
        }
    }
    
    // Export functionality
    static exportToPdf() {
        alert('PDF export functionality will be implemented with backend integration.');
    }
    
    static exportToExcel() {
        alert('Excel export functionality will be implemented with backend integration.');
    }
    
    static exportToCSV() {
        alert('CSV export functionality will be implemented with backend integration.');
    }
}

// Add success message styles
const style = document.createElement('style');
style.textContent = `
    .success-message {
        position: fixed;
        top: 20px;
        right: 20px;
        background-color: var(--secondary-color);
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 8px;
        box-shadow: var(--card-shadow-hover);
        z-index: 1000;
        display: none;
        animation: slideIn 0.3s ease-out;
    }
    
    .error-message {
        position: fixed;
        top: 20px;
        right: 20px;
        background-color: var(--danger-color);
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 8px;
        box-shadow: var(--card-shadow-hover);
        z-index: 1000;
        display: none;
        animation: slideIn 0.3s ease-out;
    }
    
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
`;
document.head.appendChild(style);
