import { supabase } from '../config/supabase.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';

export const accessCodeService = {
  // Valider un code d'accÉ¨s
  async validateAccessCode(code) {
    // Nettoyer le code (enlever les espaces et tirets)
    const cleanCode = code.replace(/[\s-]/g, '').toUpperCase();

    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT id, name, email, access_code, status FROM organizations WHERE is_active IS NOT FALSE`
        );
        const organization = rows.find(org => {
          const orgClean = (org.access_code || '').replace(/[\s-]/g, '').toUpperCase();
          return orgClean === cleanCode;
        });
        if (!organization) return { valid: false, error: "Code d'acc\u00e8s invalide" };
        if (organization.status !== 'active') return { valid: false, error: "Ce code d'acc\u00e8s n'est plus actif" };
        return { valid: true, organization: { id: organization.id, name: organization.name, email: organization.email } };
      } catch (pgError) { console.warn('PG validateAccessCode failed:', pgError.message); }
    }

    // Supabase fallback
    const { data: organizations, error } = await supabase.from('organizations').select('*');

    if (error) {
      return {
        valid: false,
        error: 'Erreur lors de la validation du code'
      };
    }

    // Chercher l'organisation en comparant les codes nettoyÉ©s
    const organization = organizations.find(org => {
      const orgCleanCode = (org.access_code || '').replace(/[\s-]/g, '').toUpperCase();
      return orgCleanCode === cleanCode;
    });

    if (!organization) {
      return {
        valid: false,
        error: 'Code d\'accÉ¨s invalide'
      };
    }

    // VÉ©rifier que l'organisation est active
    if (organization.status !== 'active') {
      return {
        valid: false,
        error: 'Ce code d\'accÉ¨s n\'est plus actif'
      };
    }

    return {
      valid: true,
      organization: {
        id: organization.id,
        name: organization.name,
        email: organization.email
      }
    };
  },

  // Compter le nombre d'É©tudiants utilisant un code
  async countStudentsWithCode(code) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows: [row] } = await pgPool.query(
          `SELECT COUNT(*)::int AS count FROM students WHERE registered_with_code = $1`, [code]
        );
        return row.count;
      } catch (pgError) { console.warn('PG countStudentsWithCode failed:', pgError.message); }
    }
    const { count, error } = await supabase.from('students')
      .select('*', { count: 'exact', head: true }).eq('registered_with_code', code);
    if (error) throw error;
    return count;
  },

  // GÉ©nÉ©rer un code d'accÉ¨s unique (format: XXXX-XXXX-XXXX)
  generateAccessCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Sans O, 0, I, 1
    let code = '';
    
    for (let i = 0; i < 12; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
      // Ajouter un tiret tous les 4 caractÉ¨res (sauf É  la fin)
      if ((i + 1) % 4 === 0 && i < 11) {
        code += '-';
      }
    }
    
    return code;
  },

  // VÉ©rifier l'unicitÉ© d'un code
  async isCodeUnique(code) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(`SELECT id FROM organizations WHERE access_code = $1 LIMIT 1`, [code]);
        return rows.length === 0;
      } catch (pgError) { console.warn('PG isCodeUnique failed:', pgError.message); }
    }
    const { data, error } = await supabase.from('organizations').select('id').eq('access_code', code).single();
    return !data && !error;
  }
};
