import crypto from 'node:crypto';
import { Lab, LAB_CATEGORIES, LAB_DIFFICULTIES } from '../models/Lab.js';
import { LabProgress } from '../models/LabProgress.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { buildPaginationMeta, escapeRegex, makeSlug, parsePagination } from '../utils/helpers.js';
import { labRuntimeService } from '../services/labRuntimeService.js';

function hashAnswer(answer = '') {
  return crypto
    .createHash('sha256')
    .update(String(answer).trim().toLowerCase())
    .digest('hex');
}

export const listLabs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 12, 50);
  const isAdmin = req.user?.role === 'admin';
  const filter = {};

  if (!isAdmin || req.query.status === 'published') filter.status = 'published';
  else if (req.query.status === 'draft') filter.status = 'draft';

  if (req.query.category) filter.category = req.query.category;
  if (req.query.difficulty) filter.difficulty = req.query.difficulty;
  if (req.query.featured === 'true') filter.featured = true;
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q), 'i');
    filter.$or = [{ name: rx }, { description: rx }, { tags: rx }, { category: rx }];
  }

  const [labs, total] = await Promise.all([
    Lab.find(filter)
      .sort({ featured: -1, publishedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Lab.countDocuments(filter)
  ]);

  let progressMap = new Map();
  if (req.user) {
    const progressDocs = await LabProgress.find({
      userId: req.user._id,
      labId: { $in: labs.map((l) => l._id) }
    }).lean();
    progressMap = new Map(progressDocs.map((p) => [String(p.labId), p]));
  }

  const items = labs.map((lab) => {
    const prog = progressMap.get(String(lab._id));
    const totalTasks = lab.tasks?.length || 0;
    const completedTasks = prog?.completedTaskIds?.length || 0;
    return {
      ...lab,
      tasks: (lab.tasks || []).map(({ expectedAnswerHash: _h, ...t }) => t),
      progress: prog
        ? {
            completedTasks,
            totalTasks,
            percentage: totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0,
            completedAt: prog.completedAt
          }
        : { completedTasks: 0, totalTasks, percentage: 0, completedAt: null }
    };
  });

  res.json({
    items,
    categories: LAB_CATEGORIES,
    difficulties: LAB_DIFFICULTIES,
    pagination: buildPaginationMeta({ total, page, limit })
  });
});

export const getLabBySlug = asyncHandler(async (req, res) => {
  const isAdmin = req.user?.role === 'admin';
  const filter = { slug: req.params.slug };
  if (!isAdmin) filter.status = 'published';

  const lab = await Lab.findOne(filter).lean();
  if (!lab) throw new AppError('Lab not found.', 404);

  let progress = null;
  if (req.user) {
    progress = await LabProgress.findOne({ userId: req.user._id, labId: lab._id }).lean();
  }

  const revealedSet = new Set((progress?.revealedHintTaskIds || []).map(String));
  const completedSet = new Set((progress?.completedTaskIds || []).map(String));

  const tasks = (lab.tasks || [])
    .sort((a, b) => a.order - b.order)
    .map((task) => {
      const taskId = String(task._id);
      const isHintRevealed = revealedSet.has(taskId) || isAdmin;
      return {
        _id: task._id,
        order: task.order,
        title: task.title,
        instructions: task.instructions,
        validationType: task.validationType,
        points: task.points,
        hasHint: Boolean(task.hint),
        hint: isHintRevealed ? task.hint : undefined,
        hintRevealed: isHintRevealed,
        completed: completedSet.has(taskId)
      };
    });

  const runtime = await labRuntimeService.getCapabilities();

  res.json({
    item: { ...lab, tasks },
    progress: {
      completedTaskIds: Array.from(completedSet),
      revealedHintTaskIds: Array.from(revealedSet),
      completedTasks: completedSet.size,
      totalTasks: tasks.length,
      percentage: tasks.length ? Math.round((completedSet.size / tasks.length) * 100) : 0,
      completedAt: progress?.completedAt || null
    },
    runtime
  });
});

export const getLabById = asyncHandler(async (req, res) => {
  const lab = await Lab.findById(req.params.id).lean();
  if (!lab) throw new AppError('Lab not found.', 404);
  res.json({ item: lab });
});

export const createLab = asyncHandler(async (req, res) => {
  const data = { ...req.body };
  data.slug = makeSlug(data.slug || data.name);
  data.tasks = (data.tasks || []).map((t, idx) => {
    const task = {
      order: t.order || idx + 1,
      title: t.title,
      instructions: t.instructions,
      hint: t.hint || '',
      validationType: t.validationType || 'acknowledgement',
      points: t.points ?? 10
    };
    if (task.validationType === 'answer' && t.expectedAnswer) {
      task.expectedAnswerHash = hashAnswer(t.expectedAnswer);
    }
    return task;
  });
  if (data.status === 'published') data.publishedAt = new Date();
  const created = await Lab.create(data);
  res.status(201).json({ item: created });
});

export const updateLab = asyncHandler(async (req, res) => {
  const lab = await Lab.findById(req.params.id).select('+tasks.expectedAnswerHash');
  if (!lab) throw new AppError('Lab not found.', 404);

  const existingHashMap = new Map(
    (lab.tasks || []).map((t) => [String(t._id), t.expectedAnswerHash])
  );

  const data = { ...req.body };
  if (data.slug) data.slug = makeSlug(data.slug);
  if (Array.isArray(data.tasks)) {
    data.tasks = data.tasks.map((t, idx) => {
      const preservedHash = t._id ? existingHashMap.get(String(t._id)) : '';
      return {
        ...(t._id ? { _id: t._id } : {}),
        order: t.order || idx + 1,
        title: t.title,
        instructions: t.instructions,
        hint: t.hint || '',
        validationType: t.validationType || 'acknowledgement',
        expectedAnswerHash:
          t.validationType === 'answer'
            ? t.expectedAnswer
              ? hashAnswer(t.expectedAnswer)
              : preservedHash || ''
            : '',
        points: t.points ?? 10
      };
    });
  }
  if (data.status === 'published' && !lab.publishedAt) data.publishedAt = new Date();

  Object.assign(lab, data);
  await lab.save();
  res.json({ item: lab });
});

export const deleteLab = asyncHandler(async (req, res) => {
  const deleted = await Lab.findByIdAndDelete(req.params.id);
  if (!deleted) throw new AppError('Lab not found.', 404);
  await LabProgress.deleteMany({ labId: deleted._id });
  res.json({ message: 'Lab deleted.', id: req.params.id });
});

export const completeLabTask = asyncHandler(async (req, res) => {
  const { id, taskId } = req.params;
  const { answer = '' } = req.body || {};

  const lab = await Lab.findById(id).select('+tasks.expectedAnswerHash');
  if (!lab || (lab.status !== 'published' && req.user.role !== 'admin')) {
    throw new AppError('Lab not found.', 404);
  }

  const task = lab.tasks.id(taskId);
  if (!task) throw new AppError('Task not found.', 404);

  if (task.validationType === 'answer' && task.expectedAnswerHash) {
    if (!answer || hashAnswer(answer) !== task.expectedAnswerHash) {
      throw new AppError('Submitted answer does not match. Review the task or reveal the hint.', 400);
    }
  }

  let progress = await LabProgress.findOne({ userId: req.user._id, labId: lab._id });
  if (!progress) {
    progress = new LabProgress({
      userId: req.user._id,
      labId: lab._id,
      completedTaskIds: [],
      revealedHintTaskIds: []
    });
  }

  if (!progress.completedTaskIds.some((cid) => String(cid) === String(taskId))) {
    progress.completedTaskIds.push(task._id);
  }

  if (lab.tasks.length > 0 && progress.completedTaskIds.length >= lab.tasks.length) {
    progress.completedAt = progress.completedAt || new Date();
  }

  await progress.save();
  res.json({
    completedTaskIds: progress.completedTaskIds.map(String),
    completedTasks: progress.completedTaskIds.length,
    totalTasks: lab.tasks.length,
    percentage: Math.round((progress.completedTaskIds.length / lab.tasks.length) * 100),
    completedAt: progress.completedAt
  });
});

export const revealLabHint = asyncHandler(async (req, res) => {
  const { id, taskId } = req.params;
  const lab = await Lab.findById(id);
  if (!lab || (lab.status !== 'published' && req.user.role !== 'admin')) {
    throw new AppError('Lab not found.', 404);
  }
  const task = lab.tasks.id(taskId);
  if (!task) throw new AppError('Task not found.', 404);

  let progress = await LabProgress.findOne({ userId: req.user._id, labId: lab._id });
  if (!progress) {
    progress = new LabProgress({
      userId: req.user._id,
      labId: lab._id,
      completedTaskIds: [],
      revealedHintTaskIds: []
    });
  }

  if (!progress.revealedHintTaskIds.some((hid) => String(hid) === String(taskId))) {
    progress.revealedHintTaskIds.push(task._id);
    await progress.save();
  }

  res.json({ hint: task.hint || 'No hint available for this task.' });
});

export const requestSandbox = asyncHandler(async (req, _res) => {
  await labRuntimeService.requestSandboxSession({
    labId: req.params.id,
    userId: req.user._id
  });
});
