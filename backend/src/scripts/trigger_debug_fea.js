
import { studentService } from '../services/studentService.js';
import dotenv from 'dotenv';
dotenv.config();

async function run() {
    console.log("--- DEBUG FEA START ---");
    const userId = 'fea97973-1383-4952-ba64-672522774db8';
    const enrollments = await studentService.getEnrollments(userId);
    console.log("--- DEBUG FEA END ---");
    process.exit(0);
}
run();
