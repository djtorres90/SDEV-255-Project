import { useEffect, useState } from 'react'
import {
  HashRouter,
  Link,
  Route,
  Routes,
  useNavigate,
  useParams,
} from 'react-router-dom'
import Home from './pages/Home'
import './App.css'

const base = '/SDEV-255-Project'
const indexPath = `${base}/courses`
const addPath = `${base}/add-course`
const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000'

async function courseRequest(path = '', options) {
  const response = await fetch(`${apiUrl}/api/courses${path}`, options)
  if (response.status === 204) return

  const data = await response.json()
  if (!response.ok) throw new Error(data.error || 'The request failed.')
  return data
}

function CoursePage({ courses, mode, onSave, onDelete }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const course = courses.find(item => item._id === id)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (mode !== 'add' && !course) {
    return <p>Course not found. <Link to={indexPath}>Back to Courses</Link></p>
  }

  async function submit(event) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    setBusy(true)
    setError('')

    try {
      await onSave(values, id)
      navigate(indexPath)
    } catch (error) {
      setError(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!window.confirm(`Delete ${course.number} — ${course.name}?`)) return
    setBusy(true)
    setError('')

    try {
      await onDelete(id)
      navigate(indexPath)
    } catch (error) {
      setError(error.message)
    } finally {
      setBusy(false)
    }
  }

  if (mode === 'view') {
    return (
      <article className="card p-4">
        <h1>{course.number} — {course.name}</h1>
        <p>{course.description}</p>
        {error && <p role="alert">{error}</p>}
        <div className="d-flex gap-2">
          <Link className="btn btn-outline-secondary" to={indexPath}>Back</Link>
          <Link className="btn btn-primary" to={`${base}/edit-course/${id}`}>Edit</Link>
          <button className="btn btn-outline-danger" disabled={busy} onClick={remove}>
            Delete
          </button>
        </div>
      </article>
    )
  }

  return (
    <section className="mx-auto" style={{ maxWidth: '28rem' }}>
      <h1>{mode === 'add' ? 'Add Course' : 'Edit Course'}</h1>
      {error && <p role="alert">{error}</p>}
      <form key={id ?? 'new'} onSubmit={submit} className="d-grid gap-3">
        <label>
          Course code
          <input className="form-control" name="number"
            defaultValue={course?.number} required maxLength={24} />
        </label>
        <label>
          Course name
          <input className="form-control" name="name"
            defaultValue={course?.name} required maxLength={120} />
        </label>
        <label>
          Description
          <textarea className="form-control" name="description" rows={3}
            defaultValue={course?.description} required maxLength={1000} />
        </label>
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {mode === 'add' ? 'Add course' : 'Save changes'}
        </button>
        <Link className="btn btn-outline-secondary" to={indexPath}>Cancel</Link>
      </form>
    </section>
  )
}

export default function App() {
  const [courses, setCourses] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    courseRequest().then(setCourses).catch(error => setError(error.message))
  }, [])

  async function saveCourse(course, id) {
    const saved = await courseRequest(id ? `/${id}` : '', {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(course),
    })

    setCourses(current => id
      ? current.map(item => item._id === id ? saved : item)
      : [...current, saved],
    )
  }

  async function deleteCourse(id) {
    await courseRequest(`/${id}`, { method: 'DELETE' })
    setCourses(current => current.filter(item => item._id !== id))
  }

  const status = error
    ? <p role="alert">Could not load courses. {error}</p>
    : <p role="status">Loading courses…</p>

  function renderCoursePage(mode) {
    return courses === null ? status : (
      <CoursePage
        key={mode}
        mode={mode}
        courses={courses}
        onSave={saveCourse}
        onDelete={deleteCourse}
      />
    )
  }

  return (
    <HashRouter>
      <nav className="navbar navbar-dark navy-nav mb-4">
        <div className="container d-flex gap-3">
          <Link className="navbar-brand" to={`${base}/`}>Group 1 Course Portal</Link>
          <div className="d-flex gap-3">
            <Link className="text-white" to={`${base}/`}>Home</Link>
            <Link className="text-white" to={indexPath}>Courses</Link>
            <Link className="text-white" to={addPath}>Add Course</Link>
          </div>
        </div>
      </nav>

      <main className="container pb-5">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path={`${base}/`} element={<Home />} />
          <Route path={indexPath} element={
            <>
              <h1>Courses</h1>
              {courses === null ? status : (
                <>
                  {courses.length === 0 && <p>No courses yet.</p>}
                  <ul className="list-unstyled">
                    {courses.map(course => (
                      <li className="mb-3" key={course._id}>
                        <Link to={`${indexPath}/${course._id}`}>
                          {course.number} — {course.name}
                        </Link>
                        <p>{course.description}</p>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          } />
          <Route path={`${indexPath}/:id`} element={renderCoursePage('view')} />
          <Route path={addPath} element={renderCoursePage('add')} />
          <Route path={`${base}/edit-course/:id`} element={renderCoursePage('edit')} />
          <Route path="*" element={<p>Page not found. <Link to={indexPath}>Go to Courses</Link></p>} />
        </Routes>
      </main>
    </HashRouter>
  )
}