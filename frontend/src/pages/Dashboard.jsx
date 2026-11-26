
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

const API_BASE_URL = 'http://127.0.0.1:8000/api'

function Dashboard() {
  const navigate = useNavigate()

  const [user, setUser] = useState(null)
  const [registrations, setRegistrations] = useState([])
  const [certificates, setCertificates] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const token = localStorage.getItem('eventsphere_token')

  useEffect(() => {
    if (!token) {
      navigate('/auth')
      return
    }

    async function loadDashboard() {
      try {
        const headers = {
          Authorization: `Bearer ${token}`,
        }

        const [userResponse, registrationResponse, certificateResponse] =
          await Promise.all([
            fetch(`${API_BASE_URL}/auth/me`, { headers }),
            fetch(`${API_BASE_URL}/registrations/my`, { headers }),
            fetch(`${API_BASE_URL}/certificates/my`, { headers }),
          ])

        if (
          userResponse.status === 401 ||
          registrationResponse.status === 401 ||
          certificateResponse.status === 401
        ) {
          localStorage.removeItem('eventsphere_token')
          localStorage.removeItem('eventsphere_user')
          navigate('/auth')
          return
        }

        if (
          !userResponse.ok ||
          !registrationResponse.ok ||
          !certificateResponse.ok
        ) {
          throw new Error('Unable to load dashboard data.')
        }

        const userData = await userResponse.json()
        const registrationData = await registrationResponse.json()
        const certificateData = await certificateResponse.json()

        setUser(userData)
        setRegistrations(registrationData)
        setCertificates(certificateData)
      } catch (err) {
        setError(err.message || 'Something went wrong.')
      } finally {
        setLoading(false)
      }
    }

    loadDashboard()
  }, [token, navigate])

  function logout() {
    localStorage.removeItem('eventsphere_token')
    localStorage.removeItem('eventsphere_user')
    navigate('/auth')
  }

  async function downloadQR(registrationId) {
    try {
      const response = await fetch(
        `${API_BASE_URL}/registrations/${registrationId}/qr`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      if (!response.ok) {
        throw new Error('Unable to download QR pass.')
      }

      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')

      link.href = url
      link.download = `CAMPORA-QR-${registrationId}.png`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch (err) {
      alert(err.message)
    }
  }

  async function downloadCertificate(certificateId) {
    try {
      const response = await fetch(
        `${API_BASE_URL}/certificates/${certificateId}/download`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      if (!response.ok) {
        throw new Error('Unable to download certificate.')
      }

      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')

      link.href = url
      link.download = `CAMPORA-Certificate-${certificateId}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch (err) {
      alert(err.message)
    }
  }

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner"></div>
        <p>Preparing your CAMPORA dashboard...</p>
      </div>
    )
  }

  return (
    <div className="dashboard-page">
      <header className="dashboard-navbar">
        <Link to="/" className="dashboard-brand">
          <span className="brand-symbol">C</span>
          <span>CAMPORA</span>
        </Link>

        <div className="dashboard-nav-actions">
          <Link to="/" className="dashboard-home-link">
            Explore Events
          </Link>
          <button className="dashboard-logout" onClick={logout}>
            <span>↗</span> Logout
          </button>
        </div>
      </header>

      <main className="dashboard-main">
        <section className="dashboard-welcome">
          <div>
            <p className="dashboard-eyebrow">STUDENT DASHBOARD</p>
            <h1>
              Welcome back, {user?.name?.split(' ')[0] || 'Student'}!
              <span> ✨</span>
            </h1>
            <p>
              Your campus journey, events and achievements — all in one place.
            </p>
          </div>

          <div className="welcome-decoration">✦</div>
        </section>

        {error && <div className="dashboard-error">{error}</div>}

        <section className="dashboard-stats">
          <div className="dashboard-stat-card">
            <span className="stat-icon">📅</span>
            <div>
              <h2>{registrations.length}</h2>
              <p>Registered Events</p>
            </div>
          </div>

          <div className="dashboard-stat-card">
            <span className="stat-icon">🎓</span>
            <div>
              <h2>{certificates.length}</h2>
              <p>Certificates Earned</p>
            </div>
          </div>

          <div className="dashboard-stat-card">
            <span className="stat-icon">🎟️</span>
            <div>
              <h2>
                {registrations.filter((item) => item.status === 'registered').length}
              </h2>
              <p>Active Registrations</p>
            </div>
          </div>
        </section>

        <section className="dashboard-section">
          <div className="dashboard-section-heading">
            <div>
              <p className="dashboard-eyebrow">YOUR CAMPUS EXPERIENCE</p>
              <h2>My Registered Events</h2>
            </div>
            <Link to="/" className="dashboard-view-link">
              Discover more events →
            </Link>
          </div>

          {registrations.length === 0 ? (
            <div className="dashboard-empty">
              <span>📭</span>
              <h3>No registrations yet</h3>
              <p>Explore campus events and reserve your spot!</p>
              <Link to="/">Explore Events</Link>
            </div>
          ) : (
            <div className="dashboard-event-list">
              {registrations.map((item) => (
                <article className="dashboard-event-card" key={item.id}>
                  <div className="dashboard-event-date">
                    <span>
                      {new Date(`${item.event.event_date}T00:00:00`).toLocaleDateString(
                        'en-US',
                        { month: 'short' }
                      )}
                    </span>
                    <strong>
                      {new Date(`${item.event.event_date}T00:00:00`).getDate()}
                    </strong>
                  </div>

                  <div className="dashboard-event-info">
                    <h3>{item.event.title}</h3>
                    <p>📍 {item.event.venue}</p>
                    <p>
                      🕒 {item.event.start_time?.slice(0, 5)} –{' '}
                      {item.event.end_time?.slice(0, 5)}
                    </p>
                    <span
                      className={`registration-status ${item.status === 'registered' ? 'status-active' : 'status-cancelled'}`}
                    >
                      {item.status}
                    </span>
                  </div>

                  <button
                    className="dashboard-qr-button"
                    onClick={() => downloadQR(item.id)}
                    disabled={item.status !== 'registered'}
                  >
                    ▦ Download QR Pass
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="dashboard-section">
          <div className="dashboard-section-heading">
            <div>
              <p className="dashboard-eyebrow">YOUR ACHIEVEMENTS</p>
              <h2>My Certificates</h2>
            </div>
          </div>

          {certificates.length === 0 ? (
            <div className="dashboard-empty certificate-empty">
              <span>🏆</span>
              <h3>Your achievements will appear here</h3>
              <p>Attend events and collect your e-certificates.</p>
            </div>
          ) : (
            <div className="dashboard-certificate-list">
              {certificates.map((certificate) => (
                <article className="dashboard-certificate-card" key={certificate.id}>
                  <span className="certificate-icon">🏅</span>
                  <div>
                    <h3>{certificate.certificate_number}</h3>
                    <p>Certificate #{certificate.id}</p>
                  </div>
                  <button
                    onClick={() => downloadCertificate(certificate.id)}
                    className="dashboard-certificate-button"
                  >
                    ↓ Download PDF
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="dashboard-footer">
        <Link to="/">CAMPORA</Link>
        <span>One Campus. Every Event. Every Memory.</span>
      </footer>
    </div>
  )
}

export default Dashboard
