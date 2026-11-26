
import { useEffect, useRef, useState } from 'react'
import { Html5QrcodeScanner } from 'html5-qrcode'
import { Link, useNavigate } from 'react-router-dom'

const API_BASE_URL = 'http://127.0.0.1:8000/api'

export default function QRScanner() {
  const [scanActive, setScanActive] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const processingRef = useRef(false)
  const navigate = useNavigate()

  useEffect(() => {
    if (!scanActive) return

    const scanner = new Html5QrcodeScanner(
      'eventsphere-qr-reader',
      {
        fps: 10,
        qrbox: { width: 250, height: 250 },
        rememberLastUsedCamera: true,
      },
      false
    )

    const onScanSuccess = async (decodedText) => {
      if (processingRef.current) return

      processingRef.current = true
      setProcessing(true)
      setError('')
      setResult(null)
      setScanActive(false)

      try {
        const token = localStorage.getItem('eventsphere_token')

        if (!token) {
          throw new Error('Please log in as Admin or Faculty first.')
        }

        const response = await fetch(
          `${API_BASE_URL}/attendance/scan`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              qr_token: decodedText.trim(),
            }),
          }
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(
            data.detail || 'Unable to mark attendance.'
          )
        }

        setResult(data)
      } catch (err) {
        setError(err.message || 'Something went wrong.')
      } finally {
        setProcessing(false)
      }
    }

    scanner.render(onScanSuccess, () => {})

    return () => {
      scanner.clear().catch(() => {})
    }
  }, [scanActive])

  const startScanningAgain = () => {
    processingRef.current = false
    setResult(null)
    setError('')
    setScanActive(true)
  }

  const logout = () => {
    localStorage.removeItem('eventsphere_token')
    localStorage.removeItem('eventsphere_user')
    navigate('/auth')
  }

  return (
    <div style={styles.page}>
      <nav style={styles.nav}>
        <Link to="/" style={styles.brand}>CAMPORA</Link>
        <div style={styles.navActions}>
          <Link to="/manage-events" style={styles.link}>
            Manage Events
          </Link>
          <button onClick={logout} style={styles.logout}>
            Logout
          </button>
        </div>
      </nav>

      <main style={styles.main}>
        <div style={styles.heading}>
          <span style={styles.eyebrow}>EVENT MANAGEMENT</span>
          <h1 style={styles.title}>QR Attendance Scanner</h1>
          <p style={styles.subtitle}>
            Scan student QR passes to mark their event attendance.
          </p>
        </div>

        <section style={styles.card}>
          <h2 style={styles.cardTitle}>Scan Student QR Pass</h2>

          {scanActive && (
            <div id="eventsphere-qr-reader" style={styles.reader} />
          )}

          {processing && (
            <div style={styles.message}>
              Validating QR code and marking attendance...
            </div>
          )}

          {result && (
            <div style={styles.success}>
              <h3>✓ Attendance marked successfully!</h3>
              <p>The student's attendance has been saved.</p>
              {result.id && <p>Attendance ID: {result.id}</p>}
            </div>
          )}

          {error && (
            <div style={styles.error}>
              <h3>✕ Scan unsuccessful</h3>
              <p>{error}</p>
            </div>
          )}

          {!scanActive && !processing && (
            <button
              onClick={startScanningAgain}
              style={styles.button}
            >
              Scan Another QR Code
            </button>
          )}

          <p style={styles.note}>
            Allow camera access when your browser asks for permission.
            Use a phone or webcam to scan a student's downloaded QR pass.
          </p>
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
    color: '#ffffff',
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
    color: '#ffffff',
    fontSize: '22px',
    fontWeight: '800',
    textDecoration: 'none',
  },
  navActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '20px',
  },
  link: {
    color: '#b9c6df',
    textDecoration: 'none',
  },
  logout: {
    background: '#202b40',
    color: '#ffffff',
    border: 'none',
    padding: '10px 18px',
    borderRadius: '8px',
    cursor: 'pointer',
  },
  main: {
    maxWidth: '760px',
    margin: '55px auto',
    padding: '0 20px',
  },
  heading: {
    textAlign: 'center',
    marginBottom: '30px',
  },
  eyebrow: {
    color: '#9b8cff',
    fontSize: '12px',
    fontWeight: '700',
    letterSpacing: '2px',
  },
  title: {
    fontSize: '32px',
    margin: '12px 0',
  },
  subtitle: {
    color: '#9ba9c2',
  },
  card: {
    background: '#111b2e',
    border: '1px solid #283650',
    borderRadius: '18px',
    padding: '28px',
  },
  cardTitle: {
    textAlign: 'center',
    marginTop: 0,
    marginBottom: '22px',
  },
  reader: {
    background: '#ffffff',
    color: '#111827',
    borderRadius: '12px',
    padding: '12px',
    overflow: 'hidden',
  },
  message: {
    padding: '18px',
    color: '#c4b5fd',
    textAlign: 'center',
  },
  success: {
    background: '#123b2c',
    color: '#a7f3d0',
    padding: '20px',
    borderRadius: '12px',
    marginTop: '18px',
  },
  error: {
    background: '#451f2b',
    color: '#fecaca',
    padding: '20px',
    borderRadius: '12px',
    marginTop: '18px',
  },
  button: {
    width: '100%',
    marginTop: '20px',
    padding: '14px',
    background: '#6555dc',
    color: '#ffffff',
    border: 'none',
    borderRadius: '9px',
    fontWeight: '700',
    cursor: 'pointer',
  },
  note: {
    color: '#94a3b8',
    fontSize: '13px',
    lineHeight: '1.6',
    textAlign: 'center',
    marginTop: '22px',
  },
  back: {
    display: 'block',
    marginTop: '25px',
    color: '#a5b4fc',
    textDecoration: 'none',
  },
}
