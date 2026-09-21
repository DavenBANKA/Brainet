
import { studentService } from '../services/studentService.js';

const TEST_STUDENT_ID = 'X4JogI4cNVarTWSy5tGUZoFd2oj1';

async function debugNotifications() {
    try {
        console.log("Calling getNotifications...");
        const data = await studentService.getNotifications(TEST_STUDENT_ID);
        console.log("Success:", data.length, "notifications");
    } catch (e) {
        console.error("DEBUG ERROR:", e);
    }
}

debugNotifications();
