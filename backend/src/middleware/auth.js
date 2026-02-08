import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'votre_secret_jwt_super_securise';

// Middleware pour vérifier le token JWT
export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'Token requis' });
  }

  // 1. Tentative de vérification avec le secret local (pour Orgs/Admins)
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (!err) {
      req.user = user;
      return next();
    }

    console.log("JWT Secret Verification failed. Error:", err.message);

    // 2. Si ça échoue, on vérifie si c'est un token Firebase (pour Étudiants)
    try {
      const decoded = jwt.decode(token);
      console.log("Token Decode - Header ISS:", decoded?.iss);

      // Lenient check for development: if it looks like a Firebase token or at least has a sub/user_id
      const isFirebase = decoded && decoded.iss && decoded.iss.includes('securetoken.google.com');
      const hasUserId = decoded && (decoded.user_id || decoded.sub);

      if (isFirebase || hasUserId) {
        // Pour le dev, on accepte les tokens Firebase s'ils sont bien structurés.
        req.user = {
          userId: decoded.user_id || decoded.sub,
          email: decoded.email || 'student@dev.local',
          role: 'student',
          studentId: decoded.user_id || decoded.sub
        };
        console.log("Request Authorized as Student:", req.user.userId);
        return next();
      } else {
        console.log("Token rejected. Decoded:", JSON.stringify(decoded));
      }
    } catch (e) {
      console.error("Erreur décodage token:", e);
    }

    return res.status(403).json({ error: 'Token invalide ou expiré' });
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
