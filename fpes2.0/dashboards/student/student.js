// Student Dashboard JavaScript

class StudentDashboard {
    constructor() {
        this.init();
    }
    
    init() {
        // Initialize dashboard with user info
        DashboardUtils.initializeDashboard('student');
        
        // Load dashboard data
        this.loadDashboardData();
    }
    
    loadDashboardData() {
        this.loadFacultyList();
        this.loadSubmissionsList();
    }
    
    async loadFacultyList() {
        const facultyListContainer = document.getElementById('student-faculty-list');
        if (!facultyListContainer) return;
        
        try {
            const response = await apiCall('evaluations.php?action=courses');
            const courses = response.courses || [];
            
            if (courses.length === 0) {
                facultyListContainer.innerHTML = `
                    <div class="faculty-card">
                        <p>No courses available for evaluation.</p>
                    </div>
                `;
                return;
            }
            
            facultyListContainer.innerHTML = courses.map(course => `
                <div class="faculty-card">
                    <h3>${course.faculty_name}</h3>
                    <p><strong>Course:</strong> ${course.course_code} - ${course.course_name}</p>
                    <p><strong>Faculty ID:</strong> ${course.faculty_id}</p>
                    <button class="evaluate-btn" 
                            data-faculty-id="${course.faculty_id}" 
                            data-course-id="${course.id}"
                            data-faculty-name="${course.faculty_name}"
                            data-course-name="${course.course_name}">
                        Evaluate Faculty
                    </button>
                </div>
            `).join('');
            
            // Add event listeners to evaluate buttons
            document.querySelectorAll('#student-faculty-list .evaluate-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const facultyId = e.target.getAttribute('data-faculty-id');
                    const courseId = e.target.getAttribute('data-course-id');
                    const facultyName = e.target.getAttribute('data-faculty-name');
                    const courseName = e.target.getAttribute('data-course-name');
                    this.openEvaluationModal(facultyId, courseId, facultyName, courseName);
                });
            });
            
        } catch (error) {
            console.error('Failed to load faculty list:', error);
            facultyListContainer.innerHTML = `
                <div class="faculty-card">
                    <p>Failed to load courses. Please try again later.</p>
                </div>
            `;
        }
    }
    
    async loadSubmissionsList() {
        const submissionsListContainer = document.getElementById('student-submissions-list');
        if (!submissionsListContainer) return;
        
        try {
            const response = await apiCall('evaluations.php?action=list');
            const evaluations = response.evaluations || [];
            
            if (evaluations.length === 0) {
                submissionsListContainer.innerHTML = `
                    <div class="submission-card">
                        <p>No evaluations submitted yet. Start by evaluating your faculty members!</p>
                    </div>
                `;
                return;
            }
            
            submissionsListContainer.innerHTML = evaluations.map(evaluation => `
                <div class="submission-card">
                    <h3>${evaluation.faculty_name} - ${evaluation.course_code}</h3>
                    <p><strong>Course:</strong> ${evaluation.course_name}</p>
                    <p><strong>Date:</strong> ${DashboardUtils.formatDate(evaluation.submitted_at || evaluation.created_at)}</p>
                    <p><strong>Rating:</strong> ${evaluation.overall_rating ? evaluation.overall_rating.toFixed(1) : 'N/A'}/5</p>
                    <p><strong>Status:</strong> <span class="badge badge-${evaluation.status}">${evaluation.status}</span></p>
                    ${evaluation.status === 'draft' ? `
                        <button class="edit-btn" data-evaluation-id="${evaluation.id}">Edit</button>
                        <button class="delete-btn" data-evaluation-id="${evaluation.id}">Delete</button>
                    ` : ''}
                </div>
            `).join('');
            
            // Add event listeners for edit and delete buttons
            document.querySelectorAll('.edit-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const evaluationId = e.target.getAttribute('data-evaluation-id');
                    this.editEvaluation(evaluationId);
                });
            });
            
            document.querySelectorAll('.delete-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const evaluationId = e.target.getAttribute('data-evaluation-id');
                    this.deleteEvaluation(evaluationId);
                });
            });
            
        } catch (error) {
            console.error('Failed to load submissions:', error);
            submissionsListContainer.innerHTML = `
                <div class="submission-card">
                    <p>Failed to load evaluations. Please try again later.</p>
                </div>
            `;
        }
    }
    
    // Open evaluation modal for creating new evaluation
    async openEvaluationModal(facultyId, courseId, facultyName, courseName) {
        try {
            // Get evaluation criteria
            const response = await apiCall('evaluations.php?action=criteria');
            const criteria = response.criteria || [];
            
            // Create modal HTML
            const modalHTML = `
                <div id="evaluation-modal" class="modal">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h2>Evaluate ${facultyName}</h2>
                            <span class="close">&times;</span>
                        </div>
                        <div class="modal-body">
                            <form id="evaluation-form">
                                <input type="hidden" id="faculty-id" value="${facultyId}">
                                <input type="hidden" id="course-id" value="${courseId}">
                                
                                <div class="form-group">
                                    <label><strong>Course:</strong> ${courseName}</label>
                                </div>
                                
                                <div class="form-group">
                                    <label for="evaluation-period">Evaluation Period:</label>
                                    <select id="evaluation-period" required>
                                        <option value="">Select Period</option>
                                        <option value="Midterm">Midterm</option>
                                        <option value="Final">Final</option>
                                        <option value="Monthly">Monthly</option>
                                    </select>
                                </div>
                                
                                <div class="criteria-section">
                                    ${criteria.map(criterion => `
                                        <div class="criterion-group">
                                            <h4>${criterion.category}</h4>
                                            <p>${criterion.question}</p>
                                            ${criterion.question_type === 'rating' ? `
                                                <div class="rating-group">
                                                    ${[1,2,3,4,5].map(rating => `
                                                        <label>
                                                            <input type="radio" name="rating_${criterion.id}" value="${rating}" required>
                                                            ${rating}
                                                        </label>
                                                    `).join('')}
                                                </div>
                                            ` : `
                                                <textarea name="text_${criterion.id}" rows="3" placeholder="Your response..."></textarea>
                                            `}
                                        </div>
                                    `).join('')}
                                </div>
                                
                                <div class="form-actions">
                                    <button type="button" id="save-draft-btn">Save as Draft</button>
                                    <button type="submit">Submit Evaluation</button>
                                    <button type="button" class="cancel-btn">Cancel</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            `;
            
            // Add modal to page
            document.body.insertAdjacentHTML('beforeend', modalHTML);
            
            // Set up event listeners
            this.setupModalEventListeners();
            
        } catch (error) {
            DashboardUtils.showErrorMessage('Failed to load evaluation form: ' + error.message);
        }
    }
    
    setupModalEventListeners() {
        const modal = document.getElementById('evaluation-modal');
        const closeBtn = modal.querySelector('.close');
        const cancelBtn = modal.querySelector('.cancel-btn');
        const form = document.getElementById('evaluation-form');
        const saveDraftBtn = document.getElementById('save-draft-btn');
        
        // Close modal
        [closeBtn, cancelBtn].forEach(btn => {
            btn.addEventListener('click', () => {
                modal.remove();
            });
        });
        
        // Close on outside click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
        
        // Save draft
        saveDraftBtn.addEventListener('click', () => {
            this.saveEvaluationDraft();
        });
        
        // Submit evaluation
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            this.submitEvaluation();
        });
    }
    
    async saveEvaluationDraft() {
        const formData = this.getFormData();
        
        try {
            const response = await apiCall('evaluations.php?action=create', {
                method: 'POST',
                body: JSON.stringify({
                    faculty_id: formData.facultyId,
                    course_id: formData.courseId,
                    evaluator_type: 'student',
                    evaluation_period: formData.evaluationPeriod,
                    semester: 'Fall',
                    academic_year: '2024',
                    responses: formData.responses
                })
            });
            
            if (response.success) {
                DashboardUtils.showSuccessMessage('Evaluation saved as draft');
                document.getElementById('evaluation-modal').remove();
                this.loadDashboardData();
            }
        } catch (error) {
            DashboardUtils.showErrorMessage('Failed to save draft: ' + error.message);
        }
    }
    
    async submitEvaluation() {
        const formData = this.getFormData();
        
        if (!this.validateForm(formData)) {
            return;
        }
        
        try {
            // Create evaluation
            const createResponse = await apiCall('evaluations.php?action=create', {
                method: 'POST',
                body: JSON.stringify({
                    faculty_id: formData.facultyId,
                    course_id: formData.courseId,
                    evaluator_type: 'student',
                    evaluation_period: formData.evaluationPeriod,
                    semester: 'Fall',
                    academic_year: '2024',
                    responses: formData.responses
                })
            });
            
            if (createResponse.success) {
                // Submit the evaluation
                const submitResponse = await apiCall('evaluations.php?action=submit', {
                    method: 'POST',
                    body: JSON.stringify({
                        evaluation_id: createResponse.evaluation_id
                    })
                });
                
                if (submitResponse.success) {
                    DashboardUtils.showSuccessMessage('Evaluation submitted successfully');
                    document.getElementById('evaluation-modal').remove();
                    this.loadDashboardData();
                }
            }
        } catch (error) {
            DashboardUtils.showErrorMessage('Failed to submit evaluation: ' + error.message);
        }
    }
    
    getFormData() {
        const facultyId = document.getElementById('faculty-id').value;
        const courseId = document.getElementById('course-id').value;
        const evaluationPeriod = document.getElementById('evaluation-period').value;
        
        const responses = [];
        const form = document.getElementById('evaluation-form');
        
        // Get rating responses
        form.querySelectorAll('[name^="rating_"]').forEach(input => {
            if (input.checked) {
                const criteriaId = input.name.replace('rating_', '');
                responses.push({
                    criteria_id: criteriaId,
                    rating_score: parseInt(input.value)
                });
            }
        });
        
        // Get text responses
        form.querySelectorAll('[name^="text_"]').forEach(textarea => {
            if (textarea.value.trim()) {
                const criteriaId = textarea.name.replace('text_', '');
                responses.push({
                    criteria_id: criteriaId,
                    text_response: textarea.value.trim()
                });
            }
        });
        
        return {
            facultyId,
            courseId,
            evaluationPeriod,
            responses
        };
    }
    
    validateForm(formData) {
        if (!formData.evaluationPeriod) {
            DashboardUtils.showErrorMessage('Please select an evaluation period');
            return false;
        }
        
        if (formData.responses.length === 0) {
            DashboardUtils.showErrorMessage('Please provide at least one response');
            return false;
        }
        
        return true;
    }
    
    async editEvaluation(evaluationId) {
        try {
            const response = await apiCall(`evaluations.php?action=get&id=${evaluationId}`);
            const evaluation = response.evaluation;
            
            // Open modal with pre-filled data
            // Implementation similar to openEvaluationModal but with existing data
            DashboardUtils.showSuccessMessage('Edit functionality coming soon');
            
        } catch (error) {
            DashboardUtils.showErrorMessage('Failed to load evaluation: ' + error.message);
        }
    }
    
    async deleteEvaluation(evaluationId) {
        if (!confirm('Are you sure you want to delete this evaluation?')) {
            return;
        }
        
        try {
            const response = await apiCall(`evaluations.php?action=delete&id=${evaluationId}`, {
                method: 'DELETE'
            });
            
            if (response.success) {
                DashboardUtils.showSuccessMessage('Evaluation deleted successfully');
                this.loadDashboardData();
            }
        } catch (error) {
            DashboardUtils.showErrorMessage('Failed to delete evaluation: ' + error.message);
        }
    }
}

// Global function for reloading data (used by evaluation modal)
function loadDashboardData() {
    if (window.studentDashboard) {
        window.studentDashboard.loadDashboardData();
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.studentDashboard = new StudentDashboard();
});
