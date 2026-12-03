import { publish } from '../../platform/realtime.js';
import express from 'express';
import { byStudentKey } from '../../platform/identity.js';
import bcrypt from 'bcrypt';
import { supabase } from '../../config/supabase.js';
import { generateToken, authenticateToken } from '../../middleware/auth.js';
import { accessCodeService } from '../../services/accessCodeService.js';
import { issueMemberToken, revokeSessions } from '../member/sessions.js';
import { sendVerificationEmail, verifyMemberPassword } from '../member/identityRoutes.js';
import { firebasePasswordReady, setFirebasePassword } from '../../platform/firebasePassword.js';
import { emails } from '../../platform/emails.js';

const router = express.Router();

// Connexion Google / Apple / Microsoft… : voir modules/member/identityRoutes.js (POST /api/auth/firebase, alias /api/auth/google).

// Valider un code d'accès (avant inscription)
router.post('/validate-code', async (req, res) => {
  try {
    const { accessCode } = req.body;

    if (!accessCode) {
      return res.status(400).json({
        error: 'Code d\'accès requis'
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

// Inscription (Étape 1 : Créer un compte)
router.post('/register', async (req, res) => {
  try {
    const { firstName, lastName, email, password, accessCode } = req.body;

    // Validation des champs globaux
    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({
        error: 'Tous les champs obligatoires (prénom, nom, email, mot de passe) sont requis'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        error: 'Le mot de passe doit contenir au moins 6 caractères'
      });
    }

    let organizationId = null;
    let organizationName = 'Grand Public';
    let cleanAccessCode = null;

    // Si un code d'accès est fourni, on le valide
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

    // Vérifier si l'email existe déjÉ
    const { data: existingStudent } = await supabase
      .from('students')
      .select('id')
      .eq('email', email)
      .maybeSingle(); // maybeSingle évite l'erreur si non trouvé

    if (existingStudent) {
      return res.status(409).json({
        error: 'Cet email est déjà  utilisé'
      });
    }

    // Hasher le mot de passe
    const passwordHash = await bcrypt.hash(password, 10);

    // Créer le compte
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
    publish({ type: 'admin:signup', audience: 'admins', data: { id: student.id, provider: 'password' } });
    // Le mot de passe est aussi enregistré dans Firebase (référence des connexions).
    if (firebasePasswordReady()) {
      setFirebasePassword({ email: student.email, password, displayName: `${firstName} ${lastName}`.trim(), emailVerified: false }).catch(() => {});
    }

    // Générer un token JWT
    const token = await issueMemberToken(req, student);

    // E-mails : bienvenue + lien de vérification de l'adresse (sans bloquer la réponse).
    emails.welcome({ to: student.email, firstName: student.first_name }).catch(() => {});
    sendVerificationEmail(student).catch(() => {});

    res.status(201).json({
      message: 'Compte créé avec succès',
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

// Connexion unifiée (étudiant ou organisation)
router.post('/unified-login', async (req, res) => {
  try {
    const password = req.body?.password;
    // Casse et espaces ignorés (« Nom@Mail.com » = « nom@mail.com »).
    const email = String(req.body?.email || '').trim();
    const emailMotif = email.replace(/[\\%_]/g, (c) => '\\' + c);

    if (!email || !password) {
      return res.status(400).json({
        error: 'Email et mot de passe requis'
      });
    }

    // D'abord, vérifier si c'est un étudiant
    const { data: student, error: studentError } = await supabase
      .from('students')
      .select('*')
      .ilike('email', emailMotif)
      .single();

    if (student && !studentError) {
      // Mot de passe Firebase s'il existe, sinon ancien mot de passe Yann (repris dans Firebase).
      const check = await verifyMemberPassword(student, password);
      if (!check.ok && !check.hasPassword) {
        return res.status(401).json({
          code: 'GOOGLE_ACCOUNT',
          error: 'Ce compte a été créé avec Google. Connectez-vous avec Google, ou choisissez un mot de passe avec « Mot de passe oublié ».'
        });
      }
      const isPasswordValid = check.ok;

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

    // Ensuite, vérifier si c'est une organisation
    const { data: organization, error: orgError } = await supabase
      .from('organizations')
      .select('*')
      .ilike('email', emailMotif)
      .single();

    if (organization && !orgError) {
      // Auto-activate pending accounts
      if (organization.status === 'pending') {
        await supabase.from('organizations').update({ status: 'active' }).eq('id', organization.id);
        organization.status = 'active';
      }

      if (organization.status === 'rejected') {
        return res.status(403).json({
          error: 'Votre demande a été rejetée. Contactez le support pour plus d\'informations.'
        });
      }

      if (organization.status === 'suspended') {
        return res.status(403).json({
          error: 'Votre compte a été suspendu. Contactez le support pour plus d\'informations.'
        });
      }

      if (organization.status !== 'active') {
        return res.status(403).json({
          error: 'Votre compte n\'est pas actif. Contactez le support.'
        });
      }

      // Vérifier le mot de passe de l'organisation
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

    // Si aucun utilisateur trouvé ou mot de passe incorrect
    return res.status(401).json({
      error: 'Email ou mot de passe incorrect'
    });

  } catch (error) {
    console.error('Unified login error:', error);
    res.status(500).json({ error: 'Erreur lors de la connexion' });
  }
});

// Connexion étudiant (route existante maintenue pour compatibilité)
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
      .ilike('email', String(email).trim().replace(/[\\%_]/g, (c) => '\\' + c))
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

    // Vérifier si l'organisation est suspendue
    if (orgStatus === 'suspended') {
      return res.status(403).json({
        error: 'Votre organisation a été suspendue. Contactez votre administrateur pour plus d\'informations.'
      });
    }

    // Vérifier le mot de passe (Firebase, ou ancien mot de passe Yann)
    const isPasswordValid = (await verifyMemberPassword(student, password)).ok;

    if (!isPasswordValid) {
      return res.status(401).json({
        error: 'Email ou mot de passe incorrect'
      });
    }

    // Générer un token JWT
    const token = await issueMemberToken(req, student);

    res.json({
      message: 'Connexion réussie',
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

    // Membre Google : le jeton porte son uid Firebase, pas l'uuid de `students.id`.
    const base = supabase.from(table).select('*');
    const { data, error } = await (role === 'student' ? byStudentKey(base, userId) : base.eq('id', userId)).maybeSingle();

    if (error || !data) {
      return res.status(404).json({ error: 'Utilisateur non trouvé' });
    }

    // Formatter la réponse selon le type
    const reglages = data.settings && typeof data.settings === 'object' ? data.settings : {};
    const user = role === 'student' ? {
      id: data.id,
      firstName: data.first_name,
      lastName: data.last_name,
      email: data.email,
      avatar_url: data.avatar_url,
      organizationId: data.organization_id,
      // Pseudo et parcours d'accueil : un compte qui a déjà un pseudo (site ou mobile) entre directement.
      username: reglages.username || null,
      onboarding_completed: Boolean(reglages.onboarding_completed || reglages.username),
      settings: reglages,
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

// Prolonger la session (appelé à chaque ouverture de l'app ou du site) : nouveau jeton,
// même session (`sid`), pour rester connecté tant que l'appareil est utilisé.
router.post('/renew', authenticateToken, (req, res) => {
  const { userId, email, role, studentId, iat, exp, nbf, ...claims } = req.user || {};
  if (!userId || !iat || role !== 'student' || claims.admin) {
    return res.status(400).json({ error: 'Session non prolongeable.' });
  }
  res.json({ token: generateToken(userId, email, role, claims) });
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
    const sel = supabase.from(table).select(table === 'students' ? 'id, password_hash, email, first_name, last_name' : 'id, password_hash, email');
    const { data: user, error: fetchError } = await (table === 'students' ? byStudentKey(sel, userId) : sel.eq('id', userId)).maybeSingle();

    if (fetchError || !user) {
      return res.status(404).json({ error: 'Utilisateur non trouvé' });
    }

    // 2. Vérifier l'ancien mot de passe (Firebase pour les membres, sinon mot de passe Yann)
    let isMatch;
    if (table === 'students') {
      const check = await verifyMemberPassword(user, currentPassword);
      if (!check.ok && !check.hasPassword) {
        return res.status(400).json({ error: 'Ce compte n’a pas encore de mot de passe (connexion Google). Utilisez « Mot de passe oublié » pour en créer un.', code: 'NO_PASSWORD' });
      }
      isMatch = check.ok;
    } else {
      isMatch = user.password_hash ? await bcrypt.compare(currentPassword, user.password_hash) : false;
    }
    if (!isMatch) {
      return res.status(401).json({ error: 'Le mot de passe actuel est incorrect' });
    }

    // 3. Hasher le nouveau mot de passe et mettre à jour
    const newHash = await bcrypt.hash(newPassword, 10);
    const { error: updateError } = await supabase
      .from(table)
      .update({ password_hash: newHash })
      .eq('id', user.id);

    if (updateError) throw updateError;
    if (table === 'students' && firebasePasswordReady()) {
      await setFirebasePassword({ email: user.email, password: newPassword, displayName: [user.first_name, user.last_name].filter(Boolean).join(' '), emailVerified: true });
    }

    // Par sécurité, les autres appareils du membre sont déconnectés.
    let otherSessionsRevoked = 0;
    if (table === 'students') otherSessionsRevoked = await revokeSessions(userId, { except: req.user.sid || null, reason: 'password_change' }).catch(() => 0);

    if (table === 'students' && user.email) emails.passwordChanged({ to: user.email, firstName: user.first_name }).catch(() => {});
    res.json({ message: 'Mot de passe mis à jour avec succès', otherSessionsRevoked });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
