import { useContext, useEffect, useState } from 'react'
import type { ChangeDetail, FileChange } from '../shared/types.ts'
import { OpenFile, type Selection } from './WorkspaceLink.tsx'
import { ceteApi } from './api.ts'
import { Icon } from './icons.tsx'
import { t } from './i18n.ts'
import { SafeMarkdown } from './markdown.tsx'

function Counts({ added, removed }: { added: number; removed: number }) {
  return <span className="cete_counts"><span data-kind="add">+{added}</span> <span data-kind="delete">−{removed}</span></span>
}

export function ChangeCard({ changes, message, target }: { changes: FileChange[]; message: string; target: string }) {
  const [all, setAll] = useState(false)
  const open = useContext(OpenFile)
  const show = (entry: FileChange, trigger: HTMLButtonElement) =>
    open({ file: entry.file, change: { message, id: entry.id }, room: target, trigger })
  return <div className="cete_changes">
    <header><strong>{t("本轮记录 · {count} 个文件", { count: changes.length })}</strong>
      <Counts added={changes.reduce((n,c) => n + c.added, 0)} removed={changes.reduce((n,c) => n + c.removed, 0)} />
      <button type="button" className="cete_btn" onClick={e => show(changes[0]!, e.currentTarget)}>{t("查看差异")}</button>
    </header>
    {(all ? changes : changes.slice(0, 3)).map(c => <button type="button" className="cete_change_entry" key={c.id}
      onClick={e => show(c, e.currentTarget)}>
      <Icon name="file" size={15} /><span title={c.file} dir="auto">{c.file}</span>
      <small>{c.kind === 'add' ? t("新增") : c.kind === 'delete' ? t("删除") : t("修改")}</small><Counts {...c} />
    </button>)}
    {changes.length > 3 && <button className="cete_text_action" type="button" onClick={() => setAll(!all)} aria-expanded={all}>
      {all ? t("收起") : t("显示全部 {count} 项", { count: changes.length })}</button>}
    <small>{t("仅含已记录的文件工具改动，不含终端操作。")}</small>
  </div>
}

export function ChangePreview({ selection }: { selection: Selection }) {
  const { room, sessionId, file } = selection
  const { id, message } = selection.change!
  const [version, setVersion] = useState<ChangeDetail>()
  const [mode, setMode] = useState<'diff' | 'before' | 'after'>('diff')
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [refresh, setRefresh] = useState(0)
  useEffect(() => {
    let live = true
    setConfirm(false)
    setError('')
    setVersion(undefined)
    ceteApi.changeDetail(room, sessionId, message, id)
      .then(next => { if (live) setVersion(next) })
      .catch(() => { if (live) setError(t("版本不可用，请确认文件仍属于当前项目。")) })
    return () => { live = false }
  }, [room, sessionId, message, id, refresh])
  const apply = async () => {
    if (!version || busy) return
    if (!confirm) return setConfirm(true)
    setBusy(true)
    try {
      setVersion(await ceteApi.changeDetail(room, sessionId, message, id, version.state === 'applied' ? 'undo' : 'redo'))
      setError('')
    } catch (e) { setError(e instanceof Error ? e.message : t("操作失败")) }
    finally { setBusy(false); setConfirm(false) }
  }
  const text = version && mode !== 'diff' ? version[mode] : null
  const undo = version?.state === 'applied'
  const label = undo ? t("撤销此文件") : t("重新应用")
  return <>
    <div className="cete_file_tools">
      <div className="cete_file_modes">
        {(['diff','before','after'] as const).map(key => <button type="button" key={key} aria-pressed={mode === key}
          onClick={() => { setMode(key); setConfirm(false) }}>{key === 'diff' ? t("差异") : key === 'before' ? t("改动前") : t("改动后")}</button>)}
      </div>
      <button type="button" aria-label={t("刷新")} disabled={busy} onClick={() => setRefresh(n => n + 1)}><Icon name="refresh" size={14} /></button>
    </div>
    {error && <div role="alert" className="cete_change_warning">{error}</div>}
    {!version ? <div className="cete_file_notice">{!error && t("加载中…")}</div>
      : mode === 'diff' ? <pre className="cete_file_source cete_diff" data-wrap="true" tabIndex={0}>
        {version.lines.map((line, i) => <span key={i} data-kind={line.type}>{line.value.replace(/^/gm, (_prefix, offset) =>
          offset === line.value.length ? '' : line.type === 'add' ? '+ ' : line.type === 'delete' ? '− ' : '  ')}</span>)}
      </pre> : text === null ? <div className="cete_file_notice">{t("该版本中没有此文件")}</div>
      : /\.mdx?$/i.test(file) ? <div className="cete_file_doc"><SafeMarkdown text={text} botMentions={false} /></div>
      : /\.csv$/i.test(file) ? <CsvTable text={text} />
      : <pre className="cete_file_source" data-wrap="true">{text || t("文件为空")}</pre>}
    {version && <footer className="cete_change_footer">
      <span role="status">{version.state === 'conflict' ? t("文件已有其他改动，无法覆盖。") : !version.writable ? t("只读")
        : confirm ? (undo ? version.before : version.after) === null ? t("确认删除此文件？") : t("确认替换此文件的内容？")
        : undo ? t("当前为改动后版本") : t("当前为改动前版本")}</span>
      {version.writable && version.state !== 'conflict' && !error && <>
        {confirm && <button type="button" className="cete_btn" disabled={busy} onClick={() => setConfirm(false)}>{t("取消")}</button>}
        <button type="button" className="cete_btn" disabled={busy} onClick={apply}>{confirm ? t("确认") : label}</button>
      </>}
    </footer>}
  </>
}

// Parse quoted commas, doubled quotes, line breaks and CRLF. Bound DOM size independently of file size.
export function CsvTable({ text }: { text: string }) {
  const rows: string[][] = []
  let row: string[] = []
  let cell = '', quoted = false, limited = false
  for (let i = 0; i <= text.length; i++) {
    const c = text[i]
    if (c === '"') {
      if (quoted && text[i + 1] === '"') { cell += '"'; i++ }
      else quoted = !quoted
    } else if (c === undefined || (!quoted && [',','\n','\r'].includes(c))) {
      if (row.length < 50) row.push(cell)
      else limited = true
      cell = ''
      if (c !== ',') {
        if (rows.length === 250) { limited = true; break }
        if (c !== undefined || row.length > 1 || row[0]) rows.push(row)
        row = []
        if (c === '\r' && text[i + 1] === '\n') i++
      }
    } else cell += c
  }
  return <div className="cete_file_doc cete_csv" tabIndex={0}>
    {limited && <p>{t("表格最多预览 250 行、50 列。")}</p>}
    <table><tbody>{rows.map((cells,i) => <tr key={i}>{cells.map((value,j) => <td key={j}>{value}</td>)}</tr>)}</tbody></table>
  </div>
}
