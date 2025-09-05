<?php
// Database Setup Script for FPES 2.0
// Run this script to initialize the database with sample data

require_once 'config/database.php';

try {
    $database = new Database();
    $conn = $database->getConnection();
    
    echo "<!DOCTYPE html><html><head><title>FPES 2.0 Setup</title>";
    echo "<style>body{font-family:Arial,sans-serif;max-width:800px;margin:50px auto;padding:20px;}";
    echo ".success{color:#28a745;} .warning{color:#ffc107;} .error{color:#dc3545;} .info{color:#17a2b8;}";
    echo "h2{color:#007bff;} ul{background:#f8f9fa;padding:20px;border-radius:5px;}</style></head><body>";
    
    echo "<h2>🚀 FPES 2.0 Database Setup</h2>\n";
    
    // Check if database exists, if not create it
    try {
        $conn->exec("CREATE DATABASE IF NOT EXISTS fpes_db");
        $conn->exec("USE fpes_db");
        echo "<p class='success'>✓ Database 'fpes_db' ready</p>\n";
    } catch (PDOException $e) {
        echo "<p class='error'>❌ Database creation failed: " . $e->getMessage() . "</p>\n";
        exit;
    }
    
    // Drop existing tables to avoid conflicts (in reverse order due to foreign keys)
    $dropTables = [
        'system_logs', 'evaluation_comments', 'self_evaluations', 
        'evaluation_responses', 'evaluations', 'enrollments', 
        'courses', 'departments', 'users', 'evaluation_criteria'
    ];
    
    echo "<h3>🧹 Cleaning existing tables...</h3>\n";
    foreach ($dropTables as $table) {
        try {
            $conn->exec("DROP TABLE IF EXISTS $table");
            echo "<p class='info'>• Dropped table: $table</p>\n";
        } catch (PDOException $e) {
            echo "<p class='warning'>⚠ Could not drop $table: " . $e->getMessage() . "</p>\n";
        }
    }
    
    // Read and execute schema
    $schema = file_get_contents('database/schema.sql');
    
    // Remove CREATE DATABASE and USE statements since we handle them above
    $schema = preg_replace('/CREATE DATABASE.*?;/i', '', $schema);
    $schema = preg_replace('/USE.*?;/i', '', $schema);
    
    // Split by semicolon and execute each statement
    $statements = array_filter(array_map('trim', explode(';', $schema)));
    
    echo "<h3>📊 Creating tables and inserting data...</h3>\n";
    $successCount = 0;
    $errorCount = 0;
    
    foreach ($statements as $statement) {
        if (!empty($statement) && strlen(trim($statement)) > 5) {
            try {
                $conn->exec($statement);
                
                // Show different messages for different types of statements
                if (stripos($statement, 'CREATE TABLE') !== false) {
                    preg_match('/CREATE TABLE\s+(\w+)/i', $statement, $matches);
                    $tableName = $matches[1] ?? 'unknown';
                    echo "<p class='success'>✓ Created table: $tableName</p>\n";
                } elseif (stripos($statement, 'INSERT INTO') !== false) {
                    preg_match('/INSERT INTO\s+(\w+)/i', $statement, $matches);
                    $tableName = $matches[1] ?? 'unknown';
                    echo "<p class='success'>✓ Inserted data into: $tableName</p>\n";
                } else {
                    echo "<p class='success'>✓ Executed statement</p>\n";
                }
                $successCount++;
                
            } catch (PDOException $e) {
                echo "<p class='error'>❌ Error: " . $e->getMessage() . "</p>\n";
                $errorCount++;
            }
        }
    }
    
    // Verify setup by checking if tables exist and have data
    echo "<h3>🔍 Verifying setup...</h3>\n";
    $tables = ['users', 'courses', 'evaluations', 'evaluation_criteria'];
    $allGood = true;
    
    foreach ($tables as $table) {
        try {
            $stmt = $conn->query("SELECT COUNT(*) as count FROM $table");
            $result = $stmt->fetch();
            $count = $result['count'];
            
            if ($count > 0) {
                echo "<p class='success'>✓ Table '$table' has $count records</p>\n";
            } else {
                echo "<p class='warning'>⚠ Table '$table' is empty</p>\n";
                $allGood = false;
            }
        } catch (PDOException $e) {
            echo "<p class='error'>❌ Table '$table' not found</p>\n";
            $allGood = false;
        }
    }
    
    if ($allGood) {
        echo "<h3 class='success'>🎉 Database Setup Complete!</h3>\n";
        echo "<p><strong>Setup Summary:</strong> $successCount successful operations, $errorCount errors</p>\n";
    } else {
        echo "<h3 class='warning'>⚠ Setup completed with issues</h3>\n";
    }
    
    echo "<div style='background:#e7f3ff;padding:20px;border-radius:5px;margin:20px 0;'>";
    echo "<h4>🔐 Sample Login Credentials:</h4>\n";
    echo "<ul style='margin:0;'>\n";
    echo "<li><strong>Student:</strong> student1 / 1 (Alice Johnson)</li>\n";
    echo "<li><strong>Faculty:</strong> faculty1 / 1 (Dr. Maria Reyes)</li>\n";
    echo "<li><strong>Dean:</strong> dean1 / 1 (Dean Jane Wilson)</li>\n";
    echo "<li><strong>Admin:</strong> admin1 / 1 (System Administrator)</li>\n";
    echo "</ul>\n";
    echo "</div>";
    
    echo "<p><a href='index.html' style='background:#007bff;color:white;padding:10px 20px;text-decoration:none;border-radius:5px;'>🚀 Go to Login Page</a></p>\n";
    echo "<p><a href='setup.php' style='background:#28a745;color:white;padding:10px 20px;text-decoration:none;border-radius:5px;margin-left:10px;'>🔄 Run Setup Again</a></p>\n";
    
} catch (Exception $e) {
    echo "<p class='error'>❌ Fatal Error: " . $e->getMessage() . "</p>\n";
    echo "<p>Please check your database configuration in config/database.php</p>\n";
}

echo "</body></html>";
?>
