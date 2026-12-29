import { useEffect, useMemo, useState } from 'react'
import {
  BarChart3,
  CreditCard,
  Users,
  Mountain,
  CheckCircle2,
  Clock3,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { getTodayDateString, isTripCompleted, isTripOngoing, isTripUpcoming } from '../lib/tripLifecycle'

type ReportTrip = {
  id: string
  package_name: string | null
  total_price: number | null
  status: string | null
  booking_date: string | null
  start_date: string | null
  end_date: string | null
  customer: {
    name: string
    country: string | null
  } | {
    name: string
    country: string | null
  }[] | null
  payments: {
    amount: number | null
  }[] | null
}

function formatRupiah(value: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value)
}

function Reports() {
  const [trips, setTrips] = useState<ReportTrip[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadReports = async () => {
      setLoading(true)

      const { data, error } = await supabase
        .from('trips')
        .select(`
          id,
          package_name,
          total_price,
          status,
          booking_date,
          start_date,
          end_date,
          customer:customers (
            name,
            country
          ),
          payments (
            amount
          )
        `)
        .order('booking_date', { ascending: false })

      if (error) {
        console.error('Gagal memuat reports:', error)
        setTrips([])
        setLoading(false)
        return
      }

      setTrips((data ?? []) as unknown as ReportTrip[])
      setLoading(false)
    }

    loadReports()
  }, [])

  const report = useMemo(() => {
    const totalTripValue = trips.reduce(
      (sum, trip) => sum + Number(trip.total_price ?? 0),
      0,
    )

    const totalPayment = trips.reduce(
      (sum, trip) =>
        sum +
        (trip.payments ?? []).reduce(
          (paymentSum, payment) =>
            paymentSum + Number(payment.amount ?? 0),
          0,
        ),
      0,
    )

    const remaining = Math.max(
      totalTripValue - totalPayment,
      0,
    )

    const totalTrips = trips.length
    const today = getTodayDateString()

    const ongoingTrips = trips.filter((trip) =>
      isTripOngoing({
        startDate: trip.start_date,
        endDate: trip.end_date,
        storedStatus: trip.status,
        today,
      }),
    ).length

    const completedTrips = trips.filter((trip) =>
      isTripCompleted({
        startDate: trip.start_date,
        endDate: trip.end_date,
        storedStatus: trip.status,
        today,
      }),
    ).length

    const bookedTrips = trips.filter((trip) =>
      isTripUpcoming({
        startDate: trip.start_date,
        endDate: trip.end_date,
        storedStatus: trip.status,
        today,
      }),
    ).length

    const customerIds = new Set<string>()

    trips.forEach((trip) => {
      const customer = Array.isArray(trip.customer)
        ? trip.customer[0]
        : trip.customer

      if (customer?.name) {
        customerIds.add(customer.name)
      }
    })

    return {
      totalTripValue,
      totalPayment,
      remaining,
      totalTrips,
      ongoingTrips,
      completedTrips,
      bookedTrips,
      totalCustomers: customerIds.size,
    }
  }, [trips])

  return (
    <div>
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <BarChart3 size={15} />
            BUSINESS REPORT
          </div>

          <h1>Reports</h1>

          <p>
            Ringkasan performa trip dan pembayaran Rinjani Awesome.
          </p>
        </div>
      </div>
      <MonthlyExport />
      <section className="stats-grid">
        <article className="stat-card">
          <div className="stat-card__top">
            <div>
              <p>Total Nilai Trip</p>
              <h2>
                {loading
                  ? '...'
                  : formatRupiah(report.totalTripValue)}
              </h2>
            </div>

            <div className="stat-icon">
              <Mountain size={21} />
            </div>
          </div>

          <div className="stat-card__bottom">
            <span>{report.totalTrips} Trip</span>
            <small>total booking</small>
          </div>
        </article>

        <article className="stat-card">
          <div className="stat-card__top">
            <div>
              <p>Pembayaran Masuk</p>
              <h2>
                {loading
                  ? '...'
                  : formatRupiah(report.totalPayment)}
              </h2>
            </div>

            <div className="stat-icon">
              <CreditCard size={21} />
            </div>
          </div>

          <div className="stat-card__bottom">
            <span>Total Payment</span>
            <small>seluruh trip</small>
          </div>
        </article>

        <article className="stat-card">
          <div className="stat-card__top">
            <div>
              <p>Sisa Pembayaran</p>
              <h2>
                {loading
                  ? '...'
                  : formatRupiah(report.remaining)}
              </h2>
            </div>

            <div className="stat-icon">
              <CreditCard size={21} />
            </div>
          </div>

          <div className="stat-card__bottom">
            <span>Belum lunas</span>
            <small>saldo berjalan</small>
          </div>
        </article>

        <article className="stat-card">
          <div className="stat-card__top">
            <div>
              <p>Total Customer</p>
              <h2>
                {loading
                  ? '...'
                  : report.totalCustomers.toLocaleString('id-ID')}
              </h2>
            </div>

            <div className="stat-icon">
              <Users size={21} />
            </div>
          </div>

          <div className="stat-card__bottom">
            <span>Customer</span>
            <small>dari data trip</small>
          </div>
        </article>
      </section>

      <section className="content-grid">
        <article className="panel">
          <div className="panel__header">
            <div>
              <h3>Status Trip</h3>
              <p>Distribusi lifecycle seluruh trip berdasarkan tanggal perjalanan.</p>
            </div>
          </div>

          <div className="customer-summary">
            <div className="customer-summary__item">
              <div className="customer-avatar customer-avatar--gold">
                <Clock3 size={16} />
              </div>

              <div>
                <strong>Booked</strong>
                <small>Trip yang belum mulai</small>
              </div>

              <strong>{report.bookedTrips}</strong>
            </div>

            <div className="customer-summary__item">
              <div className="customer-avatar customer-avatar--blue">
                <Mountain size={16} />
              </div>

              <div>
                <strong>Ongoing</strong>
                <small>Trip yang sedang berjalan</small>
              </div>

              <strong>{report.ongoingTrips}</strong>
            </div>

            <div className="customer-summary__item">
              <div className="customer-avatar customer-avatar--purple">
                <CheckCircle2 size={16} />
              </div>

              <div>
                <strong>Completed</strong>
                <small>Trip yang sudah selesai</small>
              </div>

              <strong>{report.completedTrips}</strong>
            </div>
          </div>
        </article>

        <article className="panel">
          <div className="panel__header">
            <div>
              <h3>Trip Terbaru</h3>
              <p>Booking terbaru dari database.</p>
            </div>
          </div>

          <div className="upcoming-list">
            {trips.slice(0, 5).map((trip) => {
              const customer = Array.isArray(trip.customer)
                ? trip.customer[0]
                : trip.customer

              return (
                <div
                  className="upcoming-item"
                  key={trip.id}
                >
                  <div className="calendar-box">
                    <Mountain size={18} />
                  </div>

                  <div>
                    <strong>
                      {customer?.name ?? 'Customer'}
                    </strong>

                    <small>
                      {trip.package_name ?? '-'}
                    </small>
                  </div>

                  <span>
                    {formatRupiah(
                      Number(trip.total_price ?? 0),
                    )}
                  </span>
                </div>
              )
            })}
          </div>
        </article>
      </section>
    </div>
  )
}

export default Reports


type ExportCustomer = { name: string | null; country: string | null }
type Relation<T> = T | T[] | null
type ExportTrip = { id: string; package_name: string | null; booking_date: string | null; start_date: string | null; end_date: string | null; status: string | null; total_price: number | string | null; currency: string | null; customer: Relation<ExportCustomer> }
type ExportPaymentTrip = { package_name: string | null; currency: string | null; customer: Relation<ExportCustomer> }
type ExportPayment = { id: string; payment_date: string | null; amount: number | string | null; payment_status: string | null; payment_method: string | null; notes: string | null; trip: Relation<ExportPaymentTrip> }

function firstRelation<T>(value: Relation<T>): T | null { return Array.isArray(value) ? value[0] ?? null : value }
function excelNumber(value: number | string | null): number | string { if (value === null || value === '') return ''; const n = Number(value); return Number.isFinite(n) ? n : '' }
function excelEscape(value: string): string { return value.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;') }
function excelSheet(name: string, rows: (string | number)[][]): string { return `<Worksheet ss:Name="${excelEscape(name)}"><Table><Column ss:Width="200"/><Column ss:Width="110"/><Column ss:Width="110"/><Column ss:Width="110"/><Column ss:Width="110"/><Column ss:Width="90"/><Column ss:Width="100"/><Column ss:Width="90"/><Column ss:Width="100"/><Column ss:Width="150"/>${rows.map(row => `<Row>${row.map(value => typeof value === 'number' ? `<Cell><Data ss:Type="Number">${value}</Data></Cell>` : `<Cell><Data ss:Type="String">${excelEscape(value)}</Data></Cell>`).join('')}</Row>`).join('')}</Table></Worksheet>` }

async function loadExport<T>(table: string, columns: string, dateField: string, from: string, until: string): Promise<T[]> {
  const result: T[] = []
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await supabase.from(table).select(columns).gte(dateField, from).lt(dateField, until).order(dateField).order('id').range(offset, offset + 999)
    if (error) throw error
    const batch = (data ?? []) as unknown as T[]
    result.push(...batch)
    if (result.length > 65535) throw new Error('Data terlalu banyak untuk satu lembar Excel XML.')
    if (batch.length < 1000) return result
  }
}

function MonthlyExport() {
  const [month, setMonth] = useState(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` })
  const [busy, setBusy] = useState(false)
  const [exportError, setExportError] = useState('')
  const download = async () => {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || Number(month.slice(0, 4)) < 1900) { setExportError('Pilih bulan yang valid.'); return }
    setBusy(true)
    setExportError('')
    try {
      const year = Number(month.slice(0, 4))
      const index = Number(month.slice(5, 7)) - 1
      const start = new Date(year, index, 1)
      const end = new Date(year, index + 1, 1)
      const dateOnly = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
      const trips = await loadExport<ExportTrip>('trips', 'id,package_name,booking_date,start_date,end_date,status,total_price,currency,customer:customers(name,country)', 'start_date', dateOnly(start), dateOnly(end))
      const payments = await loadExport<ExportPayment>('payments', 'id,payment_date,amount,payment_status,payment_method,notes,trip:trips(package_name,currency,customer:customers(name,country))', 'payment_date', start.toISOString(), end.toISOString())
      const summary: (string | number)[][] = [['Laporan bulanan', month], ['Trip berdasarkan', 'Tanggal mulai'], ['Pembayaran berdasarkan', 'Tanggal pembayaran (waktu perangkat)'], ['Jumlah trip', trips.length], ['Jumlah pembayaran tercatat', payments.length], ['Mata uang', 'Ditampilkan per baris, tidak dijumlahkan']]
      const tripRows: (string | number)[][] = [['ID Trip', 'Tanggal Pesan', 'Tanggal Mulai', 'Tanggal Selesai', 'Pelanggan', 'Negara', 'Paket', 'Status', 'Mata Uang', 'Nilai Trip'], ...trips.map(t => { const c = firstRelation(t.customer); return [t.id, t.booking_date ?? '', t.start_date ?? '', t.end_date ?? '', c?.name ?? '', c?.country ?? '', t.package_name ?? '', t.status ?? '', t.currency ?? '', excelNumber(t.total_price)] })]
      const paymentRows: (string | number)[][] = [['ID Pembayaran', 'Tanggal Pembayaran', 'Pelanggan', 'Negara', 'Paket', 'Metode', 'Status', 'Mata Uang', 'Jumlah', 'Catatan'], ...payments.map(p => { const t = firstRelation(p.trip); const c = firstRelation(t?.customer ?? null); return [p.id, p.payment_date ?? '', c?.name ?? '', c?.country ?? '', t?.package_name ?? '', p.payment_method ?? '', p.payment_status ?? '', t?.currency ?? '', excelNumber(p.amount), p.notes ?? ''] })]
      const workbook = `<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">${excelSheet('Ringkasan', summary)}${excelSheet('Perjalanan', tripRows)}${excelSheet('Pembayaran', paymentRows)}</Workbook>`
      const url = URL.createObjectURL(new Blob([workbook], { type: 'application/xml;charset=utf-8' }))
      const link = document.createElement('a')
      link.href = url
      link.download = `laporan-bulanan-${month}.xml`
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (error) {
      console.error('Gagal mengekspor laporan:', error)
      setExportError(error instanceof Error ? error.message : 'Gagal mengekspor laporan. Periksa koneksi dan coba lagi.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <section style={{ marginBottom: 24, padding: 16, border: '1px solid #ddd', borderRadius: 12 }}>
      <h2 children="Ekspor laporan bulanan" />
    <p children="Trip berdasarkan tanggal mulai; pembayaran berdasarkan tanggal pembayaran. Mata uang tetap terpisah. Buka file XML melalui Excel: File > Open." />
    <label htmlFor="export-month" children="Bulan " />
    <input id="export-month" type="month" value={month} onChange={e => setMonth(e.target.value)} disabled={busy} />
    <button type="button" onClick={download} disabled={busy || !month} style={{ marginLeft: 12 }} children={busy ? 'Menyiapkan...' : 'Unduh Excel XML'} />
    <p children="Format Excel XML (.xml). Buka dengan Microsoft Excel." />
      {exportError && <p role="alert" children={exportError} />}
    </section>
    )
}
