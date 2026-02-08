
import { learningMemoryService } from '../services/learningMemoryService.js';
import { gamificationService } from '../services/gamificationService.js';
import { socialService } from '../services/socialService.js';
import { studentService } from '../services/studentService.js';

const TEST_STUDENT_ID = 'X4JogI4cNVarTWSy5tGUZoFd2oj1';

async function verifyAlgorithms() {
    console.log("=== BEGIN ALGORITHM VERIFICATION ===\n");

    // 1. Spaced Repetition (SM-2)
    console.log("1. Testing Spaced Repetition (SM-2)...");
    try {
        await learningMemoryService.trackResult(
            TEST_STUDENT_ID,
            'fc72debb-8c00-410a-ade6-3023e61899e1', // A valid enrollment ID
            { id: 'q_test_1', question: 'Quelle est la capitale de la France ?' },
            true
        );
        console.log("✅ SM-2 Result: Success (Call completed without error)");
    } catch (e) {
        console.error("❌ SM-2 Error:", e);
    }

    // 2. Gamification Engine
    console.log("\n2. Testing Gamification...");
    try {
        const result = await gamificationService.awardPoints(TEST_STUDENT_ID, 'student', 'LOGIN');
        if (result) console.log("✅ Gamification Result:", JSON.stringify(result));
        else console.log("⚠️ Gamification returned null");
    } catch (e) {
        console.error("❌ Gamification Error:", e);
    }

    // 3. Smart Matchmaking (RPC)
    console.log("\n3. Testing Smart Matchmaking...");
    try {
        const matches = await socialService.getMatches(TEST_STUDENT_ID);
        console.log("✅ Matchmaking Result:", matches.length, "matches found");
        if (matches.length > 0) console.log("Sample Match:", JSON.stringify(matches[0]));
    } catch (e) {
        console.error("❌ Matchmaking Error:", e);
    }

    // 4. Progress Tracking
    console.log("\n4. Testing Progress Tracking...");
    try {
        const enrollments = await studentService.getEnrollments(TEST_STUDENT_ID);
        console.log("✅ Progress Tracking:", enrollments.length, "enrollments found");
    } catch (e) {
        console.error("❌ Progress Error:", e);
    }

    console.log("\n=== VERIFICATION COMPLETE ===");
    process.exit(0);
}

verifyAlgorithms();
