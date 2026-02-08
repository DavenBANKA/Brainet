
import { progressiveModuleGenerator } from '../services/progressiveModuleGenerator.js';
import { supabase } from '../config/supabase.js';
import dotenv from 'dotenv';
dotenv.config();

async function run() {
    const enrollmentId = 'e71dd60a-c87e-4296-88e5-b9303d2e9f8d';
    const { data: enrollment } = await supabase.from('enrollments').select('*, courses(*)').eq('id', enrollmentId).single();

    if (!enrollment) {
        console.error("Enrollment not found");
        return;
    }

    console.log(`Forcing module generation for Enrollment ${enrollmentId}, Day ${enrollment.current_day}`);
    await progressiveModuleGenerator.generateMissingModulesForEnrollment(enrollment);
    console.log("Done");
}
run();
