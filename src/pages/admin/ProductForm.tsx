import { api } from '../../lib/api'
import { FormEvent, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Save, Trash2 } from 'lucide-react'
import { db } from '../../lib/db'
import { useTable } from '../../hooks/useTable'
import { Card, Confirm, Field, PageHeader, btnDanger, btnOutline, btnPrimary, cx, focusById, useToast } from '../../components/Admin/ui'
import ImageUploader from '../../components/Admin/ImageUploader'
import VariantEditor, { VariantValue, makeVariants } from '../../components/Admin/VariantEditor'
import type { Product, ProductStatus } from '../../types'

const ERROR_FIELD_ID: Record<string, string> = {
  name: 'pf-name',
  price: 'pf-price',
  compareAt: 'pf-compare',
  collection: 'pf-collection',
}

export default function ProductFormPage() {
  const { id } = useParams()
  return <ProductForm key={id ?? 'new'} id={id} />
}

function ProductForm({ id }: { id?: string }) {
  const navigate = useNavigate()
  const { toast } = useToast()
  const collections = useTable('collections')
  const [existing, setExisting] = useState<Product | undefined>(undefined)
  const [loading, setLoading] = useState(!!id)

  useEffect(() => {
    if (!id) { setExisting(undefined); setLoading(false); return }
    setLoading(true)
    api.products.get(id).then((p) => {
      const found = p as Product
      setExisting(found)
      setLoading(false)
    }).catch(() => { setExisting(undefined); setLoading(false) })
  }, [id])

  const [form, setForm] = useState(() => ({
    name: '',
    sku: '',
    category: '',
    collection: '',
    status: 'active' as ProductStatus,
    fabric: '',
    description: '',
    price: 0,
    compareAt: 0,
    bestSeller: false,
    tags: '',
  }))
  const [images, setImages] = useState<string[]>([])
  const [variantValue, setVariantValue] = useState<VariantValue>({ colours: [], sizes: [], variants: [] })
  const [simpleStock, setSimpleStock] = useState(0)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    if (!existing) return
    setForm({
      name: existing.name,
      sku: existing.sku ?? '',
      category: existing.category,
      collection: existing.collection,
      status: (existing.status ?? 'active') as ProductStatus,
      fabric: existing.fabric,
      description: existing.description,
      price: existing.price,
      compareAt: existing.compareAt,
      bestSeller: existing.bestSeller,
      tags: (existing.tags ?? []).join(', '),
    })
    setImages(existing.images ? [...existing.images] : [])
    if (existing.variants?.length) {
      setVariantValue({ colours: [...existing.colours], sizes: [...existing.sizes], variants: existing.variants.map((v) => ({ ...v })) })
    } else {
      setVariantValue({ colours: existing.colours ? [...existing.colours] : [], sizes: existing.sizes ? [...existing.sizes] : [], variants: [] })
    }
    setSimpleStock(existing && !existing.variants?.length ? existing.stock : 0)
  }, [existing])

  if (loading || (id && !existing)) {
    return (
      <div className="py-20 text-center">
        {id && !existing ? (
          <>
            <h1 className="font-serif text-3xl font-normal">Product not found</h1>
            <p className="mt-2 text-sm text-ink/60">It may have been deleted.</p>
          </>
        ) : null}
        {loading && <p className="mt-2 text-sm text-ink/60">Loading…</p>}
        {!loading && id && existing === undefined && (
          <Link to="/admin/products" className={cx(btnPrimary, 'mt-5')}><ArrowLeft size={14} aria-hidden="true" /> Back to products</Link>
        )}
      </div>
    )
  }

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => {
    setForm((f) => ({ ...f, [k]: v }))
    setErrors((e) => {
      if (!(k in e)) return e
      const next = { ...e }
      delete next[k as string]
      return next
    })
  }
  const hasVariants = variantValue.colours.length > 0 && variantValue.sizes.length > 0

  const validate = () => {
    const er: Record<string, string> = {}
    if (!form.name.trim()) er.name = 'Product name is required.'
    if (!(Number(form.price) > 0)) er.price = 'Enter a price greater than 0.'
    if (Number(form.compareAt) > 0 && Number(form.compareAt) < Number(form.price)) er.compareAt = 'Compare-at price should be higher than the selling price.'
    if (!form.collection) er.collection = 'Choose a collection.'
    setErrors(er)
    return er
  }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const er = validate()
    const first = Object.keys(er)[0]
    if (first) {
      focusById(ERROR_FIELD_ID[first] ?? 'pf-name')
      toast('Please fix the highlighted fields.', 'error')
      return
    }
    const tags = form.tags.split(',').map((t) => t.trim()).filter(Boolean)
    let payload: Omit<Product, 'id'>
    if (hasVariants) {
      const variants = makeVariants(variantValue.colours, variantValue.sizes, variantValue.variants).map((v) => ({ ...v, stock: Math.max(0, Math.floor(Number(v.stock) || 0)) }))
      const stock = variants.reduce((s, v) => s + v.stock, 0)
      payload = {
        name: form.name.trim(), category: form.category.trim(), collection: form.collection, price: Number(form.price) || 0,
        compareAt: Number(form.compareAt) || 0, description: form.description.trim(), images, fabric: form.fabric.trim(),
        colours: variantValue.colours, sizes: variantValue.sizes, variants, stock, inStock: stock > 0,
        bestSeller: form.bestSeller, sku: form.sku.trim(), status: form.status, tags,
      }
    } else {
      const stock = Math.max(0, Math.floor(Number(simpleStock) || 0))
      payload = {
        name: form.name.trim(), category: form.category.trim(), collection: form.collection, price: Number(form.price) || 0,
        compareAt: Number(form.compareAt) || 0, description: form.description.trim(), images, fabric: form.fabric.trim(),
        colours: variantValue.colours.length ? variantValue.colours : ['Default'],
        sizes: variantValue.sizes.length ? variantValue.sizes : ['One Size'],
        variants: undefined, stock, inStock: stock > 0,
        bestSeller: form.bestSeller, sku: form.sku.trim(), status: form.status, tags,
      }
    }
    if (id) {
      await db.products.update(id, payload)
      toast('Product saved.')
    } else {
      await db.products.create(payload)
      toast('Product created.')
    }
    navigate('/admin/products')
  }

  const remove = async () => {
    if (!id) return
    await db.products.remove(id)
    toast('Product deleted.')
    navigate('/admin/products')
  }

  const collectionOptions = [...collections]
  if (form.collection && !collectionOptions.some((c) => c.id === form.collection)) {
    collectionOptions.push({ id: form.collection, title: form.collection, description: '', image: '' })
  }

  const subtitle = id ? existing?.sku || existing?.name : 'Create a new item for the storefront'

  return (
    <form onSubmit={save} noValidate>
      <PageHeader title={id ? 'Edit product' : 'Add product'} subtitle={subtitle}>
        <Link to="/admin/products" className={btnOutline}><ArrowLeft size={14} aria-hidden="true" /> Back</Link>
        {id && (
          <button type="button" onClick={() => setConfirmDelete(true)} className={btnDanger}><Trash2 size={14} aria-hidden="true" /> Delete</button>
        )}
        <button type="submit" className={btnPrimary}><Save size={14} aria-hidden="true" /> {id ? 'Save changes' : 'Create product'}</button>
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 space-y-4 lg:col-span-2">
          <Card className="p-5">
            <h2 className="mb-4 font-serif text-xl font-normal">Basic information</h2>
            <div className="space-y-4">
              <Field label="Product name" htmlFor="pf-name" error={errors.name}>
                <input id="pf-name" className="input" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Floral Wrap Midi Dress" />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="SKU" htmlFor="pf-sku" hint="Leave blank to auto-generate.">
                  <input id="pf-sku" className="input" value={form.sku} onChange={(e) => set('sku', e.target.value)} placeholder="AUR-019" />
                </Field>
                <Field label="Category" htmlFor="pf-category">
                  <input id="pf-category" className="input" value={form.category} onChange={(e) => set('category', e.target.value)} placeholder="e.g. Dresses" />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Collection" htmlFor="pf-collection" error={errors.collection}>
                  <select id="pf-collection" className="input" value={form.collection} onChange={(e) => set('collection', e.target.value)}>
                    <option value="">Select a collection…</option>
                    {collectionOptions.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                  </select>
                </Field>
                <Field label="Fabric" htmlFor="pf-fabric">
                  <input id="pf-fabric" className="input" value={form.fabric} onChange={(e) => set('fabric', e.target.value)} placeholder="e.g. pure linen" />
                </Field>
              </div>
              <Field label="Description" htmlFor="pf-desc">
                <textarea id="pf-desc" rows={4} className="input" value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Describe the fit, fabric and styling…" />
              </Field>
              <Field label="Tags" htmlFor="pf-tags" hint="Comma separated, e.g. summer, cotton, new">
                <input id="pf-tags" className="input" value={form.tags} onChange={(e) => set('tags', e.target.value)} placeholder="summer, linen" />
              </Field>
            </div>
          </Card>

          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-serif text-xl font-normal">Images</h2>
                <p className="text-xs text-ink/50">Shown on product cards and the product page.</p>
              </div>
              <span className="text-xs text-ink/50">{images.length} / 6</span>
            </div>
            <ImageUploader value={images} onChange={setImages} />
          </Card>

          <Card className="p-5">
            <div className="mb-4">
              <h2 className="font-serif text-xl font-normal">Variants &amp; stock</h2>
              <p className="text-xs text-ink/50">Set stock per colour and size. Leave colours/sizes empty to use a single stock quantity.</p>
            </div>
            <VariantEditor value={variantValue} onChange={setVariantValue} />
            {!hasVariants && (
              <div className="mt-4 max-w-xs">
                <Field label="Stock quantity" htmlFor="pf-stock" hint="Used when no colours × sizes are defined.">
                  <input id="pf-stock" type="number" min={0} className="input" value={simpleStock} onChange={(e) => setSimpleStock(Math.max(0, Math.floor(Number(e.target.value) || 0)))} />
                </Field>
              </div>
            )}
          </Card>
        </div>

        <div className="min-w-0 space-y-4">
          <Card className="p-5">
            <h2 className="mb-4 font-serif text-xl font-normal">Visibility</h2>
            <div className="space-y-4">
              <Field label="Status" htmlFor="pf-status" hint={form.status === 'draft' ? 'Hidden from the storefront.' : form.status === 'archived' ? 'Hidden and retired from sale.' : 'Visible on the storefront.'}>
                <select id="pf-status" className="input" value={form.status} onChange={(e) => set('status', e.target.value as ProductStatus)}>
                  <option value="active">Active</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </select>
              </Field>
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4 cursor-pointer accent-ink" checked={form.bestSeller} onChange={(e) => set('bestSeller', e.target.checked)} />
                Mark as best seller
              </label>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="mb-4 font-serif text-xl font-normal">Pricing</h2>
            <div className="space-y-4">
              <Field label="Selling price (₹)" htmlFor="pf-price" error={errors.price}>
                <input id="pf-price" type="number" min={0} className="input" value={form.price} onChange={(e) => set('price', Number(e.target.value) || 0)} />
              </Field>
              <Field label="Compare-at price (₹)" htmlFor="pf-compare" error={errors.compareAt} hint="Shown struck through. Set equal to price or 0 for no sale.">
                <input id="pf-compare" type="number" min={0} className="input" value={form.compareAt} onChange={(e) => set('compareAt', Number(e.target.value) || 0)} />
              </Field>
              {form.compareAt > form.price && form.price > 0 && (
                <p className="text-xs text-sale">On sale: {Math.round((1 - form.price / form.compareAt) * 100)}% off</p>
              )}
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="mb-3 font-serif text-xl font-normal">Summary</h2>
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between"><dt className="text-ink/55">Total stock</dt><dd className="font-medium tabular-nums">{hasVariants ? variantValue.variants.reduce((s, v) => s + (Number(v.stock) || 0), 0) : simpleStock}</dd></div>
              <div className="flex justify-between"><dt className="text-ink/55">Availability</dt><dd className="font-medium">{(hasVariants ? variantValue.variants.some((v) => v.stock > 0) : simpleStock > 0) ? 'In stock' : 'Out of stock'}</dd></div>
              <div className="flex justify-between"><dt className="text-ink/55">Images</dt><dd className="font-medium tabular-nums">{images.length}</dd></div>
            </dl>
          </Card>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Link to="/admin/products" className={btnOutline}>Cancel</Link>
        <button type="submit" className={btnPrimary}><Save size={14} aria-hidden="true" /> {id ? 'Save changes' : 'Create product'}</button>
      </div>

      <Confirm open={confirmDelete} title="Delete product" danger message={`Delete "${existing?.name ?? ''}"? This cannot be undone.`} onConfirm={remove} onClose={() => setConfirmDelete(false)} />
    </form>
  )
}
