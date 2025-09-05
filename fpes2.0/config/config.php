<?php
// Global configuration for FPES 2.0
session_start();

// Error reporting
error_reporting(E_ALL);
ini_set('display_errors', 1);

// CORS headers for API requests
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    exit(0);
}

// Include database connection
require_once __DIR__ . '/database.php';

// Application constants
define('APP_NAME', 'Faculty Performance Evaluation System 2.0');
define('APP_VERSION', '2.0.0');
define('BASE_URL', 'http://localhost/fpes2.0/');

// User roles
define('ROLE_STUDENT', 'student');
define('ROLE_FACULTY', 'faculty');
define('ROLE_DEAN', 'dean');
define('ROLE_ADMIN', 'admin');

// Utility functions
function jsonResponse($data, $status = 200) {
    http_response_code($status);
    header('Content-Type: application/json');
    echo json_encode($data);
    exit;
}

function requireAuth() {
    if (!isset($_SESSION['user_id'])) {
        jsonResponse(['error' => 'Authentication required'], 401);
    }
}

function requireRole($roles) {
    requireAuth();
    if (!in_array($_SESSION['user_role'], (array)$roles)) {
        jsonResponse(['error' => 'Insufficient permissions'], 403);
    }
}

function sanitizeInput($data) {
    return htmlspecialchars(strip_tags(trim($data)));
}
?>
