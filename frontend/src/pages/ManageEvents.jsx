
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  getManagedEvents,
  createEvent,
  publishEvent,
} from '../services/api'
import '../App.css'

const API_BASE_URL = '/api'

function ManageEvents() {
  const navigate = useNavigate()

  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)

  const [dashboardStats, setDashboardStats] = useState({
    total_events: 0,
    published_events: 0,
    draft_events: 0,
    total_registrations: 0,
    total_certificates: 0,
    total_attendance: 0,
  })

  const [statsLoading, setStatsLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const [creating, setCreating] = useState(false)
  const [publishingId, setPublishingId] = useState(null)
  const [generatingId, setGeneratingId] = useState(null)
  const [showForm, setShowForm] = useState(false)

  // CERTIFICATE STATES
  const [certificatesByEvent, setCertificatesByEvent] = useState({})
  const [viewingCertificatesId, setViewingCertificatesId] = useState(null)
  const [certificatesLoadingId, setCertificatesLoadingId] = useState(null)
  const [deletingCertificateId, setDeletingCertificateId] = useState(null)
  const [downloadingCertificateId, setDownloadingCertificateId] = useState(null)

  const token = localStorage.getItem('eventsphere_token')

  // CURRENT USER
  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('eventsphere_user'))
    } catch {
      return null
    }
  })()

  const isAdmin = currentUser?.role === 'admin'

  // EVENT FORM
  const [form, setForm] = useState({
    title: '',
    description: '',
    club_id: '',
    venue: '',
    event_date: '',
    start_time: '',
    end_time: '',
    capacity: 100,
    registration_deadline: '',
  })

  // LOAD MANAGED EVENTS
  async function loadEvents() {
    try {
      setLoading(true)
      setError('')

      const data = await getManagedEvents(token)
      setEvents(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // LOAD ADMIN DASHBOARD STATISTICS
  async function loadDashboardStats() {
    // Faculty members must not access admin-only statistics.
    if (!isAdmin) {
      setStatsLoading(false)
      return
    }

    try {
      setStatsLoading(true)

      const response = await fetch(
        `${API_BASE_URL}/dashboard/stats`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.detail || 'Unable to load dashboard statistics.'
        )
      }

      setDashboardStats(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setStatsLoading(false)
    }
  }

  // INITIAL PAGE LOAD
  useEffect(() => {
    if (!token) {
      navigate('/auth')
      return
    }

    loadEvents()
    loadDashboardStats()
  }, [])

  // FORM INPUT HANDLING
  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    })
  }

  // CREATE EVENT
  async function handleCreateEvent(e) {
    e.preventDefault()
    setMessage('')
    setError('')

    try {
      setCreating(true)

      const eventData = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        club_id: form.club_id ? Number(form.club_id) : null,
        venue: form.venue.trim(),
        event_date: form.event_date,
        start_time: form.start_time,
        end_time: form.end_time,
        capacity: Number(form.capacity),
        registration_deadline: new Date(
          form.registration_deadline
        ).toISOString(),
      }

      await createEvent(eventData, token)

      setMessage(
        'Event created successfully! It is currently a draft.'
      )

      setForm({
        title: '',
        description: '',
        club_id: '',
        venue: '',
        event_date: '',
        start_time: '',
        end_time: '',
        capacity: 100,
        registration_deadline: '',
      })

      setShowForm(false)

      await loadEvents()
      await loadDashboardStats()
    } catch (err) {
      setError(err.message)
    } finally {
      setCreating(false)
    }
  }

  // PUBLISH EVENT
  async function handlePublish(eventId) {
    try {
      setPublishingId(eventId)
      setError('')
      setMessage('')

      await publishEvent(eventId, token)

      setMessage('Event published successfully!')

      await loadEvents()
      await loadDashboardStats()
    } catch (err) {
      setError(err.message)
    } finally {
      setPublishingId(null)
    }
  }

  // LOAD CERTIFICATES FOR AN EVENT
  async function handleViewCertificates(eventId) {
    try {
      setCertificatesLoadingId(eventId)
      setError('')

      const response = await fetch(
        `${API_BASE_URL}/certificates/events/${eventId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.detail || 'Unable to load certificates.'
        )
      }

      setCertificatesByEvent(prev => ({
        ...prev,
        [eventId]: data,
      }))

      setViewingCertificatesId(eventId)
    } catch (err) {
      setError(err.message)
    } finally {
      setCertificatesLoadingId(null)
    }
  }

  // GENERATE CERTIFICATES
  async function handleGenerateCertificates(eventId) {
    const confirmed = window.confirm(
      'Generate certificates for students who attended this event?'
    )

    if (!confirmed) return

    try {
      setGeneratingId(eventId)
      setError('')
      setMessage('')

      const response = await fetch(
        `${API_BASE_URL}/certificates/events/${eventId}/generate`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.detail || 'Unable to generate certificates.'
        )
      }

      await handleViewCertificates(eventId)
      await loadDashboardStats()

      setMessage(
        data.length > 0
          ? `${data.length} certificate(s) generated successfully!`
          : 'No new certificates generated. Certificates may already exist.'
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setGeneratingId(null)
    }
  }

  // DOWNLOAD CERTIFICATE PDF
  async function handleDownloadCertificate(certificateId) {
    try {
      setDownloadingCertificateId(certificateId)
      setError('')

      const response = await fetch(
        `${API_BASE_URL}/certificates/${certificateId}/download`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      if (!response.ok) {
        const data = await response.json()

        throw new Error(
          data.detail || 'Unable to download certificate.'
        )
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)

      const link = document.createElement('a')
      link.href = url
      link.download = `CAMPORA-Certificate-${certificateId}.pdf`

      document.body.appendChild(link)
      link.click()
      link.remove()

      window.URL.revokeObjectURL(url)

    } catch (err) {
      setError(err.message)
    } finally {
      setDownloadingCertificateId(null)
    }
  }

  // DELETE CERTIFICATE
  async function handleDeleteCertificate(certificateId, eventId) {
    const confirmed = window.confirm(
      'Are you sure you want to permanently delete this certificate?'
    )

    if (!confirmed) return

    try {
      setDeletingCertificateId(certificateId)
      setError('')
      setMessage('')

      const response = await fetch(
        `${API_BASE_URL}/certificates/${certificateId}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.detail || 'Unable to delete certificate.'
        )
      }

      await handleViewCertificates(eventId)
      await loadDashboardStats()

      setMessage('Certificate deleted successfully!')

    } catch (err) {
      setError(err.message)
    } finally {
      setDeletingCertificateId(null)
    }
  }

  return (
    <div className="manage-page">

      {/* HEADER */}
      <header className="manage-navbar">
        <Link to="/" className="brand">
          <span className="brand-icon">C</span>
          <span>CAMPORA</span>
        </Link>

        <div className="manage-nav-right">

          <Link
            to="/attendance-report"
            className="manage-home-link"
          >
            Attendance Reports
          </Link>

          <Link
            to="/qr-scanner"
            className="manage-home-link"
          >
            QR Scanner
          </Link>

          <span>
            {isAdmin
              ? 'CAMPORA Admin'
              : currentUser?.name || 'Management'}
          </span>

          <Link to="/" className="manage-home-link">
            View Website ↗
          </Link>

        </div>
      </header>

      <main className="manage-container">

        {/* PAGE INTRO */}
        <section className="manage-heading">
          <div>
            <span className="eyebrow">EVENT MANAGEMENT</span>

            <h1>
              Manage your <span>campus events.</span>
            </h1>

            <p>
              Create events, manage publication and bring
              your campus community together.
            </p>
          </div>

          <button
            className="manage-create-button"
            onClick={() => {
              setShowForm(!showForm)
              setError('')
              setMessage('')
            }}
          >
            {showForm ? '✕ Close Form' : '+ Create Event'}
          </button>
        </section>

        {/* NOTIFICATIONS */}
        {message && (
          <div className="manage-success">
            ✓ {message}
          </div>
        )}

        {error && (
          <div className="manage-error">
            {error}
          </div>
        )}

        {/* ADMIN DASHBOARD STATISTICS */}
        {isAdmin && (
          <section className="manage-stats">

            <div className="manage-stat-card">
              <span>Total Events</span>
              <strong>
                {statsLoading ? '...' : dashboardStats.total_events}
              </strong>
              <small>Events across CAMPORA</small>
            </div>

            <div className="manage-stat-card">
              <span>Published</span>
              <strong>
                {statsLoading ? '...' : dashboardStats.published_events}
              </strong>
              <small>Visible to students</small>
            </div>

            <div className="manage-stat-card">
              <span>Drafts</span>
              <strong>
                {statsLoading ? '...' : dashboardStats.draft_events}
              </strong>
              <small>Awaiting publication</small>
            </div>

            <div className="manage-stat-card">
              <span>Registrations</span>
              <strong>
                {statsLoading ? '...' : dashboardStats.total_registrations}
              </strong>
              <small>Active registrations</small>
            </div>

            <div className="manage-stat-card">
              <span>Attendance</span>
              <strong>
                {statsLoading ? '...' : dashboardStats.total_attendance}
              </strong>
              <small>Successful check-ins</small>
            </div>

            <div className="manage-stat-card">
              <span>Certificates</span>
              <strong>
                {statsLoading ? '...' : dashboardStats.total_certificates}
              </strong>
              <small>Certificates issued</small>
            </div>

          </section>
        )}

        {/* CREATE EVENT FORM */}
        {showForm && (
          <section className="manage-form-section">

            <div className="manage-form-heading">
              <span className="eyebrow">NEW CAMPUS EVENT</span>
              <h2>Create an event</h2>
              <p>Enter the event details below.</p>
            </div>

            <form
              onSubmit={handleCreateEvent}
              className="manage-form"
            >

              <div className="manage-field full-width">
                <label>Event title *</label>

                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="e.g. Annual Tech Fest 2026"
                  minLength={3}
                  maxLength={200}
                  required
                />
              </div>

              <div className="manage-field full-width">
                <label>Description</label>

                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Describe your event..."
                  rows={4}
                />
              </div>

              <div className="manage-field">
                <label>Club ID (optional)</label>

                <input
                  type="number"
                  name="club_id"
                  value={form.club_id}
                  onChange={handleChange}
                  placeholder="Enter your club ID"
                  min="1"
                />
              </div>

              <div className="manage-field">
                <label>Venue *</label>

                <input
                  name="venue"
                  value={form.venue}
                  onChange={handleChange}
                  placeholder="e.g. Main Auditorium"
                  minLength={2}
                  maxLength={200}
                  required
                />
              </div>

              <div className="manage-field">
                <label>Event date *</label>

                <input
                  type="date"
                  name="event_date"
                  value={form.event_date}
                  onChange={handleChange}
                  min={new Date().toLocaleDateString('en-CA')}
                  required
                />
              </div>

              <div className="manage-field">
                <label>Registration deadline *</label>

                <input
                  type="datetime-local"
                  name="registration_deadline"
                  value={form.registration_deadline}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="manage-field">
                <label>Start time *</label>

                <input
                  type="time"
                  name="start_time"
                  value={form.start_time}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="manage-field">
                <label>End time *</label>

                <input
                  type="time"
                  name="end_time"
                  value={form.end_time}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="manage-field">
                <label>Maximum participants *</label>

                <input
                  type="number"
                  name="capacity"
                  value={form.capacity}
                  onChange={handleChange}
                  min="1"
                  required
                />
              </div>

              <div className="manage-form-actions">

                <button
                  type="button"
                  className="manage-cancel-button"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="manage-create-button"
                  disabled={creating}
                >
                  {creating ? 'Creating...' : 'Create Draft Event'}
                </button>

              </div>

            </form>
          </section>
        )}

        {/* EVENTS LIST */}
        <section className="manage-events-section">

          <div className="manage-list-heading">
            <div>
              <span className="eyebrow">YOUR CAMPUS ACTIVITIES</span>
              <h2>All managed events</h2>
            </div>

            <button
              className="manage-refresh-button"
              onClick={() => {
                loadEvents()
                loadDashboardStats()
              }}
              disabled={loading}
            >
              ↻ Refresh
            </button>
          </div>

          {loading ? (
            <p className="manage-empty">
              Loading events...
            </p>
          ) : events.length === 0 ? (
            <div className="manage-empty">
              <span>✦</span>
              <h3>No events yet</h3>
              <p>
                Create your first campus event to get started.
              </p>
            </div>
          ) : (

            <div className="manage-event-list">

              {events.map(event => (
                <article
                  className="manage-event-card"
                  key={event.id}
                >

                  <div className="manage-event-icon">
                    ✦
                  </div>

                  <div className="manage-event-details">

                    <div className="manage-event-topline">

                      <span className="manage-event-id">
                        EVENT #{event.id}
                      </span>

                      <span
                        className={`manage-status ${
                          event.status === 'published'
                            ? 'published'
                            : 'draft'
                        }`}
                      >
                        {event.status}
                      </span>

                    </div>

                    <h3>{event.title}</h3>

                    <p>
                      {event.description || 'No description provided.'}
                    </p>

                    <div className="manage-event-meta">

                      <span>
                        ◷ {event.event_date} · {event.start_time.slice(0, 5)}
                      </span>

                      <span>⌖ {event.venue}</span>

                      <span>♙ Capacity: {event.capacity}</span>

                    </div>

                    {/* CERTIFICATE LIST PANEL */}
                    {viewingCertificatesId === event.id && (
                      <div className="manage-certificates-panel">

                        <h4>Issued Certificates</h4>

                        {(!certificatesByEvent[event.id] ||
                          certificatesByEvent[event.id].length === 0) ? (

                          <p>
                            No certificates issued for this event yet.
                          </p>

                        ) : (

                          certificatesByEvent[event.id].map(certificate => (
                            <div
                              key={certificate.id}
                              className="manage-certificate-row"
                            >

                              <div className="manage-certificate-info">

                                <strong>
                                  {certificate.student_name}
                                </strong>

                                <p>
                                  {certificate.student_email}
                                </p>

                                <small>
                                  {certificate.certificate_number}
                                </small>

                                {certificate.issued_at && (
                                  <small className="manage-certificate-date">
                                    Issued: {
                                      new Date(
                                        certificate.issued_at
                                      ).toLocaleDateString()
                                    }
                                  </small>
                                )}

                              </div>

                              <div className="manage-certificate-actions">

                                <button
                                  className="manage-publish-button"
                                  onClick={() =>
                                    handleDownloadCertificate(certificate.id)
                                  }
                                  disabled={
                                    downloadingCertificateId === certificate.id
                                  }
                                >
                                  {downloadingCertificateId === certificate.id
                                    ? 'Downloading...'
                                    : 'Download'}
                                </button>

                                {(isAdmin || currentUser?.role === 'faculty') && (
  <button
    className="manage-delete-button"
    onClick={() =>
      handleDeleteCertificate(
        certificate.id,
        event.id
      )
    }
    disabled={
      deletingCertificateId === certificate.id
    }
  >
    {deletingCertificateId === certificate.id
      ? 'Deleting...'
      : 'Delete'}
  </button>
)}
                              </div>

                            </div>
                          ))

                        )}

                      </div>
                    )}

                  </div>

                  {/* EVENT ACTIONS */}
                  <div className="manage-event-actions">

                    {event.status === 'draft' ? (

                      <button
                        className="manage-publish-button"
                        onClick={() => handlePublish(event.id)}
                        disabled={publishingId === event.id}
                      >
                        {publishingId === event.id
                          ? 'Publishing...'
                          : 'Publish Event ↗'}
                      </button>

                    ) : (

                      <>
                        <span className="manage-published-label">
                          ✓ Live on website
                        </span>

                        <button
                          className="manage-publish-button"
                          onClick={() =>
                            handleGenerateCertificates(event.id)
                          }
                          disabled={generatingId === event.id}
                        >
                          {generatingId === event.id
                            ? 'Generating...'
                            : 'Generate Certificates'}
                        </button>

                        <button
                          className="manage-publish-button"
                          onClick={() => {
                            if (viewingCertificatesId === event.id) {
                              setViewingCertificatesId(null)
                            } else {
                              handleViewCertificates(event.id)
                            }
                          }}
                          disabled={certificatesLoadingId === event.id}
                        >
                          {certificatesLoadingId === event.id
                            ? 'Loading...'
                            : viewingCertificatesId === event.id
                              ? 'Hide Certificates'
                              : 'View Certificates'}
                        </button>

                      </>
                    )}

                    <Link
                      to={`/events/${event.id}`}
                      className="manage-view-link"
                    >
                      View details
                    </Link>

                  </div>

                </article>
              ))}

            </div>
          )}

        </section>

      </main>
    </div>
  )
}

export default ManageEvents
