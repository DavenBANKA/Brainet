import { supabase } from './src/config/supabase.js';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';

dotenv.config();

async function updateAdmin() {
    try {
        const email = String(process.env.ADMIN_BOOTSTRAP_EMAIL || '').trim().toLowerCase();
        const password = String(process.env.ADMIN_BOOTSTRAP_PASSWORD || '');
        const name = String(process.env.ADMIN_BOOTSTRAP_NAME || 'Administrateur Brainet').trim();
        if (!email || password.length < 12) {
            throw new Error('ADMIN_BOOTSTRAP_EMAIL et ADMIN_BOOTSTRAP_PASSWORD (12 caractères minimum) sont requis');
        }

        // Check if exists
        const { data: existing } = await supabase
            .from('super_admins')
            .select('*')
            .eq('email', email)
            .single();

        const passwordHash = await bcrypt.hash(password, 12);

        if (existing) {
            const { error } = await supabase
                .from('super_admins')
                .update({ password_hash: passwordHash, name, role: 'super_admin', status: 'active' })
                .eq('email', email);

            if (error) throw error;
            console.log('Super Admin updated:', email);
        } else {
            const { error } = await supabase
                .from('super_admins')
                .insert({
                    name,
                    email,
                    password_hash: passwordHash,
                    role: 'super_admin',
                    status: 'active'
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
