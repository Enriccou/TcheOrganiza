import { describe, expect, it } from 'vitest'
import { DomainError } from '../src/domain/errors'
import { FONT_FAMILIES, logoVariantFor, normalizeSettings } from '../src/domain/settings'
import { TestPlatform, createTestApp } from './helpers'

describe('aparência', () => {
  it('começa no tema escuro, fonte padrão e tamanho 14', async () => {
    const { app } = await createTestApp()
    const { settings } = await app.queries.getSettings()
    expect(settings).toEqual({ theme: 'dark', fontFamily: 'segoe', fontSize: 14, dataFolder: null })
  })

  it('troca tema, fonte e tamanho e guarda no arquivo de configurações', async () => {
    const { app, platform } = await createTestApp()
    await app.commands.updateAppearance({ changes: { theme: 'light', fontFamily: 'georgia', fontSize: 17 } })
    const { settings } = await app.queries.getSettings()
    expect(settings).toMatchObject({ theme: 'light', fontFamily: 'georgia', fontSize: 17 })
    expect(JSON.parse(platform.configStore.files.get('settings.json')!).theme).toBe('light')
  })

  it('oferece exatamente 5 fontes', () => {
    expect(FONT_FAMILIES).toHaveLength(5)
  })

  it('recusa valores inválidos', async () => {
    const { app } = await createTestApp()
    await expect(app.commands.updateAppearance({ changes: { fontSize: 99 } })).rejects.toBeInstanceOf(DomainError)
    await expect(app.commands.updateAppearance({ changes: { fontSize: 14.5 } })).rejects.toBeInstanceOf(DomainError)
    await expect(app.commands.updateAppearance({ changes: { fontFamily: 'comic' } })).rejects.toBeInstanceOf(DomainError)
    await expect(app.commands.updateAppearance({ changes: { theme: 'azul' as never } })).rejects.toBeInstanceOf(DomainError)
  })

  it('o fundo do logo acompanha o tema', () => {
    expect(logoVariantFor('dark')).toBe('dark')
    expect(logoVariantFor('light')).toBe('light')
  })

  it('configurações estragadas voltam ao padrão sem perder o que é válido', () => {
    expect(normalizeSettings({ theme: 'light', fontFamily: 'xxx', fontSize: 400, dataFolder: '  ' })).toEqual({
      theme: 'light', fontFamily: 'segoe', fontSize: 20, dataFolder: null,
    })
  })
})

describe('pasta dos dados', () => {
  it('copia os dados atuais quando a pasta nova está vazia', async () => {
    const { app, platform } = await createTestApp()
    const projectId = await app.commands.createProject({ name: 'Freelas' })
    const result = await app.commands.changeDataFolder({ path: 'D:/Nuvem/Dados' })
    expect(result.copied).toBe(true)
    const novo = platform.folder('D:/Nuvem/Dados')
    expect(novo.files.has('workspace.json')).toBe(true)
    expect(novo.files.has(`projects/${projectId}/kanban.json`)).toBe(true)
    // a pasta antiga continua intacta
    expect(platform.folder(platform.defaultPath).files.has('workspace.json')).toBe(true)
  })

  it('guarda a escolha e o app passa a usar a pasta nova ao reiniciar', async () => {
    const platform = new TestPlatform()
    const first = await createTestApp(platform)
    await first.app.commands.createProject({ name: 'A' })
    await first.app.commands.changeDataFolder({ path: 'D:/Dados' })
    const second = await createTestApp(platform)
    const view = await second.app.queries.getSettings()
    expect(view.dataFolderPath).toBe('D:/Dados')
    expect((await second.app.queries.listProjects()).map((p) => p.name)).toEqual(['A'])
  })

  it('usa a pasta como está, sem sobrescrever, quando ela já tem dados', async () => {
    const platform = new TestPlatform()
    platform.folder('D:/Dados').files.set('workspace.json', JSON.stringify({ schemaVersion: 1, projectOrder: [] }))
    const { app } = await createTestApp(platform)
    await app.commands.createProject({ name: 'Novo' })
    const result = await app.commands.changeDataFolder({ path: 'D:/Dados' })
    expect(result.copied).toBe(false)
    expect(JSON.parse(platform.folder('D:/Dados').files.get('workspace.json')!).projectOrder).toEqual([])
  })

  it('recusa pasta vazia e a pasta que já é a atual', async () => {
    const { app, platform } = await createTestApp()
    await expect(app.commands.changeDataFolder({ path: '   ' })).rejects.toBeInstanceOf(DomainError)
    await expect(app.commands.changeDataFolder({ path: platform.defaultPath + '/' })).rejects.toThrow(/já é a pasta/)
  })
})

describe('alterações em sequência rápida', () => {
  it('não perdem nenhuma alteração (ex.: arrastar o controle do tamanho da fonte)', async () => {
    const { app } = await createTestApp()
    await Promise.all([
      app.commands.updateAppearance({ changes: { fontSize: 15 } }),
      app.commands.updateAppearance({ changes: { theme: 'light' } }),
      app.commands.updateAppearance({ changes: { fontFamily: 'verdana' } }),
      app.commands.updateAppearance({ changes: { fontSize: 18 } }),
    ])
    const { settings } = await app.queries.getSettings()
    expect(settings).toMatchObject({ theme: 'light', fontFamily: 'verdana', fontSize: 18 })
  })

  it('um command que falha não trava os seguintes', async () => {
    const { app } = await createTestApp()
    const results = await Promise.allSettled([
      app.commands.updateAppearance({ changes: { fontSize: 99 } }),
      app.commands.updateAppearance({ changes: { fontSize: 16 } }),
    ])
    expect(results[0].status).toBe('rejected')
    expect((await app.queries.getSettings()).settings.fontSize).toBe(16)
  })
})
