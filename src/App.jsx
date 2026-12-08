import { useEffect, useState } from 'react'

const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000'
const coursesUrl = `${apiUrl}/api/courses`
const fieldStyle = { display: 'block', width: '100%' }

export default function App() {
  const [courses, setCourses] = useState(null)
  const [editingCourse, setEditingCourse] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    fetch(coursesUrl)
      .then(response => {
        if (!response.ok) throw new Error('Could not load courses.')
        return response.json()
      })
      .then(setCourses)
      .catch(error => setError(error.message))
  }, [])

  async function saveCourse(event) {
    event.preventDefault()

    const form = event.currentTarget
    const course = Object.fromEntries(new FormData(form))
    setBusy(true)
    setError('')

    try {
      const response = await fetch(
        editingCourse ? `${coursesUrl}/${editingCourse._id}` : coursesUrl,
        {
          method: editingCourse ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(course),
        },
      )

      const savedCourse = await response.json()
      if (!response.ok) {
        throw new Error(savedCourse.error || 'Could not save the course.')
      }

      setCourses(current =>
        editingCourse
          ? current.map(item => item._id === savedCourse._id ? savedCourse : item)
          : [...current, savedCourse],
      )
      form.reset()
      setEditingCourse(null)
    } catch (error) {
      setError(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function deleteCourse(course) {
    if (!window.confirm(`Delete ${course.number} — ${course.name}?`)) return

    setBusy(true)
    setError('')

    try {
      const response = await fetch(`${coursesUrl}/${course._id}`, {
        method: 'DELETE',
      })
      if (!response.ok) throw new Error('Could not delete the course.')

      setCourses(current => current.filter(item => item._id !== course._id))
      if (editingCourse?._id === course._id) setEditingCourse(null)
    } catch (error) {
      setError(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main>
      <h1>Courses</h1>

      <form
        key={editingCourse?._id ?? 'new'}
        onSubmit={saveCourse}
        style={{
          display: 'grid',
          gap: '0.75rem',
          maxWidth: '24rem',
          margin: '2rem auto',
          textAlign: 'left',
        }}
      >
        <label>
          Course code
          <input
            name="number"
            defaultValue={editingCourse?.number ?? ''}
            required
            maxLength={24}
            style={fieldStyle}
          />
        </label>

        <label>
          Course name
          <input
            name="name"
            defaultValue={editingCourse?.name ?? ''}
            required
            maxLength={120}
            style={fieldStyle}
          />
        </label>

        <label>
          Description
          <textarea
            name="description"
            defaultValue={editingCourse?.description ?? ''}
            required
            maxLength={1000}
            rows={3}
            style={fieldStyle}
          />
        </label>

        <button type="submit" disabled={busy || courses === null}>
          {editingCourse ? 'Save changes' : 'Add course'}
        </button>

        {editingCourse && (
          <button
            type="button"
            disabled={busy}
            onClick={() => setEditingCourse(null)}
          >
            Cancel edit
          </button>
        )}
      </form>

      {error && <p role="alert">{error}</p>}
      {!error && courses === null && <p>Loading courses…</p>}
      {courses?.length === 0 && <p>No courses yet.</p>}

      <ul style={{ listStyle: 'none', paddingLeft: 0 }}>
        {courses?.map(course => (
          <li key={course._id} style={{ marginBottom: '1rem' }}>
            <strong>{course.number} — {course.name}</strong>
            <p>{course.description}</p>

            <button
              type="button"
              disabled={busy}
              aria-label={`Edit ${course.name}`}
              onClick={() => {
                setError('')
                setEditingCourse(course)
                window.scrollTo(0, 0)
              }}
            >
              Edit
            </button>{' '}

            <button
              type="button"
              disabled={busy}
              aria-label={`Delete ${course.name}`}
              onClick={() => deleteCourse(course)}
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </main>
  )
}