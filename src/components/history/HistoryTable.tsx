import React, { useMemo } from 'react'
import type { SaleDoc } from '../../db'

interface HistoryTableProps {
  sales: SaleDoc[]
  currentCashier: string
  onEdit: (item: SaleDoc) => void
  onPrint?: (items: SaleDoc[]) => void
}

interface GroupedSale {
  key: string
  primary: SaleDoc
  items: SaleDoc[]
}

const renderVariantBadge = (variant: string, key?: string | number) => {
  if (variant === 'EVENT')
    return (
      <span
        key={key}
        className='bg-pink-100 dark:bg-pink-900/30 px-2 py-1 border border-pink-200 dark:border-pink-800 rounded-md font-bold text-[10px] text-pink-600 dark:text-pink-400 uppercase tracking-wide'
      >
        EVENT
      </span>
    )
  if (variant === 'PELAJAR')
    return (
      <span
        key={key}
        className='bg-amber-100 dark:bg-amber-900/30 px-2 py-1 border border-amber-200 dark:border-amber-800 rounded-md font-bold text-[10px] text-amber-600 dark:text-amber-400 uppercase tracking-wide'
      >
        Pelajar
      </span>
    )
  if (variant === 'OUTING')
    return (
      <span
        key={key}
        className='bg-purple-100 dark:bg-purple-900/30 px-2 py-1 border border-purple-200 dark:border-purple-800 rounded-md font-bold text-[10px] text-purple-600 dark:text-purple-400 uppercase tracking-wide'
      >
        Outing
      </span>
    )
  if (variant === 'VOUCHER')
    return (
      <span
        key={key}
        className='bg-teal-100 dark:bg-teal-900/30 px-2 py-1 border border-teal-200 dark:border-teal-800 rounded-md font-bold text-[10px] text-teal-600 dark:text-teal-400 uppercase tracking-wide'
      >
        Voucher
      </span>
    )
  return (
    <span
      key={key}
      className='bg-zinc-100 dark:bg-zinc-800 px-2 py-1 rounded-md font-bold text-[10px] text-zinc-500 uppercase tracking-wide'
    >
      {variant}
    </span>
  )
}

export const HistoryTable: React.FC<HistoryTableProps> = ({
  sales,
  currentCashier,
  onEdit,
  onPrint,
}) => {
  const groupedSales = useMemo<GroupedSale[]>(() => {
    const groupsMap = new Map<string, GroupedSale>()
    const result: GroupedSale[] = []

    for (const s of sales) {
      const key =
        s.type === 'IN' && s.order_id && s.order_id > 0
          ? `${s.tanggal.substring(0, 10)}_${s.order_id}`
          : s.transaction_id

      const existing = groupsMap.get(key)
      if (existing) {
        existing.items.push(s)
      } else {
        const group: GroupedSale = {
          key,
          primary: s,
          items: [s],
        }
        groupsMap.set(key, group)
        result.push(group)
      }
    }

    // Sort items inside each group chronologically (order added to queue)
    result.forEach((g) => {
      if (g.items.length > 1) {
        g.items.sort(
          (a, b) =>
            new Date(a.tanggal).getTime() - new Date(b.tanggal).getTime(),
        )
        g.primary = g.items[0]
      }
    })

    return result
  }, [sales])

  return (
    <div className='overflow-x-auto'>
      <table className='w-full text-sm text-left'>
        <thead className='border-zinc-100 dark:border-zinc-800 border-b font-bold text-zinc-400 text-xs uppercase'>
          <tr>
            <th className='px-2 md:px-4 py-4 font-bold text-center tracking-wider'>
              Order
            </th>
            <th className='px-2 md:px-4 py-4 font-bold tracking-wider'>
              Info Produk
            </th>
            <th className='px-2 md:px-4 py-4 font-bold tracking-wider'>
              Cashier
            </th>
            <th className='px-2 md:px-4 py-4 font-bold tracking-wider'>
              Metode
            </th>
            <th className='px-2 md:px-4 py-4 font-bold tracking-wider'>
              Variasi
            </th>
            <th className='px-2 md:px-4 py-4 font-bold text-center tracking-wider'>
              Status
            </th>
            <th className='px-2 md:px-4 py-4 font-bold text-center tracking-wider'>
              Sync
            </th>
            <th className='px-2 md:px-4 py-4 font-bold text-right tracking-wider'>
              Harga
            </th>
            <th className='px-2 md:px-4 py-4 w-10'></th>
          </tr>
        </thead>
        <tbody className='divide-y divide-zinc-50 dark:divide-zinc-800/50'>
          {groupedSales.map(({ key, primary: s, items }) => {
            const isGrouped = items.length > 1
            const activeItems = items.filter((item) => !item.is_deleted)
            const isAllDeleted = activeItems.length === 0
            const displayItems = isAllDeleted ? items : activeItems
            const totalHarga = displayItems.reduce(
              (acc, item) => acc + (Number(item.total_harga) || 0),
              0,
            )
            const totalQty = displayItems.reduce(
              (acc, item) => acc + (Number(item.qty) || 0),
              0,
            )
            const allSynced = items.every((item) => Boolean(item.is_synced))
            const uniquePayments = Array.from(
              new Set(
                displayItems.map((item) => item.metode_pembayaran || 'CASH'),
              ),
            ).join(' / ')
            const uniqueVariants = Array.from(
              new Set(
                displayItems.map(
                  (item) => item.variant || item.notes || 'REGULER',
                ),
              ),
            )

            return (
              <tr
                key={key}
                className={`group transition-all border-b border-zinc-50 dark:border-zinc-800/50 ${
                  isAllDeleted
                    ? 'bg-red-50/30 dark:bg-red-900/10 opacity-60 decoration-red-500/50'
                    : 'hover:bg-zinc-50/50 dark:hover:bg-zinc-800/20'
                }`}
              >
                <td className='px-2 md:px-4 py-4 w-16 text-center'>
                  <span className='inline-block bg-zinc-100 dark:bg-zinc-800 px-2.5 py-1 rounded-lg font-mono font-bold text-zinc-600 dark:text-zinc-400 text-xs'>
                    #{s.order_id || '?'}
                  </span>
                </td>
                <td className='px-2 md:px-4 py-4'>
                  <div className='flex items-start gap-3'>
                    <div
                      className={`min-w-12 min-h-12 w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shadow-sm border border-black/5 shrink-0 ${s.type === 'OUT' ? 'bg-red-50 text-red-500' : s.nama_barang.includes('Kid') ? 'bg-pink-50 text-pink-500' : 'bg-blue-50 text-blue-500'}`}
                    >
                      {s.type === 'OUT'
                        ? '💸'
                        : isGrouped
                          ? '🧾'
                          : s.nama_barang.includes('Kid')
                            ? '🎈'
                            : '🎫'}
                    </div>
                    <div className='min-w-0'>
                      {isGrouped ? (
                        <div className='space-y-1'>
                          {items.map((item) => (
                            <div
                              key={item.transaction_id}
                              className='flex items-center gap-1.5'
                            >
                              <span
                                className={`font-bold text-zinc-900 dark:text-zinc-100 text-sm leading-tight ${item.is_deleted ? 'line-through decoration-2 decoration-red-500/50 opacity-60' : ''}`}
                              >
                                {item.nama_barang}
                              </span>
                              <span className='font-semibold text-zinc-400 text-xs whitespace-nowrap'>
                                ({item.qty}x)
                              </span>
                              {item.is_deleted && (
                                <span className='text-red-500 text-[10px]'>
                                  (Dihapus)
                                </span>
                              )}
                              {!item.is_deleted &&
                                currentCashier === item.kasir && (
                                  <button
                                    type='button'
                                    onClick={() => onEdit(item)}
                                    className='hover:bg-zinc-100 dark:hover:bg-zinc-800 p-1 rounded-md text-zinc-300 hover:text-zinc-600 dark:hover:text-zinc-200 transition-all cursor-pointer'
                                    title={`Edit ${item.nama_barang}`}
                                  >
                                    <svg
                                      width='12'
                                      height='12'
                                      viewBox='0 0 24 24'
                                      fill='none'
                                      stroke='currentColor'
                                      strokeWidth='2'
                                    >
                                      <path d='M12 20h9' />
                                      <path d='M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z' />
                                    </svg>
                                  </button>
                                )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div
                          className={`font-bold text-zinc-900 dark:text-zinc-100 ${s.is_deleted ? 'line-through decoration-2 decoration-red-500/50' : ''}`}
                        >
                          {s.nama_barang}
                          {s.is_deleted && (
                            <span className='ml-2 text-red-500 text-xs no-underline'>
                              (Dihapus)
                            </span>
                          )}
                        </div>
                      )}
                      <div className='flex items-center gap-2 mt-0.5 font-medium text-zinc-400 text-xs'>
                        <span>
                          {new Date(s.tanggal).toLocaleTimeString('id-ID', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        {isGrouped && (
                          <span className='bg-emerald-50 dark:bg-emerald-900/30 px-1.5 py-0.5 rounded font-bold text-[10px] text-emerald-600 dark:text-emerald-400'>
                            {items.length} item digabung
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </td>
                <td className='px-2 md:px-4 py-4'>
                  <div className='inline-flex items-center gap-2 bg-zinc-100 dark:bg-zinc-800/50 px-3 py-1 rounded-full font-medium text-zinc-600 dark:text-zinc-400 text-xs'>
                    <span>👤</span>
                    {s.kasir || '-'}
                  </div>
                </td>
                <td className='px-2 md:px-4 py-4'>
                  <div className='font-bold text-zinc-700 dark:text-zinc-300 text-sm'>
                    {uniquePayments}
                  </div>
                </td>
                <td className='px-2 md:px-4 py-4'>
                  <div className='flex flex-wrap gap-1 font-medium text-xs'>
                    {s.type === 'OUT' ? (
                      <span className='font-bold text-[10px] text-zinc-300'>
                        -
                      </span>
                    ) : (
                      uniqueVariants.map((variant, idx) =>
                        renderVariantBadge(variant, `${key}_${idx}`),
                      )
                    )}
                  </div>
                </td>

                {/* Status Pembayaran */}
                <td className='px-2 md:px-4 py-4 text-center whitespace-nowrap'>
                  {s.type === 'OUT' ? (
                    <span className='bg-red-50 dark:bg-red-900/20 px-2 py-1 border border-red-100 dark:border-red-900/30 rounded-md font-bold text-[10px] text-red-500 uppercase tracking-wide'>
                      KELUAR
                    </span>
                  ) : (
                    <span className='bg-emerald-100 dark:bg-emerald-900/30 px-2 py-1 border border-emerald-200 dark:border-emerald-800 rounded-md font-bold text-[10px] text-emerald-600 dark:text-emerald-400 uppercase tracking-wide'>
                      Lunas
                    </span>
                  )}
                </td>

                {/* Sync Status */}
                <td className='px-2 md:px-4 py-4 text-center'>
                  {allSynced ? (
                    <span
                      className='inline-flex justify-center items-center bg-zinc-50 border border-zinc-200 rounded-full w-8 h-8 text-emerald-500'
                      title='Synced'
                    >
                      <svg
                        width='14'
                        height='14'
                        viewBox='0 0 24 24'
                        fill='none'
                        stroke='currentColor'
                        strokeWidth='3'
                      >
                        <polyline points='20 6 9 17 4 12' />
                      </svg>
                    </span>
                  ) : (
                    <span
                      className='inline-flex justify-center items-center bg-amber-50 border border-amber-200 rounded-full w-8 h-8 text-amber-500 animate-pulse'
                      title='Pending'
                    >
                      <svg
                        width='14'
                        height='14'
                        viewBox='0 0 24 24'
                        fill='none'
                        stroke='currentColor'
                        strokeWidth='3'
                      >
                        <circle cx='12' cy='12' r='10' />
                        <line x1='12' y1='8' x2='12' y2='12' />
                        <line x1='12' y1='16' x2='12.01' y2='16' />
                      </svg>
                    </span>
                  )}
                </td>
                <td className='px-2 md:px-4 py-4 text-right'>
                  <div
                    className={`font-bold ${s.type === 'OUT' ? 'text-red-500' : 'text-zinc-900 dark:text-zinc-100'}`}
                  >
                    Rp {totalHarga.toLocaleString('id-ID')}
                  </div>
                  <div className='font-medium text-zinc-400 text-xs'>
                    {totalQty} item
                  </div>
                </td>
                <td className='px-2 md:px-4 py-4'>
                  <div className='flex justify-end gap-2'>
                    {!isAllDeleted ? (
                      <>
                        {s.type === 'IN' && onPrint && (
                          <button
                            onClick={() => onPrint(activeItems)}
                            className='hover:bg-zinc-100 p-2 rounded-lg text-zinc-300 hover:text-zinc-600 transition-all cursor-pointer'
                            title='Cetak Ulang Struk'
                          >
                            <svg
                              width='18'
                              height='18'
                              viewBox='0 0 24 24'
                              fill='none'
                              stroke='currentColor'
                              strokeWidth='2'
                            >
                              <polyline points='6 9 6 2 18 2 18 9' />
                              <path d='M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2' />
                              <rect x='6' y='14' width='12' height='8' />
                            </svg>
                          </button>
                        )}
                        {!isGrouped && currentCashier === s.kasir && (
                          <button
                            onClick={() => onEdit(s)}
                            className='hover:bg-zinc-100 p-2 rounded-lg text-zinc-300 hover:text-zinc-600 transition-all cursor-pointer'
                            title='Edit / Hapus'
                          >
                            <svg
                              width='18'
                              height='18'
                              viewBox='0 0 24 24'
                              fill='none'
                              stroke='currentColor'
                              strokeWidth='2'
                            >
                              <path d='M12 20h9' />
                              <path d='M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z' />
                            </svg>
                          </button>
                        )}
                      </>
                    ) : (
                      <div className='flex items-center text-red-300 dark:text-red-900/40'>
                        <svg
                          width='18'
                          height='18'
                          viewBox='0 0 24 24'
                          fill='none'
                          stroke='currentColor'
                          strokeWidth='2'
                        >
                          <path d='M18 6 6 18' />
                          <path d='m6 6 12 12' />
                        </svg>
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
