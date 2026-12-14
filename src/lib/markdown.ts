import { Marked } from 'marked'
import DOMPurify from 'dompurify'
import type { ResumeDocument, Project } from '../types/resume'

const parser = new Marked({ gfm: true, breaks: true, renderer: { html: () => '' } })
const highlightTerms = ['React']
const highlightPattern = new RegExp(
  `(${highlightTerms.map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`,
  'g',
)
function addHighlights(html: string): string {
  const withExplicitMarks = html.replace(/==([^=\n]+)==/g, '<mark>$1</mark>')
  return withExplicitMarks.replace(highlightPattern, '<mark>$1</mark>')
}
export function renderMarkdown(markdown: string, highlight = true): string {
  const html = parser.parse(markdown, { async: false })
  return DOMPurify.sanitize(highlight ? addHighlights(html) : html, {
    ALLOWED_TAGS: [
      'p',
      'br',
      'strong',
      'mark',
      'em',
      's',
      'h1',
      'h2',
      'h3',
      'h4',
      'h5',
      'h6',
      'ul',
      'ol',
      'li',
      'blockquote',
      'a',
      'code',
      'pre',
      'hr',
    ],
    ALLOWED_ATTR: ['href', 'title', 'start'],
  })
}
export function safeUrl(value: string): string | undefined {
  try {
    const url = new URL(value)
    return ['https:', 'http:', 'mailto:', 'tel:'].includes(url.protocol) ? url.href : undefined
  } catch {
    return undefined
  }
}
const escape = (value: string) => value.replace(/[\\`*_{}[\]<>#!|]/g, '\\$&').replace(/\n/g, ' ')
function projectMarkdown(project: Project, level: number): string {
  return [
    `${'#'.repeat(level)} ${escape(project.title)}`,
    [project.subtitle, project.period].filter(Boolean).map(escape).join(' · '),
    project.tags ? `技术栈：${escape(project.tags)}` : '',
    safeUrl(project.url) ? `[项目链接](<${safeUrl(project.url)}>)` : '',
    project.description,
  ]
    .filter(Boolean)
    .join('\n\n')
}
export function exportMarkdown(resume: ResumeDocument): string {
  const p = resume.profile
  return (
    [
      `# ${escape(p.name)}`,
      [
        p.gender,
        p.age && (/^\d+$/.test(p.age.trim()) ? `${p.age.trim()}岁` : p.age.trim()),
        p.role,
        p.location,
      ]
        .filter(Boolean)
        .map(escape)
        .join(' | '),
      [
        p.phone && `手机：${p.phone}`,
        p.email && `邮箱：${p.email}`,
        p.wechat && `微信：${p.wechat}`,
      ]
        .filter(Boolean)
        .map(escape)
        .join(' | '),
      resume.skills ? '## 专业技能' : '',
      resume.skills,
      resume.work.length ? '## 工作经历' : '',
      ...resume.work.map((job) =>
        [
          `### ${escape(job.title)}`,
          [job.subtitle, job.period].filter(Boolean).map(escape).join(' · '),
          job.description,
          ...job.projects.map((p) => projectMarkdown(p, 4)),
        ]
          .filter(Boolean)
          .join('\n\n'),
      ),
      resume.projects.length ? '## 个人项目' : '',
      ...resume.projects.map((p) => projectMarkdown(p, 3)),
      resume.education.length ? '## 学历' : '',
      ...resume.education.map((e) =>
        [
          `### ${escape(e.title)}`,
          [e.subtitle, e.period].filter(Boolean).map(escape).join(' · '),
          e.description,
        ]
          .filter(Boolean)
          .join('\n\n'),
      ),
    ]
      .filter(Boolean)
      .join('\n\n') + '\n'
  )
}
