# VYISEMAN - CRM + ERP + Accounts System

A simple, user-friendly, full-stack web application built with ReactJS (Frontend) and Node.js + MySQL (Backend).

## Prerequisites

- Node.js installed
- MySQL Server installed and running

## Setup Instructions

### 1. Database Setup
Create a MySQL database named `vyiseman_db`.
```sql
CREATE DATABASE vyiseman_db;
```
Configure your database credentials in `backend/.env`.

### 2. Backend Setup
Navigate to the `backend` folder and install dependencies:
```bash
cd backend
npm install
```
Start the backend server:
```bash
npm run dev
```
The server will start on port 5001 and automatically sync the database schema (create tables).

### 3. Frontend Setup
Navigate to the `frontend` folder and install dependencies:
```bash
cd frontend
npm install
```
Start the frontend development server:
```bash
npm run dev
```
Access the application at the URL provided in the terminal (usually `http://localhost:5173`).

## Features Implemented

- **CRM Module**: Lead management, status tracking.
- **ERP Module**: Staff management, attendance placeholders.
- **Accounts Module**: Income, Expense tracking visualization.
- **IN/OUT Register**: Courier and Staff movement tracking.
- **Authentication**: JWT-based login (currently using dummy login on frontend, backend ready).

## Tech Stack
- **Frontend**: React, Vite, Vanilla CSS (Glassmorphism Design)
- **Backend**: Node.js, Express, Sequelize
- **Database**: MySQL

## Project Structure
- `backend/`: API Server and Database Models
- `frontend/`: React Application
