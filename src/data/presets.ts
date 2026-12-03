import aiSource from './resume.json'
import fullstackSource from './resume.fullstack.json'

export type ResumePreset = 'ai' | 'fullstack'

export function resolveResumePreset(
  search = typeof window !== 'undefined' ? window.location.search : '',
): ResumePreset {
  const value = new URLSearchParams(search).get('v')?.trim().toLowerCase()
  return value === 'fullstack' ? 'fullstack' : 'ai'
}

export function getPublishedResumeSource(preset: ResumePreset = resolveResumePreset()) {
  return preset === 'fullstack' ? fullstackSource : aiSource
}
