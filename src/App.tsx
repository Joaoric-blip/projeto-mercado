import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Camera, Check, CircleHelp, DollarSign, History, Pencil, Plus, ShoppingBasket, Trash2, X } from 'lucide-react'

type Item = { id: number; name: string; quantity: number; price?: number; bought: boolean }
type Purchase = { id: number; date: string; budget: number; total: number; excess: number; itemCount: number }
type Modal = 'add' | 'edit' | 'budget' | 'finish' | 'price' | null
type View = 'home' | 'month'

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const dateFormatter = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
const monthFormatter = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' })
const initialItems: Item[] = [
  { id: 1, name: 'Arroz branco', quantity: 1, price: 6.49, bought: true },
  { id: 2, name: 'Feijão carioca', quantity: 2, bought: false },
  { id: 3, name: 'Leite integral', quantity: 3, bought: false },
]

function App() {
  const [budget, setBudget] = useState(() => Number(localStorage.getItem('minha-compra-budget')) || 500)
  const [items, setItems] = useState<Item[]>(() => {
    const saved = localStorage.getItem('minha-compra-items')
    return saved ? JSON.parse(saved) : initialItems
  })
  const [history, setHistory] = useState<Purchase[]>(() => JSON.parse(localStorage.getItem('minha-compra-history') || '[]'))
  const [view, setView] = useState<View>('home')
  const [modal, setModal] = useState<Modal>(null)
  const [editing, setEditing] = useState<Item | null>(null)
  const [priceItem, setPriceItem] = useState<Item | null>(null)
  const [form, setForm] = useState({ name: '', quantity: '1', price: '' })
  const [priceForm, setPriceForm] = useState({ unitPrice: '', total: '' })
  const cameraInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => localStorage.setItem('minha-compra-budget', String(budget)), [budget])
  useEffect(() => localStorage.setItem('minha-compra-items', JSON.stringify(items)), [items])
  useEffect(() => localStorage.setItem('minha-compra-history', JSON.stringify(history)), [history])

  const spent = useMemo(() => items.reduce((sum, item) => sum + (item.bought ? (item.price || 0) * item.quantity : 0), 0), [items])
  const remaining = budget - spent
  const progress = budget > 0 ? Math.min((spent / budget) * 100, 100) : 0
  const boughtCount = items.filter((item) => item.bought).length
  const currentMonthKey = new Date().toISOString().slice(0, 7)
  const monthlyPurchases = history.filter((purchase) => purchase.date.slice(0, 7) === currentMonthKey)
  const monthlyTotal = monthlyPurchases.reduce((sum, purchase) => sum + purchase.total, 0)

  const openAdd = () => { setForm({ name: '', quantity: '1', price: '' }); setEditing(null); setModal('add') }
  const openEdit = (item: Item) => { setEditing(item); setForm({ name: item.name, quantity: String(item.quantity), price: item.price ? String(item.price).replace('.', ',') : '' }); setModal('edit') }
  const saveItem = () => {
    const name = form.name.trim()
    const quantity = Math.max(1, Number(form.quantity) || 1)
    const normalizedPrice = form.price.replace(',', '.')
    const price = normalizedPrice ? Math.max(0, Number(normalizedPrice) || 0) : undefined
    if (!name) return
    if (editing) setItems((current) => current.map((item) => item.id === editing.id ? { ...item, name, quantity, price } : item))
    else setItems((current) => [...current, { id: Date.now(), name, quantity, price, bought: false }])
    setModal(null)
  }
  const openPrice = (item: Item) => {
    setPriceItem(item)
    setPriceForm({ unitPrice: item.price ? String(item.price).replace('.', ',') : '', total: item.price ? String(item.price * item.quantity).replace('.', ',') : '' })
    setModal('price')
  }
  const toggleBought = (item: Item) => {
    if (!item.bought && !item.price) { openPrice(item); return }
    setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, bought: !entry.bought } : entry))
  }
  const updateUnitPrice = (value: string) => {
    const unitPrice = Number(value.replace(',', '.')) || 0
    setPriceForm({ unitPrice: value, total: unitPrice ? String(unitPrice * (priceItem?.quantity || 1)).replace('.', ',') : '' })
  }
  const updateTotalPrice = (value: string) => {
    const total = Number(value.replace(',', '.')) || 0
    setPriceForm({ total: value, unitPrice: total ? String(total / (priceItem?.quantity || 1)).replace('.', ',') : '' })
  }
  const savePrice = (markAsBought: boolean) => {
    if (!priceItem || !priceForm.unitPrice.trim()) return
    const unitPrice = Math.max(0, Number(priceForm.unitPrice.replace(',', '.')) || 0)
    setItems((current) => current.map((item) => item.id === priceItem.id ? { ...item, price: unitPrice, bought: markAsBought ? true : item.bought } : item))
    setModal(null)
  }
  const handlePhoto = (event: ChangeEvent<HTMLInputElement>) => { if (event.target.files?.length) setPriceForm({ unitPrice: '', total: '' }); event.target.value = '' }
  const removeItem = (id: number) => setItems((current) => current.filter((item) => item.id !== id))
  const saveBudget = () => { const value = Number(form.price.replace(',', '.')); if (value >= 0) { setBudget(value); setModal(null) } }
  const finishPurchase = () => {
    const purchase: Purchase = { id: Date.now(), date: new Date().toISOString(), budget, total: spent, excess: Math.max(0, spent - budget), itemCount: boughtCount }
    setHistory((current) => [purchase, ...current])
    setItems([])
    setModal(null)
    setView('month')
  }

  if (view === 'month') return <main className="app-shell">
    <header className="topbar"><button className="back-button" onClick={() => setView('home')}><ArrowLeft size={18} /> Voltar</button><div className="brand"><span className="brand-mark"><ShoppingBasket size={20} strokeWidth={2.5} /></span><span>Minha Compra</span></div><span className="topbar-spacer" /></header>
    <section className="month-hero"><p className="eyebrow">ACOMPANHAMENTO</p><h1>Resumo do mês</h1><p className="muted">Suas compras finalizadas em {monthFormatter.format(new Date())}.</p></section>
    <section className="monthly-total card"><div className="month-icon"><History size={21} /></div><div><span>Total gasto no mês</span><strong>{currency.format(monthlyTotal)}</strong></div><div className="monthly-count"><span>Compras</span><strong>{monthlyPurchases.length}</strong></div></section>
    <section className="history-section"><div className="section-heading list-heading"><div><p className="eyebrow">HISTÓRICO</p><h2>Compras realizadas</h2></div></div><div className="history-list card">{monthlyPurchases.length === 0 ? <div className="empty"><History size={34} /><p>Nenhuma compra finalizada neste mês.</p><button onClick={() => setView('home')}>Montar uma lista</button></div> : monthlyPurchases.map((purchase) => <article className="history-row" key={purchase.id}><div className="history-date"><strong>{dateFormatter.format(new Date(purchase.date))}</strong><span>{purchase.itemCount} {purchase.itemCount === 1 ? 'produto comprado' : 'produtos comprados'}</span></div><div className="history-value"><strong>{currency.format(purchase.total)}</strong>{purchase.excess > 0 && <span className="danger">+ {currency.format(purchase.excess)} excedente</span>}</div></article>)}</div></section>
    <button className="primary-button new-list-button" onClick={() => setView('home')}><Plus size={17} /> Nova lista de compras</button><p className="footer-note">O histórico fica salvo somente neste dispositivo.</p>
  </main>

  return <main className="app-shell">
    <header className="topbar"><div className="brand"><span className="brand-mark"><ShoppingBasket size={20} strokeWidth={2.5} /></span><span>Minha Compra</span></div><button className="history-button" onClick={() => setView('month')}><History size={17} /> Resumo do mês</button></header>
    <section className="hero"><div className="hero-copy"><p className="eyebrow">LISTA DE HOJE</p><h1>Vamos às compras?</h1><p className="muted">Organize sua lista e cuide do seu orçamento.</p></div><div className="hero-illustration"><div className="sun"></div><div className="leaf leaf-a"></div><div className="leaf leaf-b"></div><div className="basket-shape"><ShoppingBasket size={34} /></div></div></section>
    <section className="budget-card card"><div className="section-heading"><div><p className="eyebrow">ORÇAMENTO</p><button className="budget-value" onClick={() => { setForm({ ...form, price: String(budget).replace('.', ',') }); setModal('budget') }}>{currency.format(budget)} <Pencil size={15} /></button></div><div className={`budget-pill ${remaining < 0 ? 'danger-soft' : ''}`}><DollarSign size={15} /> {remaining < 0 ? 'Acima do limite' : 'Sob controle'}</div></div><div className="budget-numbers"><div><span>Total gasto</span><strong>{currency.format(spent)}</strong></div><div className="remaining"><span>{remaining < 0 ? 'Valor excedente' : 'Ainda disponível'}</span><strong className={remaining < 0 ? 'danger' : ''}>{currency.format(Math.abs(remaining))}</strong></div></div><div className="progress-track"><div className={`progress-fill ${remaining < 0 ? 'over' : ''}`} style={{ width: `${progress}%` }} /></div>{remaining < 0 ? <p className="alert-text">Você ultrapassou seu orçamento. <b>Valor que preciso completar.</b></p> : <p className="progress-caption">{Math.round(progress)}% do orçamento utilizado</p>}</section>
    <section className="list-section"><div className="section-heading list-heading"><div><p className="eyebrow">SUA LISTA</p><h2>Produtos <span>{items.length}</span></h2></div><button className="add-button" onClick={openAdd}><Plus size={19} /> Adicionar</button></div><div className="list-card card">{items.length === 0 ? <div className="empty"><ShoppingBasket size={34} /><p>Sua lista está vazia.</p><button onClick={openAdd}>Adicionar primeiro produto</button></div> : items.map((item) => <article className={`item-row ${item.bought ? 'is-bought' : ''}`} key={item.id}><button className={`check-box ${item.bought ? 'checked' : ''}`} onClick={() => toggleBought(item)} aria-label={item.bought ? 'Desmarcar produto' : 'Marcar como comprado'}>{item.bought && <Check size={16} strokeWidth={3} />}</button><button className="item-info" onClick={() => openPrice(item)}><strong>{item.name}</strong><span>{item.quantity} {item.quantity === 1 ? 'unidade' : 'unidades'} {item.price ? ` · ${currency.format(item.price)} cada` : ' · toque para registrar o preço'}</span></button><div className="item-actions"><strong>{item.bought && item.price ? currency.format(item.price * item.quantity) : '—'}</strong><button onClick={() => openPrice(item)} aria-label="Registrar preço"><DollarSign size={16} /></button><button onClick={() => openEdit(item)} aria-label="Editar produto"><Pencil size={16} /></button><button onClick={() => removeItem(item.id)} aria-label="Excluir produto"><Trash2 size={16} /></button></div></article>)}</div></section>
    <section className="bottom-summary card"><div><span>Comprados</span><strong>{boughtCount} de {items.length}</strong></div><button className="finish-button" onClick={() => setModal('finish')}>Finalizar compra <span>→</span></button></section><p className="footer-note">Seus dados ficam salvos somente neste dispositivo.</p>
    {modal && <div className="modal-backdrop" onMouseDown={() => setModal(null)}><div className="modal" onMouseDown={(event) => event.stopPropagation()}><div className="modal-header"><div><p className="eyebrow">{modal === 'budget' ? 'PLANEJAMENTO' : modal === 'finish' ? 'CONFIRMAR COMPRA' : modal === 'price' ? 'REGISTRAR PREÇO' : editing ? 'EDITAR PRODUTO' : 'NOVO PRODUTO'}</p><h2>{modal === 'budget' ? 'Atualizar orçamento' : modal === 'finish' ? 'Finalizar compra?' : modal === 'price' ? priceItem?.name : editing ? 'Ajuste seu produto' : 'Adicionar produto'}</h2></div><button className="icon-button" onClick={() => setModal(null)}><X size={20} /></button></div>{modal === 'finish' ? <div className="finish-modal"><p>Confira o resumo antes de salvar esta compra no seu histórico.</p><div className="finish-summary"><div><span>Orçamento inicial</span><strong>{currency.format(budget)}</strong></div><div><span>Total comprado</span><strong>{currency.format(spent)}</strong></div><div><span>{remaining < 0 ? 'Valor excedente' : 'Saldo restante'}</span><strong className={remaining < 0 ? 'danger' : ''}>{currency.format(Math.abs(remaining))}</strong></div><div><span>Produtos comprados</span><strong>{boughtCount}</strong></div></div><p className="finish-warning">Ao confirmar, a lista atual será limpa para você começar uma nova compra.</p><button className="primary-button" onClick={finishPurchase}>Confirmar e finalizar</button><button className="text-button" onClick={() => setModal(null)}>Cancelar</button></div> : modal === 'budget' ? <div className="form-stack"><label>Qual é o seu orçamento?<div className="input-with-prefix"><span>R$</span><input autoFocus inputMode="decimal" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} /></div></label><button className="primary-button" onClick={saveBudget}>Salvar orçamento</button></div> : modal === 'price' ? <div className="form-stack"><p className="price-hint">Informe o valor encontrado. O preço é unitário e o total é calculado pela quantidade.</p><div className="form-grid"><label>Preço unitário<div className="input-with-prefix"><span>R$</span><input autoFocus inputMode="decimal" placeholder="0,00" value={priceForm.unitPrice} onChange={(event) => updateUnitPrice(event.target.value)} /></div></label><label>Total ({priceItem?.quantity}x)<div className="input-with-prefix"><span>R$</span><input inputMode="decimal" placeholder="0,00" value={priceForm.total} onChange={(event) => updateTotalPrice(event.target.value)} /></div></label></div><input ref={cameraInputRef} className="camera-input" type="file" accept="image/*" capture="environment" onChange={handlePhoto} /><button className="secondary-button" onClick={() => cameraInputRef.current?.click()}><Camera size={18} /> Fotografar preço</button><p className="ocr-note">A foto abre a câmera para consultar a etiqueta. Confirme o valor manualmente antes de salvar.</p><button className="primary-button" onClick={() => savePrice(true)}>OK · Marcar como comprado</button><button className="text-button" onClick={() => savePrice(false)}>Salvar preço sem marcar</button></div> : <div className="form-stack"><label>Nome do produto<input autoFocus placeholder="Ex.: Café" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label><div className="form-grid"><label>Quantidade<input type="number" min="1" inputMode="numeric" value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} /></label><label>Preço unitário <span>(opcional)</span><div className="input-with-prefix"><span>R$</span><input inputMode="decimal" placeholder="0,00" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} /></div></label></div><button className="primary-button" onClick={saveItem}>{editing ? 'Salvar alterações' : 'Adicionar à lista'}</button></div>}</div></div>}
  </main>
}

export default App
