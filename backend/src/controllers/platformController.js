import fs from 'node:fs';
import path from 'node:path';
import { isDatabaseHealthy } from '../config/db.js';
import { env } from '../config/env.js';
import { Note } from '../models/Note.js';
import { Article } from '../models/Article.js';
import { Research } from '../models/Research.js';
import { Lab } from '../models/Lab.js';
import { LearningPath } from '../models/LearningPath.js';
import { User } from '../models/User.js';
import { SiteProfile } from '../models/SiteProfile.js';
import { Taxonomy } from '../models/Taxonomy.js';
import { NewsletterSubscriber } from '../models/NewsletterSubscriber.js';
import { LabProgress } from '../models/LabProgress.js';
import { LearningProgress } from '../models/LearningProgress.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { escapeRegex, makeSlug } from '../utils/helpers.js';
import { ensureUploadDir } from '../middleware/upload.js';

export const healthCheck = (_req, res) => {
  const dbHealthy = isDatabaseHealthy();
  const payload = {
    status: dbHealthy ? 'ok' : 'degraded',
    database: dbHealthy ? 'connected' : 'disconnected',
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString()
  };
  res.status(dbHealthy ? 200 : 503).json(payload);
};

export const getPublicStats = asyncHandler(async (_req, res) => {
  const [notesCount, labsCount, learningPathsCount, learnersCount, researchCount, articlesCount] =
    await Promise.all([
      Note.countDocuments({ status: 'published' }),
      Lab.countDocuments({ status: 'published' }),
      LearningPath.countDocuments({ status: 'published' }),
      User.countDocuments({ isActive: true }),
      Research.countDocuments({ status: 'published' }),
      Article.countDocuments({ status: 'published' })
    ]);

  res.json({
    notes: notesCount,
    labs: labsCount,
    learningPaths: learningPathsCount,
    learners: learnersCount,
    research: researchCount,
    articles: articlesCount
  });
});

export const globalSearch = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 2) {
    return res.json({ query: q, results: { notes: [], articles: [], research: [], labs: [], learningPaths: [] } });
  }
  const rx = new RegExp(escapeRegex(q), 'i');

  const [notes, articles, research, labs, learningPaths] = await Promise.all([
    Note.find({ status: 'published', $or: [{ title: rx }, { summary: rx }, { tags: rx }, { category: rx }] })
      .limit(5)
      .select('title slug summary category')
      .lean(),
    Article.find({ status: 'published', $or: [{ title: rx }, { summary: rx }, { tags: rx }, { category: rx }] })
      .limit(5)
      .select('title slug summary category')
      .lean(),
    Research.find({ status: 'published', $or: [{ title: rx }, { summary: rx }, { tags: rx }, { type: rx }] })
      .limit(5)
      .select('title slug summary type')
      .lean(),
    Lab.find({ status: 'published', $or: [{ name: rx }, { description: rx }, { category: rx }, { tags: rx }] })
      .limit(5)
      .select('name slug description category difficulty')
      .lean(),
    LearningPath.find({ status: 'published', $or: [{ title: rx }, { description: rx }, { category: rx }] })
      .limit(5)
      .select('title slug description difficulty')
      .lean()
  ]);

  res.json({
    query: q,
    results: { notes, articles, research, labs, learningPaths }
  });
});

export const getSiteProfile = asyncHandler(async (_req, res) => {
  let profile = await SiteProfile.findOne({ singletonKey: 'primary' }).lean();
  if (!profile) {
    profile = await SiteProfile.create({ singletonKey: 'primary' });
    profile = profile.toObject();
  }
  res.json({ profile });
});

export const updateSiteProfile = asyncHandler(async (req, res) => {
  const profile = await SiteProfile.findOneAndUpdate(
    { singletonKey: 'primary' },
    { $set: req.body },
    { new: true, upsert: true, runValidators: true }
  );
  res.json({ profile });
});

export const listTaxonomy = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.kind) filter.kind = req.query.kind;
  if (req.query.scope && req.query.scope !== 'all') {
    filter.scope = { $in: ['all', req.query.scope] };
  }
  const items = await Taxonomy.find(filter).sort({ kind: 1, name: 1 }).lean();
  res.json({ items });
});

export const createTaxonomy = asyncHandler(async (req, res) => {
  const data = { ...req.body, slug: makeSlug(req.body.slug || req.body.name) };
  const item = await Taxonomy.create(data);
  res.status(201).json({ item });
});

export const deleteTaxonomy = asyncHandler(async (req, res) => {
  const deleted = await Taxonomy.findByIdAndDelete(req.params.id);
  if (!deleted) throw new AppError('Taxonomy entry not found.', 404);
  res.json({ message: 'Deleted.', id: req.params.id });
});

export const subscribeNewsletter = asyncHandler(async (req, res) => {
  const email = req.body.email.toLowerCase();
  const source = req.body.source || 'homepage';
  const existing = await NewsletterSubscriber.findOne({ email });
  if (existing && existing.status === 'subscribed') {
    return res.json({ message: 'You are already subscribed to dispatches.', alreadySubscribed: true });
  }
  await NewsletterSubscriber.findOneAndUpdate(
    { email },
    { $set: { status: 'subscribed', source, subscribedAt: new Date(), unsubscribedAt: null } },
    { upsert: true, new: true }
  );
  res.status(201).json({ message: 'Subscribed. New lab notes and research dispatches will arrive by email.' });
});

export const listSubscribers = asyncHandler(async (_req, res) => {
  const items = await NewsletterSubscriber.find().sort({ subscribedAt: -1 }).lean();
  res.json({ items, total: items.length });
});

export const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('No image file provided.', 400);
  const url = `/uploads/${req.file.filename}`;
  res.status(201).json({
    file: {
      filename: req.file.filename,
      url,
      size: req.file.size,
      mimetype: req.file.mimetype
    }
  });
});

export const listUploads = asyncHandler(async (_req, res) => {
  ensureUploadDir();
  const entries = await fs.promises.readdir(env.uploadDir);
  const files = await Promise.all(
    entries
      .filter((name) => /\.(jpg|jpeg|png|webp)$/i.test(name))
      .map(async (name) => {
        const stat = await fs.promises.stat(path.join(env.uploadDir, name));
        return {
          filename: name,
          url: `/uploads/${name}`,
          size: stat.size,
          createdAt: stat.birthtime
        };
      })
  );
  files.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ files });
});

export const deleteUpload = asyncHandler(async (req, res) => {
  const safeName = path.basename(req.params.filename);
  if (safeName !== req.params.filename || !/^[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)$/i.test(safeName)) {
    throw new AppError('Invalid filename.', 400);
  }
  const fullPath = path.join(env.uploadDir, safeName);
  if (!fs.existsSync(fullPath)) throw new AppError('File not found.', 404);
  await fs.promises.unlink(fullPath);
  res.json({ message: 'Image deleted.', filename: safeName });
});

export const getAdminOverview = asyncHandler(async (_req, res) => {
  const [
    notesTotal,
    notesPublished,
    articlesTotal,
    researchTotal,
    labsTotal,
    pathsTotal,
    usersTotal,
    subscribersTotal,
    labCompletions,
    pathCompletions
  ] = await Promise.all([
    Note.countDocuments(),
    Note.countDocuments({ status: 'published' }),
    Article.countDocuments(),
    Research.countDocuments(),
    Lab.countDocuments(),
    LearningPath.countDocuments(),
    User.countDocuments(),
    NewsletterSubscriber.countDocuments({ status: 'subscribed' }),
    LabProgress.countDocuments({ completedAt: { $ne: null } }),
    LearningProgress.countDocuments({ completedAt: { $ne: null } })
  ]);

  res.json({
    stats: {
      notes: { total: notesTotal, published: notesPublished },
      articles: articlesTotal,
      research: researchTotal,
      labs: labsTotal,
      learningPaths: pathsTotal,
      users: usersTotal,
      subscribers: subscribersTotal,
      labCompletions,
      pathCompletions
    }
  });
});

export const listUsers = asyncHandler(async (_req, res) => {
  const users = await User.find().sort({ createdAt: -1 }).lean();
  res.json({
    items: users.map((u) => ({
      id: String(u._id),
      name: u.name,
      email: u.email,
      role: u.role,
      isActive: u.isActive,
      lastLoginAt: u.lastLoginAt,
      createdAt: u.createdAt
    }))
  });
});

export const updateUserByAdmin = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found.', 404);

  if (String(user._id) === String(req.user._id) && req.body.role && req.body.role !== 'admin') {
    throw new AppError('Administrators cannot demote their own account.', 400);
  }
  if (req.body.role && ['user', 'admin'].includes(req.body.role)) {
    user.role = req.body.role;
  }
  if (typeof req.body.isActive === 'boolean') {
    if (String(user._id) === String(req.user._id) && !req.body.isActive) {
      throw new AppError('Administrators cannot deactivate their own account.', 400);
    }
    user.isActive = req.body.isActive;
  }
  await user.save();
  res.json({ user: user.toSafeJSON() });
});

export const getUserProgressSummary = asyncHandler(async (req, res) => {
  const [labProg, pathProg] = await Promise.all([
    LabProgress.find({ userId: req.user._id })
      .populate('labId', 'name slug category difficulty tasks')
      .lean(),
    LearningProgress.find({ userId: req.user._id })
      .populate('pathId', 'title slug difficulty modules')
      .lean()
  ]);

  res.json({
    labs: labProg
      .filter((p) => p.labId)
      .map((p) => ({
        labId: String(p.labId._id),
        name: p.labId.name,
        slug: p.labId.slug,
        category: p.labId.category,
        difficulty: p.labId.difficulty,
        completedTasks: p.completedTaskIds?.length || 0,
        totalTasks: p.labId.tasks?.length || 0,
        completedAt: p.completedAt
      })),
    learningPaths: pathProg
      .filter((p) => p.pathId)
      .map((p) => ({
        pathId: String(p.pathId._id),
        title: p.pathId.title,
        slug: p.pathId.slug,
        difficulty: p.pathId.difficulty,
        completedModules: p.completedModuleIds?.length || 0,
        totalModules: p.pathId.modules?.length || 0,
        completedAt: p.completedAt
      }))
  });
});
