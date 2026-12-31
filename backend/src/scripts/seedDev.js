import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { logger } from '../config/logger.js';
import { User } from '../models/User.js';
import { SiteProfile } from '../models/SiteProfile.js';
import { Taxonomy } from '../models/Taxonomy.js';
import { Note } from '../models/Note.js';
import { Article } from '../models/Article.js';
import { Research } from '../models/Research.js';
import { Lab } from '../models/Lab.js';
import { LearningPath } from '../models/LearningPath.js';

/**
 * DEVELOPMENT-ONLY seed script.
 * Strictly refuses to run in production or without ALLOW_DEV_SEED=true.
 */
async function seedDev() {
  if (env.isProduction || !env.allowDevSeed) {
    throw new Error(
      'Refusing to seed: seedDev.js runs ONLY when NODE_ENV!=production AND ALLOW_DEV_SEED=true.'
    );
  }

  await connectDatabase();
  logger.info('Seeding local development database...');

  // Dev admin account
  let admin = await User.findOne({ email: 'admin@vishnuhidesh.local' });
  if (!admin) {
    admin = await User.create({
      name: 'Vishnu Hidesh',
      email: 'admin@vishnuhidesh.local',
      passwordHash: await bcrypt.hash('DevAdmin#2026', 12),
      role: 'admin',
      bio: 'Local development administrator account.'
    });
  }

  // Dev learner account
  if (!(await User.findOne({ email: 'learner@vishnuhidesh.local' }))) {
    await User.create({
      name: 'Demo Learner',
      email: 'learner@vishnuhidesh.local',
      passwordHash: await bcrypt.hash('DevLearner#2026', 12),
      role: 'user',
      bio: 'Sample learner account for local testing.'
    });
  }

  await SiteProfile.findOneAndUpdate(
    { singletonKey: 'primary' },
    {
      $setOnInsert: {
        singletonKey: 'primary',
        heroPortraitUrl: '/images/vishnu.png',
        aboutBioMarkdown:
          'This biography is a **local development placeholder**. Update your real biography, experience, certifications, and projects from **Admin → Profile & About**.'
      }
    },
    { upsert: true }
  );

  // Taxonomy
  const taxonomyItems = [
    { name: 'Active Directory', slug: 'active-directory', kind: 'category', scope: 'all' },
    { name: 'Web Security', slug: 'web-security', kind: 'category', scope: 'all' },
    { name: 'Detection Engineering', slug: 'detection-engineering', kind: 'category', scope: 'all' },
    { name: 'Malware Analysis', slug: 'malware-analysis', kind: 'category', scope: 'all' },
    { name: 'Networking', slug: 'networking', kind: 'category', scope: 'all' },
    { name: 'Linux', slug: 'linux', kind: 'category', scope: 'all' },
    { name: 'kerberos', slug: 'kerberos', kind: 'tag', scope: 'all' },
    { name: 'owasp', slug: 'owasp', kind: 'tag', scope: 'all' },
    { name: 'sysmon', slug: 'sysmon', kind: 'tag', scope: 'all' },
    { name: 'enumeration', slug: 'enumeration', kind: 'tag', scope: 'all' }
  ];
  for (const t of taxonomyItems) {
    await Taxonomy.findOneAndUpdate({ slug: t.slug, kind: t.kind }, { $setOnInsert: t }, { upsert: true });
  }

  // Technical Notes
  const notesData = [
    {
      title: 'Kerberos Authentication Flow & Ticket Lifecycle',
      slug: 'kerberos-authentication-flow-ticket-lifecycle',
      summary: 'A structured reference covering AS-REQ/AS-REP, TGTs, TGS requests, SPNs, and common misconfigurations.',
      category: 'Active Directory',
      tags: ['kerberos', 'active-directory', 'authentication'],
      status: 'published',
      readingTimeMinutes: 8,
      author: admin._id,
      publishedAt: new Date('2026-12-05T10:00:00Z'),
      content: `# Kerberos Authentication Flow\n\nKerberos relies on symmetric cryptography and a trusted Key Distribution Center (KDC) to authenticate principals without transmitting plaintext passwords over the wire.\n\n## Core Exchanges\n\n1. **AS-REQ / AS-REP** — The client proves identity to the Authentication Service using a pre-authentication timestamp encrypted with its derived key and receives a Ticket-Granting Ticket (TGT).\n2. **TGS-REQ / TGS-REP** — The client presents the TGT to obtain a Service Ticket (ST) for a specific Service Principal Name (SPN).\n3. **AP-REQ / AP-REP** — The client presents the ST directly to the target service.\n\n## Common Enumeration Checks\n\n\`\`\`bash\n# Enumerate accounts with SPNs configured (authorized lab testing only)\nGet-DomainUser -SPN | Select-Object samaccountname, serviceprincipalname\n\`\`\`\n\n## Defensive Controls\n\n| Control | Purpose |\n| --- | --- |\n| Group Managed Service Accounts (gMSA) | Automated high-entropy password rotation |\n| AES-only Kerberos enforcement | Disable legacy RC4 downgrade paths |\n| Event ID 4769 monitoring | Detect anomalous TGS requests using RC4 (0x17) |\n`
    },
    {
      title: 'Linux Privilege Escalation Methodology',
      slug: 'linux-privilege-escalation-methodology',
      summary: 'Repeatable host enumeration checklist covering sudo rights, SUID binaries, capabilities, cron jobs, and kernel hygiene.',
      category: 'Linux',
      tags: ['linux', 'privilege-escalation', 'enumeration'],
      status: 'published',
      readingTimeMinutes: 10,
      author: admin._id,
      publishedAt: new Date('2026-12-02T10:00:00Z'),
      content: `# Linux Privilege Escalation Methodology\n\nSystematic post-foothold enumeration prevents blind guessing. Start with identity, permissions, running services, and scheduled execution.\n\n## Quick Triage Commands\n\n\`\`\`bash\nid && uname -a\nsudo -l\nfind / -perm -4000 -type f 2>/dev/null\ngetcap -r / 2>/dev/null\n\`\`\`\n\n## Hardening Priorities\n\n- Restrict \`sudo\` entries to exact arguments and avoid wildcard paths.\n- Audit file capabilities regularly alongside SUID bits.\n- Ensure cron scripts and parent directories are owned by root without group/world write bits.\n`
    },
    {
      title: 'HTTP Security Headers & API Hardening Reference',
      slug: 'http-security-headers-api-hardening-reference',
      summary: 'Practical guide to CSP, HSTS, CORS policies, cookie flags, and object-level authorization for modern web APIs.',
      category: 'Web Security',
      tags: ['owasp', 'api', 'headers'],
      status: 'published',
      readingTimeMinutes: 6,
      author: admin._id,
      publishedAt: new Date('2026-11-28T10:00:00Z'),
      content: `# HTTP Security Headers & API Hardening\n\nDefense-in-depth at the HTTP layer reduces blast radius when application bugs occur.\n\n## Essential Headers\n\n\`\`\`nginx\nadd_header X-Content-Type-Options "nosniff" always;\nadd_header X-Frame-Options "DENY" always;\nadd_header Referrer-Policy "strict-origin-when-cross-origin" always;\n\`\`\`\n\n## Broken Object Level Authorization (BOLA)\n\nAlways scope database queries by the authenticated principal rather than trusting client-supplied identifiers alone.\n`
    },
    {
      title: 'Sysmon Configuration Fundamentals for Blue Teams',
      slug: 'sysmon-configuration-fundamentals',
      summary: 'Designing low-noise Sysmon telemetry pipelines covering ProcessCreate, NetworkConnect, and ImageLoad events.',
      category: 'Detection Engineering',
      tags: ['sysmon', 'detection', 'windows'],
      status: 'published',
      readingTimeMinutes: 9,
      author: admin._id,
      publishedAt: new Date('2026-11-20T10:00:00Z'),
      content: `# Sysmon Configuration Fundamentals\n\nEffective detection engineering begins with signal quality. Tuning exclusions is as important as capturing high-risk event IDs.\n\n## High-Value Event IDs\n\n- **Event ID 1** — Process Creation with command-line and parent process hash.\n- **Event ID 3** — Network Connection correlated to executable.\n- **Event ID 10** — Process Access (essential for LSASS memory access telemetry).\n- **Event ID 22** — DNS Query telemetry.\n`
    }
  ];

  const createdNotes = [];
  for (const n of notesData) {
    const doc = await Note.findOneAndUpdate({ slug: n.slug }, { $setOnInsert: n }, { upsert: true, new: true });
    createdNotes.push(doc);
  }

  // Articles ("Latest from the Lab" — matching the reference aesthetic!)
  const articlesData = [
    {
      title: 'From User to Domain Admin: An Active Directory Attack Chain',
      slug: 'from-user-to-domain-admin-active-directory-attack-chain',
      summary:
        'A complete walkthrough of an AD attack chain, covering initial access, enumeration, privilege escalation and domain domination.',
      category: 'Active Directory',
      subcategory: 'Attack Chain',
      tags: ['active-directory', 'kerberos', 'enumeration'],
      coverImage: '/images/article-architecture.jpg',
      featured: true,
      status: 'published',
      readingTimeMinutes: 14,
      author: admin._id,
      authorName: 'Vishnu Hidesh',
      authorAvatar: '/images/vishnu.png',
      publishedAt: new Date('2026-12-18T09:00:00Z'),
      content: `# From User to Domain Admin: An Active Directory Attack Chain\n\nUnderstanding full attack paths helps defenders break chains before impact rather than chasing isolated alerts.\n\n## Phase 1 — Identity & BloodHound Graph Mapping\n\nOnce an initial foothold exists inside an authorized lab domain, attackers rarely rely on zero-days. Misconfigured ACLs, unconstrained delegation, and stale service accounts form reliable escalation edges.\n\n## Phase 2 — Credential Hygiene & Kerberoasting\n\nAccounts with registered SPNs using weak passwords allow offline ticket cracking without generating interactive logon noise.\n\n\`\`\`bash\n# Monitor Event ID 4769 anomalies in lab SIEM\nticket_encryption_type == "0x17" AND service_name != "krbtgt"\n\`\`\`\n\n## Phase 3 — Defensive Chokepoints\n\n- Enforce tiered administration models separating workstation and domain controller credentials.\n- Rotate service account secrets using gMSAs.\n- Alert on unexpected DCSync replication rights changes (Event ID 4662).\n`
    },
    {
      title: 'Analyzing a Suspicious Binary — Malware Analysis',
      slug: 'analyzing-a-suspicious-binary-malware-analysis',
      summary:
        'Static triage, PE header inspection, string extraction, and safe sandbox behavioral observation of an unknown executable.',
      category: 'Malware Analysis',
      subcategory: 'Reverse Engineering',
      tags: ['malware', 'reverse-engineering', 'triage'],
      coverImage: '/images/article-binary.jpg',
      featured: false,
      status: 'published',
      readingTimeMinutes: 11,
      author: admin._id,
      authorName: 'Vishnu Hidesh',
      publishedAt: new Date('2026-12-14T09:00:00Z'),
      content: `# Analyzing a Suspicious Binary\n\nAlways conduct dynamic analysis inside an isolated, snapshotted laboratory VM with simulated network services.\n\n## Static Triage Checklist\n\n1. Compute SHA-256 hash and file entropy to spot packing.\n2. Inspect PE sections, compile timestamps, and import address tables.\n3. Extract ASCII/UTF-16 strings for C2 clues, mutex names, and registry paths.\n`
    },
    {
      title: 'API Vulnerability Lab — OWASP Top 10',
      slug: 'api-vulnerability-lab-owasp-top-10',
      summary:
        'Walking through broken object-level authorization, mass assignment, and excessive data exposure in modern REST APIs.',
      category: 'Web Security',
      subcategory: 'OWASP',
      tags: ['owasp', 'api', 'web-security'],
      coverImage: '/images/article-lockkey.jpg',
      featured: false,
      status: 'published',
      readingTimeMinutes: 10,
      author: admin._id,
      authorName: 'Vishnu Hidesh',
      publishedAt: new Date('2026-12-09T09:00:00Z'),
      content: `# API Vulnerability Lab — OWASP Top 10\n\nAPIs expose business logic directly. Authentication verifies *who* you are; authorization verifies *what* you may touch.\n\n## Key Findings in Review\n\n- **API1: BOLA** — Missing tenant/owner predicate on resource lookup.\n- **API3: Property-Level Authorization** — Whitelist request schemas strictly using Zod or Joi.\n`
    },
    {
      title: 'Understanding Kerberos Authentication',
      slug: 'understanding-kerberos-authentication',
      summary:
        'Dissecting KDC exchanges, encryption types, PAC validation, and how modern Windows networks prove identity.',
      category: 'Networking',
      subcategory: 'Fundamentals',
      tags: ['kerberos', 'networking', 'active-directory'],
      coverImage: '/images/article-network.jpg',
      featured: false,
      status: 'published',
      readingTimeMinutes: 8,
      author: admin._id,
      authorName: 'Vishnu Hidesh',
      publishedAt: new Date('2026-12-05T09:00:00Z'),
      content: `# Understanding Kerberos Authentication\n\nA clear visual walkthrough of why Kerberos was designed, how tickets replace repeated password prompts, and where ticket attacks emerge.\n`
    }
  ];

  const createdArticles = [];
  for (const a of articlesData) {
    const doc = await Article.findOneAndUpdate({ slug: a.slug }, { $setOnInsert: a }, { upsert: true, new: true });
    createdArticles.push(doc);
  }

  // Research
  const researchData = [
    {
      title: 'Detecting Anomalous Kerberos TGS Patterns with Sigma',
      slug: 'detecting-anomalous-kerberos-tgs-patterns-sigma',
      type: 'Detection Research',
      summary: 'Evaluating false-positive rates across RC4 downgrade heuristics and high-velocity service ticket requests in lab environments.',
      category: 'Detection Engineering',
      tags: ['kerberos', 'sigma', 'detection'],
      severity: 'high',
      featured: true,
      status: 'published',
      readingTimeMinutes: 12,
      author: admin._id,
      publishedAt: new Date('2026-12-10T09:00:00Z'),
      content: `# Detecting Anomalous Kerberos TGS Patterns\n\nThis research writeup compares encryption-type alerting with behavioral baseline counts per source host.\n\n## Key Rule Fragment\n\n\`\`\`yaml\ntitle: Potential Kerberoasting Activity (RC4 TGS)\nstatus: experimental\nlogsource:\n  product: windows\n  service: security\ndetection:\n  selection:\n    EventID: 4769\n    TicketEncryptionType: '0x17'\n  condition: selection\n\`\`\`\n`
    },
    {
      title: 'Investigating Living-off-the-Land Execution Chains on Linux',
      slug: 'investigating-lolbins-linux-execution-chains',
      type: 'Technical Investigation',
      summary: 'Telemetry gaps between auditd, eBPF sensors, and standard syslog when administrators and adversaries reuse native binaries.',
      category: 'Linux',
      tags: ['linux', 'forensics', 'ebpf'],
      severity: 'medium',
      featured: false,
      status: 'published',
      readingTimeMinutes: 9,
      author: admin._id,
      publishedAt: new Date('2026-11-30T09:00:00Z'),
      content: `# Investigating LOLBins on Linux\n\nCapturing parent-child execution trees alongside TTY context drastically improves analyst triage speed.\n`
    }
  ];
  for (const r of researchData) {
    await Research.findOneAndUpdate({ slug: r.slug }, { $setOnInsert: r }, { upsert: true });
  }

  // Labs
  const labsData = [
    {
      name: 'Active Directory Enumeration Basics',
      slug: 'active-directory-enumeration-basics',
      description: 'Map domain trusts, users, groups, SPNs, and ACL relationships in a guided enterprise Active Directory scenario.',
      overview: 'Practice structured AD discovery methodology before attempting any privilege escalation path.',
      category: 'Active Directory',
      difficulty: 'Intermediate',
      estimatedMinutes: 60,
      prerequisites: ['Basic Windows administration', 'Networking fundamentals (DNS, LDAP, Kerberos)'],
      learningObjectives: ['Enumerate SPN-enabled accounts', 'Identify delegated permissions', 'Document remediation priorities'],
      tags: ['active-directory', 'kerberos', 'enumeration'],
      featured: true,
      status: 'published',
      publishedAt: new Date('2026-12-12T09:00:00Z'),
      runtimeSpec: { mode: 'container-planned', ttlMinutes: 60, networkProfile: 'isolated-none' },
      tasks: [
        {
          order: 1,
          title: 'Identify Domain Controllers via DNS SRV Records',
          instructions: 'Review the DNS SRV record query pattern (`_ldap._tcp.dc._msdcs.<domain>`) and record why SRV lookups reveal KDC infrastructure.',
          hint: 'Use `nslookup -type=SRV _ldap._tcp.dc._msdcs.lab.local` in an authorized environment.',
          validationType: 'acknowledgement',
          points: 20
        },
        {
          order: 2,
          title: 'Locate Kerberoastable Service Accounts',
          instructions: 'Explain which LDAP attribute indicates a user account is eligible for a Service Ticket request.',
          hint: 'The attribute holds the service class and host mapping (3-letter acronym).',
          validationType: 'acknowledgement',
          points: 30
        },
        {
          order: 3,
          title: 'Propose Two High-Impact Defenses',
          instructions: 'Document how gMSAs and AES-only Kerberos enforcement mitigate offline password cracking risks.',
          hint: 'Consider password entropy and encryption downgrade resistance.',
          validationType: 'acknowledgement',
          points: 25
        }
      ]
    },
    {
      name: 'REST API Authorization Audit',
      slug: 'rest-api-authorization-audit',
      description: 'Audit sample REST endpoints for broken object-level authorization, mass assignment, and verbose error handling.',
      category: 'Web Application Security',
      difficulty: 'Beginner',
      estimatedMinutes: 45,
      prerequisites: ['HTTP methods and JSON basics'],
      learningObjectives: ['Spot missing ownership checks', 'Enforce strict schema validation', 'Verify least-privilege responses'],
      tags: ['owasp', 'api', 'web-security'],
      featured: true,
      status: 'published',
      publishedAt: new Date('2026-12-08T09:00:00Z'),
      tasks: [
        {
          order: 1,
          title: 'Trace Authenticated Object Lookups',
          instructions: 'Inspect how route handlers query MongoDB documents by ID and confirm whether `userId` scoping is enforced.',
          hint: 'Compare `Model.findById(req.params.id)` vs `Model.findOne({ _id: req.params.id, userId: req.user._id })`.',
          validationType: 'acknowledgement',
          points: 25
        },
        {
          order: 2,
          title: 'Verify Allowlisted Input Schemas',
          instructions: 'Check how Zod strips unexpected properties such as `role: "admin"` during user profile updates.',
          hint: 'Ensure role changes live strictly behind admin-only routes.',
          validationType: 'acknowledgement',
          points: 25
        }
      ]
    },
    {
      name: 'Linux Privilege Escalation Triage',
      slug: 'linux-privilege-escalation-triage',
      description: 'Walk through host enumeration artifacts to uncover misconfigured sudo rules, SUID binaries, and writable cron jobs.',
      category: 'Privilege Escalation',
      difficulty: 'Intermediate',
      estimatedMinutes: 50,
      prerequisites: ['Comfortable with Linux shell'],
      learningObjectives: ['Triage sudo policies safely', 'Identify dangerous file capabilities', 'Prioritize remediation steps'],
      tags: ['linux', 'privilege-escalation'],
      featured: true,
      status: 'published',
      publishedAt: new Date('2026-12-01T09:00:00Z'),
      tasks: [
        {
          order: 1,
          title: 'Enumerate Elevated Sudo Entries',
          instructions: 'Analyze sample `sudo -l` output and identify wildcard path abuses.',
          hint: 'Watch for `NOPASSWD` entries granting interpreters or editors.',
          validationType: 'acknowledgement',
          points: 30
        }
      ]
    },
    {
      name: 'Sysmon Detection Engineering Workshop',
      slug: 'sysmon-detection-engineering-workshop',
      description: 'Draft, test, and tune detection logic against simulated Windows process-creation and network telemetry.',
      category: 'Detection Engineering',
      difficulty: 'Advanced',
      estimatedMinutes: 75,
      prerequisites: ['Windows Event Log familiarity'],
      learningObjectives: ['Correlate Event ID 1 and 3', 'Reduce benign analyst noise', 'Map detections to ATT&CK techniques'],
      tags: ['sysmon', 'detection'],
      featured: false,
      status: 'published',
      publishedAt: new Date('2026-11-22T09:00:00Z'),
      tasks: [
        {
          order: 1,
          title: 'Correlate Suspicious Child Processes',
          instructions: 'Identify Office or script-host parent processes spawning network-capable utilities.',
          hint: 'Review `ParentImage` alongside `CommandLine` arguments.',
          validationType: 'acknowledgement',
          points: 40
        }
      ]
    }
  ];

  const createdLabs = [];
  for (const l of labsData) {
    const doc = await Lab.findOneAndUpdate({ slug: l.slug }, { $setOnInsert: l }, { upsert: true, new: true });
    createdLabs.push(doc);
  }

  // Learning Paths
  const pathData = [
    {
      title: 'Foundations of Active Directory Security',
      slug: 'foundations-of-active-directory-security',
      description: 'Move systematically from Kerberos fundamentals and enumeration to attack-chain analysis and detection engineering.',
      difficulty: 'Intermediate',
      category: 'Active Directory',
      estimatedHours: 8,
      featured: true,
      status: 'published',
      publishedAt: new Date('2026-12-15T09:00:00Z'),
      modules: [
        {
          order: 1,
          title: 'Kerberos & Identity Fundamentals',
          description: 'Master KDC ticket exchanges, SPNs, and encryption types.',
          estimatedMinutes: 60,
          noteIds: createdNotes[0] ? [createdNotes[0]._id] : [],
          articleIds: createdArticles[3] ? [createdArticles[3]._id] : [],
          labIds: [],
          assessment: [
            {
              prompt: 'Which Kerberos exchange grants a Service Ticket (ST) for a target SPN?',
              options: ['AS-REQ / AS-REP', 'TGS-REQ / TGS-REP', 'LDAP Bind', 'NTLM Challenge'],
              correctOptionIndex: 1,
              explanation: 'After obtaining a TGT in the AS exchange, the client submits a TGS-REQ to request a Service Ticket.'
            },
            {
              prompt: 'Which Windows Security Event ID corresponds to a Kerberos Service Ticket request?',
              options: ['4624', '4768', '4769', '4688'],
              correctOptionIndex: 2,
              explanation: 'Event ID 4769 logs Kerberos Service Ticket (TGS) requests, including TicketEncryptionType.'
            }
          ]
        },
        {
          order: 2,
          title: 'Enumeration & Attack Chain Lab',
          description: 'Apply structured reconnaissance and trace how misconfigurations chain together.',
          estimatedMinutes: 90,
          noteIds: [],
          articleIds: createdArticles[0] ? [createdArticles[0]._id] : [],
          labIds: createdLabs[0] ? [createdLabs[0]._id] : [],
          assessment: []
        }
      ]
    },
    {
      title: 'Web & API Security Essentials',
      slug: 'web-and-api-security-essentials',
      description: 'Understand OWASP API risks, authentication vs authorization boundaries, and secure HTTP hardening.',
      difficulty: 'Beginner',
      category: 'Web Security',
      estimatedHours: 6,
      featured: true,
      status: 'published',
      publishedAt: new Date('2026-12-06T09:00:00Z'),
      modules: [
        {
          order: 1,
          title: 'HTTP Hardening & Authorization Models',
          description: 'Core headers, strict input validation, and ownership scoping.',
          estimatedMinutes: 45,
          noteIds: createdNotes[2] ? [createdNotes[2]._id] : [],
          articleIds: createdArticles[2] ? [createdArticles[2]._id] : [],
          labIds: createdLabs[1] ? [createdLabs[1]._id] : [],
          assessment: []
        }
      ]
    }
  ];

  for (const p of pathData) {
    await LearningPath.findOneAndUpdate({ slug: p.slug }, { $setOnInsert: p }, { upsert: true });
  }

  logger.info('Development seed completed successfully.');
  logger.info('Local dev admin: admin@vishnuhidesh.local / DevAdmin#2026');
  logger.info('Local dev learner: learner@vishnuhidesh.local / DevLearner#2026');
  await disconnectDatabase();
}

seedDev().catch((err) => {
  logger.error('Development seed failed', { error: err.message });
  process.exit(1);
});
