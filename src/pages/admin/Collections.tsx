import { useCallback, useState } from 'react'
import { ArrowDown, ArrowUp, Edit2, Eye, EyeOff, FolderKanban, Plus, Trash2 } from 'lucide-react'
import { useTable } from '../../hooks/useTable'
import { usePaginatedTable } from '../../hooks/usePaginatedTable'
import { db } from '../../lib/db'
import {
  Card, Confirm, EmptyState, Field, Modal, PageHeader, Pagination, btnOutline, btnPrimary, cx, focusById, iconBtn, iconBtnDanger, useToast,
} from '../../components/Admin/ui'
import ImageUploader from '../../components/Admin/ImageUploader'
import Visual from '../../components/Visual'
import type { Collection } from '../../types'
import { api } from '../../lib/api'

interface Draft { id?: string; title: string; description: string; images: string[]; visible: boolean }

const emptyDraft: Draft = { title: '', description: '', images: [], visible: true }

const orderBtn = 'rounded-none border border-ink/20 p-1.5 transition-colors hover:border-ink hover:bg-ink hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-ink/20 disabled:hover:bg-transparent disabled:hover:text-ink motion-reduce:transition-none'

const PAGE_SIZE = 10

export default function CollectionsAdmin() {
  const collections = useTable('collections')
  const products = useTable('products')
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState<Collection | null>(null)

  const fetchPage = useCallback(
    (page: number) => api.collections.list({ page, limit: PAGE_SIZE }),
    []
  )
  const collectionsPage = usePaginatedTable(fetchPage, PAGE_SIZE)

  const { items: sorted, total, page, pages, setPage } = collectionsPage

  const openCreate = () => { setDraft(emptyDraft); setError(''); setOpen(true) }
  const openEdit = (c: Collection) => {
    const cover = c.imageFile ? `${import.meta.env.BASE_URL}${c.imageFile}` : c.image
    setDraft({ id: c.id, title: c.title, description: c.description, visible: c.visible !== false, images: cover ? [cover] : [] })
    setError('')
    setOpen(true)
  }

  const save = async () => {
    if (!draft.title.trim()) { setError('Title is required.'); focusById('col-title'); return }
    const ref = draft.images[0] ?? ''
    if (draft.id) {
      await db.collections.update(draft.id, { title: draft.title.trim(), description: draft.description.trim(), image: ref, imageFile: undefined, visible: draft.visible })
      toast('Collection updated.')
    } else {
      await db.collections.create({ title: draft.title.trim(), description: draft.description.trim(), image: ref, imageFile: undefined, visible: draft.visible })
      toast('Collection created.')
    }
    setOpen(false)
  }

  return (
    <div>
      <PageHeader title="Collections" subtitle="Group products into the collections shown on the storefront.">
        <button type="button" onClick={openCreate} className={btnPrimary}><Plus size={14} aria-hidden="true" /> New collection</button>
      </PageHeader>

      <Card className="overflow-hidden">
        {sorted.length === 0 ? (
          <EmptyState icon={<FolderKanban size={30} />} title="No collections yet" text="Create collections to organise your catalogue."
            action={<button type="button" onClick={openCreate} className={btnPrimary}>New collection</button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-ink/10 bg-[#f6f4f0]/60 text-[10px] uppercase tracking-[0.14em] text-ink/50">
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Collection</th>
                  <th className="px-4 py-3 font-medium">Description</th>
                  <th className="px-4 py-3 text-center font-medium">Products</th>
                  <th className="px-4 py-3 font-medium">Visible</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((c, i) => {
                  const offset = (page - 1) * PAGE_SIZE
                  const globalI = offset + i
                  const count = products.filter((p) => p.collection === c.id && (p.status ?? 'active') === 'active').length
                  const visible = c.visible !== false
                  return (
                    <tr key={c.id} className="border-b border-ink/5 last:border-0 hover:bg-ink/[0.02]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button type="button" disabled={globalI === 0} onClick={() => db.collections.move(c.id, -1)} aria-label={`Move ${c.title} up`} className={orderBtn}><ArrowUp size={13} /></button>
                          <button type="button" disabled={globalI === total - 1} onClick={() => db.collections.move(c.id, 1)} aria-label={`Move ${c.title} down`} className={orderBtn}><ArrowDown size={13} /></button>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-none border border-ink/10 bg-[#f6f4f0]"><Visual id={c.image} className="h-full w-full" /></div>
                          <div>
                            <p className="font-medium">{c.title}</p>
                            <p className="font-mono text-xs text-ink/50">/{c.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="max-w-[280px] px-4 py-3 text-ink/60"><p className="line-clamp-2">{c.description || '—'}</p></td>
                      <td className="px-4 py-3 text-center tabular-nums">{count}</td>
                      <td className="px-4 py-3">
                        <button type="button" onClick={() => db.collections.update(c.id, { visible: !visible })}
                          className={cx(
                            'inline-flex items-center gap-1.5 rounded-none border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none',
                            visible ? 'border-emerald-800/30 bg-white text-emerald-900 hover:bg-emerald-50' : 'border-ink/20 bg-white text-ink/55 hover:bg-ink/5 hover:text-ink',
                          )}
                          aria-label={`${visible ? 'Hide' : 'Show'} ${c.title} on the storefront`}>
                          {visible ? <Eye size={12} aria-hidden="true" /> : <EyeOff size={12} aria-hidden="true" />} {visible ? 'Visible' : 'Hidden'}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-0.5">
                          <button type="button" onClick={() => openEdit(c)} className={iconBtn} aria-label={`Edit ${c.title}`} title="Edit"><Edit2 size={15} /></button>
                          <button type="button" onClick={() => setConfirmDelete(c)} className={iconBtnDanger} aria-label={`Delete ${c.title}`} title="Delete"><Trash2 size={15} /></button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <p className="mt-3 text-xs text-ink/50">Hidden collections stay in the admin but are removed from the storefront navigation and home page. New collections get a URL slug automatically from the title.</p>

      <div className="mt-4">
        <Pagination page={page} pages={pages} total={total} onChange={setPage} />
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={draft.id ? 'Edit collection' : 'New collection'}
        footer={<>
          <button type="button" onClick={() => setOpen(false)} className={btnOutline}>Cancel</button>
          <button type="button" onClick={save} className={btnPrimary}>{draft.id ? 'Save changes' : 'Create collection'}</button>
        </>}>
        <div className="space-y-4">
          <Field label="Title" htmlFor="col-title" error={error}>
            <input id="col-title" className="input" data-autofocus value={draft.title} onChange={(e) => { setDraft({ ...draft, title: e.target.value }); setError('') }} placeholder="e.g. Festive Edit" />
          </Field>
          {draft.id && <p className="text-xs text-ink/50">URL slug: <span className="font-mono">/collections/{draft.id}</span></p>}
          <Field label="Description" htmlFor="col-desc">
            <textarea id="col-desc" rows={3} className="input" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder="Shown under the collection title." />
          </Field>
          <div>
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink/55">Cover image</p>
            <ImageUploader max={1} value={draft.images} onChange={(images) => setDraft({ ...draft, images })} />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" className="h-4 w-4 cursor-pointer accent-ink" checked={draft.visible} onChange={(e) => setDraft({ ...draft, visible: e.target.checked })} />
            Visible on storefront
          </label>
        </div>
      </Modal>

      <Confirm open={!!confirmDelete} title="Delete collection" danger
        message={confirmDelete ? `Delete "${confirmDelete.title}"? Products in it are kept but will no longer be listed under any collection.` : ''}
        onConfirm={async () => { if (confirmDelete) { await db.collections.remove(confirmDelete.id); toast('Collection deleted.') } }}
        onClose={() => setConfirmDelete(null)} />
    </div>
  )
}
