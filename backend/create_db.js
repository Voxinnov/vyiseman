const mysql = require('mysql2/promise');
require('dotenv').config();

async function createDatabase() {
    const { DB_HOST, DB_USER, DB_PASS, DB_NAME } = process.env;

    try {
        const connection = await mysql.createConnection({
            host: DB_HOST,
            user: DB_USER,
            password: DB_PASS,
        });

        await connection.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\`;`);
        console.log(`Database '${DB_NAME}' created or already exists.`);

        await connection.end();
        process.exit(0);
    } catch (error) {
        console.error('Failed to create database:', error);
        process.exit(1);
    }
}

createDatabase();
