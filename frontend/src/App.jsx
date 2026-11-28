
import Auth from './pages/Auth'
import { Link, Routes, Route } from 'react-router-dom'
import EventDetails from './pages/EventDetails'
import { useEffect, useState } from 'react'
import { getEvents, getClubs } from './services/api'
import './App.css'
import Dashboard from './pages/Dashboard'
import ManageEvents from './pages/ManageEvents'
import QRScanner from './pages/QRScanner'
import AttendanceReport from './pages/AttendanceReport'
import Gallery from './pages/Gallery'

function HomePage() {
  const [menuOpen, setMenuOpen] = useState(false)

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('eventsphere_user'))
    } catch {
      return null
    }
  })

  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [clubs, setClubs] = useState([])
  const [clubsLoading, setClubsLoading] = useState(true)
  const [clubsError, setClubsError] = useState('')

  function handleLogout() {
    localStorage.removeItem('eventsphere_token')
    localStorage.removeItem('eventsphere_user')
    setCurrentUser(null)
  }

  useEffect(() => {
    async function fetchEvents() {
      try {
        const data = await getEvents()
        setEvents(data)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    async function fetchClubs() {
      try {
        const data = await getClubs()
        setClubs(Array.isArray(data) ? data : [])
      } catch (err) {
        setClubsError(err.message)
      } finally {
        setClubsLoading(false)
      }
    }

    fetchEvents()
    fetchClubs()
  }, [])

  return (
    <div className="app-shell">

      {/* NAVIGATION */}
      <header className="navbar">
        <a href="#home" className="brand">
          <span className="brand-icon">C</span>
          <span>CAMPORA</span>
        </a>

        <button
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
        >
          {menuOpen ? '✕' : '☰'}
        </button>

        <nav className={menuOpen ? 'nav-links nav-open' : 'nav-links'}>
          <a href="#home" onClick={() => setMenuOpen(false)}>Home</a>
          <a href="#events" onClick={() => setMenuOpen(false)}>Explore Events</a>
          <a href="#about" onClick={() => setMenuOpen(false)}>About</a>
          <a href="#clubs" onClick={() => setMenuOpen(false)}>Clubs</a>

          <Link to="/gallery" onClick={() => setMenuOpen(false)}>
            Gallery
          </Link>
        </nav>

        <div className="nav-actions">
          {currentUser ? (
            <div className="user-actions">
              <span className="user-greeting">
                Hello, {currentUser.role === 'admin'
                  ? 'CAMPORA Admin'
                  : currentUser.name}!
              </span>

              {currentUser.role === 'student' && (
                <Link to="/dashboard" className="login-link">
                  My Dashboard
                </Link>
              )}

              {(currentUser.role === 'admin' ||
                currentUser.role === 'faculty') && (
                <>
                  <Link to="/manage-events" className="login-link">
                    Manage Events
                  </Link>

                  <Link to="/qr-scanner" className="login-link">
                    QR Scanner
                  </Link>

                  <Link to="/attendance-report" className="login-link">
                    Attendance
                  </Link>
                </>
              )}

              <button
                className="logout-button"
                onClick={handleLogout}
              >
                Log out
              </button>
            </div>
          ) : (
            <>
              <Link to="/auth" className="login-link">
                Log in
              </Link>

              <Link to="/auth" className="nav-button">
                Get started <span>↗</span>
              </Link>
            </>
          )}
        </div>
      </header>

      <main>

        {/* HERO SECTION */}
        <section className="hero-section" id="home">
          <div className="hero-content">
            <div className="hero-label">
              <span className="live-dot"></span>
              YOUR CAMPUS, CONNECTED
            </div>

            <h1>
              Every event.
              <br />
              Every moment.
              <br />
              <span>One campus.</span>
            </h1>

            <p className="hero-description">
              Discover what's happening around your campus.
              Find events, connect with communities and make
              memories worth keeping.
            </p>

            <div className="hero-actions">
              <a href="#events" className="primary-button">
                Explore events <span>→</span>
              </a>

              <a href="#about" className="secondary-button">
                Discover CAMPORA <span>↗</span>
              </a>
            </div>

            <div className="hero-note">
              <span className="note-icon">✦</span>
              One platform. Endless campus experiences.
            </div>
          </div>

          <div className="hero-visual">
            <div className="visual-glow"></div>

            <div className="floating-card card-top">
              <span className="floating-icon">✦</span>
              <div>
                <strong>Something exciting?</strong>
                <small>It's happening on campus.</small>
              </div>
            </div>

            <div className="hero-artwork">
              <div className="art-circle circle-one"></div>
              <div className="art-circle circle-two"></div>

              <div className="art-center">
                <span className="art-star">✳</span>
                <strong>CAMPORA</strong>
                <small>WHERE CAMPUS LIFE COMES TOGETHER</small>
              </div>

              <span className="art-spark spark-one">✦</span>
              <span className="art-spark spark-two">✧</span>
              <span className="art-spark spark-three">✳</span>
            </div>

            <div className="floating-card card-bottom">
              <div className="mini-avatars">
                <span>A</span>
                <span>B</span>
                <span>C</span>
              </div>

              <div>
                <strong>Find your people</strong>
                <small>Be part of something bigger.</small>
              </div>
            </div>
          </div>
        </section>

        {/* HIGHLIGHTS */}
        <section className="highlights">
          <div className="highlight-item">
            <span className="highlight-icon">◎</span>
            <div>
              <strong>One campus hub</strong>
              <small>All events in one place</small>
            </div>
          </div>

          <div className="highlight-item">
            <span className="highlight-icon">⌑</span>
            <div>
              <strong>Easy registration</strong>
              <small>Register in a few clicks</small>
            </div>
          </div>

          <div className="highlight-item">
            <span className="highlight-icon">◇</span>
            <div>
              <strong>Digital certificates</strong>
              <small>Your achievements, saved</small>
            </div>
          </div>

          <div className="highlight-item">
            <span className="highlight-icon">♡</span>
            <div>
              <strong>Campus memories</strong>
              <small>Relive every experience</small>
            </div>
          </div>
        </section>

        {/* EVENTS SECTION */}
        <section className="events-section" id="events">
          <div className="section-heading">
            <div>
              <span className="eyebrow">WHAT'S HAPPENING</span>
              <h2>
                Find your next <span>experience.</span>
              </h2>
              <p>
                Explore events, discover interests and be part of campus life.
              </p>
            </div>

            <a href="#events" className="view-all">
              View all events <span>→</span>
            </a>
          </div>

          {loading ? (
            <p className="events-message">Loading campus events...</p>
          ) : error ? (
            <p className="events-message error-message">{error}</p>
          ) : events.length === 0 ? (
            <p className="events-message">
              No published events at the moment. Check back soon!
            </p>
          ) : (
            <div className="event-grid">
              {events.map((event) => {
                const eventDate = new Date(`${event.event_date}T00:00:00`)

                const date = eventDate.toLocaleDateString('en-IN', {
                  day: '2-digit',
                })

                const month = eventDate.toLocaleDateString('en-IN', {
                  month: 'short',
                }).toUpperCase()

                const startTime = event.start_time.slice(0, 5)
                const endTime = event.end_time.slice(0, 5)

                return (
                  <article className="event-card" key={event.id}>
                    <div
                      className={`event-art event-${
                        event.id % 3 === 1
                          ? 'blue'
                          : event.id % 3 === 2
                            ? 'purple'
                            : 'orange'
                      }`}
                    >
                      <span className="event-category">CAMPUS EVENT</span>
                      <span className="event-art-icon">✦</span>

                      <div className="event-date">
                        <strong>{date}</strong>
                        <span>{month}</span>
                      </div>
                    </div>

                    <div className="event-info">
                      <span className="event-status">
                        <span className="status-dot"></span>
                        Registration open
                      </span>

                      <h3>{event.title}</h3>

                      <p>
                        {event.description ||
                          'Join us for an exciting campus experience.'}
                      </p>

                      <div className="event-meta">
                        <span>◷ {startTime} – {endTime}</span>
                        <span>⌖ {event.venue}</span>
                      </div>

                      <Link
                        to={`/events/${event.id}`}
                        className="event-link"
                      >
                        Explore event <span>↗</span>
                      </Link>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>

        {/* ABOUT SECTION */}
        <section className="about-section" id="about">
          <div className="about-visual">
            <div className="about-orbit orbit-one"></div>
            <div className="about-orbit orbit-two"></div>

            <div className="about-center">
              <span>✳</span>
              <strong>YOUR CAMPUS</strong>
              <small>YOUR COMMUNITY</small>
            </div>

            <span className="about-floating floating-one">Discover</span>
            <span className="about-floating floating-two">Connect</span>
            <span className="about-floating floating-three">Celebrate</span>
          </div>

          <div className="about-content">
            <span className="eyebrow">MORE THAN JUST EVENTS</span>

            <h2>
              Campus life deserves <span>one home.</span>
            </h2>

            <p>
              From exciting club activities to department events,
              workshops and celebrations, CAMPORA brings your
              entire campus together.
            </p>

            <p>
              Register for events, collect your digital certificates
              and revisit the moments that made your college journey special.
            </p>

            <a href="#events" className="primary-button">
              Be part of it <span>→</span>
            </a>
          </div>
        </section>



        {/* DYNAMIC CLUBS SECTION */}
        <section className="clubs-section" id="clubs">
          <div className="clubs-heading">
            <span className="eyebrow">FIND YOUR COMMUNITY</span>

            <h2>
              Find your people. <span>Find your place.</span>
            </h2>

            <p>
              Great experiences begin with great communities.
              Explore the clubs that bring campus interests to life.
            </p>
          </div>

          {clubsLoading ? (
            <p className="events-message">Loading campus clubs...</p>
          ) : clubsError ? (
            <p className="events-message error-message">{clubsError}</p>
          ) : clubs.length === 0 ? (
            <p className="events-message">
              No clubs have been added yet. Check back soon!
            </p>
          ) : (
            <div className="clubs-grid">
              {clubs.map((club, index) => (
                <article className="club-card" key={club.id}>
                  <div className="club-card-top">
                    <div className={`club-icon club-icon-${index % 2}`}>
                      {club.name?.charAt(0).toUpperCase() || 'C'}
                    </div>

                    <span className="club-label">
                      CAMPUS COMMUNITY
                    </span>
                  </div>

                  <div className="club-card-content">
                    <h3>{club.name}</h3>

                    <p>
                      {club.description ||
                        'Be part of this campus community and explore new opportunities.'}
                    </p>
                  </div>

                  <div className="club-card-bottom">
                    <span>Discover your community</span>
                    <span className="club-arrow">↗</span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>


        {/* CALL TO ACTION */}
        <section className="cta-section" id="register">
          <div>
            <span className="eyebrow">
              YOUR CAMPUS JOURNEY STARTS HERE
            </span>

            <h2>
              Don't just attend college.
              <br />
              <span>Experience it.</span>
            </h2>

            <p>Discover events. Make connections. Create memories.</p>
          </div>

          <Link to="/auth" className="cta-button">
            Join CAMPORA <span>↗</span>
          </Link>
        </section>

      </main>

      {/* FOOTER */}
      <footer className="footer">
        <a href="#home" className="brand footer-brand">
          <span className="brand-icon">C</span>
          <span>CAMPORA</span>
        </a>

        <p>One Campus. Every Event. Every Memory.</p>

        <span className="footer-copy">
          © 2026 CAMPORA. Built for campus communities.
        </span>
      </footer>

    </div>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/events/:eventId" element={<EventDetails />} />
      <Route path="/auth" element={<Auth />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/manage-events" element={<ManageEvents />} />
      <Route path="/qr-scanner" element={<QRScanner />} />
      <Route path="/attendance-report" element={<AttendanceReport />} />
      <Route path="/gallery" element={<Gallery />} />
      <Route path="/gallery/:eventId" element={<Gallery />} />
    </Routes>
  )
}

export default App
