import { z } from 'zod';
import { RESEARCH_TYPES } from '../models/Research.js';
import { LAB_CATEGORIES, LAB_DIFFICULTIES } from '../models/Lab.js';

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(/[A-Za-z]/, 'Password must contain a letter')
    .regex(/[0-9]/, 'Password must contain a number')
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1)
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email()
});

export const resetPasswordSchema = z.object({
  token: z.string().min(16),
  password: z
    .string()
    .min(8)
    .max(128)
    .regex(/[A-Za-z]/)
    .regex(/[0-9]/)
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z
    .string()
    .min(8)
    .max(128)
    .regex(/[A-Za-z]/)
    .regex(/[0-9]/)
});

export const updateSelfProfileSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  bio: z.string().trim().max(600).optional(),
  avatarUrl: z.string().trim().max(500).optional()
});

export const noteSchema = z.object({
  title: z.string().trim().min(3).max(180),
  slug: z.string().trim().max(200).optional(),
  summary: z.string().trim().max(500).optional().default(''),
  content: z.string().min(10),
  category: z.string().trim().min(2).max(80).default('Fundamentals'),
  tags: z.array(z.string().trim().max(50)).max(15).optional().default([]),
  coverImage: z.string().trim().max(500).optional().default(''),
  status: z.enum(['draft', 'published']).optional().default('draft'),
  relatedNotes: z.array(z.string()).optional().default([])
});

export const articleSchema = z.object({
  title: z.string().trim().min(3).max(200),
  slug: z.string().trim().max(220).optional(),
  summary: z.string().trim().min(5).max(500),
  content: z.string().min(10),
  category: z.string().trim().min(2).max(80),
  subcategory: z.string().trim().max(80).optional().default(''),
  tags: z.array(z.string().trim().max(50)).max(15).optional().default([]),
  coverImage: z.string().trim().max(500).optional().default(''),
  featured: z.boolean().optional().default(false),
  status: z.enum(['draft', 'published']).optional().default('draft'),
  authorAvatar: z.string().trim().max(500).optional().default(''),
  relatedArticles: z.array(z.string()).optional().default([]),
  publishedAt: z.string().datetime().optional().nullable()
});

export const researchSchema = z.object({
  title: z.string().trim().min(3).max(200),
  slug: z.string().trim().max(220).optional(),
  type: z.enum(RESEARCH_TYPES).optional().default('Technical Investigation'),
  summary: z.string().trim().min(5).max(500),
  content: z.string().min(10),
  category: z.string().trim().max(80).optional().default('Research'),
  tags: z.array(z.string().trim().max(50)).max(15).optional().default([]),
  severity: z.enum(['info', 'low', 'medium', 'high', 'critical', 'n/a']).optional().default('n/a'),
  coverImage: z.string().trim().max(500).optional().default(''),
  featured: z.boolean().optional().default(false),
  status: z.enum(['draft', 'published']).optional().default('draft'),
  relatedResearch: z.array(z.string()).optional().default([]),
  publishedAt: z.string().datetime().optional().nullable()
});

export const labTaskInputSchema = z.object({
  _id: z.string().optional(),
  order: z.number().int().min(1).default(1),
  title: z.string().trim().min(2).max(200),
  instructions: z.string().min(5),
  hint: z.string().optional().default(''),
  validationType: z.enum(['acknowledgement', 'answer']).optional().default('acknowledgement'),
  expectedAnswer: z.string().optional().default(''),
  points: z.number().int().min(0).max(500).optional().default(10)
});

export const labSchema = z.object({
  name: z.string().trim().min(3).max(180),
  slug: z.string().trim().max(200).optional(),
  description: z.string().trim().min(5).max(600),
  overview: z.string().optional().default(''),
  category: z.enum(LAB_CATEGORIES),
  difficulty: z.enum(LAB_DIFFICULTIES).optional().default('Intermediate'),
  estimatedMinutes: z.number().int().min(5).max(600).optional().default(45),
  prerequisites: z.array(z.string().trim()).optional().default([]),
  learningObjectives: z.array(z.string().trim()).optional().default([]),
  tags: z.array(z.string().trim().max(50)).optional().default([]),
  coverImage: z.string().trim().max(500).optional().default(''),
  tasks: z.array(labTaskInputSchema).optional().default([]),
  runtimeSpec: z
    .object({
      mode: z.enum(['guided', 'container-planned']).optional().default('guided'),
      imageRef: z.string().optional().default(''),
      ttlMinutes: z.number().int().min(10).max(240).optional().default(60),
      exposedPorts: z.array(z.number().int().min(1).max(65535)).optional().default([]),
      networkProfile: z.string().optional().default('isolated-none')
    })
    .optional(),
  featured: z.boolean().optional().default(false),
  status: z.enum(['draft', 'published']).optional().default('draft')
});

export const learningPathSchema = z.object({
  title: z.string().trim().min(3).max(180),
  slug: z.string().trim().max(200).optional(),
  description: z.string().trim().min(5).max(600),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']).optional().default('Beginner'),
  category: z.string().trim().max(80).optional().default('General Security'),
  estimatedHours: z.number().min(1).max(200).optional().default(6),
  coverImage: z.string().trim().max(500).optional().default(''),
  featured: z.boolean().optional().default(false),
  status: z.enum(['draft', 'published']).optional().default('draft'),
  modules: z
    .array(
      z.object({
        _id: z.string().optional(),
        order: z.number().int().min(1).default(1),
        title: z.string().trim().min(2).max(180),
        description: z.string().optional().default(''),
        estimatedMinutes: z.number().int().min(5).max(600).optional().default(30),
        noteIds: z.array(z.string()).optional().default([]),
        articleIds: z.array(z.string()).optional().default([]),
        labIds: z.array(z.string()).optional().default([]),
        assessment: z
          .array(
            z.object({
              _id: z.string().optional(),
              prompt: z.string().min(4),
              options: z.array(z.string().min(1)).min(2).max(6),
              correctOptionIndex: z.number().int().min(0),
              explanation: z.string().optional().default('')
            })
          )
          .optional()
          .default([])
      })
    )
    .optional()
    .default([])
});

export const taxonomySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().max(100).optional(),
  kind: z.enum(['category', 'tag']),
  scope: z.enum(['all', 'note', 'article', 'research', 'lab', 'learning']).optional().default('all'),
  description: z.string().trim().max(240).optional().default('')
});

export const newsletterSchema = z.object({
  email: z.string().trim().email().max(180),
  source: z.string().trim().max(60).optional().default('homepage')
});

export const siteProfileSchema = z.object({
  brandMark: z.string().trim().min(1).max(10).optional(),
  fullName: z.string().trim().min(2).max(120).optional(),
  location: z.string().trim().max(120).optional(),
  designation: z.string().trim().max(180).optional(),
  heroEyebrow: z.string().trim().max(120).optional(),
  heroHeadlineLines: z.array(z.string().trim().min(1).max(40)).min(1).max(6).optional(),
  heroDescription: z.string().trim().max(600).optional(),
  heroPortraitUrl: z.string().trim().max(500).optional(),
  heroDossierLines: z.array(z.string().trim().max(60)).max(8).optional(),
  aboutLead: z.string().trim().max(600).optional(),
  aboutQuote: z.string().trim().max(240).optional(),
  aboutBioMarkdown: z.string().max(12000).optional(),
  technicalInterests: z.array(z.string().trim().max(80)).max(20).optional(),
  expertiseAreas: z
    .array(
      z.object({
        index: z.string().trim().max(10).optional().default(''),
        title: z.string().trim().min(1).max(80),
        items: z.array(z.string().trim().max(100)).max(20).optional().default([])
      })
    )
    .max(12)
    .optional(),
  techStack: z
    .array(
      z.object({
        group: z.string().trim().min(1).max(80),
        tools: z.array(z.string().trim().max(60)).max(30).optional().default([])
      })
    )
    .max(12)
    .optional(),
  socialLinks: z
    .array(
      z.object({
        platform: z.string().trim().min(1).max(30),
        label: z.string().trim().max(50).optional().default(''),
        url: z.string().trim().min(1).max(500)
      })
    )
    .max(12)
    .optional(),
  experience: z
    .array(
      z.object({
        role: z.string().trim().min(1).max(120),
        organization: z.string().trim().min(1).max(120),
        period: z.string().trim().max(60).optional().default(''),
        location: z.string().trim().max(120).optional().default(''),
        description: z.string().trim().max(600).optional().default('')
      })
    )
    .max(25)
    .optional(),
  education: z
    .array(
      z.object({
        institution: z.string().trim().min(1).max(160),
        degree: z.string().trim().min(1).max(160),
        field: z.string().trim().max(160).optional().default(''),
        period: z.string().trim().max(60).optional().default('')
      })
    )
    .max(15)
    .optional(),
  certifications: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(160),
        issuer: z.string().trim().max(120).optional().default(''),
        year: z.string().trim().max(20).optional().default(''),
        credentialUrl: z.string().trim().max(500).optional().default('')
      })
    )
    .max(30)
    .optional(),
  projects: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(160),
        summary: z.string().trim().max(500).optional().default(''),
        status: z.string().trim().max(60).optional().default(''),
        url: z.string().trim().max(500).optional().default(''),
        tags: z.array(z.string().trim().max(40)).max(10).optional().default([])
      })
    )
    .max(30)
    .optional()
});
