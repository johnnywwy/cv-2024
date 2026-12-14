// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import source from '../src/data/resume.json'
import { resumeSchema } from '../src/types/resume'
import { createVariant, createWorkspace, parseWorkspaceBackup } from '../src/types/workspace'
import { projectResume, variantFilename } from '../src/lib/targeting'
import { buildTargetPrompt } from '../src/lib/targetPrompt'
import { exportMarkdown } from '../src/lib/markdown'
import { mergeShsopWorkHistory } from '../src/types/resume'

describe('targeted resumes', () => {
  it('merges legacy two SHSOP employment records and preserves the new 4-project AI resume', () => {
    const current = mergeShsopWorkHistory(resumeSchema.parse(source))
    expect(current.work.map((job) => job.title)).toEqual([
      '中软国际 / 珠海爱蒲京软件',
      '广州华夏汇海科技有限公司',
    ])
    expect(current.work[0].subtitle).toBe('AI 应用开发工程师')
    expect(current.work[0].period).toBe('2024 年 10 月 ~ 2026 年 10 月')
    expect(current.work[0].projects).toHaveLength(5)
    expect(current.work[0].projects[1].description).toContain('LangGraph')
    expect(source.work).toHaveLength(2)

    const legacy = resumeSchema.parse(structuredClone(source))
    legacy.work = [
      {
        id: 'job-chinasoft',
        title: '中软国际',
        subtitle: '',
        period: '2025 年 12 月 ~ 2026 年 9 月',
        description: '',
        projects: [
          {
            id: 'p-clinical',
            title: 'SHSOP',
            subtitle: '',
            period: '2025.12 ~ 2026.09',
            tags: 'React, TypeScript',
            description: '**工作内容**\n\n旧内容\n\n**项目亮点**\n\n旧亮点',
            url: '',
          },
        ],
      },
      {
        id: 'job-zhuhai',
        title: '珠海爱蒲京软件',
        subtitle: '',
        period: '2024 年 10 月 ~ 2025 年 12 月',
        description: '',
        projects: [
          {
            id: 'p-health',
            title: 'SHSOP',
            subtitle: '',
            period: '',
            tags: 'Nest.js, Redis',
            description: '旧项目',
            url: '',
          },
        ],
      },
      legacy.work[1],
    ]
    const merged = mergeShsopWorkHistory(legacy)
    expect(merged.work.map((job) => job.title)).toEqual([
      '中软国际 / 珠海爱蒲京软件',
      '广州华夏汇海科技有限公司',
    ])
    expect(merged.work[0].projects).toHaveLength(1)
    expect(merged.work[0].projects[0].period).toBe('')
    expect(merged.work[0].projects[0].tags).toContain('React')
  })
  it('round-trips full strategy and independent resumes, and accepts legacy backups', () => {
    const workspace = createWorkspace(resumeSchema.parse(source))
    const target = createVariant(workspace.variants[0].resume, 'target', '目标公司', '前端岗位')
    target.jobDescription = 'React 和医疗业务经验'
    target.focus = '复杂表单'
    target.decision = 'prepare'
    target.hiddenEntryIds = [source.projects[0].id]
    workspace.variants.push(target)
    workspace.activeId = target.id
    expect(parseWorkspaceBackup(JSON.stringify(workspace))).toEqual(workspace)
    expect(parseWorkspaceBackup(JSON.stringify(source)).variants[0].resume).toEqual(
      mergeShsopWorkHistory(resumeSchema.parse(source)),
    )
  })
  it('rejects duplicate version IDs, missing active versions and multiple base resumes', () => {
    const workspace = createWorkspace(resumeSchema.parse(source))
    expect(() =>
      parseWorkspaceBackup(JSON.stringify({ ...workspace, activeId: 'missing' })),
    ).toThrow()
    expect(() =>
      parseWorkspaceBackup(
        JSON.stringify({ ...workspace, variants: [workspace.variants[0], workspace.variants[0]] }),
      ),
    ).toThrow()
    expect(() =>
      parseWorkspaceBackup(
        JSON.stringify({ ...workspace, variants: [{ ...workspace.variants[0], kind: 'target' }] }),
      ),
    ).toThrow()
  })
  it('uses the same selection for preview and export without deleting editable content', () => {
    const target = createVariant(resumeSchema.parse(source), 'target', '甲', '前端')
    target.hiddenEntryIds = [
      ...source.projects.map((project) => project.id),
      source.work[0].projects[0].id,
      source.work[1].id,
    ]
    const output = projectResume(target)
    expect(output.projects).toHaveLength(0)
    expect(output.work).toHaveLength(1)
    expect(output.work[0].projects).toHaveLength(4)
    expect(exportMarkdown(output)).not.toContain('校园运动教学管理平台')
    expect(exportMarkdown(output)).not.toContain('广州华夏汇海科技有限公司')
    expect(target.resume).toEqual(source)
    target.hiddenEntryIds = []
    expect(projectResume(target)).toEqual(source)
    expect(variantFilename(target)).toContain('甲 · 前端')
    expect(variantFilename(createWorkspace(resumeSchema.parse(source)).variants[0])).toBe(
      'AI应用开发-5年-吴文宇',
    )
  })
  it('prepares evidence-based AI input without basic contact details or invented scores', () => {
    const target = createVariant(resumeSchema.parse(source), 'target', '目标公司', 'AI 应用开发岗位')
    target.jobDescription = '擅长 LangGraph 与 RAG 系统落地'
    const prompt = buildTargetPrompt(target)
    expect(prompt).toContain(target.jobDescription)
    expect(prompt).toContain('LangGraph')
    expect(prompt).not.toContain(source.profile.email)
    expect(prompt).not.toContain(source.profile.phone)
    expect(prompt).not.toContain(source.profile.name)
    expect(prompt).toContain('不能编造')
    expect(prompt).toContain('待确认问题')
  })
})
