
const API_BASE_URL = '/api'

// Fetch all published events
export async function getEvents() {
  const response = await fetch(`${API_BASE_URL}/events/`)

  if (!response.ok) {
    throw new Error('Unable to fetch events from the server.')
  }

  return await response.json()
}

// Fetch events managed by the logged-in admin/faculty
export async function getManagedEvents(token) {
  const response = await fetch(`${API_BASE_URL}/events/manage`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    throw new Error('Unable to fetch managed events.')
  }

  return await response.json()
}

// Create a new event
export async function createEvent(eventData, token) {
  const response = await fetch(`${API_BASE_URL}/events/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(eventData),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.detail || 'Unable to create event.')
  }

  return data
}

// Publish an event
export async function publishEvent(eventId, token) {
  const response = await fetch(
    `${API_BASE_URL}/events/${eventId}/publish`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.detail || 'Unable to publish event.')
  }

  return data
}

// Fetch gallery photos for an event
export async function getEventGallery(eventId) {
  const response = await fetch(
    `${API_BASE_URL}/gallery/events/${eventId}`
  )

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.detail || 'Unable to fetch event gallery.')
  }

  return data
}

// Upload a gallery photo (Admin/Faculty)
export async function uploadGalleryImage(eventId, image, caption, token) {
  const formData = new FormData()

  formData.append('image', image)
  formData.append('caption', caption)

  const response = await fetch(
    `${API_BASE_URL}/gallery/events/${eventId}/upload`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    }
  )

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.detail || 'Unable to upload gallery image.')
  }

  return data
}

// Delete a gallery photo (Admin/Faculty)
export async function deleteGalleryImage(imageId, token) {
  const response = await fetch(
    `${API_BASE_URL}/gallery/${imageId}`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.detail || 'Unable to delete gallery image.')
  }

  return data
}


// Fetch all campus clubs
export async function getClubs() {
  const response = await fetch(`${API_BASE_URL}/clubs/`)

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.detail || 'Unable to fetch campus clubs.')
  }

  return data
}
