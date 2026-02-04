import { supabase } from './src/config/supabase.js';
import bcrypt from 'bcrypt';

async function updateAdmin() {
    try {
        const email = 'lionesspretty7@gmail.com';
        const password = 'malikapretty7';
        const name = 'Malika Elite';

        // Check if exists
        const { data: existing } = await supabase
            .from('super_admins')
            .select('*')
            .eq('email', email)
            .single();

        const passwordHash = await bcrypt.hash(password, 10);

        if (existing) {
            const { error } = await supabase
                .from('super_admins')
                .update({ password_hash: passwordHash, name: name })
                .eq('email', email);

            if (error) throw error;
            console.log('Super Admin updated:', email);
        } else {
            const { error } = await supabase
                .from('super_admins')
                .insert({
                    name,
                    email,
                    password_hash: passwordHash
                });

            if (error) throw error;
            console.log('Super Admin created:', email);
        }
        process.exit(0);
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
}

updateAdmin();
