// Main Login System for FPES 2.0
// This file handles the main login page and redirects to appropriate dashboards

// DOM Elements
const loginContainer = document.getElementById('login-container');
const loginBtn = document.getElementById('login-btn');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const roleSelect = document.getElementById('role');
const loginError = document.getElementById('login-error');

// Simple API call function for login page
async function apiCall(endpoint, options = {}) {
    const response = await fetch('api/' + endpoint, {
        headers: {
            'Content-Type': 'application/json',
            ...options.headers
        },
        credentials: 'include',
        ...options
    });
    
    const data = await response.json();
    
    if (!response.ok) {
        throw new Error(data.error || 'API request failed');
    }
    
    return data;
}

// Initialize the login application
function init() {
    // Check if user is already logged in
    checkAuthStatus();
    
    // Show login container by default
    if (loginContainer) {
        loginContainer.style.display = 'flex';
    }
    
    // Set up event listeners
    setupEventListeners();
    
    // Check if user is already logged in
    checkExistingSession();
}

// Set up event listeners for login page
function setupEventListeners() {
    // Login form submission
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    // Fallback: Login button click
    if (loginBtn) {
        loginBtn.addEventListener('click', handleLogin);
    }
}

// Handle login
async function handleLogin(e) {
    e.preventDefault();
    
    const username = usernameInput.value.trim();
    const password = passwordInput.value.trim();
    const role = roleSelect.value;
    
    // Simple validation
    if (!username || !password || !role) {
        showLoginError('Please fill in all fields');
        return;
    }
    
    // Show loading state
    loginBtn.disabled = true;
    loginBtn.textContent = 'Logging in...';
    
    try {
        const response = await apiCall('auth.php?action=login', {
            method: 'POST',
            body: JSON.stringify({
                username: username,
                password: password,
                role: role
            })
        });
        
        if (response.success) {
            // Store user info in session storage for quick access
            sessionStorage.setItem('user', JSON.stringify(response.user));
            
            // Redirect to appropriate dashboard
            window.location.href = response.redirect;
        }
    } catch (error) {
        showLoginError(error.message || 'Login failed');
    } finally {
        // Reset button state
        loginBtn.disabled = false;
        loginBtn.textContent = 'Login';
    }
}

// Redirect to appropriate dashboard
function redirectToDashboard(role) {
    const dashboardUrls = {
        'student': 'dashboards/student/index.html',
        'faculty': 'dashboards/faculty/index.html',
        'dean': 'dashboards/dean/index.html',
        'admin': 'dashboards/admin/index.html'
    };
    
    const url = dashboardUrls[role];
    if (url) {
        window.location.href = url;
    } else {
        showLoginError('Invalid role specified');
    }
}

// Check authentication status
async function checkAuthStatus() {
    try {
        const response = await apiCall('auth.php?action=check');
        if (response.authenticated) {
            // User is logged in, redirect to dashboard
            const role = response.user.role;
            redirectToDashboard(role);
        }
    } catch (error) {
        // User not authenticated, stay on login page
        console.log('User not authenticated');
    }
}

// Show login error
function showLoginError(message) {
    if (loginError) {
        loginError.textContent = message;
        loginError.style.display = 'block';
    }
}

// Hide login error
function hideLoginError() {
    if (loginError) {
        loginError.style.display = 'none';
    }
}

// Check if user is already logged in (legacy function for compatibility)
function checkExistingSession() {
    // This is now handled by checkAuthStatus
}

// Display sample credentials for demo purposes
function displaySampleCredentials() {
    console.log('Sample Login Credentials for Demo:');
    console.log('================================');
    console.log('STUDENT: student1 / 1 (Alice Johnson)');
    console.log('FACULTY: faculty1 / 1 (Dr. Maria Reyes)');
    console.log('DEAN: dean1 / 1 (Dean Jane Wilson)');
    console.log('ADMIN: admin1 / 1 (System Administrator)');
    console.log('================================');
}

// Global logout function that can be called from any dashboard
window.globalLogout = async function() {
    try {
        await apiCall('auth.php?action=logout', { method: 'POST' });
    } catch (error) {
        console.error('Logout error:', error);
    }
    
    // Clear session data
    sessionStorage.clear();
    localStorage.clear();
    
    // Redirect to main login page
    window.location.href = '../../index.html';
};

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    init();
    displaySampleCredentials();
});

