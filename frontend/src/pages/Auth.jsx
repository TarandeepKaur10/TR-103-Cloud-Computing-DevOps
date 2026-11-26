
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import '../App.css'

const API_BASE_URL = 'http://127.0.0.1:8000/api'

function Auth() {
  const navigate = useNavigate()

  const [mode, setMode] = useState('login')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [departments, setDepartments] = useState([])
  const [departmentError, setDepartmentError] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    department_id: '',
  })

  useEffect(() => {
    async function loadDepartments() {
      try {
        const response = await fetch(`${API_BASE_URL}/departments/`)

        if (!response.ok) {
          throw new Error('Unable to load departments.')
        }

        const data = await response.json()
        setDepartments(data)
      } catch (err) {
        setDepartmentError(err.message)
      }
    }

    loadDepartments()
  }, [])

  function handleChange(event) {
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  function switchMode(nextMode) {
    setMode(nextMode)
    setMessage('')
    setError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()

    setLoading(true)
    setError('')
    setMessage('')

    try {
      if (mode === 'register') {
        const registerResponse = await fetch(
          `${API_BASE_URL}/auth/register`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              name: form.name.trim(),
              email: form.email.trim(),
              password: form.password,
              department_id: form.department_id
                ? Number(form.department_id)
                : null,
            }),
          }
        )

        const registerData = await registerResponse.json()

        if (!registerResponse.ok) {
          throw new Error(
            registerData.detail || 'Unable to create your account.'
          )
        }

        setMessage('Account created successfully! Signing you in...')

        const loginResponse = await fetch(`${API_BASE_URL}/auth/login`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: form.email.trim(),
            password: form.password,
          }),
        })

        const loginData = await loginResponse.json()

        if (!loginResponse.ok) {
          throw new Error(
            loginData.detail || 'Account created. Please log in.'
          )
        }

        localStorage.setItem('eventsphere_token', loginData.access_token)
        localStorage.setItem(
          'eventsphere_user',
          JSON.stringify(loginData.user)
        )

        navigate('/dashboard', { replace: true })

      } else {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: form.email.trim(),
            password: form.password,
          }),
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.detail || 'Invalid email or password.')
        }

        if (!data.user || !data.access_token) {
          throw new Error('Login response is missing user or token information.')
        }

        localStorage.setItem('eventsphere_token', data.access_token)
        localStorage.setItem('eventsphere_user', JSON.stringify(data.user))

        if (data.user.role === 'student') {
          navigate('/dashboard', { replace: true })
        } else if (
          data.user.role === 'faculty' ||
          data.user.role === 'admin'
        ) {
          navigate('/manage-events', { replace: true })
        } else {
          navigate('/', { replace: true })
        }
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-background-glow auth-glow-one"></div>
      <div className="auth-background-glow auth-glow-two"></div>

      <Link to="/" className="auth-back-home">
        ← Back to CAMPORA
      </Link>

      <div className="auth-layout">
        <section className="auth-brand-panel">
          <div className="auth-brand">
            <span className="auth-brand-icon">✦</span>
            <span>CAMPORA</span>
          </div>

          <div className="auth-brand-content">
            <span className="auth-eyebrow">CAMPUS LIFE, CONNECTED</span>

            <h1>
              One Campus.
              <span>Every Event.</span>
              Every Memory.
            </h1>

            <p>
              Discover exciting events, meet new people, participate in
              experiences and make your campus journey unforgettable.
            </p>

            <div className="auth-feature-grid">
              <div className="auth-feature">
                <span>◈</span>
                <div>
                  <strong>Discover</strong>
                  <small>Explore campus events</small>
                </div>
              </div>

              <div className="auth-feature">
                <span>✧</span>
                <div>
                  <strong>Participate</strong>
                  <small>Reserve your place</small>
                </div>
              </div>

              <div className="auth-feature">
                <span>▦</span>
                <div>
                  <strong>Check in</strong>
                  <small>Use your digital QR pass</small>
                </div>
              </div>

              <div className="auth-feature">
                <span>♕</span>
                <div>
                  <strong>Collect</strong>
                  <small>Access your certificates</small>
                </div>
              </div>
            </div>
          </div>

          <div className="auth-brand-footer">
            One Campus. Every Event. Every Memory.
          </div>
        </section>

        <section className="auth-form-panel">
          <div className="auth-form-heading">
            <span className="auth-eyebrow">
              {mode === 'login' ? 'YOUR CAMPUS AWAITS' : 'JOIN THE COMMUNITY'}
            </span>

            <h2>
              {mode === 'login' ? 'Welcome back!' : 'Create your account'}
            </h2>

            <p>
              {mode === 'login'
                ? 'Sign in to continue your campus journey.'
                : 'Get started and discover everything happening on campus.'}
            </p>
          </div>

          <div className="auth-tabs">
            <button
              type="button"
              className={mode === 'login' ? 'active' : ''}
              onClick={() => switchMode('login')}
            >
              Sign In
            </button>

            <button
              type="button"
              className={mode === 'register' ? 'active' : ''}
              onClick={() => switchMode('register')}
            >
              Create Account
            </button>
          </div>

          {message && <div className="auth-success">{message}</div>}
          {error && <div className="auth-error">{error}</div>}

          <form className="auth-form" onSubmit={handleSubmit}>
            {mode === 'register' && (
              <>
                <label htmlFor="auth-name">Full name</label>
                <input
                  id="auth-name"
                  type="text"
                  name="name"
                  placeholder="Enter your full name"
                  value={form.name}
                  onChange={handleChange}
                  minLength={2}
                  maxLength={100}
                  required
                />

                <label htmlFor="auth-department">Department</label>
                <select
                  id="auth-department"
                  name="department_id"
                  value={form.department_id}
                  onChange={handleChange}
                >
                  <option value="">Select your department (optional)</option>
                  {departments.map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.name} ({department.code})
                    </option>
                  ))}
                </select>

                {departmentError && (
                  <small className="auth-field-note">
                    {departmentError} You can continue without selecting one.
                  </small>
                )}
              </>
            )}

            <label htmlFor="auth-email">Email address</label>
            <input
              id="auth-email"
              type="email"
              name="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              autoComplete="email"
              required
            />

            <label htmlFor="auth-password">Password</label>

            <div className="auth-password-wrap">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                placeholder={
                  mode === 'register'
                    ? 'Create a password (8+ characters)'
                    : 'Enter your password'
                }
                value={form.password}
                onChange={handleChange}
                minLength={mode === 'register' ? 8 : undefined}
                autoComplete={
                  mode === 'register' ? 'new-password' : 'current-password'
                }
                required
              />

              <button
                type="button"
                className="auth-password-toggle"
                onClick={() => setShowPassword((previous) => !previous)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>

            {mode === 'register' && (
              <small className="auth-field-note">
                Use at least 8 characters for your password.
              </small>
            )}

            <button
              type="submit"
              className="auth-submit-button"
              disabled={loading}
            >
              {loading
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In →'
                  : 'Create My Account →'}
            </button>
          </form>

          <p className="auth-switch-text">
            {mode === 'login'
              ? "Don't have an account?"
              : 'Already part of CAMPORA?'}{' '}
            <button
              type="button"
              onClick={() =>
                switchMode(mode === 'login' ? 'register' : 'login')
              }
            >
              {mode === 'login' ? 'Create one' : 'Sign in'}
            </button>
          </p>

          <div className="auth-security-note">
            <span>✦</span> Your campus experience, all in one place.
          </div>
        </section>
      </div>
    </main>
  )
}

export default Auth
