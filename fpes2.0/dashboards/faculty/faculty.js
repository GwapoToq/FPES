// Faculty Dashboard JavaScript

class FacultyDashboard {
    constructor() {
        this.init();
    }
    
    init() {
        // Initialize dashboard with user info
        DashboardUtils.initializeDashboard('faculty');
        
        // Load dashboard data
        this.loadDashboardData();
        
        // Set up faculty-specific event listeners
        this.setupEventListeners();
    }
    
    setupEventListeners() {
        // Self evaluation form
        const selfEvalForm = document.getElementById('self-evaluation-form');
        if (selfEvalForm) {
            selfEvalForm.addEventListener('submit', (e) => this.handleSelfEvaluation(e));
        }
        
        // Save draft button
        const saveDraftBtn = document.getElementById('save-draft-btn');
        if (saveDraftBtn) {
            saveDraftBtn.addEventListener('click', () => this.saveDraft());
        }
        
        // Export buttons
        const exportPdfBtn = document.getElementById('export-pdf-btn');
        const exportExcelBtn = document.getElementById('export-excel-btn');
        
        if (exportPdfBtn) {
            exportPdfBtn.addEventListener('click', DashboardUtils.exportToPdf);
        }
        
        if (exportExcelBtn) {
            exportExcelBtn.addEventListener('click', DashboardUtils.exportToExcel);
        }
    }
    
    loadDashboardData() {
        this.loadEvaluationsList();
        this.updatePerformanceStats();
    }
    
    async loadEvaluationsList() {
        const evaluationsContainer = document.getElementById('faculty-evaluations-list');
        if (!evaluationsContainer) return;
        
        try {
            const response = await apiCall('evaluations.php?action=list');
            const evaluations = response.evaluations || [];
            
            if (evaluations.length === 0) {
                evaluationsContainer.innerHTML = `
                    <div class="eval-card">
                        <p>No evaluations received yet.</p>
                    </div>
                `;
                return;
            }
            
            evaluationsContainer.innerHTML = evaluations.map(evaluation => `
                <div class="eval-card">
                    <p><strong>Course:</strong> ${evaluation.course_code} - ${evaluation.course_name}</p>
                    <p><strong>Date:</strong> ${DashboardUtils.formatDate(evaluation.submitted_at || evaluation.created_at)}</p>
                    <p><strong>Rating:</strong> ${evaluation.overall_rating ? evaluation.overall_rating.toFixed(1) : 'N/A'}/5</p>
                    <p><strong>Evaluator:</strong> ${evaluation.evaluator_name} (${evaluation.evaluator_type})</p>
                    <p><strong>Status:</strong> <span class="status-${evaluation.status}">${evaluation.status}</span></p>
                </div>
            `).join('');
            
        } catch (error) {
            console.error('Failed to load evaluations:', error);
            evaluationsContainer.innerHTML = `
                <div class="eval-card">
                    <p>Failed to load evaluations. Please try again later.</p>
                </div>
            `;
        }
    }
    
    async updatePerformanceStats() {
        try {
            const response = await apiCall('evaluations.php?action=list');
            const evaluations = response.evaluations || [];
            
            // Update stats cards with calculated values
            const ratingElement = document.querySelector('.faculty-stats .rating');
            const countElement = document.querySelector('.faculty-stats .count');
            const categoryElement = document.querySelector('.faculty-stats .category');
            
            if (ratingElement) {
                const avgRating = this.calculateAverageRating(evaluations);
                ratingElement.textContent = avgRating.toFixed(1);
            }
            
            if (countElement) {
                countElement.textContent = evaluations.length;
            }
            
            if (categoryElement) {
                const avgRating = this.calculateAverageRating(evaluations);
                let category = 'Needs Improvement';
                if (avgRating >= 4.5) category = 'Excellent';
                else if (avgRating >= 3.5) category = 'Good';
                categoryElement.textContent = category;
            }
        } catch (error) {
            console.error('Failed to update performance stats:', error);
        }
    }
    
    calculateAverageRating(evaluations) {
        if (!evaluations || evaluations.length === 0) return 0;
        const ratingsOnly = evaluations.filter(evaluation => evaluation.overall_rating);
        if (ratingsOnly.length === 0) return 0;
        const sum = ratingsOnly.reduce((acc, evaluation) => acc + parseFloat(evaluation.overall_rating), 0);
        return sum / ratingsOnly.length;
    }
    
    async handleSelfEvaluation(e) {
        e.preventDefault();
        
        const period = document.getElementById('eval-period').value;
        const reflection = document.getElementById('self-reflection').value;
        const rating = document.querySelector('input[name="teach1"]:checked')?.value;
        
        if (!period || !reflection || !rating) {
            DashboardUtils.showErrorMessage('Please fill in all required fields');
            return;
        }
        
        try {
            const response = await apiCall('self-evaluations.php?action=create', {
                method: 'POST',
                body: JSON.stringify({
                    evaluation_period: period,
                    self_reflection: reflection,
                    overall_self_rating: parseFloat(rating),
                    semester: 'Fall',
                    academic_year: '2024'
                })
            });
            
            if (response.success) {
                DashboardUtils.showSuccessMessage(`Self evaluation submitted for period ${period}`);
                e.target.reset();
                this.loadDashboardData(); // Refresh data
            }
        } catch (error) {
            DashboardUtils.showErrorMessage('Failed to submit self evaluation: ' + error.message);
        }
    }
    
    saveDraft() {
        const period = document.getElementById('eval-period').value;
        const reflection = document.getElementById('self-reflection').value;
        const rating = document.querySelector('input[name="teach1"]:checked')?.value;
        
        // Save to localStorage as draft
        const draft = {
            period: period,
            reflection: reflection,
            rating: rating,
            savedAt: new Date().toISOString()
        };
        
        localStorage.setItem('selfEvalDraft', JSON.stringify(draft));
        DashboardUtils.showSuccessMessage('Draft saved successfully');
    }
    
    loadDraft() {
        const draft = localStorage.getItem('selfEvalDraft');
        if (draft) {
            const draftData = JSON.parse(draft);
            
            document.getElementById('eval-period').value = draftData.period || '';
            document.getElementById('self-reflection').value = draftData.reflection || '';
            
            if (draftData.rating) {
                const ratingInput = document.querySelector(`input[name="teach1"][value="${draftData.rating}"]`);
                if (ratingInput) {
                    ratingInput.checked = true;
                }
            }
        }
    }
}

// Global function for reloading data
function loadDashboardData() {
    if (window.facultyDashboard) {
        window.facultyDashboard.loadDashboardData();
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.facultyDashboard = new FacultyDashboard();
    
    // Load any saved draft
    window.facultyDashboard.loadDraft();
});
