
import { studentService } from '../services/studentService.js';
import dotenv from 'dotenv';
dotenv.config();

async function run() {
    console.log("--- DEBUG START ---");
    const userId = '4555d74b-ddad-4bae-8c44-74240224a879';
    const enrollments = await studentService.getEnrollments(userId);
    console.log("--- DEBUG END ---");
    process.exit(0);
}
run();
