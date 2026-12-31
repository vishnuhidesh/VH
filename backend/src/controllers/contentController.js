import { Note } from '../models/Note.js';
import { Article } from '../models/Article.js';
import { Research } from '../models/Research.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import {
  buildPaginationMeta,
  escapeRegex,
  estimateReadingTime,
  makeSlug,
  parsePagination
} from '../utils/helpers.js';

function buildListFilter(req, { searchFields = ['title', 'summary', 'tags'], extra = {} } = {}) {
  const isAdmin = req.user?.role === 'admin';
  const filter = { ...extra };

  if (!isAdmin || req.query.status === 'published') {
    filter.status = 'published';
  } else if (req.query.status === 'draft') {
    filter.status = 'draft';
  }

  if (req.query.category) {
    filter.category = new RegExp(`^${escapeRegex(req.query.category)}$`, 'i');
  }
  if (req.query.tag) {
    filter.tags = String(req.query.tag).toLowerCase();
  }
  if (req.query.type) {
    filter.type = req.query.type;
  }
  if (req.query.featured === 'true') {
    filter.featured = true;
  }
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q), 'i');
    filter.$or = searchFields.map((field) => ({ [field]: rx }));
  }
  return filter;
}

function createContentHandlers(Model, { name, relatedField, extraSort = { publishedAt: -1, createdAt: -1 } }) {
  const list = asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query, 12, 50);
    const filter = buildListFilter(req);

    const [items, total] = await Promise.all([
      Model.find(filter)
        .sort(extraSort)
        .skip(skip)
        .limit(limit)
        .select('-content')
        .lean(),
      Model.countDocuments(filter)
    ]);

    res.json({
      items,
      pagination: buildPaginationMeta({ total, page, limit })
    });
  });

  const getBySlug = asyncHandler(async (req, res) => {
    const isAdmin = req.user?.role === 'admin';
    const filter = { slug: req.params.slug };
    if (!isAdmin) filter.status = 'published';

    const doc = await Model.findOne(filter).populate({
      path: relatedField,
      select: 'title slug summary category tags coverImage publishedAt readingTimeMinutes type'
    });

    if (!doc) {
      throw new AppError(`${name} not found.`, 404);
    }

    // Fallback related items by matching category or tags if not manually assigned
    let related = (doc[relatedField] || []).filter(Boolean);
    if (related.length === 0) {
      related = await Model.find({
        _id: { $ne: doc._id },
        status: 'published',
        $or: [
          { category: doc.category },
          ...(doc.tags?.length ? [{ tags: { $in: doc.tags } }] : [])
        ]
      })
        .sort({ publishedAt: -1, createdAt: -1 })
        .limit(3)
        .select('title slug summary category tags coverImage publishedAt readingTimeMinutes type')
        .lean();
    }

    res.json({ item: doc, related });
  });

  const getById = asyncHandler(async (req, res) => {
    const doc = await Model.findById(req.params.id);
    if (!doc) throw new AppError(`${name} not found.`, 404);
    res.json({ item: doc });
  });

  const create = asyncHandler(async (req, res) => {
    const data = { ...req.body };
    data.slug = makeSlug(data.slug || data.title);
    data.readingTimeMinutes = estimateReadingTime(data.content);
    data.author = req.user._id;
    data.authorName = req.user.name || 'Vishnu Hidesh';
    if (data.status === 'published' && !data.publishedAt) {
      data.publishedAt = new Date();
    }
    const created = await Model.create(data);
    res.status(201).json({ item: created });
  });

  const update = asyncHandler(async (req, res) => {
    const doc = await Model.findById(req.params.id);
    if (!doc) throw new AppError(`${name} not found.`, 404);

    const data = { ...req.body };
    if (data.slug) data.slug = makeSlug(data.slug);
    if (data.content) data.readingTimeMinutes = estimateReadingTime(data.content);
    if (data.status === 'published' && !doc.publishedAt && !data.publishedAt) {
      data.publishedAt = new Date();
    }

    Object.assign(doc, data);
    await doc.save();
    res.json({ item: doc });
  });

  const remove = asyncHandler(async (req, res) => {
    const deleted = await Model.findByIdAndDelete(req.params.id);
    if (!deleted) throw new AppError(`${name} not found.`, 404);
    res.json({ message: `${name} deleted.`, id: req.params.id });
  });

  return { list, getBySlug, getById, create, update, remove };
}

export const noteHandlers = createContentHandlers(Note, {
  name: 'Note',
  relatedField: 'relatedNotes'
});

export const articleHandlers = createContentHandlers(Article, {
  name: 'Article',
  relatedField: 'relatedArticles',
  extraSort: { featured: -1, publishedAt: -1, createdAt: -1 }
});

export const researchHandlers = createContentHandlers(Research, {
  name: 'Research entry',
  relatedField: 'relatedResearch',
  extraSort: { featured: -1, publishedAt: -1, createdAt: -1 }
});

export const getCategoriesForModel = (Model) =>
  asyncHandler(async (_req, res) => {
    const categories = await Model.aggregate([
      { $match: { status: 'published' } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $project: { _id: 0, name: '$_id', count: 1 } }
    ]);
    res.json({ categories });
  });
