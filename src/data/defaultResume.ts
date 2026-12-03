import avatar from '../assets/wwy.jpg'
import { mergeShsopWorkHistory, resumeSchema, type ResumeDocument } from '../types/resume'
import { normalizePhoto } from '../lib/files'
import {
  getPublishedResumeSource,
  resolveResumePreset,
  type ResumePreset,
} from './presets'

/** Seed only on first use or an explicit reset; never overwrite a saved draft. */
export function createDefaultResume(preset: ResumePreset = resolveResumePreset()): ResumeDocument {
  return mergeShsopWorkHistory(
    resumeSchema.parse(structuredClone(getPublishedResumeSource(preset))),
  )
}
export async function loadDefaultResume(
  preset: ResumePreset = resolveResumePreset(),
): Promise<ResumeDocument> {
  const resume = createDefaultResume(preset)
  const response = await fetch(avatar)
  if (!response.ok) throw new Error('默认头像读取失败，请重试。')
  resume.profile.avatar = await normalizePhoto(await response.blob())
  return resume
}
