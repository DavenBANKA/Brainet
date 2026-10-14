import express from 'express';
import { authenticateToken } from '../../middleware/auth.js';
import { referralError } from '../../services/referralService.js';
import { referralService } from '../../services/referralRuntime.js';
const router = express.Router();
function handle(fn) {
  return async (req, res, next) => {
    try {
      res.json(await fn(req));
    } catch (error) {
      next(error);
    }
  };
}
router.post(
  '/email-verification/confirm',
  handle((req) => referralService.confirmEmail(req.body.token))
);
router.use(authenticateToken);
router.use(async (req, res, next) => {
  try {
    req.referralMember = await referralService.memberFor(req.user);
    next();
  } catch (error) {
    next(error);
  }
});
router.get(
  '/me',
  handle((req) => referralService.me(req.referralMember))
);
router.post(
  '/attribute',
  handle((req) =>
    referralService.attribute(
      req.referralMember,
      req.body.code,
      req.user.emailVerified === true &&
        req.user.email?.toLowerCase() === req.referralMember.email?.toLowerCase()
    )
  )
);
router.post(
  '/qualify',
  handle((req) =>
    referralService.qualify(
      req.referralMember,
      req.user.emailVerified === true &&
        req.user.email?.toLowerCase() === req.referralMember.email?.toLowerCase()
    )
  )
);
router.get(
  '/referrals',
  handle((req) => {
    const offset = Number(req.query.offset || 0),
      limit = Number(req.query.limit || 20);
    if (
      !Number.isSafeInteger(offset) ||
      offset < 0 ||
      !Number.isSafeInteger(limit) ||
      limit < 1 ||
      limit > 100
    )
      throw referralError('Pagination invalide.');
    return referralService.list(req.referralMember, { offset, limit });
  })
);
router.get(
  '/rewards',
  handle((req) => referralService.rewards(req.referralMember))
);
router.post(
  '/rewards/:rewardId/reserve',
  handle((req) => referralService.reserveReward(req.referralMember, req.params.rewardId))
);
router.post(
  '/email-verification/request',
  handle((req) => referralService.requestEmailVerification(req.referralMember))
);
export default router;
