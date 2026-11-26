
import { useEffect, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { getEvents } from '../services/api'
import '../App.css'

function EventDetails() {
  const { eventId } = useParams()
  const navigate = useNavigate()

  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [registering, setRegistering] = useState(false)
  const [notice, setNotice] = useState(null)

  useEffect(() => {
    async function fetchEvent() {
      try {
        const events = await getEvents()
        const selectedEvent = events.find(
          (item) => item.id === Number(eventId)
        )

        if (!selectedEvent) {
          setError('The event could not be found.')
        } else {
          setEvent(selectedEvent)
        }
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchEvent()
  }, [eventId])

  async function handleRegistration() {
    const token = localStorage.getItem('eventsphere_token')

    if (!token) {
      navigate('/auth')
      return
    }

    setRegistering(true)
    setNotice(null)

    try {
      const response = await fetch(
        `http://127.0.0.1:8000/api/registrations/events/${eventId}`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({}),
        }
      )

      const data = await response.json()

      if (response.status === 201) {
        setNotice({
          type: 'success',
          title: 'Registration successful!',
          message: "You're officially registered. Your event QR pass is ready in your dashboard.",
        })
      } else if (response.status === 409) {
        setNotice({
          type: 'info',
          title: 'Already registered!',
          message: "You're already on the guest list for this event. Your QR pass is available in your dashboard.",
        })
      } else {
        setNotice({
          type: 'error',
          title: 'Registration unsuccessful',
          message: data.detail || 'Something went wrong. Please try again.',
        })
      }
    } catch {
      setNotice({
        type: 'error',
        title: 'Connection problem',
        message: 'Unable to connect to the server. Please try again.',
      })
    } finally {
      setRegistering(false)
    }
  }

  if (loading) {
    return <div className="events-message">Loading event details...</div>
  }

  if (error) {
    return (
      <main className="event-details-page">
        <p className="events-message error-message">{error}</p>
        <Link to="/" className="primary-button">Back to events</Link>
      </main>
    )
  }

  const eventDate = new Date(`${event.event_date}T00:00:00`)

  const formattedDate = eventDate.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  const formatTime = (time) => {
    const [hours, minutes] = time.split(':')
    const date = new Date()
    date.setHours(Number(hours), Number(minutes), 0, 0)

    return date.toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
    })
  }

  const deadline = new Date(event.registration_deadline)

  return (
    <main className="event-details-page">
      <Link to="/" className="back-link">
        ← Back to CAMPORA
      </Link>

      <section className="event-details-card">
        <div className="event-details-banner">
          <span className="event-category">CAMPUS EVENT</span>
          <span className="event-art-icon">✦</span>
          <h1>{event.title}</h1>
        </div>

        <div className="event-details-content">
          <span className="event-status">
            <span className="status-dot"></span>
            {deadline > new Date() ? 'Registration open' : 'Registration closed'}
          </span>

          <h2>About this event</h2>
          <p className="event-full-description">
            {event.description || 'More information about this event will be available soon.'}
          </p>

          <div className="event-details-grid">
            <div className="detail-item">
              <span>DATE</span>
              <strong>{formattedDate}</strong>
            </div>

            <div className="detail-item">
              <span>TIME</span>
              <strong>
                {formatTime(event.start_time)} – {formatTime(event.end_time)}
              </strong>
            </div>

            <div className="detail-item">
              <span>VENUE</span>
              <strong>{event.venue}</strong>
            </div>

            <div className="detail-item">
              <span>CAPACITY</span>
              <strong>{event.capacity} participants</strong>
            </div>

            <div className="detail-item">
              <span>REGISTRATION DEADLINE</span>
              <strong>
                {deadline.toLocaleString('en-IN', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </strong>
            </div>
          </div>

          {deadline > new Date() ? (
            <div className="registration-action-area">
              <button
                className="register-button"
                onClick={handleRegistration}
                disabled={registering}
              >
                {registering ? 'Registering...' : 'Register Now →'}
              </button>

              {notice && (
                <div
                  className={`registration-notice notice-${notice.type}`}
                  role="status"
                >
                  <div className="notice-heading">
                    <span className="notice-icon">
                      {notice.type === 'success'
                        ? '✓'
                        : notice.type === 'info'
                          ? 'ⓘ'
                          : '!'}
                    </span>
                    <strong>{notice.title}</strong>
                  </div>

                  <p>{notice.message}</p>

                  {notice.type !== 'error' && (
                    <button
                      className="notice-dashboard-button"
                      onClick={() => navigate('/dashboard')}
                    >
                      Go to Dashboard →
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <p className="events-message">
              Registration for this event has closed.
            </p>
          )}
        </div>
            <div className="event-gallery-action">
            <Link
              to={`/gallery/${event.id}`}
              className="event-gallery-button"
            >
              View Event Gallery ↗
            </Link>
          </div>
      </section>
    </main>
  )
}

export default EventDetails
