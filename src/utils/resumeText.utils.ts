/**
 * Resume Text Formatter
 * Converts resume data into a clean, indented plain-text resume
 * suitable for pasting into job applications, emails, or text fields.
 */

import type { ResumeData } from '@allsetlabs/forge/lib/generateResume';

const LINE_WIDTH = 80;
const INDENT = '    ';
const BULLET = '•';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2025-12" → "Dec 2025", "present" → "Present" */
function formatDate(value?: string): string {
  if (!value) return '';
  if (value.toLowerCase() === 'present') return 'Present';
  const [year, month] = value.split('-');
  const monthIndex = Number(month) - 1;
  return MONTHS[monthIndex] ? `${MONTHS[monthIndex]} ${year}` : year;
}

function formatRange(start?: string, end?: string): string {
  return [formatDate(start), formatDate(end)].filter(Boolean).join(' – ');
}

/** Word-wrap text, prefixing the first line and hanging-indenting the rest. */
function wrap(text: string, firstPrefix = '', restPrefix = firstPrefix): string {
  const lines: string[] = [];
  let current = firstPrefix;
  let prefixOnly = true;
  for (const word of text.trim().split(/\s+/)) {
    if (!prefixOnly && current.length + 1 + word.length > LINE_WIDTH) {
      lines.push(current);
      current = restPrefix + word;
    } else {
      current += (prefixOnly ? '' : ' ') + word;
    }
    prefixOnly = false;
  }
  lines.push(current);
  return lines.join('\n');
}

function sectionHeader(title: string): string {
  return `${title.toUpperCase()}\n${'─'.repeat(LINE_WIDTH)}`;
}

/** Two-column line: left text, right text aligned to LINE_WIDTH. */
function justify(left: string, right: string): string {
  const gap = LINE_WIDTH - left.length - right.length;
  return gap >= 2 ? `${left}${' '.repeat(gap)}${right}` : `${left}  |  ${right}`;
}

export function formatResumeAsText(data: ResumeData): string {
  const blocks: string[] = [];

  // Header
  const name = `${data.firstName ?? ''} ${data.lastName ?? ''}`.trim().toUpperCase();
  const contact = [data.preferredLocations?.[0], data.phone, data.email].filter(Boolean).join('  |  ');
  const links = [
    data.linkedin && `LinkedIn: ${data.linkedin}`,
    data.github && `GitHub: ${data.github}`,
    data.website && `Portfolio: ${data.website}`,
  ].filter(Boolean) as string[];
  blocks.push([name, contact, ...links, data.visaStatus && `Work Authorization: ${data.visaStatus}`]
    .filter(Boolean)
    .join('\n'));

  // Summary
  if (data.summary) {
    blocks.push(`${sectionHeader('Professional Summary')}\n${wrap(data.summary)}`);
  }

  // Skills
  const skillEntries = Object.entries(data.skills ?? {}).filter(([, list]) => list.length > 0);
  if (skillEntries.length) {
    const labelWidth = Math.max(...skillEntries.map(([label]) => label.length)) + 2;
    const rows = skillEntries.map(([label, list]) => {
      const prefix = `${INDENT}${`${label}:`.padEnd(labelWidth)}`;
      return wrap(list.join(', '), prefix, ' '.repeat(prefix.length));
    });
    blocks.push(`${sectionHeader('Technical Skills')}\n${rows.join('\n')}`);
  }

  // Experience
  if (data.experience?.length) {
    const jobs = data.experience.map((job) => {
      const lines = [
        justify(job.position ?? '', formatRange(job.startDate, job.endDate)),
        `${job.company ?? ''}${job.location ? `  ·  ${job.location}` : ''}`,
      ];
      if (job.companyDescription) lines.push(wrap(job.companyDescription, INDENT));
      for (const item of job.achievements ?? []) {
        lines.push(wrap(item, `${INDENT}${BULLET} `, `${INDENT}  `));
      }
      return lines.join('\n');
    });
    blocks.push(`${sectionHeader('Professional Experience')}\n${jobs.join('\n\n')}`);
  }

  // Education
  if (data.education?.length) {
    const schools = data.education.map((edu) =>
      justify(`${edu.degree ?? ''}${edu.institution ? `, ${edu.institution}` : ''}`, formatRange(edu.startDate, edu.endDate)),
    );
    blocks.push(`${sectionHeader('Education')}\n${schools.join('\n')}`);
  }

  return `${blocks.join('\n\n\n')}\n`;
}
