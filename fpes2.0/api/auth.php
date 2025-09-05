<?php
// Set headers for API responses
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../config/config.php';

class AuthController {
    private $db;
    
    public function __construct() {
        $database = new Database();
        $this->db = $database->getConnection();
    }
    
    public function login() {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            jsonResponse(['error' => 'Method not allowed'], 405);
        }
        
        // Handle both JSON and form data
        $input = json_decode(file_get_contents('php://input'), true);
        if (!$input) {
            $input = $_POST;
        }
        
        $username = sanitizeInput($input['username'] ?? '');
        $password = $input['password'] ?? '';
        $role = sanitizeInput($input['role'] ?? '');
        
        if (empty($username) || empty($password)) {
            jsonResponse(['error' => 'Username and password are required'], 400);
        }
        
        try {
            $stmt = $this->db->prepare("
                SELECT id, username, password, email, first_name, last_name, role, department, employee_id, student_id 
                FROM users 
                WHERE username = ? AND is_active = 1
            ");
            $stmt->execute([$username]);
            $user = $stmt->fetch();
            
            if (!$user) {
                jsonResponse(['error' => 'Invalid credentials'], 401);
            }
            
            // For demo purposes, check if password is '1' or verify hashed password
            $passwordValid = ($password === '1') || password_verify($password, $user['password']);
            
            if (!$passwordValid) {
                jsonResponse(['error' => 'Invalid credentials'], 401);
            }
            
            // Check if role matches (if specified)
            if (!empty($role) && $user['role'] !== $role) {
                jsonResponse(['error' => 'Invalid role for this user'], 401);
            }
            
            // Create session
            $_SESSION['user_id'] = $user['id'];
            $_SESSION['username'] = $user['username'];
            $_SESSION['user_role'] = $user['role'];
            $_SESSION['user_name'] = $user['first_name'] . ' ' . $user['last_name'];
            $_SESSION['department'] = $user['department'];
            $_SESSION['employee_id'] = $user['employee_id'];
            $_SESSION['student_id'] = $user['student_id'];
            
            // Log the login
            $this->logActivity($user['id'], 'login', 'users', $user['id']);
            
            // Remove password from response
            unset($user['password']);
            
            jsonResponse([
                'success' => true,
                'message' => 'Login successful',
                'user' => $user,
                'redirect' => $this->getRedirectUrl($user['role'])
            ]);
            
        } catch (Exception $e) {
            jsonResponse(['error' => 'Login failed: ' . $e->getMessage()], 500);
        }
    }
    
    public function logout() {
        if (isset($_SESSION['user_id'])) {
            $this->logActivity($_SESSION['user_id'], 'logout', 'users', $_SESSION['user_id']);
        }
        
        session_destroy();
        jsonResponse(['success' => true, 'message' => 'Logged out successfully']);
    }
    
    public function checkSession() {
        if (isset($_SESSION['user_id'])) {
            jsonResponse([
                'authenticated' => true,
                'user' => [
                    'id' => $_SESSION['user_id'],
                    'username' => $_SESSION['username'],
                    'role' => $_SESSION['user_role'],
                    'name' => $_SESSION['user_name'],
                    'department' => $_SESSION['department']
                ]
            ]);
        } else {
            jsonResponse(['authenticated' => false]);
        }
    }
    
    public function register() {
        requireRole(['admin']); // Only admins can register new users
        
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            jsonResponse(['error' => 'Method not allowed'], 405);
        }
        
        $input = json_decode(file_get_contents('php://input'), true);
        
        $username = sanitizeInput($input['username'] ?? '');
        $email = sanitizeInput($input['email'] ?? '');
        $firstName = sanitizeInput($input['first_name'] ?? '');
        $lastName = sanitizeInput($input['last_name'] ?? '');
        $role = sanitizeInput($input['role'] ?? '');
        $department = sanitizeInput($input['department'] ?? '');
        $password = $input['password'] ?? '';
        
        if (empty($username) || empty($email) || empty($firstName) || empty($lastName) || empty($role) || empty($password)) {
            jsonResponse(['error' => 'All fields are required'], 400);
        }
        
        try {
            // Check if username or email already exists
            $stmt = $this->db->prepare("SELECT id FROM users WHERE username = ? OR email = ?");
            $stmt->execute([$username, $email]);
            if ($stmt->fetch()) {
                jsonResponse(['error' => 'Username or email already exists'], 409);
            }
            
            // Hash password
            $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
            
            // Generate employee/student ID
            $idPrefix = strtoupper(substr($role, 0, 3));
            $idNumber = str_pad(rand(1, 9999), 4, '0', STR_PAD_LEFT);
            $generatedId = $idPrefix . $idNumber;
            
            $stmt = $this->db->prepare("
                INSERT INTO users (username, password, email, first_name, last_name, role, department, employee_id, student_id) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ");
            
            $employeeId = ($role !== 'student') ? $generatedId : null;
            $studentId = ($role === 'student') ? $generatedId : null;
            
            $stmt->execute([
                $username, $hashedPassword, $email, $firstName, $lastName, 
                $role, $department, $employeeId, $studentId
            ]);
            
            $userId = $this->db->lastInsertId();
            $this->logActivity($_SESSION['user_id'], 'create_user', 'users', $userId);
            
            jsonResponse([
                'success' => true,
                'message' => 'User registered successfully',
                'user_id' => $userId
            ]);
            
        } catch (Exception $e) {
            jsonResponse(['error' => 'Registration failed: ' . $e->getMessage()], 500);
        }
    }
    
    private function getRedirectUrl($role) {
        switch ($role) {
            case 'student':
                return 'dashboards/student/';
            case 'faculty':
                return 'dashboards/faculty/';
            case 'dean':
                return 'dashboards/dean/';
            case 'admin':
                return 'dashboards/admin/';
            default:
                return '';
        }
    }
    
    private function logActivity($userId, $action, $tableName, $recordId) {
        try {
            $stmt = $this->db->prepare("
                INSERT INTO system_logs (user_id, action, table_name, record_id, ip_address, user_agent) 
                VALUES (?, ?, ?, ?, ?, ?)
            ");
            $stmt->execute([
                $userId,
                $action,
                $tableName,
                $recordId,
                $_SERVER['REMOTE_ADDR'] ?? '',
                $_SERVER['HTTP_USER_AGENT'] ?? ''
            ]);
        } catch (Exception $e) {
            // Log error but don't fail the main operation
            error_log("Failed to log activity: " . $e->getMessage());
        }
    }
}

// Handle the request
$auth = new AuthController();

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'login':
        $auth->login();
        break;
    case 'logout':
        $auth->logout();
        break;
    case 'check':
        $auth->checkSession();
        break;
    case 'register':
        $auth->register();
        break;
    default:
        jsonResponse(['error' => 'Invalid action'], 400);
}
?>
