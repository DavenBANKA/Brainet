import express from 'express';
import { certificationService } from '../services/certificationService.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Calculer la note finale et gÉ©nÉ©rer le certificat aprÉ¨s l'examen final
router.post('/calculate-and-generate/:enrollmentId', authenticateToken, async (req, res) => {
  try {
    const result = await certificationService.calculateFinalGradeAndGenerateCertificate(
      req.params.enrollmentId
    );
    res.json(result);
  } catch (error) {
    console.error('Erreur calcul/gÉ©nÉ©ration:', error);
    res.status(500).json({ error: error.message });
  }
});

// RÉ©cupÉ©rer le certificat d'un É©tudiant
router.get('/enrollment/:enrollmentId', authenticateToken, async (req, res) => {
  try {
    const certificate = await certificationService.getCertificateByEnrollment(
      req.params.enrollmentId
    );
    
    if (!certificate) {
      return res.status(404).json({ error: 'Certificat non trouvÉ©' });
    }
    
    res.json(certificate);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// RÉ©cupÉ©rer un certificat par son numÉ©ro (pour vÉ©rification)
router.get('/verify/:certificateNumber', async (req, res) => {
  try {
    const certificate = await certificationService.getCertificateByNumber(
      req.params.certificateNumber
    );
    res.json(certificate);
  } catch (error) {
    res.status(404).json({ error: 'Certificat non trouvÉ©' });
  }
});

// VÉ©rifier si un É©tudiant a un certificat
router.get('/check/:enrollmentId', authenticateToken, async (req, res) => {
  try {
    const hasCertificate = await certificationService.hasCertificate(
      req.params.enrollmentId
    );
    res.json({ hasCertificate });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
