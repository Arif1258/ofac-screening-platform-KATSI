# Software Requirement Specification (SRS)
## OFAC Compliance Screening Platform

### 1. Introduction
The **OFAC Compliance Screening Platform** is a web-based, enterprise-grade software solution designed for financial institutions to automate screening of customers against the Office of Foreign Assets Control (OFAC) sanctions lists. It assists organizations in complying with anti-money laundering (AML) and know-your-customer (KYC) regulations by matching customer profiles against sanctions lists using fuzzy name-matching algorithms, generating alerts, and facilitating workflow management (Case Management) for compliance personnel.

### 2. User Roles
- **Admin**: Manages system users, configures matching thresholds, reviews audit trails, and uploads system configurations.
- **Compliance Officer**: Supervises the compliance department, escalates/approves case resolutions, and generates regulatory reports.
- **Analyst**: Processes screening alerts, performs investigations on flagged customers, adds comments, and resolves cases (cleared or escalated).

---

### 3. Use Case Diagram
```mermaid
leftToRightDirection
actor "Admin" as admin
actor "Analyst" as analyst
actor "Compliance Officer" as officer

rectangle "OFAC Platform" {
  admin --> (Manage Users)
  admin --> (View Audit Logs)
  admin --> (Upload OFAC Sanctions List)
  
  analyst --> (Run Customer Screening)
  analyst --> (Review Cases)
  analyst --> (Add Investigation Comments)
  
  officer --> (Approve/Close Cases)
  officer --> (Export Compliance Reports)
  officer --> (Receive Alerts)
}
```

---

### 4. System Architecture
The platform is built using a decoupled client-server architecture:
- **Presentation Layer**: Single Page Application (SPA) built with React.js, styled using Tailwind CSS, and optimized for desktops and tablets.
- **Application Layer**: RESTful API server powered by Node.js & Express.js handling auth, screening engine matching, customer/case CRUD, and notification triggers.
- **Data Layer**: PostgreSQL database storing user roles, customer data, sanctions lists, screening results, audit trails, and cases.
- **Fuzzy Match Engine**: Core algorithms (Jaro-Winkler and Levenshtein) implemented within the backend for calculating match scores.

```mermaid
graph TD
    User[Web browser / Client] -->|React SPA| UI[Frontend Assets]
    User -->|API Requests| API[Express API Gateway]
    API -->|JWT Validator| Auth[Authentication Service]
    API -->|Name Match Alg| Engine[Fuzzy Match Engine]
    API -->|Read/Write| DB[(PostgreSQL DB)]
    Engine --> DB
```

---

### 5. Detailed Functional Requirements

#### 5.1 User Authentication & Authorization
- **Register & Login**: Analysts, Compliance Officers, and Admins can sign up and authenticate securely.
- **Role-Based Access Control (RBAC)**: Enforces API endpoint restrictions based on JWT payload claims.
- **Password Hashing**: Done via bcrypt.

#### 5.2 OFAC Screening Engine
- **Fuzzy Name Matching**: Standardizes names (removing punctuation, common titles, lowercasing) and performs Jaro-Winkler distance and Levenshtein similarity calculations.
- **Score Calculation**: Returns a confidence percentage (0-100%). Matches above the user-defined threshold (default 80%) generate a **Compliance Case** in `Pending` state.
- **Real-time API**: Endpoint for instant one-off customer checks.
- **Sanctions List Upload**: Admin can upload standard OFAC CSV lists to update the internal sanctions database.

#### 5.3 Customer Management
- Create, Read, Update, Delete (CRUD) customer records.
- Bulk customer import from CSV files.
- Profile history log of matches.

#### 5.4 Case Management Workflow
- System automatically generates a case when a screening returns a high-risk match score.
- Analyst changes state: `Pending` → `Under Review` → `Escalated` → `Cleared` / `Blocked`.
- Add comments and investigation logs (audit trail of the case).

#### 5.5 Audit & Compliance
- System logs every screen action, user login, case resolution, and setting modification.
- Export logs/reports to Excel (CSV format) or PDF.
