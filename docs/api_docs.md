# API Documentation - OFAC Compliance Screening Platform

Base URL: `http://localhost:5000/api`

---

## 1. Authentication

### Register User
- **URL**: `/auth/register`
- **Method**: `POST`
- **Auth Required**: No (or Admin only depending on setup. For development, public registration is enabled).
- **Body**:
  ```json
  {
    "email": "analyst@bank.com",
    "password": "Password123",
    "first_name": "Jane",
    "last_name": "Doe",
    "role": "Analyst"
  }
  ```
- **Response (201 Created)**:
  ```json
  {
    "message": "User registered successfully",
    "token": "eyJhbGciOiJIUzI1NiIsIn...",
    "user": {
      "id": "abc-123-...",
      "email": "analyst@bank.com",
      "first_name": "Jane",
      "last_name": "Doe",
      "role": "Analyst"
    }
  }
  ```

### Login
- **URL**: `/auth/login`
- **Method**: `POST`
- **Body**:
  ```json
  {
    "email": "analyst@bank.com",
    "password": "Password123"
  }
  ```
- **Response (200 OK)**:
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiIsIn...",
    "user": {
      "id": "abc-123-...",
      "email": "analyst@bank.com",
      "role": "Analyst"
    }
  }
  ```

---

## 2. Customer Management

### Get Customers (Paginated, Filtered)
- **URL**: `/customers`
- **Method**: `GET`
- **Auth Required**: Yes
- **Query Params**:
  - `page` (default 1)
  - `limit` (default 10)
  - `search` (name, email search string)
- **Response (200 OK)**:
  ```json
  {
    "data": [
      {
        "id": "cust-999-...",
        "first_name": "John",
        "last_name": "Smith",
        "email": "john.smith@gmail.com",
        "country": "US",
        "status": "Active"
      }
    ],
    "pagination": {
      "total": 125,
      "page": 1,
      "limit": 10,
      "pages": 13
    }
  }
  ```

### Create Customer
- **URL**: `/customers`
- **Method**: `POST`
- **Body**:
  ```json
  {
    "first_name": "John",
    "last_name": "Smith",
    "email": "john.smith@gmail.com",
    "country": "US",
    "date_of_birth": "1985-05-12",
    "id_number": "SSN-999-1122"
  }
  ```
- **Response (210 Created)**

### Bulk Import CSV
- **URL**: `/customers/import`
- **Method**: `POST`
- **Content-Type**: `multipart/form-data`
- **Body**: `file` (CSV file)
- **Response (200 OK)**:
  ```json
  {
    "message": "Bulk import completed",
    "imported_count": 45
  }
  ```

---

## 3. Screening Engine

### Run Real-time Screen
- **URL**: `/screenings/run`
- **Method**: `POST`
- **Body**:
  ```json
  {
    "first_name": "Saddam",
    "last_name": "Hussein",
    "country": "IQ"
  }
  ```
- **Response (200 OK)**:
  ```json
  {
    "screened_name": "Saddam Hussein",
    "matches": [
      {
        "sanctions_id": "sanc-444-...",
        "full_name": "SADDAM HUSSEIN AL-TIKRITI",
        "match_score": 91.5,
        "matching_algorithm": "Jaro-Winkler",
        "country": "Iraq"
      }
    ],
    "case_created": true,
    "case_id": "case-777-..."
  }
  ```

---

## 4. Case Management

### Get Cases
- **URL**: `/cases`
- **Method**: `GET`
- **Query Params**: `status`, `assigned_to`
- **Response (200 OK)**

### Update Case Status
- **URL**: `/cases/:id/status`
- **Method**: `PUT`
- **Body**:
  ```json
  {
    "status": "Under Review",
    "note": "Beginning investigation into Middle Eastern aliases."
  }
  ```

### Add Comment
- **URL**: `/cases/:id/comments`
- **Method**: `POST`
- **Body**:
  ```json
  {
    "comment": "Verified customer matches middle name and DOB of target record. Escalating to Compliance Officer."
  }
  ```
