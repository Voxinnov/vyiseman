# Database Backup - VYISEMAN

## Database Information
- **Database Name**: vyiseman_db
- **Database Type**: MySQL
- **Backup Date**: 2026-02-02
- **Backup File**: database_backup.sql

## How to Restore Database

### Prerequisites
- MySQL Server installed (version 5.7 or higher)
- Database user with CREATE and INSERT privileges

### Step 1: Create Database
```bash
mysql -u root -p
CREATE DATABASE vyiseman_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
exit;
```

### Step 2: Import Backup
```bash
mysql -u root -p vyiseman_db < database_backup.sql
```

Or if you need to specify a password:
```bash
mysql -u root -p[your_password] vyiseman_db < database_backup.sql
```

### Step 3: Verify Import
```bash
mysql -u root -p vyiseman_db
SHOW TABLES;
exit;
```

## Database Schema Overview

The VYISEMAN database includes the following main tables:
- **users** - User accounts and authentication
- **roles** - Role-based access control
- **leads** - CRM/Lead management
- **followups** - Lead follow-up tracking
- **leadfees** - Fee details for students
- **leadpayments** - Payment records
- **transactions** - Financial transactions
- **attendance** - Staff attendance tracking
- **leaves** - Leave management system

## Environment Configuration

After restoring the database, update your `.env` file:

```env
DB_HOST=localhost
DB_USER=root
DB_PASS=your_password
DB_NAME=vyiseman_db
JWT_SECRET=your_secret_key
```

## Notes
- Make sure to update the database credentials in your `.env` file
- The default admin credentials should be changed after first login
- Regular backups are recommended for production environments

## Support
For issues or questions, please contact the development team.
