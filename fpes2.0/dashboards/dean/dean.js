// Dean Dashboard JavaScript

class DeanDashboard {
    constructor() {
        this.init();
    }
    
    init() {
        // Initialize dashboard with user info
        DashboardUtils.initializeDashboard('dean');
        
        // Load dashboard data
        this.loadDashboardData();
        
        // Set up dean-specific event listeners
        this.setupEventListeners();
        
        // Initialize charts
        this.initCharts();
    }
    
    setupEventListeners() {
        // Export buttons
        const deptExportPdfBtn = document.getElementById('dept-export-pdf-btn');
        const deptExportExcelBtn = document.getElementById('dept-export-excel-btn');
        const deptExportCsvBtn = document.getElementById('dept-export-csv-btn');
        
        if (deptExportPdfBtn) {
            deptExportPdfBtn.addEventListener('click', DashboardUtils.exportToPdf);
        }
        
        if (deptExportExcelBtn) {
            deptExportExcelBtn.addEventListener('click', DashboardUtils.exportToExcel);
        }
        
        if (deptExportCsvBtn) {
            deptExportCsvBtn.addEventListener('click', DashboardUtils.exportToCSV);
        }
        
        // View list buttons
        document.querySelectorAll('.view-list-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const row = e.target.closest('tr');
                const category = row.cells[0].textContent;
                this.showFacultyByCategory(category);
            });
        });
        
        // Send reminders button
        const sendRemindersBtn = document.querySelector('.action-card button');
        if (sendRemindersBtn) {
            sendRemindersBtn.addEventListener('click', () => this.sendEvaluationReminders());
        }
    }
    
    loadDashboardData() {
        this.loadFacultyList();
        this.loadFacultyReports();
        this.updateDepartmentStats();
    }
    
    loadFacultyList() {
        const facultyListContainer = document.getElementById('dean-faculty-list');
        if (!facultyListContainer) return;
        
        // Filter faculty by department (in real app, this would be based on dean's department)
        const departmentFaculty = sampleFaculty;
        
        facultyListContainer.innerHTML = departmentFaculty.map(faculty => `
            <div class="faculty-card">
                <h3>${faculty.name}</h3>
                <p>Department: ${faculty.department}</p>
                <p>Courses: ${faculty.courses.join(', ')}</p>
                <p>Current Rating: ${faculty.rating}/5</p>
                <button class="evaluate-btn" data-faculty-id="${faculty.id}" data-faculty-name="${faculty.name}">
                    Evaluate Faculty
                </button>
            </div>
        `).join('');
        
        // Add event listeners to evaluate buttons
        document.querySelectorAll('#dean-faculty-list .evaluate-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const facultyId = e.target.getAttribute('data-faculty-id');
                const facultyName = e.target.getAttribute('data-faculty-name');
                openEvaluationModal(facultyId, facultyName, 'dean');
            });
        });
    }
    
    loadFacultyReports() {
        const reportsContainer = document.getElementById('faculty-report-details');
        if (!reportsContainer) return;
        
        reportsContainer.innerHTML = `
            <div class="report-summary">
                <h3>Department Faculty Performance Summary</h3>
                <table>
                    <thead>
                        <tr>
                            <th>Faculty Name</th>
                            <th>Department</th>
                            <th>Average Rating</th>
                            <th>Evaluations Count</th>
                            <th>Performance Category</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${sampleFaculty.map(faculty => {
                            const category = faculty.rating >= 4.5 ? 'Excellent' : 
                                           faculty.rating >= 3.5 ? 'Good' : 'Needs Improvement';
                            return `
                                <tr>
                                    <td>${faculty.name}</td>
                                    <td>${faculty.department}</td>
                                    <td>${faculty.rating}/5</td>
                                    <td>${Math.floor(Math.random() * 20) + 10}</td>
                                    <td><span class="badge ${this.getCategoryBadgeClass(category)}">${category}</span></td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }
    
    updateDepartmentStats() {
        // Calculate department statistics
        const avgRating = sampleFaculty.reduce((sum, faculty) => sum + faculty.rating, 0) / sampleFaculty.length;
        const completionRate = 85; // Mock data
        const facultyCount = sampleFaculty.length;
        
        // Update stats cards
        const ratingElement = document.querySelector('.stats-row .rating');
        const percentageElement = document.querySelector('.stats-row .percentage');
        const countElement = document.querySelector('.stats-row .count');
        
        if (ratingElement) ratingElement.textContent = avgRating.toFixed(1);
        if (percentageElement) percentageElement.textContent = `${completionRate}%`;
        if (countElement) countElement.textContent = facultyCount;
    }
    
    getCategoryBadgeClass(category) {
        switch (category) {
            case 'Excellent': return 'badge-success';
            case 'Good': return 'badge-primary';
            case 'Needs Improvement': return 'badge-warning';
            default: return 'badge-primary';
        }
    }
    
    showFacultyByCategory(category) {
        let ratingRange;
        switch (category) {
            case 'Excellent':
                ratingRange = [4.5, 5.0];
                break;
            case 'Good':
                ratingRange = [3.5, 4.4];
                break;
            case 'Needs Improvement':
                ratingRange = [0, 3.4];
                break;
        }
        
        const filteredFaculty = sampleFaculty.filter(faculty => 
            faculty.rating >= ratingRange[0] && faculty.rating <= ratingRange[1]
        );
        
        const facultyNames = filteredFaculty.map(f => f.name).join('\n');
        alert(`Faculty in ${category} category:\n\n${facultyNames}`);
    }
    
    sendEvaluationReminders() {
        // Mock functionality for sending reminders
        const reminderCount = Math.floor(Math.random() * 50) + 20;
        DashboardUtils.showSuccessMessage(`Evaluation reminders sent to ${reminderCount} students`);
    }
    
    initCharts() {
        // Department performance chart
        const deptCtx = document.getElementById('dept-performance-chart');
        if (deptCtx) {
            new Chart(deptCtx, {
                type: 'bar',
                data: {
                    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May'],
                    datasets: [{
                        label: 'Department Average Rating',
                        data: [3.8, 4.0, 4.2, 4.1, 4.3],
                        backgroundColor: 'rgba(52, 152, 219, 0.7)',
                        borderColor: 'rgba(52, 152, 219, 1)',
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    scales: {
                        y: {
                            beginAtZero: false,
                            min: 3,
                            max: 5
                        }
                    }
                }
            });
        }
    }
}

// Global function for reloading data
function loadDashboardData() {
    if (window.deanDashboard) {
        window.deanDashboard.loadDashboardData();
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.deanDashboard = new DeanDashboard();
});
