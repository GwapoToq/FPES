<?php
// Set headers for API responses
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../config/config.php';

class UserController {
    private $db;
    
    public function __construct() {
        $database = new Database();
        $this->db = $database->getConnection();
    }
    
    public function getUsers() {
        requireRole(['admin', 'dean']);
        
        $role = $_GET['role'] ?? '';
        $department = $_GET['department'] ?? '';
        
        try {
            $sql = "
                SELECT id, username, email, first_name, last_name, role, department, 
                       employee_id, student_id, is_active, created_at
                FROM users 
                WHERE 1=1
            ";
            $params = [];
            
            if (!empty($role)) {
                $sql .= " AND role = ?";
                $params[] = $role;
            }
            
            if (!empty($department)) {
                $sql .= " AND department = ?";
                $params[] = $department;
            }
            
            $sql .= " ORDER BY role, last_name, first_name";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute($params);
            $users = $stmt->fetchAll();
            
            jsonResponse(['success' => true, 'users' => $users]);
            
        } catch (Exception $e) {
            jsonResponse(['error' => 'Failed to fetch users: ' . $e->getMessage()], 500);
        }
    }
    
    public function getUser() {
        requireAuth();
        
        $userId = $_GET['id'] ?? $_SESSION['user_id'];
        
        // Users can only view their own profile unless they're admin/dean
        if ($userId != $_SESSION['user_id'] && !in_array($_SESSION['user_role'], ['admin', 'dean'])) {
            jsonResponse(['error' => 'Access denied'], 403);
        }
        
        try {
            $stmt = $this->db->prepare("
                SELECT id, username, email, first_name, last_name, role, department, 
                       employee_id, student_id, is_active, created_at
                FROM users 
                WHERE id = ?
            ");
            $stmt->execute([$userId]);
            $user = $stmt->fetch();
            
            if (!$user) {
                jsonResponse(['error' => 'User not found'], 404);
            }
            
            jsonResponse(['success' => true, 'user' => $user]);
            
        } catch (Exception $e) {
            jsonResponse(['error' => 'Failed to fetch user: ' . $e->getMessage()], 500);
        }
    }
    
    public function updateUser() {
        requireAuth();
        
        if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
            jsonResponse(['error' => 'Method not allowed'], 405);
        }
        
        $input = json_decode(file_get_contents('php://input'), true);
        $userId = $input['id'] ?? '';
        
        // Users can only update their own profile unless they're admin
        if ($userId != $_SESSION['user_id'] && $_SESSION['user_role'] !== 'admin') {
            jsonResponse(['error' => 'Access denied'], 403);
        }
        
        $email = sanitizeInput($input['email'] ?? '');
        $firstName = sanitizeInput($input['first_name'] ?? '');
        $lastName = sanitizeInput($input['last_name'] ?? '');
        $department = sanitizeInput($input['department'] ?? '');
        
        if (empty($email) || empty($firstName) || empty($lastName)) {
            jsonResponse(['error' => 'Email, first name, and last name are required'], 400);
        }
        
        try {
            // Check if email is already taken by another user
            $stmt = $this->db->prepare("SELECT id FROM users WHERE email = ? AND id != ?");
            $stmt->execute([$email, $userId]);
            if ($stmt->fetch()) {
                jsonResponse(['error' => 'Email already exists'], 409);
            }
            
            $stmt = $this->db->prepare("
                UPDATE users 
                SET email = ?, first_name = ?, last_name = ?, department = ?, updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            ");
            $stmt->execute([$email, $firstName, $lastName, $department, $userId]);
            
            jsonResponse([
                'success' => true,
                'message' => 'User updated successfully'
            ]);
            
        } catch (Exception $e) {
            jsonResponse(['error' => 'Failed to update user: ' . $e->getMessage()], 500);
        }
    }
    
    public function changePassword() {
        requireAuth();
        
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            jsonResponse(['error' => 'Method not allowed'], 405);
        }
        
        $input = json_decode(file_get_contents('php://input'), true);
        $userId = $input['user_id'] ?? $_SESSION['user_id'];
        $currentPassword = $input['current_password'] ?? '';
        $newPassword = $input['new_password'] ?? '';
        
        // Users can only change their own password unless they're admin
        if ($userId != $_SESSION['user_id'] && $_SESSION['user_role'] !== 'admin') {
            jsonResponse(['error' => 'Access denied'], 403);
        }
        
        if (empty($newPassword)) {
            jsonResponse(['error' => 'New password is required'], 400);
        }
        
        try {
            // Verify current password (unless admin is changing someone else's password)
            if ($userId == $_SESSION['user_id']) {
                $stmt = $this->db->prepare("SELECT password FROM users WHERE id = ?");
                $stmt->execute([$userId]);
                $user = $stmt->fetch();
                
                if (!$user || !password_verify($currentPassword, $user['password'])) {
                    jsonResponse(['error' => 'Current password is incorrect'], 401);
                }
            }
            
            $hashedPassword = password_hash($newPassword, PASSWORD_DEFAULT);
            
            $stmt = $this->db->prepare("
                UPDATE users 
                SET password = ?, updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            ");
            $stmt->execute([$hashedPassword, $userId]);
            
            jsonResponse([
                'success' => true,
                'message' => 'Password changed successfully'
            ]);
            
        } catch (Exception $e) {
            jsonResponse(['error' => 'Failed to change password: ' . $e->getMessage()], 500);
        }
    }
    
    public function deactivateUser() {
        requireRole(['admin']);
        
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            jsonResponse(['error' => 'Method not allowed'], 405);
        }
        
        $input = json_decode(file_get_contents('php://input'), true);
        $userId = sanitizeInput($input['user_id'] ?? '');
        
        if (empty($userId)) {
            jsonResponse(['error' => 'User ID is required'], 400);
        }
        
        if ($userId == $_SESSION['user_id']) {
            jsonResponse(['error' => 'Cannot deactivate your own account'], 400);
        }
        
        try {
            $stmt = $this->db->prepare("
                UPDATE users 
                SET is_active = 0, updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            ");
            $stmt->execute([$userId]);
            
            jsonResponse([
                'success' => true,
                'message' => 'User deactivated successfully'
            ]);
            
        } catch (Exception $e) {
            jsonResponse(['error' => 'Failed to deactivate user: ' . $e->getMessage()], 500);
        }
    }
    
    public function activateUser() {
        requireRole(['admin']);
        
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            jsonResponse(['error' => 'Method not allowed'], 405);
        }
        
        $input = json_decode(file_get_contents('php://input'), true);
        $userId = sanitizeInput($input['user_id'] ?? '');
        
        if (empty($userId)) {
            jsonResponse(['error' => 'User ID is required'], 400);
        }
        
        try {
            $stmt = $this->db->prepare("
                UPDATE users 
                SET is_active = 1, updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            ");
            $stmt->execute([$userId]);
            
            jsonResponse([
                'success' => true,
                'message' => 'User activated successfully'
            ]);
            
        } catch (Exception $e) {
            jsonResponse(['error' => 'Failed to activate user: ' . $e->getMessage()], 500);
        }
    }
    
    public function createUser() {
        requireRole(['admin']);
        
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            jsonResponse(['error' => 'Method not allowed'], 405);
        }
        
        $input = json_decode(file_get_contents('php://input'), true);
        if (!$input) {
            $input = $_POST;
        }
        
        $username = sanitizeInput($input['username'] ?? '');
        $password = $input['password'] ?? '';
        $email = sanitizeInput($input['email'] ?? '');
        $firstName = sanitizeInput($input['first_name'] ?? '');
        $lastName = sanitizeInput($input['last_name'] ?? '');
        $role = sanitizeInput($input['role'] ?? '');
        $department = sanitizeInput($input['department'] ?? '');
        $employeeId = sanitizeInput($input['employee_id'] ?? '');
        $studentId = sanitizeInput($input['student_id'] ?? '');
        
        if (empty($username) || empty($password) || empty($email) || empty($firstName) || empty($lastName) || empty($role)) {
            jsonResponse(['error' => 'Required fields missing'], 400);
        }
        
        try {
            // Check if username or email already exists
            $stmt = $this->db->prepare("SELECT id FROM users WHERE username = ? OR email = ?");
            $stmt->execute([$username, $email]);
            if ($stmt->fetch()) {
                jsonResponse(['error' => 'Username or email already exists'], 400);
            }
            
            // Hash password (for demo, we'll use plain text as per existing setup)
            $hashedPassword = $password; // In production, use password_hash($password, PASSWORD_DEFAULT)
            
            $stmt = $this->db->prepare("
                INSERT INTO users (username, password, email, first_name, last_name, role, department, employee_id, student_id, is_active, created_at) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NOW())
            ");
            
            $stmt->execute([
                $username, $hashedPassword, $email, $firstName, $lastName, 
                $role, $department, $employeeId, $studentId
            ]);
            
            $userId = $this->db->lastInsertId();
            
            // Log the activity
            logActivity($_SESSION['user_id'], 'User created', 'users', $userId, null, [
                'username' => $username,
                'role' => $role
            ]);
            
            jsonResponse([
                'success' => true,
                'message' => 'User created successfully',
                'user_id' => $userId
            ]);
            
        } catch (Exception $e) {
            jsonResponse(['error' => 'Failed to create user: ' . $e->getMessage()], 500);
        }
    }
    
    public function deleteUser() {
        requireRole(['admin']);
        
        if ($_SERVER['REQUEST_METHOD'] !== 'DELETE') {
            jsonResponse(['error' => 'Method not allowed'], 405);
        }
        
        $userId = $_GET['id'] ?? '';
        
        if (empty($userId)) {
            jsonResponse(['error' => 'User ID is required'], 400);
        }
        
        try {
            // Get user info before deletion for logging
            $stmt = $this->db->prepare("SELECT username, role FROM users WHERE id = ?");
            $stmt->execute([$userId]);
            $user = $stmt->fetch();
            
            if (!$user) {
                jsonResponse(['error' => 'User not found'], 404);
            }
            
            // Prevent deleting the current admin user
            if ($userId == $_SESSION['user_id']) {
                jsonResponse(['error' => 'Cannot delete your own account'], 400);
            }
            
            // Delete user (this will cascade delete related records due to foreign key constraints)
            $stmt = $this->db->prepare("DELETE FROM users WHERE id = ?");
            $stmt->execute([$userId]);
            
            if ($stmt->rowCount() === 0) {
                jsonResponse(['error' => 'User not found or already deleted'], 404);
            }
            
            // Log the activity
            logActivity($_SESSION['user_id'], 'User deleted', 'users', $userId, [
                'username' => $user['username'],
                'role' => $user['role']
            ], null);
            
            jsonResponse([
                'success' => true,
                'message' => 'User deleted successfully'
            ]);
            
        } catch (Exception $e) {
            jsonResponse(['error' => 'Failed to delete user: ' . $e->getMessage()], 500);
        }
    }
    
    public function getDepartments() {
        try {
            $stmt = $this->db->prepare("SELECT * FROM departments ORDER BY name");
            $stmt->execute();
            $departments = $stmt->fetchAll();
            
            jsonResponse(['success' => true, 'departments' => $departments]);
            
        } catch (Exception $e) {
            jsonResponse(['error' => 'Failed to fetch departments: ' . $e->getMessage()], 500);
        }
    }
}

// Handle the request
$controller = new UserController();

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'list':
        $controller->getUsers();
        break;
    case 'get':
        $controller->getUser();
        break;
    case 'update':
        $controller->updateUser();
        break;
    case 'change-password':
        $controller->changePassword();
        break;
    case 'deactivate':
        $controller->deactivateUser();
        break;
    case 'activate':
        $controller->activateUser();
        break;
    case 'create':
        $controller->createUser();
        break;
    case 'delete':
        $controller->deleteUser();
        break;
    case 'departments':
        $controller->getDepartments();
        break;
    default:
        jsonResponse(['error' => 'Invalid action'], 400);
}
?>
