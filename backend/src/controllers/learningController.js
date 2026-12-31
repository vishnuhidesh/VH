import { LearningPath } from '../models/LearningPath.js';
import { LearningProgress } from '../models/LearningProgress.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { buildPaginationMeta, escapeRegex, makeSlug, parsePagination } from '../utils/helpers.js';

export const listPaths = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 12, 50);
  const isAdmin = req.user?.role === 'admin';
  const filter = {};
  if (!isAdmin || req.query.status === 'published') filter.status = 'published';
  else if (req.query.status === 'draft') filter.status = 'draft';

  if (req.query.difficulty) filter.difficulty = req.query.difficulty;
  if (req.query.featured === 'true') filter.featured = true;
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q), 'i');
    filter.$or = [{ title: rx }, { description: rx }, { category: rx }];
  }

  const [paths, total] = await Promise.all([
    LearningPath.find(filter)
      .sort({ featured: -1, publishedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    LearningPath.countDocuments(filter)
  ]);

  let progressMap = new Map();
  if (req.user) {
    const docs = await LearningProgress.find({
      userId: req.user._id,
      pathId: { $in: paths.map((p) => p._id) }
    }).lean();
    progressMap = new Map(docs.map((p) => [String(p.pathId), p]));
  }

  const items = paths.map((path) => {
    const prog = progressMap.get(String(path._id));
    const totalModules = path.modules?.length || 0;
    const completedModules = prog?.completedModuleIds?.length || 0;
    return {
      ...path,
      moduleCount: totalModules,
      progress: {
        completedModules,
        totalModules,
        percentage: totalModules ? Math.round((completedModules / totalModules) * 100) : 0,
        completedAt: prog?.completedAt || null
      }
    };
  });

  res.json({ items, pagination: buildPaginationMeta({ total, page, limit }) });
});

export const getPathBySlug = asyncHandler(async (req, res) => {
  const isAdmin = req.user?.role === 'admin';
  const filter = { slug: req.params.slug };
  if (!isAdmin) filter.status = 'published';

  const path = await LearningPath.findOne(filter)
    .populate('modules.noteIds', 'title slug summary category readingTimeMinutes')
    .populate('modules.articleIds', 'title slug summary category readingTimeMinutes')
    .populate('modules.labIds', 'name slug description category difficulty estimatedMinutes')
    .lean();

  if (!path) throw new AppError('Learning path not found.', 404);

  let progress = null;
  if (req.user) {
    progress = await LearningProgress.findOne({ userId: req.user._id, pathId: path._id }).lean();
  }

  const completedSet = new Set((progress?.completedModuleIds || []).map(String));
  const totalModules = path.modules?.length || 0;

  res.json({
    item: {
      ...path,
      modules: (path.modules || [])
        .sort((a, b) => a.order - b.order)
        .map((mod) => ({
          ...mod,
          completed: completedSet.has(String(mod._id)),
          assessment: (mod.assessment || []).map(({ correctOptionIndex: _c, ...q }) => q)
        }))
    },
    progress: {
      completedModuleIds: Array.from(completedSet),
      assessmentResults: progress?.assessmentResults || [],
      completedModules: completedSet.size,
      totalModules,
      percentage: totalModules ? Math.round((completedSet.size / totalModules) * 100) : 0,
      completedAt: progress?.completedAt || null
    }
  });
});

export const getPathById = asyncHandler(async (req, res) => {
  const path = await LearningPath.findById(req.params.id).select('+modules.assessment.correctOptionIndex').lean();
  if (!path) throw new AppError('Learning path not found.', 404);
  res.json({ item: path });
});

export const createPath = asyncHandler(async (req, res) => {
  const data = { ...req.body };
  data.slug = makeSlug(data.slug || data.title);
  if (data.status === 'published') data.publishedAt = new Date();
  const created = await LearningPath.create(data);
  res.status(201).json({ item: created });
});

export const updatePath = asyncHandler(async (req, res) => {
  const path = await LearningPath.findById(req.params.id);
  if (!path) throw new AppError('Learning path not found.', 404);
  const data = { ...req.body };
  if (data.slug) data.slug = makeSlug(data.slug);
  if (data.status === 'published' && !path.publishedAt) data.publishedAt = new Date();
  Object.assign(path, data);
  await path.save();
  res.json({ item: path });
});

export const deletePath = asyncHandler(async (req, res) => {
  const deleted = await LearningPath.findByIdAndDelete(req.params.id);
  if (!deleted) throw new AppError('Learning path not found.', 404);
  await LearningProgress.deleteMany({ pathId: deleted._id });
  res.json({ message: 'Learning path deleted.', id: req.params.id });
});

export const toggleModuleComplete = asyncHandler(async (req, res) => {
  const { id, moduleId } = req.params;
  const path = await LearningPath.findById(id);
  if (!path || (path.status !== 'published' && req.user.role !== 'admin')) {
    throw new AppError('Learning path not found.', 404);
  }
  const mod = path.modules.id(moduleId);
  if (!mod) throw new AppError('Module not found.', 404);

  let progress = await LearningProgress.findOne({ userId: req.user._id, pathId: path._id });
  if (!progress) {
    progress = new LearningProgress({
      userId: req.user._id,
      pathId: path._id,
      completedModuleIds: [],
      assessmentResults: []
    });
  }

  const exists = progress.completedModuleIds.some((mid) => String(mid) === String(moduleId));
  if (exists && req.body?.completed === false) {
    progress.completedModuleIds = progress.completedModuleIds.filter(
      (mid) => String(mid) !== String(moduleId)
    );
    progress.completedAt = null;
  } else if (!exists) {
    progress.completedModuleIds.push(mod._id);
  }

  if (path.modules.length > 0 && progress.completedModuleIds.length >= path.modules.length) {
    progress.completedAt = progress.completedAt || new Date();
  }

  await progress.save();
  res.json({
    completedModuleIds: progress.completedModuleIds.map(String),
    completedModules: progress.completedModuleIds.length,
    totalModules: path.modules.length,
    percentage: path.modules.length
      ? Math.round((progress.completedModuleIds.length / path.modules.length) * 100)
      : 0,
    completedAt: progress.completedAt
  });
});

export const submitAssessment = asyncHandler(async (req, res) => {
  const { id, moduleId } = req.params;
  const answers = req.body?.answers;
  if (!Array.isArray(answers)) {
    throw new AppError('Answers must be provided as an array of option indices.', 400);
  }

  const path = await LearningPath.findById(id).select('+modules.assessment.correctOptionIndex');
  if (!path || (path.status !== 'published' && req.user.role !== 'admin')) {
    throw new AppError('Learning path not found.', 404);
  }
  const mod = path.modules.id(moduleId);
  if (!mod || !mod.assessment?.length) {
    throw new AppError('Assessment not found for this module.', 404);
  }

  let score = 0;
  const review = mod.assessment.map((q, idx) => {
    const selected = Number(answers[idx]);
    const correct = selected === q.correctOptionIndex;
    if (correct) score += 1;
    return {
      questionId: q._id,
      correct,
      selectedIndex: selected,
      explanation: q.explanation || ''
    };
  });

  const total = mod.assessment.length;
  const passed = score / total >= 0.7;

  let progress = await LearningProgress.findOne({ userId: req.user._id, pathId: path._id });
  if (!progress) {
    progress = new LearningProgress({
      userId: req.user._id,
      pathId: path._id,
      completedModuleIds: [],
      assessmentResults: []
    });
  }

  const existingIdx = progress.assessmentResults.findIndex(
    (r) => String(r.moduleId) === String(moduleId)
  );
  const result = { moduleId: mod._id, score, total, passed, submittedAt: new Date() };
  if (existingIdx >= 0) progress.assessmentResults[existingIdx] = result;
  else progress.assessmentResults.push(result);

  if (passed && !progress.completedModuleIds.some((mid) => String(mid) === String(moduleId))) {
    progress.completedModuleIds.push(mod._id);
  }
  if (path.modules.length > 0 && progress.completedModuleIds.length >= path.modules.length) {
    progress.completedAt = progress.completedAt || new Date();
  }

  await progress.save();
  res.json({ score, total, passed, review, completedModuleIds: progress.completedModuleIds.map(String) });
});
