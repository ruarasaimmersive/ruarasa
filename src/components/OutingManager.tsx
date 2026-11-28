import React, { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

type OutingStatus =
  | 'Menunggu Konfirmasi'
  | 'Menunggu Verifikasi DP'
  | 'Terbooking'
  | 'Selesai'

interface OutingSchedule {
  id: string
  visit_date: string
  visit_time: string
  school_name: string
  students: number
  status: OutingStatus | string
  pic_name?: string | null
  pic_phone?: string | null
  destination?: string | null
  education_level?: string | null
  teachers?: number | null
  parents?: number | null
  unit_price?: number | null
  dp_status?: string | null
  dp_bank?: string | null
  dp_amount?: number | null
  notes?: string | null
}

const STATUS_OPTIONS: OutingStatus[] = [
  'Menunggu Konfirmasi',
  'Menunggu Verifikasi DP',
  'Terbooking',
  'Selesai',
]

export const OutingManager: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [schedules, setSchedules] = useState<OutingSchedule[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [selectedDetail, setSelectedDetail] = useState<OutingSchedule | null>(null)

  const now = new Date()
  const todayWITA = now.toLocaleDateString('en-CA', {
    timeZone: 'Asia/Makassar',
  })
  const threeDaysLaterWITA = new Date(
    now.getTime() + 2 * 24 * 60 * 60 * 1000
  ).toLocaleDateString('en-CA', {
    timeZone: 'Asia/Makassar',
  })

  // State form tambah manual oleh admin/kasir
  const [visitDate, setVisitDate] = useState(todayWITA)
  const [visitTime, setVisitTime] = useState('09:00 WITA')
  const [schoolName, setSchoolName] = useState('')
  const [students, setStudents] = useState('')
  const [teachers, setTeachers] = useState('0')
  const [parents, setParents] = useState('0')
  const [destination, setDestination] = useState('RUARASA')
  const [educationLevel, setEducationLevel] = useState('SD / MI')
  const [picName, setPicName] = useState('')
  const [picPhone, setPicPhone] = useState('')
  const [unitPrice, setUnitPrice] = useState('0')
  const [status, setStatus] = useState<OutingStatus>('Terbooking')

  const loadSchedules = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('outing_schedules')
      .select('*')
      .order('visit_date', { ascending: false })
      .order('visit_time', { ascending: true })

    if (!error && data) {
      setSchedules(data as OutingSchedule[])
    }
    setLoading(false)
  }

  useEffect(() => {
    loadSchedules()
  }, [])

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!schoolName.trim() || !visitDate) return

    setSaving(true)
    const { error } = await supabase.from('outing_schedules').insert({
      visit_date: visitDate,
      visit_time: visitTime.trim() || '09:00 WITA',
      school_name: schoolName.trim(),
      students: Number(students) || 0,
      teachers: Number(teachers) || 0,
      parents: Number(parents) || 0,
      destination,
      education_level: educationLevel,
      pic_name: picName.trim() || null,
      pic_phone: picPhone.replace(/\D/g, '') || null,
      unit_price: Number(unitPrice) || 0,
      status,
    })
    setSaving(false)

    if (error) {
      alert('Gagal menyimpan jadwal: ' + error.message)
      return
    }

    setSchoolName('')
    setStudents('')
    setTeachers('0')
    setParents('0')
    setPicName('')
    setPicPhone('')
    setUnitPrice('0')
    loadSchedules()
  }

  const handleStatusChange = async (id: string, newStatus: string) => {
    const { error } = await supabase
      .from('outing_schedules')
      .update({ status: newStatus })
      .eq('id', id)

    if (error) {
      alert('Gagal mengubah status: ' + error.message)
      return
    }

    if (selectedDetail && selectedDetail.id === id) {
      setSelectedDetail({ ...selectedDetail, status: newStatus })
    }
    loadSchedules()
  }

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus jadwal "${name}"?`)) return
    await supabase.from('outing_schedules').delete().eq('id', id)
    if (selectedDetail?.id === id) setSelectedDetail(null)
    loadSchedules()
  }

  const formatDate = (dateStr: string) => {
    try {
      return new Date(`${dateStr}T00:00:00+08:00`).toLocaleDateString('id-ID', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Makassar',
      })
    } catch {
      return dateStr
    }
  }

  const formatWaNumber = (phone?: string | null) => {
    if (!phone) return ''
    const digits = phone.replace(/\D/g, '')
    if (digits.startsWith('0')) return `62${digits.slice(1)}`
    return digits
  }

  const getStatusBadgeClass = (st: string) => {
    if (st === 'Terbooking') return 'bg-sky-100 text-sky-700 border-sky-200'
    if (st.toLowerCase().includes('menunggu'))
      return 'bg-amber-100 text-amber-800 border-amber-200'
    return 'bg-zinc-100 text-zinc-600 border-zinc-200'
  }

  const pendingCount = schedules.filter((s) =>
    s.status.toLowerCase().includes('menunggu')
  ).length

  return (
    <div className='slide-in-from-bottom-4 space-y-6 mx-auto px-4 md:px-0 max-w-6xl animate-in duration-300 fade-in'>
      <div className='flex flex-wrap justify-between items-center gap-4'>
        <div>
          <div className='flex flex-wrap items-center gap-3'>
            <h1 className='font-extrabold text-zinc-900 dark:text-white text-2xl md:text-3xl tracking-tight'>
              Jadwal Outing (Internal)
            </h1>
            {pendingCount > 0 && (
              <span className='bg-amber-500 px-3 py-1 rounded-full font-black text-white text-xs'>
                {pendingCount} Pengajuan Baru
              </span>
            )}
          </div>
          <p className='text-zinc-500 text-xs md:text-sm'>
            Halaman publik <span className='font-mono font-bold'>/outing</span> menampilkan jadwal 3 hari ke depan ({formatDate(todayWITA)} s.d. {formatDate(threeDaysLaterWITA)}).
          </p>
        </div>
      </div>

      {/* Form Tambah Manual */}
      <form
        onSubmit={handleAdd}
        className='space-y-4 bg-white dark:bg-zinc-900 shadow-xl p-6 border border-zinc-100 dark:border-zinc-800 rounded-3xl'
      >
        <h3 className='font-bold text-zinc-900 dark:text-white text-base'>
          + Tambah Jadwal Outing Sekolah / Instansi
        </h3>

        <div className='gap-4 grid grid-cols-1 md:grid-cols-3'>
          <div className='md:col-span-2'>
            <label className='block mb-1.5 font-bold text-zinc-500 text-xs uppercase'>
              Nama Sekolah / Instansi *
            </label>
            <input
              type='text'
              required
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              placeholder='Contoh: SDN 1 Mataram'
              className='bg-zinc-50 dark:bg-zinc-800 px-3.5 rounded-xl w-full h-11 font-bold text-zinc-900 dark:text-white text-sm'
            />
          </div>

          <div>
            <label className='block mb-1.5 font-bold text-zinc-500 text-xs uppercase'>
              Kunjungan Ke
            </label>
            <select
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className='bg-zinc-50 dark:bg-zinc-800 px-3 rounded-xl w-full h-11 font-bold text-zinc-900 dark:text-white text-sm'
            >
              <option value='RUARASA'>RUARASA</option>
              <option value='RUARASA + NIRWANA'>RUARASA + NIRWANA</option>
              <option value='Lainnya'>Lainnya</option>
            </select>
          </div>

          <div>
            <label className='block mb-1.5 font-bold text-zinc-500 text-xs uppercase'>
              Tanggal Kunjungan *
            </label>
            <input
              type='date'
              required
              value={visitDate}
              onChange={(e) => setVisitDate(e.target.value)}
              className='bg-zinc-50 dark:bg-zinc-800 px-3 rounded-xl w-full h-11 font-bold text-zinc-900 dark:text-white text-sm'
            />
          </div>

          <div>
            <label className='block mb-1.5 font-bold text-zinc-500 text-xs uppercase'>
              Jam Kedatangan
            </label>
            <input
              type='text'
              value={visitTime}
              onChange={(e) => setVisitTime(e.target.value)}
              placeholder='09:00 WITA'
              className='bg-zinc-50 dark:bg-zinc-800 px-3 rounded-xl w-full h-11 font-bold text-zinc-900 dark:text-white text-sm'
            />
          </div>

          <div>
            <label className='block mb-1.5 font-bold text-zinc-500 text-xs uppercase'>
              Jenjang Sekolah
            </label>
            <select
              value={educationLevel}
              onChange={(e) => setEducationLevel(e.target.value)}
              className='bg-zinc-50 dark:bg-zinc-800 px-3 rounded-xl w-full h-11 font-bold text-zinc-900 dark:text-white text-sm'
            >
              <option value='PAUD / TK'>PAUD / TK</option>
              <option value='SD / MI'>SD / MI</option>
              <option value='SMP / MTs'>SMP / MTs</option>
              <option value='SMA / SMK / MA'>SMA / SMK / MA</option>
              <option value='Lainnya'>Lainnya</option>
            </select>
          </div>

          <div className='gap-2 grid grid-cols-3'>
            <div>
              <label className='block mb-1.5 font-bold text-zinc-500 text-[11px] uppercase'>
                Siswa
              </label>
              <input
                type='number'
                min='0'
                value={students}
                onChange={(e) => setStudents(e.target.value)}
                placeholder='30'
                className='bg-zinc-50 dark:bg-zinc-800 px-3 rounded-xl w-full h-11 font-bold text-zinc-900 dark:text-white text-sm'
              />
            </div>
            <div>
              <label className='block mb-1.5 font-bold text-zinc-500 text-[11px] uppercase'>
                Guru
              </label>
              <input
                type='number'
                min='0'
                value={teachers}
                onChange={(e) => setTeachers(e.target.value)}
                placeholder='0'
                className='bg-zinc-50 dark:bg-zinc-800 px-3 rounded-xl w-full h-11 font-bold text-zinc-900 dark:text-white text-sm'
              />
            </div>
            <div>
              <label className='block mb-1.5 font-bold text-zinc-500 text-[11px] uppercase'>
                Wali
              </label>
              <input
                type='number'
                min='0'
                value={parents}
                onChange={(e) => setParents(e.target.value)}
                placeholder='0'
                className='bg-zinc-50 dark:bg-zinc-800 px-3 rounded-xl w-full h-11 font-bold text-zinc-900 dark:text-white text-sm'
              />
            </div>
          </div>

          <div>
            <label className='block mb-1.5 font-bold text-zinc-500 text-xs uppercase'>
              Nama PIC & No. WA (Opsional)
            </label>
            <div className='gap-2 grid grid-cols-2'>
              <input
                type='text'
                value={picName}
                onChange={(e) => setPicName(e.target.value)}
                placeholder='Nama PIC'
                className='bg-zinc-50 dark:bg-zinc-800 px-3 rounded-xl w-full h-11 font-bold text-zinc-900 dark:text-white text-xs'
              />
              <input
                type='tel'
                value={picPhone}
                onChange={(e) => setPicPhone(e.target.value.replace(/\D/g, ''))}
                placeholder='0812...'
                className='bg-zinc-50 dark:bg-zinc-800 px-3 rounded-xl w-full h-11 font-bold text-zinc-900 dark:text-white text-xs'
              />
            </div>
          </div>

          <div>
            <label className='block mb-1.5 font-bold text-zinc-500 text-xs uppercase'>
              Harga Satuan Deal (Rp)
            </label>
            <input
              type='number'
              min='0'
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
              placeholder='25000'
              className='bg-zinc-50 dark:bg-zinc-800 px-3.5 rounded-xl w-full h-11 font-bold text-zinc-900 dark:text-white text-sm'
            />
          </div>

          <div>
            <label className='block mb-1.5 font-bold text-zinc-500 text-xs uppercase'>
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as OutingStatus)}
              className='bg-zinc-50 dark:bg-zinc-800 px-3 rounded-xl w-full h-11 font-bold text-zinc-900 dark:text-white text-sm'
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className='flex items-end md:col-span-2'>
            <button
              type='submit'
              disabled={saving}
              className='bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 rounded-xl w-full h-11 font-bold text-white text-sm transition-all cursor-pointer'
            >
              {saving ? 'Menyimpan...' : 'Simpan Jadwal Outing'}
            </button>
          </div>
        </div>
      </form>

      {/* Tabel Semua Jadwal Lengkap Sesuai Inputan Form */}
      <div className='bg-white dark:bg-zinc-900 shadow-xl p-6 border border-zinc-100 dark:border-zinc-800 rounded-3xl overflow-hidden'>
        <div className='flex flex-wrap justify-between items-center gap-2 mb-4'>
          <div>
            <h3 className='font-bold text-zinc-900 dark:text-white text-base'>
              Semua Jadwal Outing ({schedules.length})
            </h3>
            <p className='text-zinc-400 text-xs'>
              Geser tabel ke samping untuk melihat seluruh rincian peserta, harga deal, DP, dan catatan.
            </p>
          </div>
        </div>

        {loading ? (
          <p className='py-8 text-zinc-400 text-sm text-center'>Memuat jadwal...</p>
        ) : schedules.length === 0 ? (
          <p className='py-8 text-zinc-400 text-sm text-center'>
            Belum ada jadwal outing tersimpan.
          </p>
        ) : (
          <div className='overflow-x-auto'>
            <table className='w-full text-sm text-left border-collapse'>
              <thead>
                <tr className='border-zinc-100 dark:border-zinc-800 border-b font-bold text-zinc-400 text-[11px] uppercase tracking-wider whitespace-nowrap'>
                  <th className='left-0 z-10 sticky bg-white dark:bg-zinc-900 px-3 py-3'>
                    Tanggal &amp; Jam
                  </th>
                  <th className='px-3 py-3'>Sekolah / Instansi</th>
                  <th className='px-3 py-3'>Tujuan &amp; Jenjang</th>
                  <th className='px-3 py-3'>PIC / WhatsApp</th>
                  <th className='px-3 py-3 text-center'>Siswa</th>
                  <th className='px-3 py-3 text-center'>Guru</th>
                  <th className='px-3 py-3 text-center'>Wali</th>
                  <th className='px-3 py-3 text-right'>Harga &amp; Total</th>
                  <th className='px-3 py-3'>Pembayaran DP</th>
                  <th className='px-3 py-3'>Catatan</th>
                  <th className='px-3 py-3 text-center'>Status</th>
                  <th className='px-3 py-3 text-right'>Aksi</th>
                </tr>
              </thead>
              <tbody className='divide-y divide-zinc-100 dark:divide-zinc-800'>
                {schedules.map((item) => {
                  const isPublicVisible =
                    item.visit_date >= todayWITA &&
                    item.visit_date <= threeDaysLaterWITA
                  const unitPriceVal = Number(item.unit_price || 0)
                  const totalEstimate = Number(item.students || 0) * unitPriceVal
                  const dpAmountVal = Number(item.dp_amount || 0)

                  return (
                    <tr
                      key={item.id}
                      className={
                        isPublicVisible
                          ? 'bg-emerald-50/40 dark:bg-emerald-950/20'
                          : 'hover:bg-zinc-50/60 dark:hover:bg-zinc-800/30'
                      }
                    >
                      {/* Tanggal & Jam (Sticky Left) */}
                      <td className='left-0 z-10 sticky bg-white dark:bg-zinc-900 px-3 py-3.5 whitespace-nowrap'>
                        <div className='font-bold text-zinc-900 dark:text-white'>
                          {formatDate(item.visit_date)}
                        </div>
                        <div className='flex items-center gap-1.5 mt-0.5 text-zinc-500 text-xs'>
                          <span>{item.visit_time}</span>
                          {isPublicVisible && (
                            <span className='bg-emerald-500 px-1.5 py-0.2 rounded font-black text-[9px] text-white uppercase'>
                              Publik
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Sekolah / Instansi */}
                      <td className='px-3 py-3.5 min-w-[170px] font-bold text-zinc-900 dark:text-white'>
                        {item.school_name}
                      </td>

                      {/* Tujuan & Jenjang */}
                      <td className='px-3 py-3.5 whitespace-nowrap'>
                        <span className='inline-block bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded font-bold text-[11px] text-zinc-700 dark:text-zinc-200'>
                          {item.destination || 'RUARASA'}
                        </span>
                        <div className='mt-1 text-zinc-500 text-xs'>
                          {item.education_level || '-'}
                        </div>
                      </td>

                      {/* PIC / WhatsApp */}
                      <td className='px-3 py-3.5 text-xs whitespace-nowrap'>
                        {item.pic_name ? (
                          <div>
                            <div className='font-bold text-zinc-800 dark:text-zinc-200'>
                              {item.pic_name}
                            </div>
                            {item.pic_phone && (
                              <a
                                href={`https://wa.me/${formatWaNumber(item.pic_phone)}`}
                                target='_blank'
                                rel='noopener noreferrer'
                                className='inline-flex items-center gap-1 mt-0.5 font-semibold text-emerald-600 hover:underline'
                              >
                                {item.pic_phone} ↗
                              </a>
                            )}
                          </div>
                        ) : (
                          <span className='text-zinc-400'>-</span>
                        )}
                      </td>

                      {/* Siswa */}
                      <td className='px-3 py-3.5 font-black text-sky-600 text-center whitespace-nowrap'>
                        {item.students}
                      </td>

                      {/* Guru */}
                      <td className='px-3 py-3.5 font-bold text-zinc-700 dark:text-zinc-300 text-center whitespace-nowrap'>
                        {item.teachers ?? 0}
                      </td>

                      {/* Wali */}
                      <td className='px-3 py-3.5 font-bold text-zinc-700 dark:text-zinc-300 text-center whitespace-nowrap'>
                        {item.parents ?? 0}
                      </td>

                      {/* Harga Satuan & Estimasi Total */}
                      <td className='px-3 py-3.5 text-right whitespace-nowrap'>
                        {unitPriceVal > 0 ? (
                          <div>
                            <div className='font-bold text-emerald-600 text-xs'>
                              @Rp {unitPriceVal.toLocaleString('id-ID')}
                            </div>
                            <div className='font-black text-zinc-900 dark:text-white text-xs'>
                              Total: Rp {totalEstimate.toLocaleString('id-ID')}
                            </div>
                          </div>
                        ) : (
                          <span className='text-zinc-400 text-xs'>-</span>
                        )}
                      </td>

                      {/* Pembayaran DP */}
                      <td className='px-3 py-3.5 min-w-[170px] text-xs'>
                        {item.dp_status ? (
                          <div>
                            <div className='font-bold text-zinc-800 dark:text-zinc-200 leading-snug'>
                              {item.dp_status}
                            </div>
                            {(dpAmountVal > 0 || item.dp_bank) && (
                              <div className='mt-0.5 text-[11px] text-sky-600 font-semibold'>
                                {dpAmountVal > 0
                                  ? `Rp ${dpAmountVal.toLocaleString('id-ID')}`
                                  : ''}
                                {item.dp_bank ? ` (${item.dp_bank})` : ''}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className='text-zinc-400'>-</span>
                        )}
                      </td>

                      {/* Catatan */}
                      <td className='px-3 py-3.5 max-w-[180px] text-zinc-600 dark:text-zinc-300 text-xs'>
                        {item.notes ? (
                          <p className='line-clamp-2' title={item.notes}>
                            {item.notes}
                          </p>
                        ) : (
                          <span className='text-zinc-400'>-</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className='px-3 py-3.5 text-center whitespace-nowrap'>
                        <select
                          value={item.status}
                          onChange={(e) =>
                            handleStatusChange(item.id, e.target.value)
                          }
                          className={`px-2.5 py-1 border rounded-full font-black text-[10px] uppercase cursor-pointer focus:outline-none ${getStatusBadgeClass(
                            item.status
                          )}`}
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt} className='bg-white text-zinc-900'>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* Aksi */}
                      <td className='px-3 py-3.5 text-right whitespace-nowrap'>
                        <div className='inline-flex items-center gap-1.5'>
                          <button
                            type='button'
                            onClick={() => setSelectedDetail(item)}
                            className='bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 px-2.5 py-1 rounded-lg font-bold text-zinc-700 dark:text-zinc-200 text-xs cursor-pointer'
                          >
                            Detail
                          </button>
                          <button
                            type='button'
                            onClick={() =>
                              handleDelete(item.id, item.school_name)
                            }
                            className='bg-red-50 hover:bg-red-100 px-2.5 py-1 rounded-lg font-bold text-red-600 text-xs cursor-pointer'
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Detail Pengajuan */}
      {selectedDetail && (
        <div
          className='z-50 fixed inset-0 flex justify-center items-center bg-black/60 backdrop-blur-sm p-4'
          onClick={() => setSelectedDetail(null)}
        >
          <div
            className='space-y-4 bg-white dark:bg-zinc-900 shadow-2xl p-6 border border-zinc-200 dark:border-zinc-700 rounded-3xl w-full max-w-md text-left'
            onClick={(e) => e.stopPropagation()}
          >
            <div className='flex justify-between items-start gap-3'>
              <div>
                <span className='font-bold text-[10px] text-emerald-600 uppercase tracking-wider'>
                  Rincian Booking Outing Class
                </span>
                <h4 className='font-black text-zinc-900 dark:text-white text-lg'>
                  {selectedDetail.school_name}
                </h4>
              </div>
              <button
                type='button'
                onClick={() => setSelectedDetail(null)}
                className='text-zinc-400 hover:text-zinc-600 cursor-pointer'
              >
                ✕
              </button>
            </div>

            <div className='space-y-2 bg-zinc-50 dark:bg-zinc-800/70 p-4 rounded-2xl text-xs'>
              <div className='flex justify-between'>
                <span className='text-zinc-500'>Jadwal:</span>
                <span className='font-bold text-zinc-900 dark:text-white'>
                  {formatDate(selectedDetail.visit_date)} •{' '}
                  {selectedDetail.visit_time}
                </span>
              </div>
              <div className='flex justify-between'>
                <span className='text-zinc-500'>PIC &amp; WA:</span>
                <span className='font-bold text-zinc-900 dark:text-white'>
                  {selectedDetail.pic_name || '-'} (
                  {selectedDetail.pic_phone || '-'})
                </span>
              </div>
              <div className='flex justify-between'>
                <span className='text-zinc-500'>Kunjungan &amp; Jenjang:</span>
                <span className='font-bold text-zinc-900 dark:text-white'>
                  {selectedDetail.destination || 'RUARASA'} •{' '}
                  {selectedDetail.education_level || '-'}
                </span>
              </div>
              <div className='flex justify-between'>
                <span className='text-zinc-500'>Rincian Peserta:</span>
                <span className='font-bold text-zinc-900 dark:text-white'>
                  {selectedDetail.students} Siswa, {selectedDetail.teachers || 0}{' '}
                  Guru, {selectedDetail.parents || 0} Wali
                </span>
              </div>
              <div className='flex justify-between'>
                <span className='text-zinc-500'>Harga Satuan Deal:</span>
                <span className='font-bold text-emerald-600'>
                  {(selectedDetail.unit_price || 0) > 0
                    ? `Rp ${(selectedDetail.unit_price || 0).toLocaleString('id-ID')}/siswa`
                    : 'Belum ditentukan'}
                </span>
              </div>
              {(selectedDetail.unit_price || 0) > 0 && (
                <div className='flex justify-between'>
                  <span className='text-zinc-500'>Estimasi Total Siswa:</span>
                  <span className='font-black text-zinc-900 dark:text-white'>
                    Rp{' '}
                    {(
                      selectedDetail.students * (selectedDetail.unit_price || 0)
                    ).toLocaleString('id-ID')}
                  </span>
                </div>
              )}
              <div className='pt-2 border-zinc-200 dark:border-zinc-700 border-t'>
                <div className='flex justify-between'>
                  <span className='text-zinc-500'>Status DP:</span>
                  <span className='font-bold text-zinc-900 dark:text-white'>
                    {selectedDetail.dp_status || '-'}
                  </span>
                </div>
                {selectedDetail.dp_bank && (
                  <div className='flex justify-between mt-1'>
                    <span className='text-zinc-500'>Bank Pengirim:</span>
                    <span className='font-bold text-zinc-900 dark:text-white'>
                      {selectedDetail.dp_bank}
                    </span>
                  </div>
                )}
                {(selectedDetail.dp_amount || 0) > 0 && (
                  <div className='flex justify-between mt-1'>
                    <span className='text-zinc-500'>Nominal DP:</span>
                    <span className='font-black text-sky-600'>
                      Rp {(selectedDetail.dp_amount || 0).toLocaleString('id-ID')}
                    </span>
                  </div>
                )}
              </div>
              {selectedDetail.notes && (
                <div className='pt-2 border-zinc-200 dark:border-zinc-700 border-t'>
                  <span className='block text-zinc-500'>Catatan Khusus:</span>
                  <p className='mt-0.5 font-medium text-zinc-800 dark:text-zinc-200'>
                    {selectedDetail.notes}
                  </p>
                </div>
              )}
            </div>

            <div className='flex gap-2'>
              {selectedDetail.pic_phone && (
                <a
                  href={`https://wa.me/${formatWaNumber(
                    selectedDetail.pic_phone
                  )}?text=${encodeURIComponent(
                    `Halo ${selectedDetail.pic_name || 'Bapak/Ibu'}, kami dari Rua Rasa Immersive Edupark ingin mengonfirmasi pengajuan Outing Class untuk ${selectedDetail.school_name} pada tanggal ${formatDate(selectedDetail.visit_date)}.`
                  )}`}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='flex flex-1 justify-center items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 py-2.5 rounded-xl font-bold text-white text-xs'
                >
                  Chat WA PIC
                </a>
              )}
              {selectedDetail.status !== 'Terbooking' && (
                <button
                  type='button'
                  onClick={() =>
                    handleStatusChange(selectedDetail.id, 'Terbooking')
                  }
                  className='flex-1 bg-sky-600 hover:bg-sky-500 py-2.5 rounded-xl font-bold text-white text-xs cursor-pointer'
                >
                  Set Terbooking
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}