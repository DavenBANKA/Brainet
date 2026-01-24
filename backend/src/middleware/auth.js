import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'votre_secret_jwt_super_securise';

// Middleware pour vérifier le token JWT
export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'Token d\'authentification requis' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Token invalide ou expiré' });
    }
    
    req.user = user; // Ajouter les infos de l'utilisateur à la requête
    next();
  });
};

// Middleware pour vérifier que l'utilisateur est un super admin
export const requireSuperAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'super_admin') {
    return res.status(403).json({ error: 'Accès réservé aux super administrateurs' });
  }
  next();
};

// Middleware pour vérifier que l'utilisateur est une organisation
export const requireOrganization = (req, res, next) => {
  if (!req.user || req.user.role !== 'organization') {
    return res.status(403).json({ error: 'Accès réservé aux organisations' });
  }
  next();
};

// Middleware pour vérifier que l'utilisateur est un étudiant
export const requireStudent = (req, res, next) => {
  if (!req.user || req.user.role !== 'student') {
    return res.status(403).json({ error: 'Accès réservé aux étudiants' });
  }
  next();
};

// Générer un token JWT avec rôle
export const generateToken = (userId, email, role = 'student') => {
  return jwt.sign(
    { 
      userId, 
      email, 
      role, // 'student', 'organization', ou 'super_admin'
      // Garder studentId pour compatibilité avec le code existant
      ...(role === 'student' && { studentId: userId })
    },
    JWT_SECRET,
    { expiresIn: '30d' } // Token valide 30 jours
  );
};
