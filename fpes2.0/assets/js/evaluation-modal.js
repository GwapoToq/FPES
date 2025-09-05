// Evaluation Modal functionality

class EvaluationModal {
    constructor() {
        this.modal = document.getElementById('evaluation-modal');
        this.form = document.getElementById('faculty-evaluation-form');
        this.closeButtons = document.querySelectorAll('.close-modal');
        
        this.init();
    }
    
    init() {
        // Close modal buttons
        this.closeButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                this.closeModal();
            });
        });
        
        // Click outside modal to close
        window.addEventListener('click', (e) => {
            if (e.target === this.modal) {
                this.closeModal();
            }
        });
        
        // Form submission
        if (this.form) {
            this.form.addEventListener('submit', (e) => this.handleSubmit(e));
        }
    }
    
    openModal(facultyId, facultyName, evaluatorType = 'student') {
        // Set faculty information
        document.getElementById('eval-faculty-id').value = facultyId;
        document.getElementById('eval-faculty-name').textContent = facultyName;
        
        // Clear previous inputs
        document.getElementById('eval-course').value = '';
        document.querySelectorAll('input[name="teach1"]').forEach(radio => {
            radio.checked = false;
        });
        document.getElementById('eval-comments').value = '';
        
        // Customize modal title based on evaluator
        const modalTitle = document.querySelector('#evaluation-modal h3');
        modalTitle.textContent = evaluatorType === 'dean' 
            ? `Evaluate ${facultyName} (Dean Evaluation)`
            : `Evaluate ${facultyName}`;
        
        // Show the modal
        this.modal.style.display = 'block';
    }
    
    closeModal() {
        this.modal.style.display = 'none';
        if (this.form) {
            this.form.reset();
        }
    }
    
    handleSubmit(e) {
        e.preventDefault();
        
        // Get form values
        const facultyId = document.getElementById('eval-faculty-id').value;
        const facultyName = document.getElementById('eval-faculty-name').textContent;
        const course = document.getElementById('eval-course').value.trim();
        const rating = document.querySelector('input[name="teach1"]:checked')?.value;
        const comments = document.getElementById('eval-comments').value.trim();
        
        // Validate form
        if (!course) {
            DashboardUtils.showErrorMessage('Please enter the course name');
            return;
        }
        
        if (!rating) {
            DashboardUtils.showErrorMessage('Please select a rating');
            return;
        }
        
        // Determine evaluator type
        const currentPath = window.location.pathname;
        let evaluatorType = 'student';
        if (currentPath.includes('/dean/')) {
            evaluatorType = 'dean';
        } else if (currentPath.includes('/faculty/')) {
            evaluatorType = 'faculty';
        } else if (currentPath.includes('/admin/')) {
            evaluatorType = 'admin';
        }
        
        // Create evaluation object
        const evaluation = {
            facultyId: facultyId,
            facultyName: facultyName,
            course: course,
            rating: parseFloat(rating),
            comments: comments,
            date: new Date().toISOString().split('T')[0],
            evaluatorType: evaluatorType
        };
        
        // In a real app, you would send this to your backend
        console.log('Evaluation submitted:', evaluation);
        
        // Add to sample data for demo
        sampleSubmissions.push({
            faculty: facultyName,
            course: course,
            date: evaluation.date,
            rating: evaluation.rating,
            evaluator: evaluatorType
        });
        
        // Show success message
        DashboardUtils.showSuccessMessage(
            `Evaluation submitted successfully for ${facultyName} (${course}) - Rating: ${rating}/5`
        );
        
        // Close the modal
        this.closeModal();
        
        // Trigger data reload if function exists
        if (typeof loadDashboardData === 'function') {
            loadDashboardData();
        }
    }
}

// Initialize evaluation modal when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('evaluation-modal')) {
        window.evaluationModal = new EvaluationModal();
    }
});

// Global function to open evaluation modal (for backward compatibility)
function openEvaluationModal(facultyId, facultyName, evaluatorType) {
    if (window.evaluationModal) {
        window.evaluationModal.openModal(facultyId, facultyName, evaluatorType);
    }
}
