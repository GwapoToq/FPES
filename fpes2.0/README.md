# Faculty Performance Evaluation System (FPES) 2.0

A comprehensive web-based CRUD system for evaluating faculty performance in educational institutions with PHP backend and MySQL database.

## 🚀 Features

### Complete CRUD Operations
- **Create**: Submit new evaluations, add users, create courses
- **Read**: View evaluations, user profiles, performance analytics
- **Update**: Edit draft evaluations, update user information
- **Delete**: Remove draft evaluations, deactivate users

### Multi-Role Dashboard System
- **Students**: Evaluate faculty, manage submissions, track progress
- **Faculty**: View evaluations, submit self-assessments, performance metrics
- **Deans**: Department oversight, faculty management, reporting
- **Administrators**: System management, user administration, analytics

### Backend Features
- **PHP REST API**: Complete backend with authentication and CRUD operations
- **MySQL Database**: Comprehensive schema with relationships and constraints
- **Session Management**: Secure authentication with role-based access control
- **Data Validation**: Server-side validation and sanitization
- **Error Handling**: Comprehensive error management and logging

### Frontend Features
- **Responsive Design**: Modern, mobile-friendly interface
- **Real-time Updates**: Dynamic content loading with API integration
- **Interactive Modals**: Evaluation forms with validation
- **Status Management**: Draft, submitted, reviewed evaluation states

## 📁 Project Structure

```
fpes2.0/
├── api/
│   ├── auth.php              # Authentication endpoints
│   ├── evaluations.php       # Evaluation CRUD operations
│   ├── self-evaluations.php  # Self-evaluation management
│   └── users.php            # User management
├── config/
│   ├── config.php           # Global configuration
│   └── database.php         # Database connection
├── database/
│   └── schema.sql           # Database schema and sample data
├── assets/
│   ├── css/
│   │   ├── common.css       # Global styles
│   │   ├── dashboard.css    # Dashboard components
│   │   └── modal.css        # Modal and form styles
│   └── js/
│       └── common.js        # Shared utilities and API functions
├── dashboards/
│   ├── student/             # Student interface
│   ├── faculty/             # Faculty interface
│   ├── dean/               # Dean interface
│   └── admin/              # Administrator interface
├── setup.php               # Database setup script
├── index.html             # Main login page
└── script.js             # Login system with API integration
```

## 🛠 Installation & Setup

### Prerequisites
- **XAMPP/WAMP/LAMP**: Apache, MySQL, PHP 7.4+
- **Web Browser**: Chrome, Firefox, Safari, Edge

### Step 1: Setup Web Server
1. Install XAMPP from [https://www.apachefriends.org/](https://www.apachefriends.org/)
2. Start Apache and MySQL services
3. Place project files in `htdocs/fpes2.0/`

### Step 2: Database Setup
1. Open your browser and navigate to `http://localhost/fpes2.0/setup.php`
2. The setup script will automatically:
   - Create the `fpes_db` database
   - Execute the schema with all tables
   - Insert sample data and users
   - Display setup confirmation

### Step 3: Access the System
1. Navigate to `http://localhost/fpes2.0/`
2. Use the demo credentials provided below

## 🔐 Demo Credentials

| Role | Username | Password | Name |
|------|----------|----------|------|
| **Student** | student1 | 1 | Alice Johnson |
| **Faculty** | faculty1 | 1 | Dr. Maria Reyes |
| **Dean** | dean1 | 1 | Dean Jane Wilson |
| **Admin** | admin1 | 1 | System Administrator |

## 🎯 CRUD Operations Guide

### For Students
- **Create**: Submit faculty evaluations with ratings and comments
- **Read**: View available courses and faculty, check submission history
- **Update**: Edit draft evaluations before submission
- **Delete**: Remove draft evaluations

### For Faculty
- **Create**: Submit self-evaluations and reflections
- **Read**: View received evaluations and performance metrics
- **Update**: Edit draft self-evaluations
- **Delete**: Remove draft self-evaluations

### For Administrators
- **Create**: Add new users, courses, and evaluation criteria
- **Read**: View all system data and generate reports
- **Update**: Modify user information and system settings
- **Delete**: Deactivate users and archive old data

## 🔧 API Endpoints

### Authentication
- `POST /api/auth.php?action=login` - User login
- `POST /api/auth.php?action=logout` - User logout
- `GET /api/auth.php?action=check` - Check session status
- `POST /api/auth.php?action=register` - Register new user (admin only)

### Evaluations
- `GET /api/evaluations.php?action=list` - Get user's evaluations
- `GET /api/evaluations.php?action=get&id={id}` - Get specific evaluation
- `POST /api/evaluations.php?action=create` - Create new evaluation
- `POST /api/evaluations.php?action=submit` - Submit evaluation
- `DELETE /api/evaluations.php?action=delete&id={id}` - Delete draft evaluation
- `GET /api/evaluations.php?action=criteria` - Get evaluation criteria
- `GET /api/evaluations.php?action=courses` - Get available courses

### Users
- `GET /api/users.php?action=list` - Get users (admin/dean only)
- `GET /api/users.php?action=get&id={id}` - Get user profile
- `PUT /api/users.php?action=update` - Update user information
- `POST /api/users.php?action=change-password` - Change password

## 🗄 Database Schema

### Key Tables
- **users**: Student, faculty, dean, and admin accounts
- **courses**: Course information and faculty assignments
- **evaluations**: Main evaluation records
- **evaluation_responses**: Individual question responses
- **evaluation_criteria**: Evaluation questions and categories
- **self_evaluations**: Faculty self-assessment records
- **system_logs**: Audit trail for all actions

### Relationships
- Users ↔ Courses (many-to-many through enrollments)
- Evaluations → Users (faculty and evaluator)
- Evaluations → Courses
- Evaluation Responses → Evaluations → Criteria

## 🎨 Technology Stack

### Backend
- **PHP 7.4+**: Server-side logic and API endpoints
- **MySQL 8.0+**: Database management system
- **PDO**: Database abstraction layer with prepared statements
- **JSON**: API response format

### Frontend
- **HTML5**: Semantic markup
- **CSS3**: Modern styling with Grid, Flexbox, and CSS Variables
- **JavaScript ES6+**: Classes, async/await, fetch API
- **Responsive Design**: Mobile-first approach

### Security Features
- **Password Hashing**: bcrypt for secure password storage
- **SQL Injection Prevention**: Prepared statements
- **XSS Protection**: Input sanitization
- **CSRF Protection**: Session-based authentication
- **Role-Based Access**: Permission checking on all endpoints

## 🚦 Testing the System

### Student Workflow
1. Login as `student1`
2. Navigate to "Evaluate Faculty" tab
3. Click "Evaluate Faculty" on any course
4. Fill out the evaluation form
5. Save as draft or submit directly
6. View submissions in "My Evaluations" tab

### Faculty Workflow
1. Login as `faculty1`
2. View received evaluations in dashboard
3. Navigate to "Self Evaluation" tab
4. Submit self-assessment
5. Check performance statistics

### Admin Workflow
1. Login as `admin1`
2. Manage users and system settings
3. View system-wide reports
4. Monitor evaluation activities

## 🔍 Troubleshooting

### Common Issues
1. **Database Connection Error**: Check MySQL service and credentials in `config/database.php`
2. **Permission Denied**: Ensure proper file permissions on web server
3. **API Errors**: Check browser console and PHP error logs
4. **Session Issues**: Clear browser cookies and restart session

### Debug Mode
Enable error reporting in `config/config.php`:
```php
error_reporting(E_ALL);
ini_set('display_errors', 1);
```

## 📈 Performance Features
- **Efficient Queries**: Optimized SQL with proper indexing
- **Caching**: Session-based user data caching
- **Lazy Loading**: Dynamic content loading
- **Responsive UI**: Fast, interactive user interface

## 🔮 Future Enhancements
- Real-time notifications
- Advanced analytics dashboard
- Email integration for notifications
- File upload for supporting documents
- Mobile app development
- Integration with LMS systems

## 📄 License
This project is for educational purposes and demonstration of full-stack web development with CRUD operations.

### Students
- Username: `student1` | Password: `1` | Role: Student
- Username: `student2` | Password: `1` | Role: Student
- Username: `faculty1` | Password: `1` | Role: Faculty
- Username: `faculty2` | Password: `1` | Role: Faculty

### Deans
- Username: `dean1` | Password: `1` | Role: Dean
- Username: `dean2` | Password: `1` | Role: Dean

### Administrators
- Username: `admin1` | Password: `1` | Role: Administrator
- Username: `admin2` | Password: `1` | Role: Administrator

## Technical Architecture

### Modular Design
- Each dashboard is completely separate with its own HTML, CSS, and JavaScript files
- Shared functionality is centralized in the `assets/` directory
- Clean separation of concerns between different user roles

### Session Management
- User sessions are managed using `sessionStorage`
- Automatic redirection to appropriate dashboard based on user role
- Secure logout functionality that clears all session data

### Responsive Design
- Mobile-friendly interface with responsive breakpoints
- Modern CSS with CSS Grid and Flexbox layouts
- Consistent design system with CSS custom properties

### JavaScript Architecture
- Object-oriented approach with class-based components
- Event-driven architecture for user interactions
- Modular code organization for maintainability

## Getting Started

1. **Setup**: Place the project files in your web server directory (e.g., `htdocs` for XAMPP)

2. **Access**: Navigate to `http://localhost/fpes2.0/` in your web browser

3. **Login**: Use any of the demo credentials listed above

4. **Navigate**: The system will automatically redirect you to the appropriate dashboard based on your role

## Development Notes

### CSS Organization
- `common.css`: Global styles, CSS variables, and base components
- `dashboard.css`: Shared dashboard components and layouts
- Individual CSS files: Role-specific styling and customizations

### JavaScript Organization
- `common.js`: Shared utilities, session management, and common functions
- `evaluation-modal.js`: Reusable evaluation modal functionality
- Individual JS files: Role-specific business logic and interactions

### Future Enhancements
- Backend integration for real authentication and data persistence
- Advanced reporting and analytics features
- Email notification system
- File upload capabilities for bulk user management
- Advanced evaluation form builder

## Browser Compatibility

- Modern browsers (Chrome, Firefox, Safari, Edge)
- Responsive design works on desktop, tablet, and mobile devices
- Uses modern JavaScript features (ES6+)

## Security Considerations

- In production, implement proper backend authentication
- Use HTTPS for secure data transmission
- Implement proper input validation and sanitization
- Add CSRF protection for form submissions
- Use secure session management practices
