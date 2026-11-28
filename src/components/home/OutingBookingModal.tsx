import React, { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { supabase } from '../../lib/supabase'
import { LOCATION } from '../../constants'

interface OutingBookingModalProps {
  defaultWaUrl: string
}

const DESTINATION_OPTIONS = ['RUARASA', 'RUARASA + NIRWANA', 'Lainnya']
const EDUCATION_OPTIONS = [
  'PAUD / TK',
  'SD / MI',
  'SMP / MTs',
  'SMA / SMK / MA',
  'Lainnya',
]
const DP_STATUS_OPTIONS = [
  'Sudah Transfer DP',
  'Baru Cek Jadwal / Bayar Nanti Setelah Konfirmasi Admin',
  'Pembayaran Langsung di Lokasi (Cash)',
]

export const OutingBookingModal: React.FC<OutingBookingModalProps> = ({
  defaultWaUrl,
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [copiedRek, setCopiedRek] = useState(false)

  // Bagian 1: Data Utama
  const [picName, setPicName] = useState('')
  const [picPhone, setPicPhone] = useState('')
  const [schoolName, setSchoolName] = useState('')
  const [visitDate, setVisitDate] = useState('')
  const [visitTime, setVisitTime] = useState('')

  // Bagian 2: Rincian Peserta & Harga
  const [destination, setDestination] = useState('RUARASA')
  const [destinationOther, setDestinationOther] = useState('')
  const [educationLevel, setEducationLevel] = useState('SD / MI')
  const [educationOther, setEducationOther] = useState('')
  const [students, setStudents] = useState<string>('')
  const [teachers, setTeachers] = useState<string>('0')
  const [parents, setParents] = useState<string>('0')
  const [unitPrice, setUnitPrice] = useState<string>('0')

  // Bagian 3: Pembayaran DP & Konfirmasi
  const [dpStatus, setDpStatus] = useState(DP_STATUS_OPTIONS[1])
  const [dpBank, setDpBank] = useState('')
  const [dpAmount, setDpAmount] = useState<string>('0')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    setMounted(true)
  }, [])

  // Kunci scroll halaman utama saat modal terbuka
  useEffect(() => {
    if (!isOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [isOpen])

  const numStudents = Math.max(0, parseInt(students || '0', 10) || 0)
  const numTeachers = Math.max(0, parseInt(teachers || '0', 10) || 0)
  const numParents = Math.max(0, parseInt(parents || '0', 10) || 0)
  const numUnitPrice = Math.max(0, parseInt(unitPrice || '0', 10) || 0)
  const numDpAmount = Math.max(0, parseInt(dpAmount || '0', 10) || 0)

  const estimatedTotal = numStudents * numUnitPrice

  const resolvedDestination =
    destination === 'Lainnya' && destinationOther.trim()
      ? destinationOther.trim()
      : destination
  const resolvedEducation =
    educationLevel === 'Lainnya' && educationOther.trim()
      ? educationOther.trim()
      : educationLevel

  const formatDateIndo = (dateStr: string) => {
    if (!dateStr) return '-'
    try {
      const d = new Date(`${dateStr}T00:00:00+08:00`)
      return d.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'Asia/Makassar',
      })
    } catch {
      return dateStr
    }
  }

  const buildWhatsAppConfirmationUrl = () => {
    const adminPhone = `62${LOCATION.whatsapp[0].replace(/^0/, '')}`
    const lines = [
      '*PENGAJUAN JADWAL OUTING CLASS - RUARASA*',
      '',
      `*Asal Sekolah / Instansi:* ${schoolName.trim()}`,
      `*Nama PIC:* ${picName.trim()}`,
      `*No. WhatsApp:* ${picPhone.trim()}`,
      `*Hari / Tanggal:* ${formatDateIndo(visitDate)}`,
      `*Jam Kunjungan:* ${visitTime.trim()}`,
      '',
      '*Rincian Peserta & Paket:*',
      `• Kunjungan ke: ${resolvedDestination}`,
      `• Jenjang Sekolah: ${resolvedEducation}`,
      `• Jumlah Siswa: ${numStudents} orang`,
      `• Jumlah Guru Pendamping: ${numTeachers} orang`,
      `• Jumlah Wali Murid: ${numParents} orang`,
      `• Harga Satuan (Owner/Marketing): ${numUnitPrice > 0 ? `Rp ${numUnitPrice.toLocaleString('id-ID')}/siswa` : 'Belum ditentukan'}`,
      ...(numUnitPrice > 0
        ? [
            `• Estimasi Total Siswa: Rp ${estimatedTotal.toLocaleString('id-ID')}`,
          ]
        : []),
      '',
      '*Konfirmasi Pembayaran DP:*',
      `• Status DP: ${dpStatus}`,
      ...(dpBank.trim() ? [`• Metode / Bank Pengirim: ${dpBank.trim()}`] : []),
      ...(numDpAmount > 0
        ? [`• Nominal DP: Rp ${numDpAmount.toLocaleString('id-ID')}`]
        : []),
      ...(notes.trim() ? [`• Catatan Tambahan: ${notes.trim()}`] : []),
      '',
      'Mohon konfirmasi ketersediaan jadwal tersebut. Terima kasih!',
    ]

    return `https://wa.me/${adminPhone}?text=${encodeURIComponent(lines.join('\n'))}`
  }

  const handleCopyRekening = async () => {
    try {
      await navigator.clipboard.writeText('0002101880008957')
      setCopiedRek(true)
      setTimeout(() => setCopiedRek(false), 2000)
    } catch {
      // ignore
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')

    if (
      !picName.trim() ||
      !picPhone.trim() ||
      !schoolName.trim() ||
      !visitDate ||
      !visitTime.trim()
    ) {
      setErrorMsg('Mohon lengkapi semua data utama dan jadwal kunjungan.')
      return
    }

    if (!/^\d{8,15}$/.test(picPhone.replace(/\s+/g, ''))) {
      setErrorMsg(
        'Nomor WhatsApp harus berupa angka saja (contoh: 081913334489).'
      )
      return
    }

    if (numStudents <= 0) {
      setErrorMsg('Jumlah siswa harus lebih dari 0.')
      return
    }

    setIsSubmitting(true)
    try {
      const { error } = await supabase.from('outing_schedules').insert([
        {
          school_name: schoolName.trim(),
          visit_date: visitDate,
          visit_time: visitTime.trim(),
          students: numStudents,
          status:
            dpStatus === 'Sudah Transfer DP'
              ? 'Menunggu Verifikasi DP'
              : 'Menunggu Konfirmasi',
          pic_name: picName.trim(),
          pic_phone: picPhone.replace(/\s+/g, ''),
          destination: resolvedDestination,
          education_level: resolvedEducation,
          teachers: numTeachers,
          parents: numParents,
          unit_price: numUnitPrice,
          dp_status: dpStatus,
          dp_bank: dpBank.trim() || null,
          dp_amount: numDpAmount,
          notes: notes.trim() || null,
        },
      ])

      if (error) {
        throw error
      }

      setIsSubmitted(true)
    } catch (err: any) {
      console.error('Gagal menyimpan pengajuan outing:', err)
      setErrorMsg(
        err?.message ||
          'Terjadi kendala saat menyimpan data ke sistem. Anda tetap dapat mengirim data via WhatsApp.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetForm = () => {
    setIsSubmitted(false)
    setErrorMsg('')
    setPicName('')
    setPicPhone('')
    setSchoolName('')
    setVisitDate('')
    setVisitTime('')
    setDestination('RUARASA')
    setDestinationOther('')
    setEducationLevel('SD / MI')
    setEducationOther('')
    setStudents('')
    setTeachers('0')
    setParents('0')
    setUnitPrice('0')
    setDpStatus(DP_STATUS_OPTIONS[1])
    setDpBank('')
    setDpAmount('0')
    setNotes('')
  }

  const modalContent =
    isOpen && mounted
      ? createPortal(
          <div
            className="z-[9999] fixed inset-0 flex justify-center items-end sm:items-center bg-zinc-950/80 backdrop-blur-md p-0 sm:p-4 md:p-6"
            onClick={() => setIsOpen(false)}
          >
            <div
              className="relative flex flex-col bg-white shadow-2xl border border-zinc-200 rounded-t-3xl sm:rounded-3xl w-full max-w-2xl max-h-[92dvh] sm:max-h-[90dvh] overflow-hidden text-zinc-900 text-left animate-in duration-200 fade-in zoom-in-95"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Sticky Modal Header */}
              <div className="flex shrink-0 justify-between items-center gap-4 bg-zinc-900 px-5 sm:px-7 py-4 sm:py-5 text-white">
                <div>
                  <span className="block font-bold text-[10px] sm:text-[11px] text-emerald-400 uppercase tracking-widest">
                    Formulir Pemesanan Jadwal
                  </span>
                  <h3 className="font-black text-lg sm:text-2xl leading-tight">
                    Booking Outing Class
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="flex shrink-0 justify-center items-center bg-white/10 hover:bg-white/20 rounded-full w-9 h-9 font-bold text-white text-sm transition-colors cursor-pointer"
                  aria-label="Tutup form"
                >
                  ✕
                </button>
              </div>

              {isSubmitted ? (
                <div className="space-y-5 p-6 sm:p-8 overflow-y-auto text-center">
                  <div className="flex justify-center items-center bg-emerald-100 mx-auto rounded-full w-16 h-16 text-3xl">
                    ✅
                  </div>
                  <div>
                    <h4 className="font-black text-zinc-900 text-xl sm:text-2xl">
                      Pengajuan Jadwal Terkirim!
                    </h4>
                    <p className="mx-auto mt-2 max-w-md text-zinc-600 text-xs sm:text-sm leading-relaxed">
                      Data kunjungan <strong>{schoolName}</strong> pada{' '}
                      <strong>{formatDateIndo(visitDate)}</strong> telah
                      tersimpan di sistem kami. Silakan lanjutkan konfirmasi ke
                      WhatsApp admin agar jadwal segera dikunci.
                    </p>
                  </div>

                  <div className="space-y-2 bg-zinc-50 p-4 border border-zinc-200 rounded-2xl text-xs text-left">
                    <div className="flex justify-between gap-2">
                      <span className="text-zinc-500">PIC / No. WA:</span>
                      <span className="font-bold text-zinc-900 text-right">
                        {picName} ({picPhone})
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-zinc-500">Tujuan & Jenjang:</span>
                      <span className="font-bold text-zinc-900 text-right">
                        {resolvedDestination} • {resolvedEducation}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-zinc-500">Peserta:</span>
                      <span className="font-bold text-zinc-900 text-right">
                        {numStudents} Siswa, {numTeachers} Guru, {numParents}{' '}
                        Wali
                      </span>
                    </div>
                    {numUnitPrice > 0 && (
                      <div className="flex justify-between gap-2 pt-2 border-zinc-200 border-t">
                        <span className="text-zinc-500">
                          Estimasi ({numStudents} × Rp{' '}
                          {numUnitPrice.toLocaleString('id-ID')}):
                        </span>
                        <span className="font-black text-emerald-700">
                          Rp {estimatedTotal.toLocaleString('id-ID')}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex sm:flex-row flex-col gap-3 pt-2">
                    <a
                      href={buildWhatsAppConfirmationUrl()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex flex-1 justify-center items-center gap-2 bg-emerald-600 hover:bg-emerald-500 shadow-lg shadow-emerald-600/20 px-6 py-3.5 rounded-2xl font-black text-white text-sm transition-all"
                    >
                      <span>💬 Kirim Konfirmasi ke WA Admin</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        resetForm()
                        setIsOpen(false)
                        window.location.reload()
                      }}
                      className="bg-zinc-100 hover:bg-zinc-200 px-5 py-3.5 rounded-2xl font-bold text-zinc-700 text-sm transition-colors cursor-pointer"
                    >
                      Selesai
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="flex flex-col flex-1 min-h-0 overflow-hidden"
                >
                  {/* Scrollable Form Body */}
                  <div className="flex-1 space-y-6 p-5 sm:p-7 overflow-y-auto overscroll-contain">
                    <p className="bg-emerald-50/90 p-3.5 border border-emerald-200/80 rounded-2xl text-emerald-900 text-xs leading-relaxed">
                      Silakan lengkapi data di bawah ini untuk pemesanan jadwal
                      kunjungan <strong>Outing Class</strong>. Tim kami akan
                      menghubungi Anda melalui WhatsApp untuk konfirmasi lebih
                      lanjut.
                    </p>

                    {errorMsg && (
                      <div className="bg-red-50 p-3.5 border border-red-200 rounded-2xl font-semibold text-red-700 text-xs">
                        ⚠️ {errorMsg}
                      </div>
                    )}

                    {/* BAGIAN 1: DATA UTAMA */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-2.5 pb-2 border-zinc-200 border-b">
                        <span className="flex shrink-0 justify-center items-center bg-zinc-900 rounded-full w-6 h-6 font-black text-white text-xs">
                          1
                        </span>
                        <h4 className="font-black text-zinc-900 text-xs sm:text-sm uppercase tracking-wider">
                          Data Utama & Jadwal Kunjungan
                        </h4>
                      </div>

                      <div className="gap-4 grid grid-cols-1 sm:grid-cols-2">
                        <div>
                          <label className="block mb-1.5 font-bold text-zinc-700 text-xs">
                            Nama Lengkap Penanggung Jawab (PIC){' '}
                            <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={picName}
                            onChange={(e) => setPicName(e.target.value)}
                            placeholder="Contoh: Ibu Siti Aminah, S.Pd"
                            className="bg-zinc-50 focus:bg-white px-3.5 py-2.5 border border-zinc-300 focus:border-emerald-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 w-full text-sm transition-all"
                          />
                        </div>

                        <div>
                          <label className="block mb-1.5 font-bold text-zinc-700 text-xs">
                            Nomor WhatsApp Aktif{' '}
                            <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="tel"
                            inputMode="numeric"
                            required
                            value={picPhone}
                            onChange={(e) =>
                              setPicPhone(e.target.value.replace(/\D/g, ''))
                            }
                            placeholder="Contoh: 081913334489"
                            className="bg-zinc-50 focus:bg-white px-3.5 py-2.5 border border-zinc-300 focus:border-emerald-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 w-full text-sm transition-all"
                          />
                          <span className="block mt-1 text-[11px] text-zinc-400">
                            Masukkan angka saja (Contoh: 081913334489)
                          </span>
                        </div>
                      </div>

                      <div>
                        <label className="block mb-1.5 font-bold text-zinc-700 text-xs">
                          Asal Sekolah / Instansi{' '}
                          <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={schoolName}
                          onChange={(e) => setSchoolName(e.target.value)}
                          placeholder="Contoh: SDN 1 Mataram / TK Islam Terpadu"
                          className="bg-zinc-50 focus:bg-white px-3.5 py-2.5 border border-zinc-300 focus:border-emerald-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 w-full text-sm transition-all"
                        />
                      </div>

                      <div className="gap-4 grid grid-cols-1 sm:grid-cols-2">
                        <div>
                          <label className="block mb-1.5 font-bold text-zinc-700 text-xs">
                            Hari / Tanggal Kunjungan{' '}
                            <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="date"
                            required
                            value={visitDate}
                            onChange={(e) => setVisitDate(e.target.value)}
                            className="bg-zinc-50 focus:bg-white px-3.5 py-2.5 border border-zinc-300 focus:border-emerald-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 w-full text-sm transition-all"
                          />
                        </div>

                        <div>
                          <label className="block mb-1.5 font-bold text-zinc-700 text-xs">
                            Jam / Waktu Kunjungan{' '}
                            <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={visitTime}
                            onChange={(e) => setVisitTime(e.target.value)}
                            placeholder="Contoh: 08.00 - 11.00 WITA"
                            className="bg-zinc-50 focus:bg-white px-3.5 py-2.5 border border-zinc-300 focus:border-emerald-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 w-full text-sm transition-all"
                          />
                        </div>
                      </div>
                    </div>

                    {/* BAGIAN 2: RINCIAN PESERTA & HARGA */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-2.5 pb-2 border-zinc-200 border-b">
                        <span className="flex shrink-0 justify-center items-center bg-zinc-900 rounded-full w-6 h-6 font-black text-white text-xs">
                          2
                        </span>
                        <h4 className="font-black text-zinc-900 text-xs sm:text-sm uppercase tracking-wider">
                          Rincian Peserta Outing Class & Harga
                        </h4>
                      </div>

                      <div className="gap-4 grid grid-cols-1 sm:grid-cols-2">
                        <div>
                          <label className="block mb-1.5 font-bold text-zinc-700 text-xs">
                            Kunjungan ke <span className="text-red-500">*</span>
                          </label>
                          <select
                            value={destination}
                            onChange={(e) => setDestination(e.target.value)}
                            className="bg-zinc-50 focus:bg-white px-3.5 py-2.5 border border-zinc-300 focus:border-emerald-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 w-full text-sm transition-all"
                          >
                            {DESTINATION_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                          {destination === 'Lainnya' && (
                            <input
                              type="text"
                              value={destinationOther}
                              onChange={(e) =>
                                setDestinationOther(e.target.value)
                              }
                              placeholder="Tuliskan tujuan kunjungan..."
                              className="bg-zinc-50 focus:bg-white mt-2 px-3.5 py-2 border border-zinc-300 rounded-xl focus:outline-none w-full text-xs"
                            />
                          )}
                        </div>

                        <div>
                          <label className="block mb-1.5 font-bold text-zinc-700 text-xs">
                            Jenjang Sekolah{' '}
                            <span className="text-red-500">*</span>
                          </label>
                          <select
                            value={educationLevel}
                            onChange={(e) => setEducationLevel(e.target.value)}
                            className="bg-zinc-50 focus:bg-white px-3.5 py-2.5 border border-zinc-300 focus:border-emerald-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 w-full text-sm transition-all"
                          >
                            {EDUCATION_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                          {educationLevel === 'Lainnya' && (
                            <input
                              type="text"
                              value={educationOther}
                              onChange={(e) =>
                                setEducationOther(e.target.value)
                              }
                              placeholder="Tuliskan jenjang / instansi..."
                              className="bg-zinc-50 focus:bg-white mt-2 px-3.5 py-2 border border-zinc-300 rounded-xl focus:outline-none w-full text-xs"
                            />
                          )}
                        </div>
                      </div>

                      <div className="gap-3 grid grid-cols-1 sm:grid-cols-3">
                        <div className="flex flex-col justify-between">
                          <label className="block mb-1.5 font-bold text-zinc-700 text-xs">
                            Jumlah Siswa <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="number"
                            min={1}
                            required
                            value={students}
                            onChange={(e) => setStudents(e.target.value)}
                            placeholder="0"
                            className="bg-zinc-50 focus:bg-white px-3.5 py-2.5 border border-zinc-300 focus:border-emerald-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 w-full text-sm transition-all"
                          />
                        </div>

                        <div className="flex flex-col justify-between">
                          <label className="block mb-1.5 font-bold text-zinc-700 text-xs">
                            Jumlah Guru Pendamping{' '}
                            <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="number"
                            min={0}
                            required
                            value={teachers}
                            onChange={(e) => setTeachers(e.target.value)}
                            placeholder="0"
                            className="bg-zinc-50 focus:bg-white px-3.5 py-2.5 border border-zinc-300 focus:border-emerald-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 w-full text-sm transition-all"
                          />
                        </div>

                        <div className="flex flex-col justify-between">
                          <label className="block mb-1.5 font-bold text-zinc-700 text-xs">
                            Jumlah Wali Murid{' '}
                            <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="number"
                            min={0}
                            required
                            value={parents}
                            onChange={(e) => setParents(e.target.value)}
                            placeholder="0"
                            className="bg-zinc-50 focus:bg-white px-3.5 py-2.5 border border-zinc-300 focus:border-emerald-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 w-full text-sm transition-all"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block mb-1.5 font-bold text-zinc-700 text-xs">
                          Harga Satuan yang Diberikan Owner / Marketing (Rp /
                          Siswa)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={500}
                          value={unitPrice}
                          onChange={(e) => setUnitPrice(e.target.value)}
                          placeholder="Contoh: 25000 (isi 0 jika belum ada kesepakatan harga)"
                          className="bg-zinc-50 focus:bg-white px-3.5 py-2.5 border border-zinc-300 focus:border-emerald-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 w-full text-sm transition-all"
                        />
                        <div className="flex flex-wrap justify-between items-center gap-2 mt-1.5 text-[11px] text-zinc-500">
                          <span>
                            Masukkan angka saja tanpa titik/koma (isi 0 jika
                            belum ada deal harga).
                          </span>
                          {numUnitPrice > 0 && numStudents > 0 && (
                            <span className="bg-emerald-50 px-2.5 py-0.5 border border-emerald-200 rounded-full font-extrabold text-emerald-700">
                              Estimasi Total: Rp{' '}
                              {estimatedTotal.toLocaleString('id-ID')}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* BAGIAN 3: PEMBAYARAN DP & KONFIRMASI */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-2.5 pb-2 border-zinc-200 border-b">
                        <span className="flex shrink-0 justify-center items-center bg-zinc-900 rounded-full w-6 h-6 font-black text-white text-xs">
                          3
                        </span>
                        <h4 className="font-black text-zinc-900 text-xs sm:text-sm uppercase tracking-wider">
                          Pembayaran DP & Konfirmasi
                        </h4>
                      </div>

                      <div className="bg-sky-50/90 p-4 border border-sky-200 rounded-2xl text-xs">
                        <p className="font-bold text-sky-950">
                          Rekening Pembayaran DP (Lock Tanggal):
                        </p>
                        <div className="flex flex-wrap justify-between items-center gap-2 mt-1.5">
                          <div>
                            <span className="font-black text-sky-900 text-sm">
                              Bank BTN : 0002101880008957
                            </span>
                            <p className="text-sky-800">
                              a.n. CV RUARASA LOMBOK IMERSIVE
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={handleCopyRekening}
                            className="bg-sky-600 hover:bg-sky-500 px-3 py-1.5 rounded-lg font-bold text-white text-[11px] transition-colors cursor-pointer"
                          >
                            {copiedRek ? 'Tersalin ✓' : 'Salin No. Rek'}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block mb-1.5 font-bold text-zinc-700 text-xs">
                          Status Pembayaran DP{' '}
                          <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={dpStatus}
                          onChange={(e) => setDpStatus(e.target.value)}
                          className="bg-zinc-50 focus:bg-white px-3.5 py-2.5 border border-zinc-300 focus:border-emerald-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 w-full text-sm transition-all"
                        >
                          {DP_STATUS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="gap-4 grid grid-cols-1 sm:grid-cols-2">
                        <div>
                          <label className="block mb-1.5 font-bold text-zinc-700 text-xs">
                            Metode / Bank Pengirim (Opsional)
                          </label>
                          <input
                            type="text"
                            value={dpBank}
                            onChange={(e) => setDpBank(e.target.value)}
                            placeholder="Contoh: BCA a.n. Budi / QRIS / Mandiri"
                            className="bg-zinc-50 focus:bg-white px-3.5 py-2.5 border border-zinc-300 focus:border-emerald-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 w-full text-sm transition-all"
                          />
                        </div>

                        <div>
                          <label className="block mb-1.5 font-bold text-zinc-700 text-xs">
                            Nominal DP yang Ditransfer (Rp)
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={dpAmount}
                            onChange={(e) => setDpAmount(e.target.value)}
                            placeholder="Contoh: 250000"
                            className="bg-zinc-50 focus:bg-white px-3.5 py-2.5 border border-zinc-300 focus:border-emerald-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 w-full text-sm transition-all"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block mb-1.5 font-bold text-zinc-700 text-xs">
                          Catatan Khusus / Permintaan Tambahan (Opsional)
                        </label>
                        <textarea
                          rows={2}
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="Tuliskan permintaan khusus atau catatan tambahan jika ada..."
                          className="bg-zinc-50 focus:bg-white px-3.5 py-2.5 border border-zinc-300 focus:border-emerald-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 w-full text-sm transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Sticky Modal Footer */}
                  <div className="flex sm:flex-row flex-col-reverse shrink-0 justify-end gap-2.5 bg-zinc-50 px-5 sm:px-7 py-4 border-zinc-200 border-t">
                    <button
                      type="button"
                      onClick={() => setIsOpen(false)}
                      className="bg-white hover:bg-zinc-100 px-5 py-2.5 border border-zinc-300 rounded-xl w-full sm:w-auto font-bold text-zinc-700 text-sm transition-colors cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex justify-center items-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 shadow-lg shadow-emerald-600/20 px-7 py-2.5 rounded-xl w-full sm:w-auto font-black text-white text-sm transition-all cursor-pointer"
                    >
                      {isSubmitting
                        ? 'Menyimpan...'
                        : 'Kirim Pengajuan Outing Class'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>,
          document.body
        )
      : null

  return (
    <>
      <div className="flex sm:flex-row flex-col justify-center items-center gap-3.5 mt-8">
        <button
          type="button"
          onClick={() => {
            setIsSubmitted(false)
            setErrorMsg('')
            setIsOpen(true)
          }}
          className="inline-flex justify-center items-center gap-2.5 bg-gradient-to-r from-emerald-500 hover:from-emerald-400 to-teal-500 hover:to-teal-400 shadow-[0_8px_30px_rgb(16,185,129,0.35)] hover:shadow-[0_8px_30px_rgb(16,185,129,0.55)] px-8 py-4 rounded-full w-full sm:w-auto font-black text-white text-sm md:text-base hover:scale-[1.03] active:scale-[0.97] transition-all duration-300 cursor-pointer"
        >
          <span>📝</span>
          <span>Isi Form Pengajuan Outing</span>
        </button>

        <a
          href={defaultWaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex justify-center items-center gap-2.5 bg-white/10 hover:bg-white/15 px-7 py-4 border border-white/15 rounded-full w-full sm:w-auto font-bold text-white text-sm md:text-base transition-all duration-300"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 448 512"
            className="fill-current w-4 h-4 text-emerald-400"
          >
            <path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L3 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z" />
          </svg>
          <span>Tanya Admin WA</span>
        </a>
      </div>

      {modalContent}
    </>
  )
}