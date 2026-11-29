
import { useEffect, useRef, useState } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import { Link, useNavigate } from 'react-router-dom'

const API_BASE_URL = '/api'

export default function QRScanner() {
  const scannerRef = useRef(null)
  const processingRef = useRef(false)
  const fileInputRef = useRef(null)
  const cameraStartPromiseRef = useRef(null)
  const lifecycleRef = useRef(Promise.resolve())

  const [cameraActive, setCameraActive] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [cameraError, setCameraError] = useState('')

  const navigate = useNavigate()

  const currentUser = JSON.parse(
  localStorage.getItem('eventsphere_user') || 'null'
)
const isCoordinator = currentUser?.role === 'coordinator'

  // Initialize scanner safely
  useEffect(() => {
    let cancelled = false
    let scanner = null

    const initialize = async () => {
      // Wait for any previous scanner to finish cleanup
      await lifecycleRef.current

      if (cancelled) return

      const reader = document.getElementById(
        'eventsphere-qr-reader'
      )

      if (!reader) return

      scanner = new Html5Qrcode('eventsphere-qr-reader')
      scannerRef.current = scanner

      const startPromise = scanner.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1,
        },
        (decodedText) => {
          handleDecodedQR(decodedText)
        },
        () => {}
      )

      cameraStartPromiseRef.current = startPromise

      try {
        await startPromise

        if (cancelled) {
          if (scanner.isScanning) {
            await scanner.stop()
          }

          scanner.clear()

          if (scannerRef.current === scanner) {
            scannerRef.current = null
          }

          return
        }

        setCameraActive(true)
      } catch (err) {
        if (!cancelled) {
          setCameraActive(false)
          setCameraError(
            'Unable to access the camera. Please allow camera permission or upload a QR image.'
          )
        }

        console.error('Camera initialization:', err)
      } finally {
        if (cameraStartPromiseRef.current === startPromise) {
          cameraStartPromiseRef.current = null
        }
      }
    }

    initialize()

    return () => {
      cancelled = true

      const cleanup = async () => {
        try {
          // Wait for camera startup to finish
          if (cameraStartPromiseRef.current) {
            await cameraStartPromiseRef.current.catch(() => {})
          }

          if (scanner?.isScanning) {
            await scanner.stop()
          }

          if (scanner) {
            scanner.clear()
          }

          if (scannerRef.current === scanner) {
            scannerRef.current = null
          }
        } catch (err) {
          console.warn('Scanner cleanup:', err)
        }
      }

      // Serialize cleanup and the next initialization
      lifecycleRef.current = lifecycleRef.current.then(cleanup)
    }
  }, [])

  // Start camera manually
  const startCamera = async () => {
    const scanner = scannerRef.current

    if (!scanner || scanner.isScanning || processingRef.current) {
      return
    }

    setCameraError('')
    setError('')

    const startPromise = scanner.start(
      { facingMode: 'environment' },
      {
        fps: 10,
        qrbox: { width: 250, height: 250 },
        aspectRatio: 1,
      },
      (decodedText) => {
        handleDecodedQR(decodedText)
      },
      () => {}
    )

    cameraStartPromiseRef.current = startPromise

    try {
      await startPromise
      setCameraActive(true)
    } catch (err) {
      setCameraActive(false)
      setCameraError(
        'Unable to access the camera. Please check camera permission.'
      )
      console.error('Camera start:', err)
    } finally {
      if (cameraStartPromiseRef.current === startPromise) {
        cameraStartPromiseRef.current = null
      }
    }
  }

  // Stop camera safely
  const stopCamera = async () => {
    const scanner = scannerRef.current

    if (cameraStartPromiseRef.current) {
      await cameraStartPromiseRef.current.catch(() => {})
    }

    if (scanner?.isScanning) {
      try {
        await scanner.stop()
      } catch (err) {
        console.warn('Camera stop:', err)
      }
    }

    setCameraActive(false)
  }

  // Decode QR and mark attendance
  const handleDecodedQR = async (decodedText) => {
    if (processingRef.current) return

    processingRef.current = true
    setProcessing(true)
    setError('')
    setResult(null)

    try {
      await stopCamera()

      const token = localStorage.getItem('eventsphere_token')

      if (!token) {
        throw new Error(
          'Please log in with an authorized account first.'
        )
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
      processingRef.current = false
    }
  }

  // Upload and scan QR image
  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0]

    if (!file) return

    setError('')
    setResult(null)
    setCameraError('')

    try {
      await stopCamera()

      const scanner = scannerRef.current

      if (!scanner) {
        throw new Error(
          'Scanner is not initialized. Please refresh the page.'
        )
      }

      // Decode image separately from attendance API
      let decodedText

      try {
        decodedText = await scanner.scanFile(file, true)
      } catch (decodeError) {
        console.error('QR image decoding:', decodeError)

        throw new Error(
          'QR code not detected. Please upload a clear, complete QR image.'
        )
      }

      // Submit decoded token to backend
      await handleDecodedQR(decodedText)
    } catch (err) {
      setError(err.message || 'Unable to scan this image.')
    } finally {
      event.target.value = ''
    }
  }

  // Scan again
  const scanAgain = async () => {
    setResult(null)
    setError('')
    setCameraError('')

    await startCamera()
  }

  // Logout
  const logout = async () => {
    await stopCamera()

    localStorage.removeItem('eventsphere_token')
    localStorage.removeItem('eventsphere_user')

    navigate('/auth')
  }

  return (
    <div style={styles.page}>
      <nav style={styles.nav}>
        <Link to="/" style={styles.brand}>
          CAMPORA
        </Link>

        <div style={styles.navActions}>
          {!isCoordinator && (
  <Link to="/manage-events" style={styles.link}>
    Manage Events
  </Link>
)}
          <button onClick={logout} style={styles.logout}>
            Logout
          </button>
        </div>
      </nav>

      <main style={styles.main}>
        <div style={styles.heading}>
          <span style={styles.eyebrow}>
            EVENT MANAGEMENT
          </span>

          <h1 style={styles.title}>
            QR Attendance Scanner
          </h1>

          <p style={styles.subtitle}>
            Scan student QR passes to mark their event attendance.
          </p>
        </div>

        <section style={styles.card}>
          <h2 style={styles.cardTitle}>
            Scan Student QR Pass
          </h2>

          <div
            id="eventsphere-qr-reader"
            style={styles.reader}
          />

          {cameraError && (
            <div style={styles.error}>
              {cameraError}
            </div>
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

              {result.id && (
                <p>Attendance ID: {result.id}</p>
              )}
            </div>
          )}

          {error && (
            <div style={styles.error}>
              <h3>✕ Scan unsuccessful</h3>
              <p>{error}</p>
            </div>
          )}

          <div style={styles.actions}>
            {cameraActive && !processing && (
              <button
                onClick={stopCamera}
                style={styles.secondaryButton}
              >
                Stop Camera
              </button>
            )}

            {!cameraActive && !processing && (
              <button
                onClick={scanAgain}
                style={styles.button}
              >
                {result || error || cameraError
                  ? 'Scan Again'
                  : 'Start Camera'}
              </button>
            )}

            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={processing}
              style={styles.secondaryButton}
            >
              Upload QR Image
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleImageUpload}
              style={{ display: 'none' }}
            />
          </div>

          <p style={styles.note}>
            Allow camera access when your browser asks for permission.
            You can also upload a student's downloaded QR pass.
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
    minHeight: '100px',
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
  actions: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '12px',
    marginTop: '20px',
  },
  button: {
    flex: 1,
    padding: '14px',
    background: '#6555dc',
    color: '#ffffff',
    border: 'none',
    borderRadius: '9px',
    fontWeight: '700',
    cursor: 'pointer',
  },
  secondaryButton: {
    flex: 1,
    padding: '14px',
    background: '#202b40',
    color: '#ffffff',
    border: '1px solid #384966',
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
