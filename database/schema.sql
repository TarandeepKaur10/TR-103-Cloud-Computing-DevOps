
-- ==========================================
-- EVENTSPHERE DATABASE
-- ==========================================

-- 1. DEPARTMENTS
CREATE TABLE IF NOT EXISTS departments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    code VARCHAR(20) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2. USERS
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,

    role VARCHAR(20) NOT NULL
        CHECK (role IN ('student', 'faculty', 'admin', 'coordinator')),

    department_id INTEGER REFERENCES departments(id)
        ON DELETE SET NULL,

    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 3. CLUBS
CREATE TABLE IF NOT EXISTS clubs (
    id SERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL UNIQUE,
    description TEXT,

    department_id INTEGER REFERENCES departments(id)
        ON DELETE SET NULL,

    faculty_id INTEGER REFERENCES users(id)
        ON DELETE SET NULL,

    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 4. EVENTS
CREATE TABLE IF NOT EXISTS events (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT,

    club_id INTEGER REFERENCES clubs(id)
        ON DELETE SET NULL,

    created_by INTEGER NOT NULL REFERENCES users(id)
        ON DELETE RESTRICT,

    venue VARCHAR(200) NOT NULL,
    event_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,

    capacity INTEGER NOT NULL CHECK (capacity > 0),

    registration_deadline TIMESTAMPTZ NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'published', 'closed', 'cancelled')),

    banner_url TEXT,

    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,

    CHECK (end_time > start_time)
);

-- 5. REGISTRATIONS
CREATE TABLE IF NOT EXISTS registrations (
    id SERIAL PRIMARY KEY,

    event_id INTEGER NOT NULL REFERENCES events(id)
        ON DELETE RESTRICT,

    user_id INTEGER NOT NULL REFERENCES users(id)
        ON DELETE RESTRICT,

    qr_token UUID NOT NULL UNIQUE,

    registered_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,

    status VARCHAR(20) NOT NULL DEFAULT 'registered'
        CHECK (status IN ('registered', 'cancelled')),

    UNIQUE (event_id, user_id)
);

-- 6. ATTENDANCE
CREATE TABLE IF NOT EXISTS attendance (
    id SERIAL PRIMARY KEY,

    registration_id INTEGER NOT NULL UNIQUE
        REFERENCES registrations(id)
        ON DELETE RESTRICT,

    scanned_by INTEGER NOT NULL REFERENCES users(id)
        ON DELETE RESTRICT,

    scanned_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 7. CERTIFICATES
CREATE TABLE IF NOT EXISTS certificates (
    id SERIAL PRIMARY KEY,

    registration_id INTEGER NOT NULL UNIQUE
        REFERENCES registrations(id)
        ON DELETE RESTRICT,

    certificate_number VARCHAR(100) NOT NULL UNIQUE,

    file_url TEXT NOT NULL,

    issued_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 8. GALLERY
CREATE TABLE IF NOT EXISTS gallery (
    id SERIAL PRIMARY KEY,

    event_id INTEGER NOT NULL REFERENCES events(id)
        ON DELETE CASCADE,

    image_url TEXT NOT NULL,

    caption VARCHAR(255),

    uploaded_by INTEGER NOT NULL REFERENCES users(id)
        ON DELETE RESTRICT,

    uploaded_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================
-- INDEXES FOR FASTER SEARCHING
-- ==========================================

CREATE INDEX IF NOT EXISTS idx_events_date
ON events(event_date);

CREATE INDEX IF NOT EXISTS idx_events_status
ON events(status);

CREATE INDEX IF NOT EXISTS idx_registrations_user
ON registrations(user_id);

CREATE INDEX IF NOT EXISTS idx_registrations_event
ON registrations(event_id);

CREATE INDEX IF NOT EXISTS idx_gallery_event
ON gallery(event_id);
