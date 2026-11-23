import express from 'express';
import bcrypt from 'bcrypt';
import { supabase } from '../../config/supabase.js';
import { generateToken, authenticateToken } from '../../middleware/auth.js';
import { accessCodeService } from '../../services/accessCodeService.js';
import { verifyFirebaseToken } from '../../platform/firebaseAdmin.js';
import { issueMemberToken, revokeSessions } from '../member/sessions.js';

const router = express.Router();

// Échange un ID token Firebase (Google) contre le JWT interne Brainet.
router.post('/google', async (req, res) => {
  try {
    const idToken = String(req.body?.idToken || '').trim();
    if (!idToken) return res.status(400).json({ error: 'Jeton Firebase requis' });
    const firebaseUser = await verifyFirebaseToken(idToken);
    if (!firebaseUser?.uid || !firebaseUser?.email) return res.status(401).json({ error: 'Connexion Google invalide ou expirée' });
    const email = firebaseUser.email.toLowerCase();
    let { data: student, error: findError } = await supabase
      .from('students')
      .select('*')
      .eq('uid', firebaseUser.uid)
      .maybeSingle();
    if (findError) throw findError;

    if (!student) {
      const fullName = String(firebaseUser.name || '').trim();
      const parts = fullName.split(/\s+/).filter(Boolean);
      const firstName = parts[0] || email.split('@')[0];
      const lastName = parts.slice(1).join(' ');
      const insert = await supabase.from('students').insert({
        uid: firebaseUser.uid,
        first_name: firstName,
        last_name: lastName || 'Brainet',
        email,
        avatar_url: firebaseUser.picture || null,
        auth_provider: 'google',
      }).select().single();
      if (insert.error) throw insert.error;
      student = insert.data;
    }

    const studentId = student.uid || student.id;
    const token = await issueMemberToken(req, student, {
      userId: studentId,
      claims: { emailVerified: firebaseUser.email_verified === true, authProvider: 'google', firebaseUid: firebaseUser.uid },
    });
    return res.json({
      token,
      student: {
        id: studentId,
        firstName: student.first_name,
        lastName: student.last_name,
        email: student.email,
        avatar_url: student.avatar_url,
      },
    });
  } catch (error) {
    console.error('[POST /auth/google]', error);
    return res.status(500).json({ error: 'Connexion Google impossible' });
  }
});

// Valider un code d'accÉ¨s (avant inscription)
router.post('/validate-code', async (req, res) => {
  try {
    const { accessCode } = req.body;

    if (!accessCode) {
      return res.status(400).json({
        error: 'Code d\'accÉ¨s requis'
      });
    }

    const validation = await accessCodeService.validateAccessCode(accessCode);

    if (!validation.valid) {
      return res.status(400).json({
        error: validation.error
      });
    }

    res.json({
      valid: true,
      message: `Code valide ! Vous allez rejoindre ${validation.organization.name}`,
      organization: validation.organization
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Inscription (É‰tape 1 : CrÉ©er un compte)
router.post('/register', async (req, res) => {
  try {
    const { firstName, lastName, email, password, accessCode } = req.body;

    // Validation des champs globaux
    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({
        error: 'Tous les champs obligatoires (prÉ©nom, nom, email, mot de passe) sont requis'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        error: 'Le mot de passe doit contenir au moins 6 caractÉ¨res'
      });
    }

    let organizationId = null;
    let organizationName = 'Grand Public';
    let cleanAccessCode = null;

    // Si un code d'accÉ¨s est fourni, on le valide
    if (accessCode) {
      const validation = await accessCodeService.validateAccessCode(accessCode);

      if (!validation.valid) {
        return res.status(400).json({
          error: validation.error
        });
      }

      organizationId = validation.organization.id;
      organizationName = validation.organization.name;
      cleanAccessCode = accessCode.replace(/[\s-]/g, '').toUpperCase();
    }

    // VÉ©rifier si l'email existe dÉ©jÉ
    const { data: existingStudent } = await supabase
      .from('students')
      .select('id')
      .eq('email', email)
      .maybeSingle(); // maybeSingle É©vite l'erreur si non trouvÉ©

    if (existingStudent) {
      return res.status(409).json({
        error: 'Cet email est dÉ©jÉ  utilisÉ©'
      });
    }

    // Hasher le mot de passe
    const passwordHash = await bcrypt.hash(password, 10);

    // CrÉ©er le compte
    const { data: student, error } = await supabase
      .from('students')
      .insert({
        first_name: firstName,
        last_name: lastName,
        email: email,
        password_hash: passwordHash,
        organization_id: organizationId,
        registered_with_code: cleanAccessCode
      })
      .select()
      .single();

    if (error) throw error;

    // GÉ©nÉ©rer un token JWT
    const token = await issueMemberToken(req, student);

    res.status(201).json({
      message: 'Compte crÉ©É© avec succÉ¨s',
      student: {
        id: student.id,
        firstName: student.first_name,
        lastName: student.last_name,
        email: student.email,
        avatar_url: student.avatar_url,
        organization: organizationName
      },
      token,
      next_step: 'Complétez votre profil'
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Connexion unifiÉ©e (É©tudiant ou organisation)
router.post('/unified-login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: 'Email et mot de passe requis'
      });
    }

    // D'abord, vÉ©rifier si c'est un É©tudiant
    const { data: student, error: studentError } = await supabase
      .from('students')
      .select('*')
      .eq('email', email)
      .single();

    if (student && !studentError) {
      // VÉ©rifier le mot de passe de l'É©tudiant
      const isPasswordValid = await bcrypt.compare(password, student.password_hash);

      if (isPasswordValid) {
        const token = await issueMemberToken(req, student);

        return res.json({
          userType: 'student',
          token,
          user: {
            id: student.id,
            firstName: student.first_name,
            lastName: student.last_name,
            email: student.email,
            avatar_url: student.avatar_url,
            organizationId: student.organization_id
          }
        });
      }
    }

    // Ensuite, vÉ©rifier si c'est une organisation
    const { data: organization, error: orgError } = await supabase
      .from('organizations')
      .select('*')
      .eq('email', email)
      .single();

    if (organization && !orgError) {
      // Auto-activate pending accounts
      if (organization.status === 'pending') {
        await supabase.from('organizations').update({ status: 'active' }).eq('id', organization.id);
        organization.status = 'active';
      }

      if (organization.status === 'rejected') {
        return res.status(403).json({
          error: 'Votre demande a É©tÉ© rejetÉ©e. Contactez le support pour plus d\'informations.'
        });
      }

      if (organization.status === 'suspended') {
        return res.status(403).json({
          error: 'Votre compte a É©tÉ© suspendu. Contactez le support pour plus d\'informations.'
        });
      }

      if (organization.status !== 'active') {
        return res.status(403).json({
          error: 'Votre compte n\'est pas actif. Contactez le support.'
        });
      }

      // VÉ©rifier le mot de passe de l'organisation
      const isPasswordValid = await bcrypt.compare(password, organization.password_hash);

      if (isPasswordValid) {
        const token = generateToken(organization.id, organization.email, 'organization');

        return res.json({
          userType: 'organization',
          token,
          user: {
            id: organization.id,
            name: organization.name,
            email: organization.email,
            avatar_url: organization.avatar_url,
            phone: organization.phone,
            access_code: organization.access_code,
            status: organization.status
          }
        });
      }
    }

    // Si aucun utilisateur trouvÉ© ou mot de passe incorrect
    return res.status(401).json({
      error: 'Email ou mot de passe incorrect'
    });

  } catch (error) {
    console.error('Unified login error:', error);
    res.status(500).json({ error: 'Erreur lors de la connexion' });
  }
});

// Connexion É©tudiant (route existante maintenue pour compatibilitÉ©)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: 'Email et mot de passe requis'
      });
    }

    const { data: student, error } = await supabase
      .from('students')
      .select('*')
      .eq('email', email)
      .single();

    if (error || !student) {
      return res.status(401).json({
        error: 'Email ou mot de passe incorrect'
      });
    }

    let orgStatus = null;
    if (student.organization_id) {
      const { data: org } = await supabase
        .from('organizations')
        .select('id, name, status')
        .eq('id', student.organization_id)
        .maybeSingle();
      orgStatus = org?.status ?? null;
    }

    // VÉ©rifier si l'organisation est suspendue
    if (orgStatus === 'suspended') {
      return res.status(403).json({
        error: 'Votre organisation a É©tÉ© suspendue. Contactez votre administrateur pour plus d\'informations.'
      });
    }

    // VÉ©rifier le mot de passe
    const isPasswordValid = await bcrypt.compare(password, student.password_hash);

    if (!isPasswordValid) {
      return res.status(401).json({
        error: 'Email ou mot de passe incorrect'
      });
    }

    // GÉ©nÉ©rer un token JWT
    const token = await issueMemberToken(req, student);

    res.json({
      message: 'Connexion rÉ©ussie',
      student: {
        id: student.id,
        firstName: student.first_name,
        lastName: student.last_name,
        email: student.email,
        avatar_url: student.avatar_url
      },
      token
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/me', authenticateToken, async (req, res) => {
  try {
    const { userId, role } = req.user;
    const table = role === 'student' ? 'students' : 'organizations';

    const { data, error } = await supabase
      .from(table)
      .select('*')
      .eq('id', userId)
      .single();

    if (error || !data) {
      return res.status(404).json({ error: 'Utilisateur non trouvÉ©' });
    }

    // Formatter la rÉ©ponse selon le type
    const user = role === 'student' ? {
      id: data.id,
      firstName: data.first_name,
      lastName: data.last_name,
      email: data.email,
      avatar_url: data.avatar_url,
      organizationId: data.organization_id
    } : {
      id: data.id,
      name: data.name,
      email: data.email,
      avatar_url: data.avatar_url,
      phone: data.phone,
      access_code: data.access_code,
      status: data.status
    };

    res.json({ user, role });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Changer le mot de passe
router.post('/change-password', authenticateToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const { userId, userType } = req.user;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Mot de passe actuel et nouveau mot de passe requis' });
    }

    const minLength = userType === 'organization' ? 6 : 8;
    if (newPassword.length < minLength) {
      return res.status(400).json({ error: `Le nouveau mot de passe doit contenir au moins ${minLength} caractères` });
    }
    if (newPassword === currentPassword) {
      return res.status(400).json({ error: 'Choisissez un mot de passe différent de l’actuel' });
    }

    const table = userType === 'organization' ? 'organizations' : 'students';

    // 1. Récupérer l'utilisateur pour vérifier l'ancien mot de passe
    const { data: user, error: fetchError } = await supabase
      .from(table)
      .select('password_hash')
      .eq('id', userId)
      .single();

    if (fetchError || !user || !user.password_hash) {
      return res.status(404).json({ error: 'Utilisateur non trouvé ou compte externe' });
    }

    // 2. Vérifier l'ancien mot de passe
    const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Le mot de passe actuel est incorrect' });
    }

    // 3. Hasher le nouveau mot de passe et mettre à jour
    const newHash = await bcrypt.hash(newPassword, 10);
    const { error: updateError } = await supabase
      .from(table)
      .update({ password_hash: newHash })
      .eq('id', userId);

    if (updateError) throw updateError;

    // Par sécurité, les autres appareils du membre sont déconnectés.
    let otherSessionsRevoked = 0;
    if (table === 'students') otherSessionsRevoked = await revokeSessions(userId, { except: req.user.sid || null, reason: 'password_change' }).catch(() => 0);

    res.json({ message: 'Mot de passe mis à jour avec succès', otherSessionsRevoked });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
