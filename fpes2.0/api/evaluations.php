<?php
require_once '../config/config.php';

class EvaluationController {
    private $db;
    
    public function __construct() {
        $database = new Database();
        $this->db = $database->getConnection();
    }
    
    public function getEvaluations() {
        requireAuth();
        
        $userId = $_SESSION['user_id'];
        $userRole = $_SESSION['user_role'];
        
        try {
            $sql = "";
            $params = [];
            
            switch ($userRole) {
                case 'student':
                    // Get evaluations the student can submit
                    $sql = "
                        SELECT e.id, c.course_code, c.course_name, 
                               CONCAT(u.first_name, ' ', u.last_name) as faculty_name,
                               e.status, e.created_at, e.overall_rating
                        FROM evaluations e
                        JOIN courses c ON e.course_id = c.id
                        JOIN users u ON e.faculty_id = u.id
                        JOIN enrollments en ON en.course_id = c.id
                        WHERE en.student_id = ? AND e.evaluator_id = ?
                        ORDER BY e.created_at DESC
                    ";
                    $params = [$userId, $userId];
                    break;
                    
                case 'faculty':
                    // Get evaluations for this faculty member
                    $sql = "
                        SELECT e.id, c.course_code, c.course_name,
                               CONCAT(evaluator.first_name, ' ', evaluator.last_name) as evaluator_name,
                               e.evaluator_type, e.status, e.overall_rating, e.submitted_at
                        FROM evaluations e
                        JOIN courses c ON e.course_id = c.id
                        JOIN users evaluator ON e.evaluator_id = evaluator.id
                        WHERE e.faculty_id = ?
                        ORDER BY e.submitted_at DESC
                    ";
                    $params = [$userId];
                    break;
                    
                case 'dean':
                case 'admin':
                    // Get all evaluations in their department or all
                    $sql = "
                        SELECT e.id, c.course_code, c.course_name,
                               CONCAT(faculty.first_name, ' ', faculty.last_name) as faculty_name,
                               CONCAT(evaluator.first_name, ' ', evaluator.last_name) as evaluator_name,
                               e.evaluator_type, e.status, e.overall_rating, e.submitted_at
                        FROM evaluations e
                        JOIN courses c ON e.course_id = c.id
                        JOIN users faculty ON e.faculty_id = faculty.id
                        JOIN users evaluator ON e.evaluator_id = evaluator.id
                        ORDER BY e.submitted_at DESC
                    ";
                    break;
            }
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute($params);
            $evaluations = $stmt->fetchAll();
            
            jsonResponse(['success' => true, 'evaluations' => $evaluations]);
            
        } catch (Exception $e) {
            jsonResponse(['error' => 'Failed to fetch evaluations: ' . $e->getMessage()], 500);
        }
    }
    
    public function getEvaluation() {
        requireAuth();
        
        $evaluationId = $_GET['id'] ?? '';
        if (empty($evaluationId)) {
            jsonResponse(['error' => 'Evaluation ID is required'], 400);
        }
        
        try {
            // Get evaluation details
            $stmt = $this->db->prepare("
                SELECT e.*, c.course_code, c.course_name,
                       CONCAT(faculty.first_name, ' ', faculty.last_name) as faculty_name,
                       CONCAT(evaluator.first_name, ' ', evaluator.last_name) as evaluator_name
                FROM evaluations e
                JOIN courses c ON e.course_id = c.id
                JOIN users faculty ON e.faculty_id = faculty.id
                JOIN users evaluator ON e.evaluator_id = evaluator.id
                WHERE e.id = ?
            ");
            $stmt->execute([$evaluationId]);
            $evaluation = $stmt->fetch();
            
            if (!$evaluation) {
                jsonResponse(['error' => 'Evaluation not found'], 404);
            }
            
            // Check permissions
            $canView = false;
            switch ($_SESSION['user_role']) {
                case 'student':
                    $canView = ($evaluation['evaluator_id'] == $_SESSION['user_id']);
                    break;
                case 'faculty':
                    $canView = ($evaluation['faculty_id'] == $_SESSION['user_id']);
                    break;
                case 'dean':
                case 'admin':
                    $canView = true;
                    break;
            }
            
            if (!$canView) {
                jsonResponse(['error' => 'Access denied'], 403);
            }
            
            // Get evaluation responses
            $stmt = $this->db->prepare("
                SELECT er.*, ec.question, ec.category, ec.question_type, ec.max_score
                FROM evaluation_responses er
                JOIN evaluation_criteria ec ON er.criteria_id = ec.id
                WHERE er.evaluation_id = ?
                ORDER BY ec.order_index
            ");
            $stmt->execute([$evaluationId]);
            $responses = $stmt->fetchAll();
            
            $evaluation['responses'] = $responses;
            
            jsonResponse(['success' => true, 'evaluation' => $evaluation]);
            
        } catch (Exception $e) {
            jsonResponse(['error' => 'Failed to fetch evaluation: ' . $e->getMessage()], 500);
        }
    }
    
    public function createEvaluation() {
        requireAuth();
        
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            jsonResponse(['error' => 'Method not allowed'], 405);
        }
        
        $input = json_decode(file_get_contents('php://input'), true);
        
        $facultyId = sanitizeInput($input['faculty_id'] ?? '');
        $courseId = sanitizeInput($input['course_id'] ?? '');
        $evaluatorType = sanitizeInput($input['evaluator_type'] ?? 'student');
        $evaluationPeriod = sanitizeInput($input['evaluation_period'] ?? '');
        $semester = sanitizeInput($input['semester'] ?? '');
        $academicYear = sanitizeInput($input['academic_year'] ?? '');
        $responses = $input['responses'] ?? [];
        
        if (empty($facultyId) || empty($courseId)) {
            jsonResponse(['error' => 'Faculty ID and Course ID are required'], 400);
        }
        
        try {
            $this->db->beginTransaction();
            
            // Create evaluation record
            $stmt = $this->db->prepare("
                INSERT INTO evaluations (faculty_id, course_id, evaluator_id, evaluator_type, 
                                       evaluation_period, semester, academic_year, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, 'draft')
            ");
            $stmt->execute([
                $facultyId, $courseId, $_SESSION['user_id'], $evaluatorType,
                $evaluationPeriod, $semester, $academicYear
            ]);
            
            $evaluationId = $this->db->lastInsertId();
            
            // Insert responses
            $totalScore = 0;
            $ratingCount = 0;
            
            foreach ($responses as $response) {
                $stmt = $this->db->prepare("
                    INSERT INTO evaluation_responses (evaluation_id, criteria_id, rating_score, text_response)
                    VALUES (?, ?, ?, ?)
                ");
                $stmt->execute([
                    $evaluationId,
                    $response['criteria_id'],
                    $response['rating_score'] ?? null,
                    $response['text_response'] ?? null
                ]);
                
                if (!empty($response['rating_score'])) {
                    $totalScore += $response['rating_score'];
                    $ratingCount++;
                }
            }
            
            // Calculate overall rating
            $overallRating = $ratingCount > 0 ? $totalScore / $ratingCount : null;
            
            // Update evaluation with overall rating
            $stmt = $this->db->prepare("UPDATE evaluations SET overall_rating = ? WHERE id = ?");
            $stmt->execute([$overallRating, $evaluationId]);
            
            $this->db->commit();
            
            jsonResponse([
                'success' => true,
                'message' => 'Evaluation created successfully',
                'evaluation_id' => $evaluationId
            ]);
            
        } catch (Exception $e) {
            $this->db->rollBack();
            jsonResponse(['error' => 'Failed to create evaluation: ' . $e->getMessage()], 500);
        }
    }
    
    public function submitEvaluation() {
        requireAuth();
        
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            jsonResponse(['error' => 'Method not allowed'], 405);
        }
        
        $input = json_decode(file_get_contents('php://input'), true);
        $evaluationId = sanitizeInput($input['evaluation_id'] ?? '');
        
        if (empty($evaluationId)) {
            jsonResponse(['error' => 'Evaluation ID is required'], 400);
        }
        
        try {
            // Check if user owns this evaluation
            $stmt = $this->db->prepare("SELECT * FROM evaluations WHERE id = ? AND evaluator_id = ?");
            $stmt->execute([$evaluationId, $_SESSION['user_id']]);
            $evaluation = $stmt->fetch();
            
            if (!$evaluation) {
                jsonResponse(['error' => 'Evaluation not found or access denied'], 404);
            }
            
            if ($evaluation['status'] !== 'draft') {
                jsonResponse(['error' => 'Evaluation has already been submitted'], 400);
            }
            
            // Update status to submitted
            $stmt = $this->db->prepare("
                UPDATE evaluations 
                SET status = 'submitted', submitted_at = CURRENT_TIMESTAMP 
                WHERE id = ?
            ");
            $stmt->execute([$evaluationId]);
            
            jsonResponse([
                'success' => true,
                'message' => 'Evaluation submitted successfully'
            ]);
            
        } catch (Exception $e) {
            jsonResponse(['error' => 'Failed to submit evaluation: ' . $e->getMessage()], 500);
        }
    }
    
    public function getCriteria() {
        try {
            $stmt = $this->db->prepare("
                SELECT * FROM evaluation_criteria 
                WHERE is_active = 1 
                ORDER BY order_index, id
            ");
            $stmt->execute();
            $criteria = $stmt->fetchAll();
            
            jsonResponse(['success' => true, 'criteria' => $criteria]);
            
        } catch (Exception $e) {
            jsonResponse(['error' => 'Failed to fetch criteria: ' . $e->getMessage()], 500);
        }
    }
    
    public function deleteEvaluation() {
        requireAuth();
        
        if ($_SERVER['REQUEST_METHOD'] !== 'DELETE') {
            jsonResponse(['error' => 'Method not allowed'], 405);
        }
        
        $evaluationId = $_GET['id'] ?? '';
        
        if (empty($evaluationId)) {
            jsonResponse(['error' => 'Evaluation ID is required'], 400);
        }
        
        try {
            // Check if user owns this evaluation
            $stmt = $this->db->prepare("SELECT * FROM evaluations WHERE id = ? AND evaluator_id = ?");
            $stmt->execute([$evaluationId, $_SESSION['user_id']]);
            $evaluation = $stmt->fetch();
            
            if (!$evaluation) {
                jsonResponse(['error' => 'Evaluation not found or access denied'], 404);
            }
            
            if ($evaluation['status'] !== 'draft') {
                jsonResponse(['error' => 'Can only delete draft evaluations'], 400);
            }
            
            // Delete evaluation (responses will be deleted automatically due to CASCADE)
            $stmt = $this->db->prepare("DELETE FROM evaluations WHERE id = ?");
            $stmt->execute([$evaluationId]);
            
            jsonResponse([
                'success' => true,
                'message' => 'Evaluation deleted successfully'
            ]);
            
        } catch (Exception $e) {
            jsonResponse(['error' => 'Failed to delete evaluation: ' . $e->getMessage()], 500);
        }
    }
    
    public function getAvailableCourses() {
        requireAuth();
        
        $userId = $_SESSION['user_id'];
        $userRole = $_SESSION['user_role'];
        
        try {
            if ($userRole === 'student') {
                // Get courses the student is enrolled in
                $stmt = $this->db->prepare("
                    SELECT c.id, c.course_code, c.course_name,
                           CONCAT(u.first_name, ' ', u.last_name) as faculty_name,
                           u.id as faculty_id
                    FROM courses c
                    JOIN enrollments e ON c.id = e.course_id
                    JOIN users u ON c.faculty_id = u.id
                    WHERE e.student_id = ? AND c.is_active = 1
                ");
                $stmt->execute([$userId]);
            } else {
                // For other roles, get all active courses
                $stmt = $this->db->prepare("
                    SELECT c.id, c.course_code, c.course_name,
                           CONCAT(u.first_name, ' ', u.last_name) as faculty_name,
                           u.id as faculty_id
                    FROM courses c
                    JOIN users u ON c.faculty_id = u.id
                    WHERE c.is_active = 1
                ");
                $stmt->execute();
            }
            
            $courses = $stmt->fetchAll();
            
            jsonResponse(['success' => true, 'courses' => $courses]);
            
        } catch (Exception $e) {
            jsonResponse(['error' => 'Failed to fetch courses: ' . $e->getMessage()], 500);
        }
    }
}

// Handle the request
$controller = new EvaluationController();

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'list':
        $controller->getEvaluations();
        break;
    case 'get':
        $controller->getEvaluation();
        break;
    case 'create':
        $controller->createEvaluation();
        break;
    case 'submit':
        $controller->submitEvaluation();
        break;
    case 'delete':
        $controller->deleteEvaluation();
        break;
    case 'criteria':
        $controller->getCriteria();
        break;
    case 'courses':
        $controller->getAvailableCourses();
        break;
    default:
        jsonResponse(['error' => 'Invalid action'], 400);
}
?>
