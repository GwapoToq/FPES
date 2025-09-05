-- FPES 2.0 Database Schema
-- Faculty Performance Evaluation System Database

CREATE DATABASE IF NOT EXISTS fpes_db;
USE fpes_db;

-- Users table (students, faculty, deans, admins)
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    role ENUM('student', 'faculty', 'dean', 'admin') NOT NULL,
    department VARCHAR(100),
    employee_id VARCHAR(20),
    student_id VARCHAR(20),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Departments table
CREATE TABLE departments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(10) UNIQUE NOT NULL,
    dean_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (dean_id) REFERENCES users(id)
);

-- Courses table
CREATE TABLE courses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    course_code VARCHAR(20) UNIQUE NOT NULL,
    course_name VARCHAR(200) NOT NULL,
    department_id INT NOT NULL,
    faculty_id INT,
    semester VARCHAR(20),
    academic_year VARCHAR(10),
    credits INT DEFAULT 3,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (department_id) REFERENCES departments(id),
    FOREIGN KEY (faculty_id) REFERENCES users(id)
);

-- Course enrollments
CREATE TABLE enrollments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    course_id INT NOT NULL,
    enrollment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status ENUM('enrolled', 'dropped', 'completed') DEFAULT 'enrolled',
    FOREIGN KEY (student_id) REFERENCES users(id),
    FOREIGN KEY (course_id) REFERENCES courses(id),
    UNIQUE KEY unique_enrollment (student_id, course_id)
);

-- Evaluation criteria/questions
CREATE TABLE evaluation_criteria (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category VARCHAR(100) NOT NULL,
    question TEXT NOT NULL,
    question_type ENUM('rating', 'text', 'multiple_choice') DEFAULT 'rating',
    max_score INT DEFAULT 5,
    is_required BOOLEAN DEFAULT TRUE,
    order_index INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Faculty evaluations (main evaluation records)
CREATE TABLE evaluations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    faculty_id INT NOT NULL,
    course_id INT NOT NULL,
    evaluator_id INT NOT NULL,
    evaluator_type ENUM('student', 'peer', 'dean', 'self') NOT NULL,
    evaluation_period VARCHAR(50),
    semester VARCHAR(20),
    academic_year VARCHAR(10),
    overall_rating DECIMAL(3,2),
    status ENUM('draft', 'submitted', 'reviewed', 'archived') DEFAULT 'draft',
    submitted_at TIMESTAMP NULL,
    reviewed_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (faculty_id) REFERENCES users(id),
    FOREIGN KEY (course_id) REFERENCES courses(id),
    FOREIGN KEY (evaluator_id) REFERENCES users(id)
);

-- Evaluation responses (answers to specific criteria)
CREATE TABLE evaluation_responses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    evaluation_id INT NOT NULL,
    criteria_id INT NOT NULL,
    rating_score INT,
    text_response TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (evaluation_id) REFERENCES evaluations(id) ON DELETE CASCADE,
    FOREIGN KEY (criteria_id) REFERENCES evaluation_criteria(id),
    UNIQUE KEY unique_response (evaluation_id, criteria_id)
);

-- Self evaluations (faculty self-assessment)
CREATE TABLE self_evaluations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    faculty_id INT NOT NULL,
    evaluation_period VARCHAR(50),
    semester VARCHAR(20),
    academic_year VARCHAR(10),
    self_reflection TEXT,
    goals_achievements TEXT,
    improvement_areas TEXT,
    future_goals TEXT,
    overall_self_rating DECIMAL(3,2),
    status ENUM('draft', 'submitted', 'reviewed') DEFAULT 'draft',
    submitted_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (faculty_id) REFERENCES users(id)
);

-- Comments and feedback
CREATE TABLE evaluation_comments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    evaluation_id INT NOT NULL,
    commenter_id INT NOT NULL,
    comment TEXT NOT NULL,
    is_private BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (evaluation_id) REFERENCES evaluations(id) ON DELETE CASCADE,
    FOREIGN KEY (commenter_id) REFERENCES users(id)
);

-- System logs for audit trail
CREATE TABLE system_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    action VARCHAR(100) NOT NULL,
    table_name VARCHAR(50),
    record_id INT,
    old_values JSON,
    new_values JSON,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Insert sample departments
INSERT INTO departments (name, code) VALUES
('Computer Science', 'CS'),
('Engineering', 'ENG'),
('Mathematics', 'MATH'),
('Physics', 'PHYS'),
('Business Administration', 'BA');

-- Insert sample evaluation criteria
INSERT INTO evaluation_criteria (category, question, question_type, max_score, order_index) VALUES
('Teaching Effectiveness', 'The instructor explains concepts clearly and effectively', 'rating', 5, 1),
('Teaching Effectiveness', 'The instructor is well-prepared for classes', 'rating', 5, 2),
('Teaching Effectiveness', 'The instructor uses appropriate teaching methods', 'rating', 5, 3),
('Course Content', 'The course content is relevant and up-to-date', 'rating', 5, 4),
('Course Content', 'The course objectives are clearly defined', 'rating', 5, 5),
('Interaction', 'The instructor is approachable and helpful', 'rating', 5, 6),
('Interaction', 'The instructor provides constructive feedback', 'rating', 5, 7),
('Assessment', 'Assignments and exams are fair and appropriate', 'rating', 5, 8),
('Assessment', 'Grading is consistent and timely', 'rating', 5, 9),
('Overall', 'What did you like most about this course?', 'text', 0, 10),
('Overall', 'What suggestions do you have for improvement?', 'text', 0, 11);

-- Insert sample users (using simple password '1' for testing)
INSERT INTO users (username, password, email, first_name, last_name, role, department, employee_id, student_id) VALUES
-- Students
('student1', '1', 'alice.johnson@university.edu', 'Alice', 'Johnson', 'student', 'Computer Science', NULL, 'ST2024001'),
('student2', '1', 'bob.smith@university.edu', 'Bob', 'Smith', 'student', 'Engineering', NULL, 'ST2024002'),
('student3', '1', 'carol.davis@university.edu', 'Carol', 'Davis', 'student', 'Computer Science', NULL, 'ST2024003'),

-- Faculty
('faculty1', '1', 'maria.reyes@university.edu', 'Maria', 'Reyes', 'faculty', 'Computer Science', 'FAC001', NULL),
('faculty2', '1', 'john.doe@university.edu', 'John', 'Doe', 'faculty', 'Engineering', 'FAC002', NULL),
('faculty3', '1', 'sarah.wilson@university.edu', 'Sarah', 'Wilson', 'faculty', 'Mathematics', 'FAC003', NULL),

-- Deans
('dean1', '1', 'jane.wilson@university.edu', 'Jane', 'Wilson', 'dean', 'Computer Science', 'DEAN001', NULL),
('dean2', '1', 'michael.brown@university.edu', 'Michael', 'Brown', 'dean', 'Engineering', 'DEAN002', NULL),

-- Administrators
('admin1', '1', 'admin@university.edu', 'System', 'Administrator', 'admin', 'Administration', 'ADM001', NULL),
('admin2', '1', 'it.admin@university.edu', 'IT', 'Administrator', 'admin', 'IT Services', 'ADM002', NULL);

-- Insert sample courses
INSERT INTO courses (course_code, course_name, department_id, faculty_id, semester, academic_year) VALUES
('CS101', 'Introduction to Computer Science', 1, 4, 'Fall', '2024'),
('CS201', 'Data Structures and Algorithms', 1, 4, 'Fall', '2024'),
('ENG101', 'Engineering Fundamentals', 2, 5, 'Fall', '2024'),
('ENG201', 'Circuit Analysis', 2, 5, 'Fall', '2024'),
('MATH101', 'Calculus I', 3, 6, 'Fall', '2024');

-- Insert sample enrollments
INSERT INTO enrollments (student_id, course_id) VALUES
(1, 1), (1, 2), (2, 3), (2, 4), (3, 1), (3, 5);

-- Insert sample evaluations
INSERT INTO evaluations (faculty_id, course_id, evaluator_id, evaluator_type, evaluation_period, semester, academic_year, overall_rating, status, submitted_at) VALUES
(4, 1, 1, 'student', 'Midterm', 'Fall', '2024', 4.2, 'submitted', '2024-11-15 10:30:00'),
(4, 2, 1, 'student', 'Midterm', 'Fall', '2024', 4.5, 'submitted', '2024-11-16 14:20:00'),
(5, 3, 2, 'student', 'Midterm', 'Fall', '2024', 3.8, 'submitted', '2024-11-17 09:15:00'),
(5, 4, 2, 'student', 'Midterm', 'Fall', '2024', 4.1, 'submitted', '2024-11-18 16:45:00'),
(6, 5, 3, 'student', 'Midterm', 'Fall', '2024', 4.3, 'submitted', '2024-11-19 11:30:00'),
(4, 1, 3, 'student', 'Midterm', 'Fall', '2024', 3.9, 'draft', NULL);

-- Insert sample evaluation responses
INSERT INTO evaluation_responses (evaluation_id, criteria_id, rating_score, text_response) VALUES
-- Evaluation 1 responses
(1, 1, 4, NULL), (1, 2, 4, NULL), (1, 3, 4, NULL), (1, 4, 4, NULL), (1, 5, 5, NULL),
(1, 6, 4, NULL), (1, 7, 4, NULL), (1, 8, 4, NULL), (1, 9, 4, NULL),
(1, 10, NULL, 'Great explanations and very helpful during office hours.'),
(1, 11, NULL, 'Maybe provide more practice problems.'),

-- Evaluation 2 responses  
(2, 1, 5, NULL), (2, 2, 4, NULL), (2, 3, 5, NULL), (2, 4, 4, NULL), (2, 5, 5, NULL),
(2, 6, 4, NULL), (2, 7, 5, NULL), (2, 8, 4, NULL), (2, 9, 4, NULL),
(2, 10, NULL, 'Excellent course structure and engaging lectures.'),
(2, 11, NULL, 'More coding examples would be helpful.'),

-- Evaluation 3 responses
(3, 1, 4, NULL), (3, 2, 3, NULL), (3, 3, 4, NULL), (3, 4, 4, NULL), (3, 5, 4, NULL),
(3, 6, 4, NULL), (3, 7, 3, NULL), (3, 8, 4, NULL), (3, 9, 4, NULL),
(3, 10, NULL, 'Good course content but could be more interactive.'),
(3, 11, NULL, 'More hands-on activities would improve learning.');

-- Insert sample self-evaluations
INSERT INTO self_evaluations (faculty_id, evaluation_period, semester, academic_year, self_reflection, goals_achievements, improvement_areas, future_goals, overall_self_rating, status, submitted_at) VALUES
(4, 'Fall 2024', 'Fall', '2024', 'This semester I focused on improving student engagement through interactive lectures and practical examples. I received positive feedback on my teaching methods.', 'Successfully implemented new teaching methodologies and improved student participation by 30%.', 'Need to work on providing more timely feedback on assignments and incorporating more real-world examples.', 'Plan to attend professional development workshops and integrate more industry case studies into curriculum.', 4.0, 'submitted', '2024-11-20 15:00:00'),
(5, 'Fall 2024', 'Fall', '2024', 'I have been working on making my engineering courses more accessible to students with different learning styles.', 'Developed new lab exercises and improved course materials based on student feedback.', 'Could improve on explaining complex concepts more clearly and providing additional support for struggling students.', 'Will create supplementary video tutorials and establish regular office hours for extra help.', 3.8, 'submitted', '2024-11-21 10:30:00');

-- Note: Password for all sample users is '1' for easy testing
-- In production, use proper password hashing
