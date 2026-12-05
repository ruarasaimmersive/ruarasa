import React, { useState, useEffect, useMemo } from 'react'
import type { SaleDoc } from '../../db'
import { DEFAULT_TICKET_PACKAGES } from '../../constants'

interface TransactionEditModalProps {
  items: SaleDoc[]
  onClose: () => void
  onSave: (updatedItem: SaleDoc) => Promise<void>
  onDeleteItem: (item: SaleDoc) => void
  onDeleteAll: () => void
}

export const TransactionEditModal: React.FC<TransactionEditModalProps> = ({
  items,
  onClose,
  onSave,
  onDeleteItem,
  onDeleteAll,
}) => {
  const [selectedIdx, setSelectedIdx] = useState(0)
  const activeItem = items[selectedIdx] || items[0]
  const [localItem, setLocalItem] = useState<SaleDoc>({ ...activeItem })

  const availablePackages = useMemo(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('ticket_packages')
        if (saved) {
          const parsed = JSON.parse(saved)
          if (Array.isArray(parsed) && parsed.length > 0) return parsed
        }
      } catch {
        // Fallback to default
      }
    }
    return DEFAULT_TICKET_PACKAGES
  }, [])

  useEffect(() => {
    setSelectedIdx(0)
    if (items[0]) {
      setLocalItem({ ...items[0] })
    }
  }, [items])

  useEffect(() => {
    if (activeItem) {
      setLocalItem({ ...activeItem })
    }
  }, [selectedIdx, activeItem])

  if (!activeItem) return null

  const isGrouped = items.length > 1

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await onSave(localItem)
  }

  return (
    <div
      onClick={onClose}
      className='z-60 fixed inset-0 flex justify-center items-center bg-zinc-900/60 backdrop-blur-sm p-4 animate-in duration-300 fade-in'
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className='bg-white dark:bg-zinc-900 shadow-2xl p-6 border border-zinc-200 dark:border-zinc-700 rounded-4xl w-full max-w-md max-h-[90vh] overflow-y-auto scale-100 animate-in duration-300 zoom-in-95'
      >
        <div className='flex justify-between items-center mb-5'>
          <div>
            <h3 className='font-bold text-xl'>
              Edit Transaksi {activeItem.order_id ? `#${activeItem.order_id}` : ''}
            </h3>
            {isGrouped && (
              <p className='text-zinc-400 text-xs mt-0.5'>
                Pilih item yang ingin diubah atau dihapus
              </p>
            )}
          </div>
          <button
            type='button'
            onClick={onClose}
            className='flex justify-center items-center bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 rounded-full w-8 h-8 transition-colors cursor-pointer'
          >
            ✕
          </button>
        </div>

        {/* Item switcher for grouped orders */}
        {isGrouped && (
          <div className='flex flex-col gap-1.5 bg-zinc-50 dark:bg-zinc-800/60 mb-5 p-2 rounded-2xl border border-zinc-100 dark:border-zinc-800'>
            {items.map((it, idx) => {
              const isSelected = idx === selectedIdx
              return (
                <button
                  key={it.transaction_id}
                  type='button'
                  onClick={() => setSelectedIdx(idx)}
                  className={`flex justify-between items-center px-3 py-2 rounded-xl text-left text-xs font-bold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 shadow-sm'
                      : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  <span className='truncate pr-2'>
                    {idx + 1}. {it.nama_barang} ({it.qty}x)
                  </span>
                  <span className='shrink-0'>
                    Rp {it.total_harga.toLocaleString('id-ID')}
                  </span>
                </button>
              )
            })}
          </div>
        )}

        <form onSubmit={handleSubmit} className='space-y-4'>
          {localItem.type === 'OUT' ? (
            // --- EXPENSE EDIT FORM ---
            <>
              <div>
                <label className='block mb-1 pl-3 font-bold text-zinc-400 text-xs'>
                  KETERANGAN PENGELUARAN
                </label>
                <input
                  type='text'
                  className='bg-zinc-50 dark:bg-zinc-800 p-4 rounded-xl outline-none w-full font-bold text-lg'
                  value={localItem.nama_barang}
                  onChange={(e) =>
                    setLocalItem({
                      ...localItem,
                      nama_barang: e.target.value,
                    })
                  }
                />
              </div>
              <div>
                <label className='block mb-1 pl-3 font-bold text-zinc-400 text-xs'>
                  NOMINAL (RP)
                </label>
                <input
                  type='text'
                  className='bg-zinc-50 dark:bg-zinc-800 p-4 rounded-xl outline-none w-full font-bold text-lg'
                  value={localItem.total_harga.toLocaleString('id-ID')}
                  onChange={(e) =>
                    setLocalItem({
                      ...localItem,
                      total_harga: Number(e.target.value.replace(/\D/g, '')),
                    })
                  }
                />
              </div>
            </>
          ) : (
            // --- PRODUCT EDIT FORM ---
            <>
              <div>
                <label className='block mb-1 pl-3 font-bold text-zinc-400 text-xs'>
                  NAMA PAKET / ITEM
                </label>
                <input
                  type='text'
                  className='bg-zinc-50 dark:bg-zinc-800 p-3.5 rounded-xl outline-none ring-emerald-500/50 focus:ring-2 w-full font-bold text-base'
                  value={localItem.nama_barang}
                  onChange={(e) =>
                    setLocalItem({
                      ...localItem,
                      nama_barang: e.target.value,
                    })
                  }
                />
              </div>

              <div className='gap-4 grid grid-cols-2'>
                <div>
                  <label className='block mb-1 pl-3 font-bold text-zinc-400 text-xs'>
                    QTY
                  </label>
                  <input
                    type='number'
                    min='1'
                    className='bg-zinc-50 dark:bg-zinc-800 p-3.5 rounded-xl outline-none w-full font-bold text-lg text-center'
                    value={localItem.qty}
                    onChange={(e) =>
                      setLocalItem({
                        ...localItem,
                        qty: Math.max(1, Number(e.target.value)),
                      })
                    }
                  />
                </div>
                <div>
                  <label className='block mb-1 pl-3 font-bold text-zinc-400 text-xs'>
                    METODE
                  </label>
                  <select
                    className='bg-zinc-50 dark:bg-zinc-800 p-3.5 rounded-xl outline-none w-full font-bold text-lg text-center appearance-none'
                    value={localItem.metode_pembayaran}
                    onChange={(e) =>
                      setLocalItem({
                        ...localItem,
                        metode_pembayaran: e.target.value,
                      })
                    }
                  >
                    <option value='CASH'>CASH</option>
                    <option value='QRIS'>QRIS</option>
                    <option value='Website'>Website</option>
                  </select>
                </div>
              </div>

              <div>
                <label className='block mb-1 pl-3 font-bold text-zinc-400 text-xs'>
                  PILIH PAKET / VARIANT
                </label>
                <div className='gap-2 grid grid-cols-2 sm:grid-cols-3'>
                  {availablePackages.map((v: any) => {
                    const currentVariant =
                      localItem.variant || localItem.notes || ''
                    const isActive =
                      localItem.nama_barang === v.name &&
                      currentVariant === v.variant &&
                      localItem.harga_satuan === Number(v.nominal)
                    return (
                      <button
                        key={v.id}
                        type='button'
                        onClick={() =>
                          setLocalItem({
                            ...localItem,
                            nama_barang: v.name,
                            variant: v.variant,
                            notes: v.variant,
                            harga_satuan: Number(v.nominal),
                          })
                        }
                        className={`py-2 px-2 rounded-xl border-2 font-bold text-[10px] leading-tight transition-all cursor-pointer ${
                          isActive
                            ? 'bg-zinc-800 dark:bg-zinc-100 text-white dark:text-zinc-900 border-zinc-800 dark:border-zinc-100 shadow-md scale-[1.02]'
                            : 'bg-zinc-50 dark:bg-zinc-800/50 border-transparent text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
                        }`}
                      >
                        <div className='truncate'>{v.name}</div>
                        <div className='opacity-75 text-[9px] mt-0.5'>
                          Rp {Number(v.nominal).toLocaleString('id-ID')}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <label className='block mb-1 pl-3 font-bold text-zinc-400 text-xs'>
                  HARGA SATUAN
                </label>
                <input
                  type='text'
                  className='bg-zinc-50 dark:bg-zinc-800 p-3.5 rounded-xl outline-none w-full font-bold text-lg text-center'
                  value={localItem.harga_satuan.toLocaleString('id-ID')}
                  onChange={(e) =>
                    setLocalItem({
                      ...localItem,
                      harga_satuan: Number(e.target.value.replace(/\D/g, '')),
                    })
                  }
                />
              </div>

              <div>
                <label className='block mb-1 pl-3 font-bold text-zinc-400 text-xs'>
                  NOMOR HP
                </label>
                <input
                  type='tel'
                  className='bg-zinc-50 dark:bg-zinc-800 p-3.5 rounded-xl outline-none w-full font-medium text-center'
                  value={localItem.nomor_hp || ''}
                  onChange={(e) =>
                    setLocalItem({
                      ...localItem,
                      nomor_hp: e.target.value,
                    })
                  }
                  placeholder='-'
                />
              </div>
            </>
          )}

          <div className='flex gap-3 pt-4'>
            <button
              type='button'
              onClick={() => onDeleteItem(activeItem)}
              className='hover:bg-red-50 dark:hover:bg-red-900/20 px-5 py-3.5 rounded-2xl font-extrabold text-red-500 text-sm transition-colors cursor-pointer'
            >
              {isGrouped ? 'Hapus Item' : 'Hapus'}
            </button>
            <button
              type='submit'
              className='flex-1 bg-zinc-900 dark:bg-white shadow-xl py-3.5 rounded-2xl font-extrabold text-white dark:text-zinc-900 text-sm hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer'
            >
              Simpan Perubahan
            </button>
          </div>

          {isGrouped && (
            <button
              type='button'
              onClick={onDeleteAll}
              className='w-full py-2.5 rounded-xl border border-red-200 dark:border-red-900/40 bg-red-50/50 dark:bg-red-900/10 hover:bg-red-100 dark:hover:bg-red-900/30 font-bold text-red-600 dark:text-red-400 text-xs transition-colors cursor-pointer'
            >
              Hapus Semua ({items.length} Item) di Order #{activeItem.order_id}
            </button>
          )}
        </form>
      </div>
    </div>
  )
}
