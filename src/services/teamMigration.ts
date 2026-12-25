import type { BackupData } from '../types'
import { createProject, copyIssueIn, listProjects, uploadScreenshot, TeamApiError } from './teamApi'

export interface MigrationResult {
  /** Projects created in the team (projects with the same name are reused). */
  projects: number
  issues: number
  screenshots: number
  /** Screenshots that could not be copied (too large or damaged); their issues were. */
  failedScreenshots: number
  /** GitHub issues that were already in the team and were left as they are. */
  alreadyThere: number
}

function parseDataUrl(dataUrl: string): { base64: string; mimeType: string } | null {
  const match = dataUrl.match(/^data:([^;]+);base64,(.*)$/)
  if (!match) return null
  return { mimeType: match[1], base64: match[2] }
}

/** Keep one Local project and the issue screenshots that belong to it. */
export function selectProjectBackup(backup: BackupData, projectId: string): BackupData {
  const issues = backup.issues.filter(issue => issue.projectId === projectId)
  const screenshotIds = new Set(
    issues.flatMap(issue =>
      issue.screenshotIds?.length
        ? issue.screenshotIds
        : issue.screenshotId
          ? [issue.screenshotId]
          : [],
    ),
  )

  return {
    ...backup,
    projects: backup.projects.filter(project => project.id === projectId),
    issues,
    screenshots: backup.screenshots.filter(screenshot => screenshotIds.has(screenshot.id)),
  }
}

/**
 * Copy Local data (read straight from this browser, or from a backup file)
 * into a team workspace.
 *
 * It only adds to the team. Local data is never changed or deleted. Projects
 * are matched by name, so a project that already exists in the team is reused
 * instead of duplicated. Issues keep their type, completed/open status and
 * GitHub link; a GitHub issue that is already in the team isn't copied again.
 */
export async function migrateBackupToTeam(
  backup: BackupData,
  teamId: string,
  onProgress?: (message: string) => void
): Promise<MigrationResult> {
  const byName = new Map((await listProjects(teamId)).map(p => [p.name.trim().toLowerCase(), p.id]))
  const projectMap = new Map<string, string>()
  let projectsCreated = 0

  for (const p of backup.projects) {
    const key = p.name.trim().toLowerCase()
    let id = byName.get(key)
    if (!id) {
      onProgress?.(`Creating project “${p.name}”…`)
      id = (await createProject(teamId, p.name, p.color, p.description || undefined)).id
      byName.set(key, id)
      projectsCreated++
    }
    projectMap.set(p.id, id)
  }

  const screenshotById = new Map(backup.screenshots.map(s => [s.id, s]))
  let issueCount = 0
  let screenshotCount = 0
  let alreadyThere = 0
  let failedScreenshots = 0

  for (const issue of backup.issues) {
    // Trash is a recovery area, not an active list. Keep it in the Local
    // backup but do not turn deleted issues into live Team issues.
    if (issue.deletedAt) continue
    onProgress?.(`Copying “${issue.title}”…`)
    const projectId = issue.projectId ? projectMap.get(issue.projectId) ?? null : null
    const { issue: created, existing } = await copyIssueIn(teamId, {
      title: issue.title,
      description: issue.description,
      type: issue.type,
      customType: issue.customType,
      status: issue.status,
      priority: issue.priority || 'medium',
      severity: issue.severity || null,
      details: issue.details || {},
      projectId,
      githubUrl: issue.githubUrl,
      githubNumber: issue.githubNumber,
      fixReferences: issue.fixReferences,
    })
    if (existing) {
      alreadyThere++
      continue
    }
    issueCount++

    const ids =
      issue.screenshotIds && issue.screenshotIds.length > 0
        ? issue.screenshotIds
        : issue.screenshotId
          ? [issue.screenshotId]
          : []
    for (const sid of ids) {
      const shot = screenshotById.get(sid)
      if (!shot) continue
      const parsed = parseDataUrl(shot.dataUrl)
      if (!parsed) continue
      try {
        await uploadScreenshot(created.id, parsed.base64, parsed.mimeType, shot.filename)
        screenshotCount++
      } catch (err) {
        // One refused image must not stop the rest. Anything else (signed
        // out, server gone) would fail for every issue, so stop there.
        if (!(err instanceof TeamApiError) || ![400, 413].includes(err.status)) throw err
        failedScreenshots++
      }
    }
  }

  return { projects: projectsCreated, issues: issueCount, screenshots: screenshotCount, failedScreenshots, alreadyThere }
}
