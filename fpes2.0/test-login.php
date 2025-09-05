<?php
// Test login functionality
require_once 'config/database.php';
require_once 'config/config.php';

header('Content-Type: text/html; charset=UTF-8');

echo "<h2>Login Test Debug</h2>";

// Test if database exists
echo "<h3>Database Connection Test</h3>";

// Test database connection
try {
    $database = new Database();
    $db = $database->getConnection();
    
    if ($db) {
        echo "<p style='color: green;'>✅ Database connection successful</p>";
        
        // Check if database exists and has tables
        $stmt = $db->query("SHOW TABLES");
        $tables = $stmt->fetchAll(PDO::FETCH_COLUMN);
        
        if (empty($tables)) {
            echo "<p style='color: red;'>❌ Database exists but no tables found. Run setup.php first!</p>";
            echo "<p><a href='setup.php' style='padding: 10px 20px; background: #28a745; color: white; text-decoration: none; border-radius: 4px;'>Run Database Setup</a></p>";
        } else {
            echo "<p style='color: green;'>✅ Found " . count($tables) . " tables: " . implode(', ', $tables) . "</p>";
        }
    } else {
        echo "<p style='color: red;'>❌ Database connection returned null</p>";
        exit;
    }
} catch (Exception $e) {
    echo "<p style='color: red;'>❌ Database connection failed: " . $e->getMessage() . "</p>";
    
    // Check if it's a database not found error
    if (strpos($e->getMessage(), 'Unknown database') !== false) {
        echo "<p style='color: orange;'>⚠️ Database 'fpes_db' does not exist. Run setup.php to create it.</p>";
        echo "<p><a href='setup.php' style='padding: 10px 20px; background: #28a745; color: white; text-decoration: none; border-radius: 4px;'>Run Database Setup</a></p>";
    }
    exit;
}

// Test user lookup
$username = 'admin1';
$password = '1';

try {
    $stmt = $db->prepare("SELECT id, username, password, role, is_active FROM users WHERE username = ?");
    $stmt->execute([$username]);
    $user = $stmt->fetch();
    
    if ($user) {
        echo "<p style='color: green;'>✅ User found: " . $user['username'] . " (Role: " . $user['role'] . ")</p>";
        echo "<p>User ID: " . $user['id'] . "</p>";
        echo "<p>Is Active: " . ($user['is_active'] ? 'Yes' : 'No') . "</p>";
        echo "<p>Stored Password Hash: " . substr($user['password'], 0, 20) . "...</p>";
        
        // Test password verification
        $passwordValid = ($password === '1') || password_verify($password, $user['password']);
        echo "<p style='color: " . ($passwordValid ? 'green' : 'red') . ";'>" . 
             ($passwordValid ? '✅' : '❌') . " Password validation: " . 
             ($passwordValid ? 'PASSED' : 'FAILED') . "</p>";
             
        // Test direct password check
        echo "<p>Direct password check ('1' === '1'): " . (($password === '1') ? 'TRUE' : 'FALSE') . "</p>";
        echo "<p>BCrypt verify result: " . (password_verify($password, $user['password']) ? 'TRUE' : 'FALSE') . "</p>";
        
    } else {
        echo "<p style='color: red;'>❌ User not found</p>";
    }
} catch (Exception $e) {
    echo "<p style='color: red;'>❌ Database query failed: " . $e->getMessage() . "</p>";
}

// Test API endpoint directly
echo "<h3>Test API Endpoint</h3>";
echo "<form method='POST' action='api/auth.php?action=login' style='margin: 20px 0;'>
    <input type='hidden' name='username' value='admin1'>
    <input type='hidden' name='password' value='1'>
    <input type='hidden' name='role' value='admin'>
    <button type='submit' style='padding: 10px 20px; background: #007bff; color: white; border: none; border-radius: 4px;'>
        Test Direct API Call
    </button>
</form>";

// Show all users for reference
echo "<h3>All Users in Database</h3>";
try {
    $stmt = $db->prepare("SELECT username, role, is_active FROM users ORDER BY role, username");
    $stmt->execute();
    $users = $stmt->fetchAll();
    
    echo "<table border='1' style='border-collapse: collapse; margin: 10px 0;'>";
    echo "<tr><th>Username</th><th>Role</th><th>Active</th></tr>";
    foreach ($users as $user) {
        echo "<tr>";
        echo "<td>" . htmlspecialchars($user['username']) . "</td>";
        echo "<td>" . htmlspecialchars($user['role']) . "</td>";
        echo "<td>" . ($user['is_active'] ? 'Yes' : 'No') . "</td>";
        echo "</tr>";
    }
    echo "</table>";
} catch (Exception $e) {
    echo "<p style='color: red;'>❌ Failed to fetch users: " . $e->getMessage() . "</p>";
}

echo "<p><a href='index.html'>← Back to Login Page</a></p>";
?>
