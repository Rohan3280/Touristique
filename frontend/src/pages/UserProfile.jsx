import { useEffect, useMemo, useState } from 'react'
import { getTrips, deleteTrip } from '../api'
import { PersonalizedCards } from '../components/PersonalizedCards'

function getAuthUser() {
  try { return JSON.parse(localStorage.getItem('authUser') || 'null') } catch { return null }
}

export function UserProfile() {
  const authUser = useMemo(() => getAuthUser(), [])
  const userId = authUser?.id

  const key = (name) => userId ? `profile:${userId}:${name}` : `profile.${name}`
  const [interests] = useState(() => { try { return JSON.parse(localStorage.getItem(key('interests')) || '[]') } catch { return [] } })
  const [durationDays] = useState(() => Number(localStorage.getItem(key('durationDays')) || 0))
  const [budget] = useState(() => Number(localStorage.getItem(key('budget')) || 0))
  const [travelers] = useState(() => Number(localStorage.getItem(key('travelers')) || 0))

  const [trips, setTrips] = useState([])
  const [loading, setLoading] = useState(true)
  const [bgUrl, setBgUrl] = useState('')
  const [selectedTrip, setSelectedTrip] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  
  useEffect(() => {
    if (!userId) {
      setTrips([])
      setLoading(false)
      return
    }
    const fetchTrips = async () => {
      setLoading(true)
      try {
        const result = await getTrips(userId)
        if (result.success && result.trips) {
          const formattedTrips = result.trips.map(trip => {
            const planData = trip.plan_data || {}
            return {
              id: trip.id,
              ...planData, // Spread all plan data to match homepage format
              saved_at: trip.created_at
            }
          })
          setTrips(formattedTrips)
        }
      } catch (error) {
        console.error('Error fetching trips:', error)
        setTrips([])
      } finally {
        setLoading(false)
      }
    }
    fetchTrips()
  }, [userId])

  // Resolve background image with graceful fallback
  useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        const mod = await import('../pics/p1.jpg')
        if (mounted) setBgUrl(mod.default)
      } catch {
        try {
          const fb = await import('../pics/t1.jpg')
          if (mounted) setBgUrl(fb.default)
        } catch { console.warn('Fallback profile background not found') }
      }
    })()
    return () => { mounted = false }
  }, [])

  return (
    <section className="page profile-view" style={bgUrl ? { backgroundImage: `url(${bgUrl})` } : undefined}>
      <div className="profile-slab">
        <h2>Your profile</h2>
        <div className="row" style={{ alignItems: 'center', gap: '1rem' }}>
          {authUser?.picture && <img src={authUser.picture} alt="" style={{ width: 72, height: 72, borderRadius: '50%' }} />}
          <div style={{ textAlign: 'left' }}>
            <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>{authUser?.name || 'Guest'}</div>
            <div style={{ color: '#555' }}>{authUser?.email || ''}</div>
          </div>
        </div>

        <div className="profile-columns">
          <div className="rec-card">
            <div className="rec-body">
              <h3>Preferences</h3>
              <p><strong>Interests:</strong> {interests.length ? interests.join(', ') : 'Not set'}</p>
              <p><strong>Duration:</strong> {durationDays || '—'} day(s)</p>
              <p><strong>Budget:</strong> {budget ? `₹ ${budget.toLocaleString('en-IN')}` : '—'}</p>
              <p><strong>Travelers:</strong> {travelers || '—'}</p>
              <div className="row"><a className="btn btn-ghost edit-pref-btn" href="#/profile-setup">Edit preferences</a></div>
            </div>
          </div>
          <div className="rec-card">
            <div className="rec-body">
              <h3>Past trips</h3>
              {loading ? (
                <p>Loading trips…</p>
              ) : trips.length ? (
                <div className="plans-row" style={{ marginTop: '0.5rem', display: 'grid', gridAutoFlow: 'column', gridAutoColumns: 'minmax(220px, 1fr)', gap: '12px', overflowX: 'auto', padding: '6px 8px' }}>
                  {trips.map((trip, i) => (
                    <div key={trip.id || i} className="plan-card-wrapper">
                      <button className="plan-card" onClick={() => {
                        setSelectedTrip(trip)
                        setIsModalOpen(true)
                      }}>
                        <div className="plan-top">
                          <div className="plan-title">{trip.start || 'Start'} → {trip.end || 'End'}</div>
                          <div className="plan-badge">Saved Trip</div>
                        </div>
                        <div className="plan-meta">
                          <span>{trip.days?.length || 0} days</span>
                          <span>₹{Number(trip.total || 0).toLocaleString('en-IN')}</span>
                        </div>
                      </button>
                      <button 
                        className="plan-star-btn plan-delete-btn"
                        onClick={async (e) => {
                          e.stopPropagation()
                          if (window.confirm('Are you sure you want to delete this trip?')) {
                            try {
                              const result = await deleteTrip(trip.id)
                              if (result.success) {
                                setTrips(prev => prev.filter(t => t.id !== trip.id))
                                if (selectedTrip?.id === trip.id) {
                                  setIsModalOpen(false)
                                  setSelectedTrip(null)
                                }
                              } else {
                                alert('Failed to delete trip. Please try again.')
                              }
                            } catch (error) {
                              console.error('Error deleting trip:', error)
                              alert('Failed to delete trip. Please try again.')
                            }
                          }
                        }}
                        title="Delete trip"
                        aria-label="Delete trip"
                      >
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p>No trips recorded yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
      {isModalOpen && selectedTrip && (
        <div className="plan-modal-overlay" onClick={() => {
          setIsModalOpen(false)
          setSelectedTrip(null)
        }}>
          <div className="plan-modal" role="dialog" aria-label="Plan details" onClick={(e) => e.stopPropagation()}>
            <div className="plan-modal-header">
              <div className="plan-modal-title">{selectedTrip.start || 'Start'} → {selectedTrip.end || 'End'}</div>
              <div className="plan-modal-meta">Days: {selectedTrip.days?.length || 0} • Total: ₹{Number(selectedTrip.total || 0).toLocaleString('en-IN')}</div>
              <button className="plan-modal-close" aria-label="Close" onClick={() => {
                setIsModalOpen(false)
                setSelectedTrip(null)
              }}>×</button>
            </div>
            <div className="plan-modal-body">
              {selectedTrip.days && selectedTrip.days.length ? (
                <PersonalizedCards items={selectedTrip.days} />
              ) : (
                <p>No itinerary found.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}


