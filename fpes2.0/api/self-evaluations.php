<?php
require_once '../config/config.php';

class SelfEvaluationController {
    private $db;
    
    public function __construct() {
        $database = new Database();
        $this->db = $database->getConnection();
    }
    
    public function getSelfEvaluations() {
        requireAuth();
        
        $facultyId = $_SESSION['user_id'];
        
        try {
            $stmt = $this->db->prepare("
                SELECT * FROM self_evaluations 
                WHERE faculty_id = ? 
                ORDER BY created_at DESC
            ");
            $stmt->execute([$facultyId]);
            $evaluations = $stmt->fetchAll();
            
            jsonResponse(['success' => true, 'evaluations' => $evaluations]);
            
        } catch (Exception $e) {
            jsonResponse(['error' => 'Failed to fetch self evaluations: ' . $e->getMessage()], 500);
        }
    }
    
    public function createSelfEvaluation() {
        requireRole(['faculty']);
        
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            jsonResponse(['error' => 'Method not allowed'], 405);
        }
        
        $input = json_decode(file_get_contents('php://input'), true);
        
        $evaluationPeriod = sanitizeInput($input['evaluation_period'] ?? '');
        $semester = sanitizeInput($input['semester'] ?? '');
        $academicYear = sanitizeInput($input['academic_year'] ?? '');
        $selfReflection = sanitizeInput($input['self_reflection'] ?? '');
        $goalsAchievements = sanitizeInput($input['goals_achievements'] ?? '');
        $improvementAreas = sanitizeInput($input['improvement_areas'] ?? '');
        $futureGoals = sanitizeInput($input['future_goals'] ?? '');
        $overallSelfRating = $input['overall_self_rating'] ?? null;
        
        if (empty($evaluationPeriod) || empty($selfReflection)) {
            jsonResponse(['error' => 'Evaluation period and self reflection are required'], 400);
        }
        
        try {
            $stmt = $this->db->prepare("
                INSERT INTO self_evaluations (
                    faculty_id, evaluation_period, semester, academic_year, 
                    self_reflection, goals_achievements, improvement_areas, 
                    future_goals, overall_self_rating, status
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft')
            ");
            
            $stmt->execute([
                $_SESSION['user_id'],
                $evaluationPeriod,
                $semester,
                $academicYear,
                $selfReflection,
                $goalsAchievements,
                $improvementAreas,
                $futureGoals,
                $overallSelfRating
            ]);
            
            $evaluationId = $this->db->lastInsertId();
            
            jsonResponse([
                'success' => true,
                'message' => 'Self evaluation created successfully',
                'evaluation_id' => $evaluationId
            ]);
            
        } catch (Exception $e) {
            jsonResponse(['error' => 'Failed to create self evaluation: ' . $e->getMessage()], 500);
        }
    }
    
    public function updateSelfEvaluation() {
        requireRole(['faculty']);
        
        if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
            jsonResponse(['error' => 'Method not allowed'], 405);
        }
        
        $input = json_decode(file_get_contents('php://input'), true);
        $evaluationId = sanitizeInput($input['id'] ?? '');
        
        if (empty($evaluationId)) {
            jsonResponse(['error' => 'Evaluation ID is required'], 400);
        }
        
        // Check if user owns this evaluation
        $stmt = $this->db->prepare("SELECT * FROM self_evaluations WHERE id = ? AND faculty_id = ?");
        $stmt->execute([$evaluationId, $_SESSION['user_id']]);
        $evaluation = $stmt->fetch();
        
        if (!$evaluation) {
            jsonResponse(['error' => 'Evaluation not found or access denied'], 404);
        }
        
        if ($evaluation['status'] === 'submitted') {
            jsonResponse(['error' => 'Cannot modify submitted evaluation'], 400);
        }
        
        try {
            $updateFields = [];
            $updateValues = [];
            
            $allowedFields = [
                'evaluation_period', 'semester', 'academic_year', 'self_reflection',
                'goals_achievements', 'improvement_areas', 'future_goals', 'overall_self_rating'
            ];
            
            foreach ($allowedFields as $field) {
                if (isset($input[$field])) {
                    $updateFields[] = "$field = ?";
                    $updateValues[] = sanitizeInput($input[$field]);
                }
            }
            
            if (empty($updateFields)) {
                jsonResponse(['error' => 'No fields to update'], 400);
            }
            
            $updateValues[] = $evaluationId;
            
            $stmt = $this->db->prepare("
                UPDATE self_evaluations 
                SET " . implode(', ', $updateFields) . ", updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            ");
            $stmt->execute($updateValues);
            
            jsonResponse([
                'success' => true,
                'message' => 'Self evaluation updated successfully'
            ]);
            
        } catch (Exception $e) {
            jsonResponse(['error' => 'Failed to update self evaluation: ' . $e->getMessage()], 500);
        }
    }
    
    public function submitSelfEvaluation() {
        requireRole(['faculty']);
        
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
            $stmt = $this->db->prepare("SELECT * FROM self_evaluations WHERE id = ? AND faculty_id = ?");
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
                UPDATE self_evaluations 
                SET status = 'submitted', submitted_at = CURRENT_TIMESTAMP 
                WHERE id = ?
            ");
            $stmt->execute([$evaluationId]);
            
            jsonResponse([
                'success' => true,
                'message' => 'Self evaluation submitted successfully'
            ]);
            
        } catch (Exception $e) {
            jsonResponse(['error' => 'Failed to submit self evaluation: ' . $e->getMessage()], 500);
        }
    }
    
    public function deleteSelfEvaluation() {
        requireRole(['faculty']);
        
        if ($_SERVER['REQUEST_METHOD'] !== 'DELETE') {
            jsonResponse(['error' => 'Method not allowed'], 405);
        }
        
        $evaluationId = $_GET['id'] ?? '';
        
        if (empty($evaluationId)) {
            jsonResponse(['error' => 'Evaluation ID is required'], 400);
        }
        
        try {
            // Check if user owns this evaluation and it's not submitted
            $stmt = $this->db->prepare("SELECT * FROM self_evaluations WHERE id = ? AND faculty_id = ?");
            $stmt->execute([$evaluationId, $_SESSION['user_id']]);
            $evaluation = $stmt->fetch();
            
            if (!$evaluation) {
                jsonResponse(['error' => 'Evaluation not found or access denied'], 404);
            }
            
            if ($evaluation['status'] === 'submitted') {
                jsonResponse(['error' => 'Cannot delete submitted evaluation'], 400);
            }
            
            $stmt = $this->db->prepare("DELETE FROM self_evaluations WHERE id = ?");
            $stmt->execute([$evaluationId]);
            
            jsonResponse([
                'success' => true,
                'message' => 'Self evaluation deleted successfully'
            ]);
            
        } catch (Exception $e) {
            jsonResponse(['error' => 'Failed to delete self evaluation: ' . $e->getMessage()], 500);
        }
    }
}

// Handle the request
$controller = new SelfEvaluationController();

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'list':
        $controller->getSelfEvaluations();
        break;
    case 'create':
        $controller->createSelfEvaluation();
        break;
    case 'update':
        $controller->updateSelfEvaluation();
        break;
    case 'submit':
        $controller->submitSelfEvaluation();
        break;
    case 'delete':
        $controller->deleteSelfEvaluation();
        break;
    default:
        jsonResponse(['error' => 'Invalid action'], 400);
}
?>
