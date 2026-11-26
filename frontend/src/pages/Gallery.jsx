
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  getEvents,
  getManagedEvents,
  getEventGallery,
  uploadGalleryImage,
  deleteGalleryImage,
} from '../services/api'
import './Gallery.css'

const IMAGE_BASE_URL = 'http://127.0.0.1:8000'

function Gallery() {
  const { eventId } = useParams()

  const [events, setEvents] = useState([])
  const [managedEventIds, setManagedEventIds] = useState([])
  const [selectedEvent, setSelectedEvent] = useState(eventId || '')
  const [photos, setPhotos] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [previewImage, setPreviewImage] = useState(null)

  const [currentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('eventsphere_user'))
    } catch {
      return null
    }
  })

  const token = localStorage.getItem('eventsphere_token')

  const canManage =
  currentUser?.role === 'admin' ||
  (
    currentUser?.role === 'faculty' &&
    managedEventIds.includes(Number(selectedEvent))
  )

  useEffect(() => {
    async function loadEvents() {
      try {
        const data = await getEvents()
        setEvents(data)

        if (currentUser?.role === 'faculty' && token) {
  try {
    const managedEvents = await getManagedEvents(token)

    setManagedEventIds(
      managedEvents.map((event) => Number(event.id))
    )
  } catch (err) {
    console.error('Unable to load faculty-managed events:', err)
    setManagedEventIds([])
  }
}

        if (eventId) {
          setSelectedEvent(eventId)
        } else if (data.length > 0) {
          setSelectedEvent(String(data[0].id))
        }
      } catch (err) {
        setError(err.message)
      }
    }

    loadEvents()
  }, [eventId])

  useEffect(() => {
    if (!selectedEvent) {
      setPhotos([])
      setLoading(false)
      return
    }

    async function loadGallery() {
      setLoading(true)
      setError('')
      setMessage('')

      try {
        const data = await getEventGallery(selectedEvent)
        setPhotos(data)
      } catch (err) {
        setPhotos([])
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    loadGallery()
  }, [selectedEvent])

  async function handleUpload(event) {
    event.preventDefault()

    const form = event.target
    const image = form.elements.image.files[0]
    const caption = form.elements.caption.value.trim()

    if (!image) {
      setError('Please select an image.')
      return
    }

    if (!token) {
      setError('Please log in again to upload photos.')
      return
    }

    setUploading(true)
    setError('')
    setMessage('')

    try {
      await uploadGalleryImage(
        selectedEvent,
        image,
        caption,
        token
      )

      form.reset()
      const updatedPhotos = await getEventGallery(selectedEvent)
      setPhotos(updatedPhotos)
      setMessage('Photo uploaded successfully!')
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
    }
  }

  async function handleDelete(imageId) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this photo?'
    )

    if (!confirmed) return

    try {
      setError('')
      await deleteGalleryImage(imageId, token)

      setPhotos((previousPhotos) =>
        previousPhotos.filter((photo) => photo.id !== imageId)
      )

      setMessage('Photo deleted successfully.')
    } catch (err) {
      setError(err.message)
    }
  }

  const activeEvent = events.find(
    (event) => String(event.id) === String(selectedEvent)
  )

  return (
    <div className="gallery-page">

      <header className="gallery-navbar">
        <Link to="/" className="gallery-brand">
          <span className="gallery-brand-icon">E</span>
          Event<span>Sphere</span>
        </Link>

        <div className="gallery-nav-actions">
          <Link to="/" className="gallery-home-link">
            ← Back to Home
          </Link>

          {currentUser ? (
            <span className="gallery-user">
              {currentUser.name}
            </span>
          ) : (
            <Link to="/auth" className="gallery-login">
              Log in
            </Link>
          )}
        </div>
      </header>

      <main className="gallery-container">

        <section className="gallery-hero">
          <span className="gallery-eyebrow">
            ✦ CAMPUS MEMORIES
          </span>

          <h1>
            Every moment has
            <br />
            <span>a story to tell.</span>
          </h1>

          <p>
            Explore the moments, people and experiences
            that make our campus unforgettable.
          </p>

          <div className="gallery-stats">
            <div>
              <strong>{photos.length}</strong>
              <span>Photos</span>
            </div>

            <div>
              <strong>{events.length}</strong>
              <span>Events</span>
            </div>

            <div>
              <strong>∞</strong>
              <span>Memories</span>
            </div>
          </div>
        </section>

        <section className="gallery-content">

          <div className="gallery-heading">
            <div>
              <span className="gallery-eyebrow">
                THE EVENT ALBUM
              </span>

              <h2>Explore memories.</h2>
            </div>

            <div className="gallery-event-select">
              <label htmlFor="gallery-event">
                Select Event
              </label>

              <select
                id="gallery-event"
                value={selectedEvent}
                onChange={(e) => setSelectedEvent(e.target.value)}
              >
                {events.map((event) => (
                  <option key={event.id} value={event.id}>
                    {event.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {activeEvent && (
            <div className="gallery-event-info">
              <span>✦</span>
              <div>
                <strong>{activeEvent.title}</strong>
                <p>{activeEvent.venue}</p>
              </div>
            </div>
          )}

          {canManage && selectedEvent && (
            <form
              className="gallery-upload-form"
              onSubmit={handleUpload}
            >
              <div>
                <span className="gallery-eyebrow">
                  ADMIN / FACULTY
                </span>

                <h3>Add event photographs</h3>

                <p>
                  Upload JPG, PNG or WEBP images (maximum 5 MB).
                </p>
              </div>

              <div className="gallery-form-fields">
                <input
                  type="file"
                  name="image"
                  accept="image/jpeg,image/png,image/webp"
                  required
                />

                <input
                  type="text"
                  name="caption"
                  placeholder="Enter photo caption"
                  maxLength="255"
                />

                <button type="submit" disabled={uploading}>
                  {uploading ? 'Uploading...' : '+ Upload Photo'}
                </button>
              </div>
            </form>
          )}

          {error && (
            <div className="gallery-alert gallery-error">
              {error}
            </div>
          )}

          {message && (
            <div className="gallery-alert gallery-success">
              {message}
            </div>
          )}

          {loading ? (
            <div className="gallery-empty">
              Loading event memories...
            </div>
          ) : photos.length === 0 ? (
            <div className="gallery-empty">
              <span>✧</span>
              <h3>No photos yet</h3>
              <p>
                Photos from this event will appear here.
                Check back soon!
              </p>
            </div>
          ) : (
            <div className="gallery-grid">
              {photos.map((photo) => (
                <article className="gallery-card" key={photo.id}>
                  <div className="gallery-image-wrapper">
                    <img
                     src={`${IMAGE_BASE_URL}${photo.image_url}`}
                    alt={photo.caption || 'Event photograph'}
                     loading="lazy"
                     onClick={() => setPreviewImage(photo)}
                     style={{ cursor: 'zoom-in' }}
                    />

                    {canManage && (
                      <button
                        className="gallery-delete"
                        onClick={() => handleDelete(photo.id)}
                        title="Delete photo"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  <div className="gallery-photo-caption">
                    <p>
                      {photo.caption || 'A memorable campus moment'}
                    </p>

                    <span>
                      {photo.uploaded_at
                        ? new Date(photo.uploaded_at).toLocaleDateString(
                            'en-IN',
                            {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            }
                          )
                        : ''}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}

        </section>
      </main>

      {previewImage && (
  <div
    className="gallery-lightbox"
    onClick={() => setPreviewImage(null)}
  >
    <button
      className="gallery-lightbox-close"
      onClick={() => setPreviewImage(null)}
      aria-label="Close image preview"
    >
      ✕
    </button>

    <div
      className="gallery-lightbox-content"
      onClick={(e) => e.stopPropagation()}
    >
      <img
        src={`${IMAGE_BASE_URL}${previewImage.image_url}`}
        alt={previewImage.caption || 'Event photograph'}
      />

      {previewImage.caption && (
        <p>{previewImage.caption}</p>
      )}
    </div>
  </div>
)}
    
      <footer className="gallery-footer">
        <strong>CAMPORA</strong>
        <p>One Campus. Every Event. Every Memory.</p>
        <span>© 2026 CAMPORA</span>
      </footer>

    </div>
  )
}

export default Gallery
