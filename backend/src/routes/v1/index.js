import express from 'express';
import {
  register,
  login,
  logout,
  refresh,
  me,
  updateSelfProfile,
  changePassword,
  forgotPassword,
  resetPassword
} from '../../controllers/authController.js';
import {
  noteHandlers,
  articleHandlers,
  researchHandlers,
  getCategoriesForModel
} from '../../controllers/contentController.js';
import {
  listLabs,
  getLabBySlug,
  getLabById,
  createLab,
  updateLab,
  deleteLab,
  completeLabTask,
  revealLabHint,
  requestSandbox
} from '../../controllers/labController.js';
import {
  listPaths,
  getPathBySlug,
  getPathById,
  createPath,
  updatePath,
  deletePath,
  toggleModuleComplete,
  submitAssessment
} from '../../controllers/learningController.js';
import {
  healthCheck,
  getPublicStats,
  globalSearch,
  getSiteProfile,
  updateSiteProfile,
  listTaxonomy,
  createTaxonomy,
  deleteTaxonomy,
  subscribeNewsletter,
  listSubscribers,
  uploadImage,
  listUploads,
  deleteUpload,
  getAdminOverview,
  listUsers,
  updateUserByAdmin,
  getUserProgressSummary
} from '../../controllers/platformController.js';
import {
  getIntelligenceOverview,
  listNews,
  getNewsById,
  listVulnerabilities,
  getVulnerabilityByCve,
  listKev,
  getProvidersStatus,
  triggerIntelligenceSync
} from '../../controllers/intelligenceController.js';
import { Note } from '../../models/Note.js';
import { Article } from '../../models/Article.js';
import { Research } from '../../models/Research.js';
import { authenticateOptional, requireAuth, requireRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { authLimiter, newsletterLimiter } from '../../middleware/rateLimiter.js';
import { imageUpload } from '../../middleware/upload.js';
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  updateSelfProfileSchema,
  noteSchema,
  articleSchema,
  researchSchema,
  labSchema,
  learningPathSchema,
  taxonomySchema,
  newsletterSchema,
  siteProfileSchema
} from '../../utils/schemas.js';

const router = express.Router();

// --- Public Platform Endpoints ---
router.get('/health', healthCheck);
router.get('/stats', getPublicStats);
router.get('/search', globalSearch);
router.get('/profile', getSiteProfile);
router.get('/taxonomy', listTaxonomy);
router.post('/newsletter/subscribe', newsletterLimiter, validate(newsletterSchema), subscribeNewsletter);

// --- Authentication ---
router.post('/auth/register', authLimiter, validate(registerSchema), register);
router.post('/auth/login', authLimiter, validate(loginSchema), login);
router.post('/auth/logout', logout);
router.post('/auth/refresh', authLimiter, refresh);
router.post('/auth/forgot-password', authLimiter, validate(forgotPasswordSchema), forgotPassword);
router.post('/auth/reset-password', authLimiter, validate(resetPasswordSchema), resetPassword);
router.get('/auth/me', requireAuth, me);
router.patch('/auth/profile', requireAuth, validate(updateSelfProfileSchema), updateSelfProfile);
router.post('/auth/change-password', requireAuth, validate(changePasswordSchema), changePassword);
router.get('/auth/progress', requireAuth, getUserProgressSummary);

// --- Technical Notes ---
router.get('/notes/categories', getCategoriesForModel(Note));
router.get('/notes', authenticateOptional, noteHandlers.list);
router.get('/notes/:slug', authenticateOptional, noteHandlers.getBySlug);

// --- Articles / Journal ---
router.get('/articles/categories', getCategoriesForModel(Article));
router.get('/articles', authenticateOptional, articleHandlers.list);
router.get('/articles/:slug', authenticateOptional, articleHandlers.getBySlug);

// --- Research ---
router.get('/research/categories', getCategoriesForModel(Research));
router.get('/research', authenticateOptional, researchHandlers.list);
router.get('/research/:slug', authenticateOptional, researchHandlers.getBySlug);

// --- Labs ---
router.get('/labs', authenticateOptional, listLabs);
router.get('/labs/:slug', authenticateOptional, getLabBySlug);
router.post('/labs/:id/tasks/:taskId/complete', requireAuth, completeLabTask);
router.post('/labs/:id/hints/:taskId/reveal', requireAuth, revealLabHint);
router.post('/labs/:id/sandbox', requireAuth, requestSandbox);

// --- Learning Paths ---
router.get('/learning-paths', authenticateOptional, listPaths);
router.get('/learning-paths/:slug', authenticateOptional, getPathBySlug);
router.post('/learning-paths/:id/modules/:moduleId/complete', requireAuth, toggleModuleComplete);
router.post('/learning-paths/:id/assessments/:moduleId/submit', requireAuth, submitAssessment);

// --- VH Intelligence (Aggregated Cyber News, NVD CVEs, CISA KEV) ---
router.get('/intelligence/overview', getIntelligenceOverview);
router.get('/intelligence/news', listNews);
router.get('/intelligence/news/:id', getNewsById);
router.get('/intelligence/vulnerabilities', listVulnerabilities);
router.get('/intelligence/vulnerabilities/:cveId', getVulnerabilityByCve);
router.get('/intelligence/kev', listKev);
router.get('/intelligence/providers/status', getProvidersStatus);

// --- Admin Routes (RBAC enforced) ---
const admin = [requireAuth, requireRole('admin')];

router.post('/admin/intelligence/sync', ...admin, triggerIntelligenceSync);

router.get('/admin/overview', ...admin, getAdminOverview);
router.put('/admin/profile', ...admin, validate(siteProfileSchema), updateSiteProfile);

router.get('/admin/users', ...admin, listUsers);
router.patch('/admin/users/:id', ...admin, updateUserByAdmin);

router.get('/admin/subscribers', ...admin, listSubscribers);

router.post('/admin/taxonomy', ...admin, validate(taxonomySchema), createTaxonomy);
router.delete('/admin/taxonomy/:id', ...admin, deleteTaxonomy);

router.get('/admin/notes/:id', ...admin, noteHandlers.getById);
router.post('/admin/notes', ...admin, validate(noteSchema), noteHandlers.create);
router.put('/admin/notes/:id', ...admin, validate(noteSchema), noteHandlers.update);
router.delete('/admin/notes/:id', ...admin, noteHandlers.remove);

router.get('/admin/articles/:id', ...admin, articleHandlers.getById);
router.post('/admin/articles', ...admin, validate(articleSchema), articleHandlers.create);
router.put('/admin/articles/:id', ...admin, validate(articleSchema), articleHandlers.update);
router.delete('/admin/articles/:id', ...admin, articleHandlers.remove);

router.get('/admin/research/:id', ...admin, researchHandlers.getById);
router.post('/admin/research', ...admin, validate(researchSchema), researchHandlers.create);
router.put('/admin/research/:id', ...admin, validate(researchSchema), researchHandlers.update);
router.delete('/admin/research/:id', ...admin, researchHandlers.remove);

router.get('/admin/labs/:id', ...admin, getLabById);
router.post('/admin/labs', ...admin, validate(labSchema), createLab);
router.put('/admin/labs/:id', ...admin, validate(labSchema), updateLab);
router.delete('/admin/labs/:id', ...admin, deleteLab);

router.get('/admin/learning-paths/:id', ...admin, getPathById);
router.post('/admin/learning-paths', ...admin, validate(learningPathSchema), createPath);
router.put('/admin/learning-paths/:id', ...admin, validate(learningPathSchema), updatePath);
router.delete('/admin/learning-paths/:id', ...admin, deletePath);

router.get('/admin/uploads', ...admin, listUploads);
router.post('/admin/uploads/image', ...admin, imageUpload.single('image'), uploadImage);
router.delete('/admin/uploads/:filename', ...admin, deleteUpload);

export default router;
