
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

const API_BASE_URL = '/api'

export default function AttendanceReport() {
  const [events, setEvents] = useState([])
  const [selectedEventId, setSelectedEventId] = useState('')
  const [records, setRecords] = useState([])
  const [loadingEvents, setLoadingEvents] = useState(true)
  const [loadingRecords, setLoadingRecords] = useState(false)
  const [error, setError] = useState('')

  const token = localStorage.getItem('eventsphere_token')
  const currentUser = JSON.parse(
  localStorage.getItem('eventsphere_user') || 'null'
)
const isCoordinator = currentUser?.role === 'coordinator'

  useEffect(() => {
    async function loadEvents() {
      try {
        if (!token) throw new Error('Please log in first.')

        const eventsEndpoint = isCoordinator ? '/events/' : '/events/manage'

        const response = await fetch(`${API_BASE_URL}${eventsEndpoint}`, {
          headers: { Authorization: `Bearer ${token}` },
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.detail || 'Unable to load events.')
        }

        setEvents(data)

        if (data.length > 0) {
          setSelectedEventId(String(data[0].id))
        }
      } catch (err) {
        setError(err.message)
      } finally {
        setLoadingEvents(false)
      }
    }

    loadEvents()
  }, [token])

  useEffect(() => {
    if (!selectedEventId || !token) return

    async function loadAttendance() {
      setLoadingRecords(true)
      setError('')
      setRecords([])

      try {
        const response = await fetch(
          `${API_BASE_URL}/attendance/events/${selectedEventId}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.detail || 'Unable to load attendance.')
        }

        setRecords(data)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoadingRecords(false)
      }
    }

    loadAttendance()
  }, [selectedEventId, token])

  const selectedEvent = events.find(
    event => String(event.id) === selectedEventId
  )

  function formatDateTime(value) {
    if (!value) return '—'

    return new Date(value).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <div style={styles.page}>
      <nav style={styles.nav}>
        <Link to="/" style={styles.brand}>CAMPORA</Link>

        <div style={styles.navLinks}>
          <Link to="/manage-events" style={styles.navLink}>
            Manage Events
          </Link>
          <Link to="/qr-scanner" style={styles.navLink}>
            QR Scanner
          </Link>
        </div>
      </nav>

      <main style={styles.main}>
        <div style={styles.heading}>
          <span style={styles.eyebrow}>EVENT MANAGEMENT</span>
          <h1 style={styles.title}>Attendance Reports</h1>
          <p style={styles.subtitle}>
            Track student participation across your campus events.
          </p>
        </div>

        <section style={styles.selectorCard}>
          <label style={styles.label}>Select an event</label>

          {loadingEvents ? (
            <p style={styles.muted}>Loading events...</p>
          ) : events.length === 0 ? (
            <p style={styles.muted}>No managed events found.</p>
          ) : (
            <select
              value={selectedEventId}
              onChange={event => setSelectedEventId(event.target.value)}
              style={styles.select}
            >
              {events.map(event => (
                <option key={event.id} value={event.id}>
                  {event.title}
                </option>
              ))}
            </select>
          )}

          {selectedEvent && (
            <p style={styles.eventInfo}>
              {selectedEvent.venue} · {selectedEvent.event_date}
            </p>
          )}
        </section>

        {error && <div style={styles.error}>{error}</div>}

        <section style={styles.statCard}>
          <div>
            <span style={styles.statLabel}>TOTAL ATTENDANCE</span>
            <h2 style={styles.statNumber}>
              {loadingRecords ? '—' : records.length}
            </h2>
            <p style={styles.muted}>
              Students whose QR passes were successfully scanned
            </p>
          </div>
          <div style={styles.statIcon}>✓</div>
        </section>

        <section style={styles.tableCard}>
          <div style={styles.tableHeading}>
            <div>
              <h2 style={styles.tableTitle}>Attendance Records</h2>
              <p style={styles.muted}>
                Verified student check-ins for the selected event
              </p>
            </div>
            <span style={styles.count}>
              {records.length} Records
            </span>
          </div>

          {loadingRecords ? (
            <p style={styles.empty}>Loading attendance records...</p>
          ) : records.length === 0 ? (
            <div style={styles.empty}>
              <div style={styles.emptyIcon}>◎</div>
              <h3>No attendance records yet</h3>
              <p>
                Scan student QR passes to see their attendance here.
              </p>
              <Link to="/qr-scanner" style={styles.scanLink}>
                Open QR Scanner →
              </Link>
            </div>
          ) : (
            <div style={styles.tableWrap}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>#</th>
                    <th style={styles.th}>STUDENT</th>
                    <th style={styles.th}>EMAIL</th>
                    <th style={styles.th}>REGISTRATION ID</th>
                    <th style={styles.th}>CHECK-IN TIME</th>
                    <th style={styles.th}>STATUS</th>
                  </tr>
                </thead>

                <tbody>
                  {records.map((record, index) => (
                    <tr key={record.attendance_id}>
                      <td style={styles.td}>{index + 1}</td>
                      <td style={styles.td}>
                        <strong>{record.student_name}</strong>
                      </td>
                      <td style={styles.td}>{record.student_email}</td>
                      <td style={styles.td}>#{record.registration_id}</td>
                      <td style={styles.td}>
                        {formatDateTime(record.scanned_at)}
                      </td>
                      <td style={styles.td}>
                        <span style={styles.status}>✓ Present</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <Link to="/manage-events" style={styles.back}>
          ← Back to Event Management
        </Link>
      </main>
    </div>
  )
}

const styles = {
  page: {
    minHeight: '100vh',
    background: '#090e1c',
    color: '#fff',
    fontFamily: 'inherit',
  },
  nav: {
    padding: '20px 6%',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid #202b40',
  },
  brand: {
    color: '#fff',
    fontSize: '22px',
    fontWeight: '800',
    textDecoration: 'none',
  },
  navLinks: { display: 'flex', gap: '22px' },
  navLink: { color: '#b9c6df', textDecoration: 'none' },
  main: { maxWidth: '1150px', margin: '50px auto', padding: '0 22px' },
  heading: { marginBottom: '32px' },
  eyebrow: {
    color: '#9b8cff',
    fontSize: '12px',
    fontWeight: '700',
    letterSpacing: '2px',
  },
  title: { fontSize: '34px', margin: '12px 0' },
  subtitle: { color: '#9ba9c2' },
  selectorCard: {
    background: '#111b2e',
    border: '1px solid #283650',
    borderRadius: '15px',
    padding: '24px',
    marginBottom: '22px',
  },
  label: { display: 'block', marginBottom: '12px', fontWeight: '700' },
  select: {
    width: '100%',
    padding: '13px',
    background: '#0b1425',
    color: '#fff',
    border: '1px solid #34435e',
    borderRadius: '9px',
    fontSize: '14px',
  },
  eventInfo: { color: '#9ba9c2', fontSize: '13px', marginBottom: 0 },
  statCard: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    background: 'linear-gradient(120deg, #17264a, #24204a)',
    border: '1px solid #39416b',
    borderRadius: '15px',
    padding: '25px',
    marginBottom: '24px',
  },
  statLabel: { color: '#b9c6df', fontSize: '12px', letterSpacing: '1px' },
  statNumber: { fontSize: '38px', margin: '8px 0' },
  statIcon: {
    width: '55px',
    height: '55px',
    borderRadius: '15px',
    background: '#244b49',
    color: '#86efac',
    display: 'grid',
    placeItems: 'center',
    fontSize: '28px',
  },
  muted: { color: '#94a3b8', fontSize: '13px' },
  tableCard: {
    background: '#111b2e',
    border: '1px solid #283650',
    borderRadius: '15px',
    padding: '24px',
  },
  tableHeading: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '15px',
    marginBottom: '22px',
  },
  tableTitle: { margin: '0 0 7px', fontSize: '20px' },
  count: {
    color: '#c4b5fd',
    background: '#29234c',
    padding: '8px 12px',
    borderRadius: '20px',
    fontSize: '12px',
  },
  tableWrap: { overflowX: 'auto' },
  table: { width: '100%', borderCollapse: 'collapse', minWidth: '850px' },
  th: {
    textAlign: 'left',
    color: '#94a3b8',
    fontSize: '11px',
    letterSpacing: '0.7px',
    padding: '15px 12px',
    borderBottom: '1px solid #283650',
  },
  td: {
    padding: '17px 12px',
    borderBottom: '1px solid #202b40',
    color: '#d7e0ef',
    fontSize: '13px',
  },
  status: {
    color: '#86efac',
    background: '#123b2c',
    padding: '6px 10px',
    borderRadius: '20px',
    fontSize: '12px',
    whiteSpace: 'nowrap',
  },
  empty: {
    textAlign: 'center',
    padding: '45px 15px',
    color: '#94a3b8',
  },
  emptyIcon: { fontSize: '35px', color: '#9b8cff' },
  scanLink: {
    display: 'inline-block',
    marginTop: '12px',
    color: '#a5b4fc',
    textDecoration: 'none',
  },
  error: {
    background: '#451f2b',
    color: '#fecaca',
    padding: '14px',
    borderRadius: '9px',
    marginBottom: '20px',
  },
  back: {
    display: 'inline-block',
    marginTop: '25px',
    color: '#a5b4fc',
    textDecoration: 'none',
  },
}
