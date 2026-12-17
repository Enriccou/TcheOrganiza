import { DomainError } from '../../domain/errors'
import { type AppearanceChanges, setDataFolder, updateAppearance } from '../../domain/settings'
import type { Dependencies } from '../ports/repositories'

export interface UpdateAppearance { changes: AppearanceChanges }
export interface ChangeDataFolder { path: string }
export interface ChangeDataFolderResult { copied: boolean }

export const updateAppearanceHandler = (d: Dependencies) => async (cmd: UpdateAppearance): Promise<void> => {
  const current = await d.settings.get()
  await d.settings.save(updateAppearance(current, cmd.changes))
}

/**
 * Regra: se a pasta nova ainda não tem dados, copiamos os atuais para ela (nada se perde).
 * Se já tem dados do TcheOrganiza, ela é usada como está e nada é sobrescrito.
 */
export const changeDataFolderHandler = (d: Dependencies) => async (cmd: ChangeDataFolder): Promise<ChangeDataFolderResult> => {
  const current = await d.settings.get()
  const next = setDataFolder(current, cmd.path)
  const same = (a: string, b: string) => a.replace(/[\\/]+$/, '').toLowerCase() === b.replace(/[\\/]+$/, '').toLowerCase()
  if (same(next.dataFolder!, d.dataFolder.currentPath())) {
    throw new DomainError('Essa já é a pasta de dados atual.')
  }
  const alreadyHasData = await d.dataFolder.hasData(next.dataFolder!)
  if (!alreadyHasData) await d.dataFolder.copyTo(next.dataFolder!)
  await d.settings.save(next)
  return { copied: !alreadyHasData }
}
