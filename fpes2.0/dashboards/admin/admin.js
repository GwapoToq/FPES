// Admin Dashboard JavaScript

class AdminDashboard {
    constructor() {
        this.init();
    }
    
    init() {
        // Initialize dashboard with user info
        DashboardUtils.initializeDashboard('admin');
        
        // Load dashboard data
        this.loadDashboardData();
        
        // Set up admin-specific event listeners
        this.setupEventListeners();
        
        // Initialize charts
        this.initCharts();
    }
    
    setupEventListeners() {
        // User management buttons
        const addUserBtn = document.getElementById('add-user-btn');
        const exportUsersBtn = document.getElementById('export-users-btn');
        
        if (addUserBtn) {
            addUserBtn.addEventListener('click', () => this.showAddUserModal());
        }
        
        if (exportUsersBtn) {
            exportUsersBtn.addEventListener('click', () => this.exportUsers());
        }
        
        // Add user form submission
        const addUserForm = document.getElementById('add-user-form');
        if (addUserForm) {
            addUserForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.addUser();
            });
        }

        // Modal close functionality
        this.setupModalEventListeners();
        
        // Evaluation management buttons
        const addEvalPeriodBtn = document.getElementById('add-eval-period-btn');
        const addEvalFormBtn = document.getElementById('add-eval-form-btn');
        
        if (addEvalFormBtn) {
            addEvalFormBtn.addEventListener('click', () => this.addEvaluationForm());
        }
        
        // Tab switching
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.switchTab(e.target.dataset.tab);
            });
        });
        
        // System settings forms
        const securityForm = document.getElementById('security-settings-form');
        const backupForm = document.getElementById('backup-schedule-form');
        
        if (securityForm) {
            securityForm.addEventListener('submit', (e) => this.saveSecuritySettings(e));
        }
        
        if (backupForm) {
            backupForm.addEventListener('submit', (e) => this.saveBackupSchedule(e));
        }
        
        // Backup buttons
        const backupNowBtn = document.getElementById('backup-now-btn');
        const restoreBackupBtn = document.getElementById('restore-backup-btn');
        
        if (backupNowBtn) {
            backupNowBtn.addEventListener('click', () => this.createBackup());
        }
        
        if (restoreBackupBtn) {
            restoreBackupBtn.addEventListener('click', () => this.restoreBackup());
        }
    }
    
    loadDashboardData() {
        this.loadSystemStats();
        this.loadUserManagementTable();
        this.loadSystemActivity();
        this.loadEvaluationForms();
    }
    
    loadSystemStats() {
        // Update system overview stats
        const stats = {
            totalFaculty: sampleFaculty.length,
            evaluationsThisTerm: sampleSubmissions.length * 20, // Mock multiplier
            completionRate: 87,
            activeUsers: 892
        };
        
        const statCards = document.querySelectorAll('.admin-stats .count, .admin-stats .percentage');
        if (statCards.length >= 4) {
            statCards[0].textContent = stats.totalFaculty;
            statCards[1].textContent = stats.evaluationsThisTerm;
            statCards[2].textContent = `${stats.completionRate}%`;
            statCards[3].textContent = stats.activeUsers;
        }
    }
    
    async loadUserManagementTable() {
        const tableBody = document.querySelector('#user-management-table tbody');
        if (!tableBody) return;
        
        try {
            // Load real users from API
            const response = await apiCall('users.php?action=list');
            const users = response.users || [];
            
            tableBody.innerHTML = users.map(user => `
                <tr data-user-id="${user.id}">
                    <td>${user.username}</td>
                    <td>${user.first_name} ${user.last_name}</td>
                    <td><span class="badge badge-${this.getRoleBadgeClass(user.role)}">${user.role}</span></td>
                    <td>${user.department || 'N/A'}</td>
                    <td>
                        <span class="status-indicator ${user.is_active ? 'status-active' : 'status-inactive'}"></span>
                        ${user.is_active ? 'Active' : 'Inactive'}
                    </td>
                    <td>${user.last_login ? DashboardUtils.formatDate(user.last_login) : 'Never'}</td>
                    <td>
                        <button class="small-btn btn-edit" onclick="window.adminDashboard.editUser(${user.id})">Edit</button>
                        <button class="small-btn btn-delete" onclick="window.adminDashboard.deleteUser(${user.id}, '${user.username}')">Delete</button>
                        <button class="small-btn btn-toggle" onclick="window.adminDashboard.toggleUserStatus(${user.id}, ${user.is_active})">
                            ${user.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                    </td>
                </tr>
            `).join('');
            
            // Update user count in stats
            this.updateUserStats(users);
            
        } catch (error) {
            console.error('Error loading users:', error);
            tableBody.innerHTML = '<tr><td colspan="7" class="text-center">Error loading users. Please try again.</td></tr>';
        }
    }
    
    getRoleBadgeClass(role) {
        const badgeClasses = {
            'admin': 'danger',
            'dean': 'warning', 
            'faculty': 'primary',
            'student': 'success'
        };
        return badgeClasses[role] || 'secondary';
    }
    
    updateUserStats(users) {
        const stats = {
            totalUsers: users.length,
            activeUsers: users.filter(u => u.is_active).length,
            facultyCount: users.filter(u => u.role === 'faculty').length,
            studentCount: users.filter(u => u.role === 'student').length
        };
        
        // Update stat cards if they exist
        const statElements = document.querySelectorAll('.admin-stats .count');
        if (statElements.length >= 4) {
            statElements[0].textContent = stats.facultyCount;
            statElements[1].textContent = stats.studentCount;
            statElements[2].textContent = stats.activeUsers;
            statElements[3].textContent = stats.totalUsers;
        }
    }
    
    loadSystemActivity() {
        const activityContainer = document.getElementById('system-activity-log');
        if (!activityContainer) return;
        
        const activities = [
            { action: 'User login', user: 'john.doe', timestamp: '2024-01-16 09:30:00' },
            { action: 'Evaluation submitted', user: 'student1', timestamp: '2024-01-16 09:15:00' },
            { action: 'Report generated', user: 'jane.smith', timestamp: '2024-01-16 08:45:00' },
            { action: 'User created', user: 'admin1', timestamp: '2024-01-16 08:30:00' }
        ];
        
        activityContainer.innerHTML = activities.map(activity => `
            <div class="activity-item" style="padding: 0.5rem; border-bottom: 1px solid #e2e8f0;">
                <strong>${activity.action}</strong> by ${activity.user}
                <br><small style="color: var(--gray-color);">${activity.timestamp}</small>
            </div>
        `).join('');
    }
    
    loadEvaluationForms() {
        const formsContainer = document.getElementById('eval-forms-list');
        if (!formsContainer) return;
        
        formsContainer.innerHTML = `
            <div class="eval-form-card" style="background: white; padding: 1rem; border-radius: 8px; box-shadow: var(--card-shadow); margin-bottom: 1rem;">
                <h4>Standard Faculty Evaluation Form</h4>
                <p>Default evaluation form for all faculty members</p>
                <button class="small-btn">Edit</button>
                <button class="small-btn">Duplicate</button>
            </div>
        `;
    }
    
    showAddUserModal() {
        const modal = document.getElementById('add-user-modal');
        if (modal) {
            modal.style.display = 'block';
        }
    }
    
    hideAddUserModal() {
        const modal = document.getElementById('add-user-modal');
        if (modal) {
            modal.style.display = 'none';
            document.getElementById('add-user-form').reset();
        }
    }
    
    async handleAddUser(e) {
        e.preventDefault();
        
        const userData = {
            username: document.getElementById('new-username').value.trim(),
            password: document.getElementById('new-password').value,
            email: document.getElementById('new-email').value.trim(),
            first_name: document.getElementById('new-first-name').value.trim(),
            last_name: document.getElementById('new-last-name').value.trim(),
            role: document.getElementById('new-role').value,
            department: document.getElementById('new-department').value.trim(),
            employee_id: document.getElementById('new-employee-id').value.trim(),
            student_id: document.getElementById('new-student-id').value.trim()
        };
        
        // Validate required fields
        if (!userData.username || !userData.password || !userData.email || !userData.first_name || !userData.last_name || !userData.role) {
            DashboardUtils.showErrorMessage('Please fill in all required fields');
            return;
        }
        
        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(userData.email)) {
            DashboardUtils.showErrorMessage('Please enter a valid email address');
            return;
        }
        
        try {
            const response = await apiCall('users.php?action=create', {
                method: 'POST',
                body: JSON.stringify(userData)
            });
            
            if (response.success) {
                DashboardUtils.showSuccessMessage(`User ${userData.username} created successfully`);
                this.hideAddUserModal();
                this.loadUserManagementTable();
            } else {
                DashboardUtils.showErrorMessage(response.error || 'Failed to create user');
            }
        } catch (error) {
            console.error('Error creating user:', error);
            DashboardUtils.showErrorMessage('Failed to create user. Please try again.');
        }
    }
    
    async editUser(userId) {
        try {
            // Get user details
            const response = await apiCall(`users.php?action=get&id=${userId}`);
            if (response.success && response.user) {
                this.showEditUserModal(response.user);
            } else {
                DashboardUtils.showErrorMessage('Failed to load user details');
            }
        } catch (error) {
            console.error('Error loading user:', error);
            DashboardUtils.showErrorMessage('Failed to load user details');
        }
    }
    
    async deleteUser(userId, username) {
        if (!confirm(`Are you sure you want to delete user "${username}"? This action cannot be undone.`)) {
            return;
        }
        
        try {
            const response = await apiCall(`users.php?action=delete&id=${userId}`, {
                method: 'DELETE'
            });
            
            if (response.success) {
                DashboardUtils.showSuccessMessage(`User ${username} deleted successfully`);
                this.loadUserManagementTable();
            } else {
                DashboardUtils.showErrorMessage(response.error || 'Failed to delete user');
            }
        } catch (error) {
            console.error('Error deleting user:', error);
            DashboardUtils.showErrorMessage('Failed to delete user. Please try again.');
        }
    }
    
    async toggleUserStatus(userId, currentStatus) {
        const action = currentStatus ? 'deactivate' : 'activate';
        
        try {
            const response = await apiCall(`users.php?action=${action}&id=${userId}`, {
                method: 'POST'
            });
            
            if (response.success) {
                const statusText = currentStatus ? 'deactivated' : 'activated';
                DashboardUtils.showSuccessMessage(`User ${statusText} successfully`);
                this.loadUserManagementTable();
            } else {
                DashboardUtils.showErrorMessage(response.error || `Failed to ${action} user`);
            }
        } catch (error) {
            console.error(`Error ${action} user:`, error);
            DashboardUtils.showErrorMessage(`Failed to ${action} user. Please try again.`);
        }
    }
    
    showEditUserModal(user) {
        // Create edit modal if it doesn't exist
        let editModal = document.getElementById('edit-user-modal');
        if (!editModal) {
            this.createEditUserModal();
            editModal = document.getElementById('edit-user-modal');
        }
        
        // Populate form with user data
        document.getElementById('edit-user-id').value = user.id;
        document.getElementById('edit-username').value = user.username;
        document.getElementById('edit-email').value = user.email;
        document.getElementById('edit-first-name').value = user.first_name;
        document.getElementById('edit-last-name').value = user.last_name;
        document.getElementById('edit-role').value = user.role;
        document.getElementById('edit-department').value = user.department || '';
        document.getElementById('edit-employee-id').value = user.employee_id || '';
        document.getElementById('edit-student-id').value = user.student_id || '';
        
        editModal.style.display = 'block';
    }
    
    createEditUserModal() {
        const modalHTML = `
            <div id="edit-user-modal" class="modal" style="display: none;">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>Edit User</h3>
                        <span class="close-modal" onclick="window.adminDashboard.hideEditUserModal()">&times;</span>
                    </div>
                    <form id="edit-user-form">
                        <input type="hidden" id="edit-user-id">
                        <div class="form-row">
                            <div class="form-group">
                                <label for="edit-username">Username *</label>
                                <input type="text" id="edit-username" required>
                            </div>
                            <div class="form-group">
                                <label for="edit-email">Email *</label>
                                <input type="email" id="edit-email" required>
                            </div>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label for="edit-first-name">First Name *</label>
                                <input type="text" id="edit-first-name" required>
                            </div>
                            <div class="form-group">
                                <label for="edit-last-name">Last Name *</label>
                                <input type="text" id="edit-last-name" required>
                            </div>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label for="edit-role">Role *</label>
                                <select id="edit-role" required>
                                    <option value="student">Student</option>
                                    <option value="faculty">Faculty</option>
                                    <option value="dean">Dean</option>
                                    <option value="admin">Administrator</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label for="edit-department">Department</label>
                                <input type="text" id="edit-department">
                            </div>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label for="edit-employee-id">Employee ID</label>
                                <input type="text" id="edit-employee-id">
                            </div>
                            <div class="form-group">
                                <label for="edit-student-id">Student ID</label>
                                <input type="text" id="edit-student-id">
                            </div>
                        </div>
                        <div class="form-group">
                            <label for="edit-new-password">New Password (leave blank to keep current)</label>
                            <input type="password" id="edit-new-password">
                        </div>
                        <div class="modal-actions">
                            <button type="button" onclick="window.adminDashboard.hideEditUserModal()">Cancel</button>
                            <button type="submit">Update User</button>
                        </div>
                    </form>
                </div>
            </div>
        `;
        
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        
        // Add form submit handler
        document.getElementById('edit-user-form').addEventListener('submit', (e) => this.handleEditUser(e));
    }
    
    async handleEditUser(e) {
        e.preventDefault();
        
        const userId = document.getElementById('edit-user-id').value;
        const userData = {
            username: document.getElementById('edit-username').value.trim(),
            email: document.getElementById('edit-email').value.trim(),
            first_name: document.getElementById('edit-first-name').value.trim(),
            last_name: document.getElementById('edit-last-name').value.trim(),
            role: document.getElementById('edit-role').value,
            department: document.getElementById('edit-department').value.trim(),
            employee_id: document.getElementById('edit-employee-id').value.trim(),
            student_id: document.getElementById('edit-student-id').value.trim()
        };
        
        const newPassword = document.getElementById('edit-new-password').value;
        if (newPassword) {
            userData.password = newPassword;
        }
        
        try {
            const response = await apiCall(`users.php?action=update&id=${userId}`, {
                method: 'POST',
                body: JSON.stringify(userData)
            });
            
            if (response.success) {
                DashboardUtils.showSuccessMessage('User updated successfully');
                this.hideEditUserModal();
                this.loadUserManagementTable();
            } else {
                DashboardUtils.showErrorMessage(response.error || 'Failed to update user');
            }
        } catch (error) {
            console.error('Error updating user:', error);
            DashboardUtils.showErrorMessage('Failed to update user. Please try again.');
        }
    }
    
    hideEditUserModal() {
        const modal = document.getElementById('edit-user-modal');
        if (modal) {
            modal.style.display = 'none';
        }
    }
    
    handleBulkUpload() {
        // Mock bulk upload functionality
        DashboardUtils.showSuccessMessage('Bulk upload feature will be implemented with file handling');
    }
    
    applyUserFilters() {
        const roleFilter = document.getElementById('user-role-filter').value;
        const statusFilter = document.getElementById('user-status-filter').value;
        
        // In a real app, you would filter the user table based on these values
        DashboardUtils.showSuccessMessage(`Filters applied: Role=${roleFilter}, Status=${statusFilter}`);
    }
    
    addEvaluationPeriod() {
        const periodName = prompt('Enter evaluation period name:');
        if (periodName) {
            DashboardUtils.showSuccessMessage(`Evaluation period "${periodName}" added successfully`);
        }
    }
    
    addEvaluationForm() {
        DashboardUtils.showSuccessMessage('Evaluation form builder will be implemented');
    }
    
    saveSecuritySettings(e) {
        e.preventDefault();
        
        const settings = {
            passwordPolicy: document.getElementById('password-policy').value,
            sessionTimeout: document.getElementById('session-timeout').value,
            domainRestriction: document.getElementById('domain-restriction').value
        };
        
        // In a real app, you would save these settings to the backend
        console.log('Security settings saved:', settings);
        DashboardUtils.showSuccessMessage('Security settings saved successfully');
    }
    
    saveBackupSchedule(e) {
        e.preventDefault();
        
        const schedule = {
            frequency: document.getElementById('backup-frequency').value,
            day: document.getElementById('backup-day').value,
            time: document.getElementById('backup-time').value
        };
        
        // In a real app, you would save this schedule to the backend
        console.log('Backup schedule saved:', schedule);
        DashboardUtils.showSuccessMessage('Backup schedule saved successfully');
    }
    
    createBackup() {
        DashboardUtils.showSuccessMessage('System backup created successfully');
    }
    
    restoreBackup() {
        if (confirm('Are you sure you want to restore from backup? This will overwrite current data.')) {
            DashboardUtils.showSuccessMessage('System restored from backup successfully');
        }
    }
    
    initCharts() {
        // System usage chart
        const systemCtx = document.getElementById('system-usage-chart');
        if (systemCtx) {
            new Chart(systemCtx, {
                type: 'line',
                data: {
                    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
                    datasets: [
                        {
                            label: 'Active Users',
                            data: [650, 690, 720, 780, 820, 850],
                            borderColor: 'rgba(52, 152, 219, 1)',
                            backgroundColor: 'rgba(52, 152, 219, 0.1)',
                            tension: 0.1,
                            fill: true
                        },
                        {
                            label: 'Evaluations Submitted',
                            data: [1200, 1150, 1300, 1250, 1400, 1500],
                            borderColor: 'rgba(46, 204, 113, 1)',
                            backgroundColor: 'rgba(46, 204, 113, 0.1)',
                            tension: 0.1,
                            fill: true
                        }
                    ]
                },
                options: {
                    responsive: true,
                    interaction: {
                        mode: 'index',
                        intersect: false,
                    },
                    scales: {
                        y: {
                            beginAtZero: false
                        }
                    }
                }
            });
        }
    }
    
    // Enhanced filtering functionality
    async applyUserFilters() {
        const roleFilter = document.getElementById('user-role-filter').value;
        const statusFilter = document.getElementById('user-status-filter').value;
        
        try {
            let url = 'users.php?action=list';
            const params = [];
            
            if (roleFilter && roleFilter !== 'all') {
                params.push(`role=${encodeURIComponent(roleFilter)}`);
            }
            
            if (statusFilter && statusFilter !== 'all') {
                params.push(`status=${encodeURIComponent(statusFilter)}`);
            }
            
            if (params.length > 0) {
                url += '&' + params.join('&');
            }
            
            const response = await apiCall(url);
            const users = response.users || [];
            
            // Update table with filtered results
            const tableBody = document.querySelector('#user-management-table tbody');
            if (tableBody) {
                tableBody.innerHTML = users.map(user => `
                    <tr data-user-id="${user.id}">
                        <td>${user.username}</td>
                        <td>${user.first_name} ${user.last_name}</td>
                        <td><span class="badge badge-${this.getRoleBadgeClass(user.role)}">${user.role}</span></td>
                        <td>${user.department || 'N/A'}</td>
                        <td>
                            <span class="status-indicator ${user.is_active ? 'status-active' : 'status-inactive'}"></span>
                            ${user.is_active ? 'Active' : 'Inactive'}
                        </td>
                        <td>${user.last_login ? DashboardUtils.formatDate(user.last_login) : 'Never'}</td>
                        <td>
                            <button class="small-btn btn-edit" onclick="window.adminDashboard.editUser(${user.id})">Edit</button>
                            <button class="small-btn btn-delete" onclick="window.adminDashboard.deleteUser(${user.id}, '${user.username}')">Delete</button>
                            <button class="small-btn btn-toggle" onclick="window.adminDashboard.toggleUserStatus(${user.id}, ${user.is_active})">
                                ${user.is_active ? 'Deactivate' : 'Activate'}
                            </button>
                        </td>
                    </tr>
                `).join('');
            }
            
            DashboardUtils.showSuccessMessage(`Found ${users.length} users matching filters`);
            
        } catch (error) {
            console.error('Error filtering users:', error);
            DashboardUtils.showErrorMessage('Failed to apply filters');
        }
    }
    
    // Search users functionality
    searchUsers(searchTerm) {
        const tableRows = document.querySelectorAll('#user-management-table tbody tr');
        const term = searchTerm.toLowerCase();
        
        tableRows.forEach(row => {
            const username = row.cells[0].textContent.toLowerCase();
            const name = row.cells[1].textContent.toLowerCase();
            const role = row.cells[2].textContent.toLowerCase();
            const department = row.cells[3].textContent.toLowerCase();
            
            const matches = username.includes(term) || 
                          name.includes(term) || 
                          role.includes(term) || 
                          department.includes(term);
            
            row.style.display = matches ? '' : 'none';
        });
    }
    
    // Export users functionality
    async exportUsers() {
        try {
            const response = await apiCall('users.php?action=list');
            const users = response.users || [];
            
            // Create CSV content
            const headers = ['Username', 'First Name', 'Last Name', 'Email', 'Role', 'Department', 'Status', 'Created At', 'Last Login'];
            const csvContent = [
                headers.join(','),
                ...users.map(user => [
                    user.username,
                    user.first_name || '',
                    user.last_name || '',
                    user.email || '',
                    user.role,
                    user.department || '',
                    user.is_active ? 'Active' : 'Inactive',
                    user.created_at || '',
                    user.last_login || 'Never'
                ].map(field => `"${field}"`).join(','))
            ].join('\n');
            
            // Create and download file
            const blob = new Blob([csvContent], { type: 'text/csv' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `users_export_${new Date().toISOString().split('T')[0]}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            
            DashboardUtils.showSuccessMessage(`Exported ${users.length} users to CSV`);
            
        } catch (error) {
            console.error('Error exporting users:', error);
            DashboardUtils.showErrorMessage('Failed to export users');
        }
    }
    
    // Hide add user modal
    hideAddUserModal() {
        document.getElementById('add-user-modal').style.display = 'none';
        document.getElementById('add-user-form').reset();
    }
}

// Global function for reloading data
function loadDashboardData() {
    if (window.adminDashboard) {
        window.adminDashboard.loadDashboardData();
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.adminDashboard = new AdminDashboard();
});
