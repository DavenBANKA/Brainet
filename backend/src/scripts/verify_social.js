
import { studentService } from '../services/studentService.js';

const TEST_STUDENT_ID = 'X4JogI4cNVarTWSy5tGUZoFd2oj1';

async function verifyFeatures() {
    console.log("=== FEATURE VERIFICATION (Social & Communities) ===\n");

    // 1. Notifications
    console.log("1. Testing Notifications...");
    try {
        const notifications = await studentService.getNotifications(TEST_STUDENT_ID);
        console.log("✅ Notifications:", Array.isArray(notifications) ? `${notifications.length} notifications found` : "Failed to fetch notifications");
    } catch (e) {
        console.error("❌ Notifications Error:", e.message);
    }

    // 2. Groups (Joined)
    console.log("\n2. Testing Joined Groups...");
    try {
        const groups = await studentService.getStudentGroups(TEST_STUDENT_ID);
        console.log("✅ Joined Groups:", Array.isArray(groups) ? `${groups.length} groups found` : "Failed to fetch groups");
    } catch (e) {
        console.error("❌ Groups Error:", e.message);
    }

    // 3. Public Communities
    console.log("\n3. Testing Public Communities...");
    try {
        const publicGroups = await studentService.getPublicGroups();
        console.log("✅ Public Communities:", Array.isArray(publicGroups) ? `${publicGroups.length} public groups found` : "Failed to fetch public groups");
    } catch (e) {
        console.error("❌ Public Groups Error:", e.message);
    }

    console.log("\n=== VERIFICATION COMPLETE ===");
    process.exit(0);
}

verifyFeatures();
