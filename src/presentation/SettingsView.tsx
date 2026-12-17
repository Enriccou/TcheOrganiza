import type { SettingsView as SettingsData } from '../application/queries/queries'
import { FONT_FAMILIES, FONT_SIZE, type AppearanceChanges, type Theme } from '../domain/settings'
import { FONT_STACKS } from './appearance'

interface Props {
  data: SettingsData
  canPickFolder: boolean
  notice: string | null
  onChangeAppearance: (changes: AppearanceChanges) => void
  onChangeDataFolder: () => void
  canConnectAi: boolean
  onConnectAi: () => void
}

const THEME_LABEL: Record<Theme, string> = { dark: 'Escuro', light: 'Claro' }

export function SettingsView({ data, canPickFolder, notice, onChangeAppearance, onChangeDataFolder, canConnectAi, onConnectAi }: Props) {
  const { settings, dataFolderPath } = data
  return (
    <div className="page settings">
      <h1 className="page-title static">Configurações</h1>

      <section className="set-box">
        <div className="sec">Aparência</div>
        <div className="set-row">
          <div className="set-label">Tema</div>
          <div className="theme-pick">
            {(['dark', 'light'] as Theme[]).map((t) => (
              <button key={t} className={`theme-card ${settings.theme === t ? 'on' : ''}`} onClick={() => onChangeAppearance({ theme: t })}>
                <span className={`theme-swatch ${t}`}><i /><i /></span>
                {THEME_LABEL[t]}
              </button>
            ))}
          </div>
        </div>

        <div className="set-row">
          <div className="set-label">Fonte</div>
          <div className="font-list">
            {FONT_FAMILIES.map((f) => (
              <button
                key={f.id}
                className={`font-opt ${settings.fontFamily === f.id ? 'on' : ''}`}
                style={{ fontFamily: FONT_STACKS[f.id] }}
                onClick={() => onChangeAppearance({ fontFamily: f.id })}
              >
                <b>Aa</b><span>{f.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="set-row">
          <div className="set-label">Tamanho da fonte<small>{settings.fontSize} px</small></div>
          <div className="size-pick">
            <button className="step" disabled={settings.fontSize <= FONT_SIZE.min} onClick={() => onChangeAppearance({ fontSize: settings.fontSize - 1 })}>A−</button>
            <input
              type="range"
              min={FONT_SIZE.min}
              max={FONT_SIZE.max}
              step={1}
              value={settings.fontSize}
              onChange={(e) => onChangeAppearance({ fontSize: Number(e.target.value) })}
            />
            <button className="step" disabled={settings.fontSize >= FONT_SIZE.max} onClick={() => onChangeAppearance({ fontSize: settings.fontSize + 1 })}>A+</button>
          </div>
        </div>
        <p className="sample">Organize suas tarefas e projetos, tchê. 0123456789</p>
      </section>

      <section className="set-box">
        <div className="sec">Dados</div>
        <div className="set-row">
          <div className="set-label">Pasta dos projetos<small>Onde ficam todos os JSON do app.</small></div>
          <div className="folder-pick">
            <code className="folder-path">{dataFolderPath}</code>
            <button className="primary" disabled={!canPickFolder} onClick={onChangeDataFolder} title={canPickFolder ? '' : 'Disponível só no app para Windows'}>
              Alterar pasta…
            </button>
          </div>
        </div>
        <p className="hint-left">
          Ao trocar, se a pasta nova estiver vazia eu copio seus dados para lá. Se ela já tiver dados do TcheOrganiza, uso o que estiver nela. A pasta antiga não é apagada.
        </p>
        {notice && <p className="ok-note">{notice}</p>}
      </section>

      <section className="set-box">
        <div className="sec">Inteligência artificial</div>
        <div className="set-row">
          <div className="set-label">Servidor MCP<small>Deixa uma IA ler seus projetos e criar cards.</small></div>
          <div className="folder-pick">
            <button className="primary" disabled={!canConnectAi} onClick={onConnectAi} title={canConnectAi ? '' : 'Disponível só no app para Windows'}>
              Conectar com IA
            </button>
          </div>
        </div>
        <p className="hint-left">
          Copia a configuração pronta para o Claude Desktop e outros clientes MCP. A IA só enxerga a pasta de dados acima e nunca apaga nada.
        </p>
      </section>
    </div>
  )
}
