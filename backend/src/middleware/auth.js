import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'votre_secret_jwt_super_securise';

// Middleware pour vÉ©rifier le token JWT
export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'Token d\'authentification requis' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Token invalide ou expirÉ©' });
    }
    
    req.user = user; // Ajouter les infos de l'utilisateur É  la requÉªte
    next();
  });
};

// Middleware pour vÉ©rifier que l'utilisateur est un super admin
export const requireSuperAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'super_admin') {
    return res.status(403).json({ error: 'AccÉ¨s rÉ©servÉ© aux super administrateurs' });
  }
  next();
};

// Middleware pour vÉ©rifier que l'utilisateur est une organisation
export const requireOrganization = (req, res, next) => {
  if (!req.user || req.user.role !== 'organization') {
    return res.status(403).json({ error: 'AccÉ¨s rÉ©servÉ© aux organisations' });
  }
  next();
};

// Middleware pour vÉ©rifier que l'utilisateur est un É©tudiant
export const requireStudent = (req, res, next) => {
  if (!req.user || req.user.role !== 'student') {
    return res.status(403).json({ error: 'AccÉ¨s rÉ©servÉ© aux É©tudiants' });
  }
  next();
};

// GÉ©nÉ©rer un token JWT avec rÉ´le
export const generateToken = (userId, email, role = 'student') => {
  return jwt.sign(
    { 
      userId, 
      email, 
      role, // 'student', 'organization', ou 'super_admin'
      // Garder studentId pour compatibilitÉ© avec le code existant
      ...(role === 'student' && { studentId: userId })
    },
    JWT_SECRET,
    { expiresIn: '30d' } // Token valide 30 jours
  );
};
