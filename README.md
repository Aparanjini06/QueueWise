# QueueWise – Smart Clinic Queue Management System

QueueWise is a full-stack MERN application designed to simplify patient registration, clinic queue management, digital token generation, and real-time queue status tracking.

The system helps patients monitor their queue position and estimated waiting time while enabling clinic staff to manage consultations through a centralized dashboard.

## Problem Statement

Traditional clinic queue management often depends on manual registration and physical waiting lines. This can result in overcrowding, uncertain waiting times, and inefficient patient management.

QueueWise addresses these challenges through digital token generation, automated queue management, and a responsive patient and staff interface.

## Key Features

### Patient Module

- Patient registration with name, age, and phone number.
- Automatic daily sequential token generation.
- Digital token confirmation.
- Live queue status tracking with periodic refresh.
- Estimated waiting time calculation.
- Queue position monitoring.
- Privacy-preserving patient tracking.
- Mobile-responsive user interface.

### Staff and Admin Module

- Secure staff login using JWT authentication.
- Role-based authorization for administrators and receptionists.
- Dashboard with daily queue statistics.
- View registered patients and queue status.
- Call the next waiting patient.
- Complete or skip an active consultation.
- Prevent multiple simultaneous active consultations.
- Monitor waiting, completed, called, and skipped patients.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React.js, Vite |
| Navigation | React Router |
| API Communication | Axios |
| Icons | Lucide React |
| Backend | Node.js, Express.js |
| Database | MongoDB |
| ODM | Mongoose |
| Authentication | JSON Web Tokens (JWT) |
| Password Security | bcrypt |
| API Testing | Postman |
| Version Control | Git, GitHub |
| AI Development Tools | Code0, Claude |

## System Architecture

```text
Patient / Clinic Staff
          |
          v
   React Frontend
          |
          | REST API / JSON
          v
    Express Backend
          |
          +-- Authentication Middleware
          +-- Patient Management
          +-- Queue Management
          +-- Dashboard Services
          |
          v
      Mongoose ODM
          |
          v
        MongoDB
```

The application follows a modular client-server architecture. The frontend handles user interaction, while the backend manages authentication, validation, business logic, and database operations.

## Application Workflow

1. A patient registers through the application.
2. The backend validates the patient information.
3. A daily token number and unique tracking ID are generated.
4. The patient can monitor their queue position and estimated waiting time.
5. An authenticated staff member calls the next waiting patient.
6. The consultation is marked as completed or skipped.
7. Queue positions and dashboard statistics reflect the updated state.


## Application Screenshots

### 1. Landing Page

![Landing Page](docs/screenshots/Landing_Page.png)

### 2. Patient Registration

![Patient Registration](docs/screenshots/Patient_Registration.png)

### 3. Digital Token Confirmation

![Token Confirmation](docs/screenshots/Token_confirmation.png)

### 4. Live Queue Tracking

![Queue Tracking](docs/screenshots/Queue_tracking.png)

### 5. Staff Login

![Staff Login](docs/screenshots/Staff_login.png)

### 6. Staff Dashboard

![Staff Dashboard](docs/screenshots/Staff_dashboard.png)

### 7. Queue Management

![Queue Management](docs/screenshots/Queue_management.png)

### 8. Active Consultation

![Active Consultation](docs/screenshots/Activate_Consultant.png)

### 9. Mobile Responsive View

<img src="docs/screenshots/Mobile_view.png" alt="Mobile Responsive View" width="300">

## Project Structure

```text
QueueWise/
├── client/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── src/
│   │   └── modules/
│   │       ├── auth/
│   │       ├── patients/
│   │       ├── queue/
│   │       ├── dashboard/
│   │       ├── health/
│   │       └── staff/
│   ├── .env.example
│   └── package.json
├── docs/
│   ├── screenshots/
│   ├── code0-development-log.md
│   ├── frontend-development-log.md
│   └── QueueWise.postman_collection.json
├── .gitignore
└── README.md
```

The backend is organized into feature-based modules to improve maintainability, separation of concerns, and future extensibility.

## Prerequisites

- Node.js 22 recommended
- npm
- MongoDB, either local or hosted
- Git
- Postman (optional, for API testing)

## Installation and Setup

### Step 1: Clone the Repository

Clone this repository using its GitHub URL and open the QueueWise project directory.

### Step 2: Install Backend Dependencies

```bash
cd server
npm install
```

### Step 3: Install Frontend Dependencies

From the repository root:

```bash
cd client
npm install
```

### Step 4: Configure Environment Variables

From the repository root, create the backend environment file.

Windows PowerShell:

```powershell
Copy-Item server/.env.example server/.env
```

Linux or macOS:

```bash
cp server/.env.example server/.env
```

Configure the following variables in `server/.env`:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/queuewise
JWT_SECRET=your_generated_secret
JWT_EXPIRES_IN=15m
ADMIN_NAME=QueueWise Admin
ADMIN_EMAIL=admin@queuewise.com
ADMIN_PASSWORD=your_unique_password
AVERAGE_CONSULTATION_MINUTES=10
```

Generate a secure JWT signing secret using:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Copy the generated value into `JWT_SECRET`.

Never commit actual environment variables, passwords, database credentials, or JWT secrets to GitHub.

### Step 5: Initialize the Administrator

Ensure MongoDB is running and execute the following command from the `server` directory:

```bash
npm run init-admin
```

This creates an active administrator using the configured credentials if the normalized email is unused.

The command does not reset an existing administrator's password or promote a conflicting account. Remove the bootstrap password from the local environment after initialization.

There is no public administrator-registration endpoint.

### Step 6: Start the Backend

```bash
cd server
npm run dev
```

Backend URL:

```text
http://localhost:5000
```

### Step 7: Start the Frontend

Open another terminal from the repository root:

```bash
cd client
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

The actual frontend port is displayed by Vite when the application starts.

### Step 8: Verify Database Connectivity

Open:

```text
http://localhost:5000/api/v1/health
```

Alternatively, use PowerShell:

```powershell
Invoke-RestMethod http://localhost:5000/api/v1/health
```

A healthy response includes:

```json
{
  "status": "ok",
  "database": "connected"
}
```

The API connects to MongoDB before accepting requests. If the database connection fails or the connection string is missing, the API reports the error and exits.

## REST API Documentation

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/v1/health` | Public | Check API and database health |
| POST | `/api/v1/auth/login` | Public | Authenticate clinic staff |
| GET | `/api/v1/auth/me` | Staff | Retrieve authenticated staff information |
| POST | `/api/v1/patients/register` | Public | Register patient and generate token |
| GET | `/api/v1/queue/status/:trackingId` | Public | Track patient queue status |
| GET | `/api/v1/queue/today` | Staff | Retrieve today's queue |
| POST | `/api/v1/queue/call-next` | Staff | Call the next waiting patient |
| PATCH | `/api/v1/queue/:id/complete` | Staff | Complete active consultation |
| PATCH | `/api/v1/queue/:id/skip` | Staff | Skip active consultation |
| GET | `/api/v1/dashboard/stats` | Staff | Retrieve daily dashboard statistics |

Protected endpoints require the JWT access token:

```text
Authorization: Bearer <token>
```

### Sample Patient Registration Request

```json
{
  "name": "Sample Patient",
  "age": 34,
  "phone": "+919876543210"
}
```

A successful registration response includes:

- `tokenNumber`
- `trackingId`
- `serviceDate`
- `status`
- `queuePosition`
- `estimatedWaitMinutes`

### HTTP Status Codes

| Status Code | Description |
|---|---|
| 400 | Invalid request data |
| 401 | Missing or invalid authentication |
| 403 | Access denied |
| 404 | Ticket or tracking ID not found |
| 409 | Queue conflict or invalid state transition |

## Database Design

The application uses four primary data models.

| Model | Responsibility |
|---|---|
| Patient | Stores patient registration information |
| Staff | Stores staff credentials, roles, and account status |
| Queue Ticket | Stores daily token, queue status, and tracking information |
| Daily Counter | Maintains sequential token numbers for each service date |

Daily service dates and token counters use the `Asia/Kolkata` timezone.

Token numbers are generated using a daily counter. If a registration fails after consuming a counter value, that number is not reused. Therefore, daily token sequences may contain gaps.

## Queue Management Logic

The queue follows a First-In, First-Out (FIFO) approach.

```text
                 WAITING
                    |
                 Call Next
                    |
                  CALLED
                 /      \
          Complete       Skip
              |            |
          COMPLETED      SKIPPED
```

Business rules:

- Only waiting tickets can be called.
- Only one consultation can be active at a time.
- Only called tickets can be completed or skipped.
- Concurrent call attempts are protected by a unique database index.
- Empty queue and active consultation conflicts return HTTP 409.
- Completed and skipped tickets cannot be called again through the existing workflow.

## Estimated Waiting Time

The estimated waiting time is calculated using the patient's position and the configured average consultation duration.

```text
Estimated Wait =
(Queue Position - 1 + Active Consultation Count)
× Average Consultation Minutes
```

The default average consultation duration is 10 minutes.

For example:

| Queue Position | Active Consultation | Estimated Wait |
|---|---|---|
| 1 | No | 0 minutes |
| 2 | No | 10 minutes |
| 3 | No | 20 minutes |
| 1 | Yes | 10 minutes |
| 2 | Yes | 20 minutes |

Waiting positions are calculated among waiting tickets. Non-waiting tickets do not have a remaining queue position or waiting time estimate.

## Security and Privacy

QueueWise implements the following security measures:

- JWT-based staff authentication.
- bcrypt password hashing.
- Role-based authorization.
- Short-lived access tokens.
- Staff account status verification on authenticated requests.
- Login rate limiting.
- Backend input validation.
- Environment-based secret management.
- Privacy-preserving public queue tracking.

Public tracking IDs are randomly generated. Only their SHA-256 hashes are stored in the database.

The public queue status endpoint does not expose patient names, ages, or phone numbers.

The login rate limiter currently uses in-memory storage. A shared rate-limit store is recommended for production deployments with multiple backend instances.

## Testing and Validation

### Automated Backend Testing

Run model and backend tests from the `server` directory:

```bash
npm test
```

For integration testing, use a dedicated test database rather than the main application database.

Windows PowerShell:

```powershell
$env:MONGODB_TEST_URI="mongodb://127.0.0.1:27017/queuewise_test"
npm run test:integration
```

Linux or macOS:

```bash
MONGODB_TEST_URI=mongodb://127.0.0.1:27017/queuewise_test npm run test:integration
```

### API Testing

A Postman collection is available:

[QueueWise Postman Collection](docs/QueueWise.postman_collection.json)

Import the collection into Postman, configure the local administrator credentials in collection variables, and execute the Staff Login request to obtain a bearer token.

### Manual Functionality Testing

| Test Scenario | Result |
|---|---|
| Patient registration | Passed |
| Daily token generation | Passed |
| Queue status tracking | Passed |
| Estimated waiting time | Passed |
| Staff authentication | Passed |
| Dashboard statistics | Passed |
| Call next patient | Passed |
| Complete consultation | Passed |
| Skip consultation | Passed |
| Empty queue handling | Passed |
| Invalid ticket ID handling | Passed |

### Frontend Build

```bash
cd client
npm run build
```

The frontend production build completed successfully.

### Dependency Security Audit

Run the following command separately in the client and server directories:

```bash
npm audit
```

Both frontend and backend dependency audits reported zero known vulnerabilities at the time of testing.

## AI-Assisted Development

QueueWise was developed using an AI-assisted development workflow with independent review, testing, and validation.

Code0 was used during the architecture and backend development phases. Claude was subsequently used for frontend implementation and UI improvements after the Code0 monthly organization allowance was exhausted.

| Development Activity | AI Tool | Independent Verification |
|---|---|---|
| Architecture and implementation planning | Code0 | Reviewed architecture and module organization |
| Database models and persistence | Code0 | Inspected MongoDB records and ran model tests |
| Dependency security improvements | Code0 | Verified dependencies using npm audit |
| Authentication and authorization | Code0 | Tested authentication and protected endpoints |
| Queue management and backend APIs | Code0 | Verified queue operations using Postman and integration tests |
| Frontend implementation and UI enhancement | Claude | Reviewed application behavior and performed manual functionality testing |

AI-generated suggestions and implementations were reviewed and validated through local execution, API testing, database inspection, and application testing.

Detailed development documentation:

- [Code0 Development Log](docs/code0-development-log.md)
- [Frontend Development Log](docs/frontend-development-log.md)

## Known Limitations

- The current application supports a single clinic queue.
- Only one consultation can be active at a time.
- Waiting time is an estimate based on a configurable average consultation duration.
- Daily token sequences may contain gaps following failed registrations.
- Login rate limiting uses in-memory storage.
- Queue status updates use periodic polling rather than WebSockets.
- The application has been developed and tested locally.

## Future Enhancements

- Multiple doctors and department-specific queues.
- Online appointment scheduling.
- SMS and email notifications.
- WebSocket-based real-time updates.
- Historical reports and analytics.
- Multilingual support.
- Production deployment with shared rate limiting and monitoring.

## Author

**Aparanjini Pallela**

Computer Science Engineering – Artificial Intelligence and Machine Learning

Developed as a technical assessment project for the Software Developer Intern role at Frigga Cloud Private Limited.

---

**QueueWise – Simplifying clinic queues through digital token management.**