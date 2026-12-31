import mongoose from 'mongoose';

const socialLinkSchema = new mongoose.Schema(
  {
    platform: { type: String, required: true, trim: true }, // github, linkedin, youtube, x, email, website
    label: { type: String, default: '' },
    url: { type: String, required: true, trim: true }
  },
  { _id: false }
);

const experienceSchema = new mongoose.Schema(
  {
    role: { type: String, required: true, trim: true },
    organization: { type: String, required: true, trim: true },
    period: { type: String, default: '' },
    location: { type: String, default: '' },
    description: { type: String, default: '' }
  },
  { _id: true }
);

const educationSchema = new mongoose.Schema(
  {
    institution: { type: String, required: true, trim: true },
    degree: { type: String, required: true, trim: true },
    field: { type: String, default: '' },
    period: { type: String, default: '' }
  },
  { _id: true }
);

const certificationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    issuer: { type: String, default: '' },
    year: { type: String, default: '' },
    credentialUrl: { type: String, default: '' }
  },
  { _id: true }
);

const expertiseAreaSchema = new mongoose.Schema(
  {
    index: { type: String, default: '' },
    title: { type: String, required: true, trim: true },
    items: { type: [String], default: [] }
  },
  { _id: false }
);

const techStackGroupSchema = new mongoose.Schema(
  {
    group: { type: String, required: true, trim: true },
    tools: { type: [String], default: [] }
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    summary: { type: String, default: '' },
    status: { type: String, default: '' },
    url: { type: String, default: '' },
    tags: [{ type: String, trim: true }]
  },
  { _id: true }
);

const siteProfileSchema = new mongoose.Schema(
  {
    singletonKey: { type: String, default: 'primary', unique: true },
    brandMark: { type: String, default: 'VH.' },
    fullName: { type: String, default: 'Vishnu Hidesh' },
    location: { type: String, default: '' },
    designation: { type: String, default: 'Cybersecurity Researcher · Trainer · Educator' },
    heroEyebrow: { type: String, default: 'CYBERSECURITY / RESEARCH / EDUCATION' },
    heroHeadlineLines: {
      type: [String],
      default: ['Break.', 'Analyze.', 'Understand.', 'Secure.']
    },
    heroDescription: {
      type: String,
      default:
        'I build, break and analyze systems to understand security at a deeper level. Technical notes, hands-on labs, research writeups and learning paths — all in one place.'
    },
    heroPortraitUrl: { type: String, default: '/images/vishnu.png' },
    heroDossierLines: {
      type: [String],
      default: [
        'CYBERSECURITY',
        'OFFENSIVE SECURITY',
        'DETECTION ENGINEERING',
        'TRAINING & EDUCATION'
      ]
    },
    aboutLead: {
      type: String,
      default:
        'Independent cybersecurity publication, structured technical knowledge base, and hands-on lab platform maintained by Vishnu Hidesh.'
    },
    aboutQuote: {
      type: String,
      default: 'Understand the attack. Build the defence. Automate the process.'
    },
    aboutBioMarkdown: {
      type: String,
      default:
        'This profile is editable from the Admin Dashboard. Replace this placeholder with your full biography, teaching philosophy, and research focus areas.'
    },
    expertiseAreas: { type: [expertiseAreaSchema], default: [] },
    techStack: { type: [techStackGroupSchema], default: [] },
    technicalInterests: {
      type: [String],
      default: [
        'Active Directory Security',
        'Detection Engineering',
        'Web Application Security',
        'Digital Forensics',
        'Security Education & Lab Design'
      ]
    },
    socialLinks: {
      type: [socialLinkSchema],
      default: [
        { platform: 'github', label: 'GitHub', url: 'https://github.com/vishnuhidesh' },
        { platform: 'linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/in/vishnuhidesh' }
      ]
    },
    experience: { type: [experienceSchema], default: [] },
    education: { type: [educationSchema], default: [] },
    certifications: { type: [certificationSchema], default: [] },
    projects: { type: [projectSchema], default: [] }
  },
  { timestamps: true }
);

export const SiteProfile = mongoose.model('SiteProfile', siteProfileSchema);
