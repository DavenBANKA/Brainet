import express from 'express';
import { certificateService } from '../services/certificateService.js';

const router = express.Router();

// RÉ©cupÉ©rer le certificat d'une inscription
router.get('/enrollment/:enrollmentId', async (req, res) => {
  try {
    const certificate = await certificateService.getCertificate(req.params.enrollmentId);
    if (!certificate) {
      return res.status(404).json({ message: 'Certificat non disponible. Note finale < 80%' });
    }
    res.json(certificate);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// RÉ©cupÉ©rer tous les certificats d'un É©tudiant
router.get('/student/:studentId', async (req, res) => {
  try {
    const certificates = await certificateService.getStudentCertificates(req.params.studentId);
    res.json(certificates);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
