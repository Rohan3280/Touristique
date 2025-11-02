import { useState } from 'react'
import { identifyLandmark } from '../api'

export function LandmarkIdentify({ userId }) {
  const [image, setImage] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  const handleImageSelect = (e) => {
    const file = e.target.files[0]
    if (file) {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader()
        reader.onloadend = () => {
          const base64 = reader.result.split(',')[1]
          setImage(base64)
          setImagePreview(reader.result)
          setResult(null)
          setError(null)
        }
        reader.readAsDataURL(file)
      } else {
        setError('Please select a valid image file')
      }
    }
  }

  const handleCameraCapture = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true })
      const video = document.createElement('video')
      video.srcObject = stream
      video.play()

      const captureButton = document.createElement('button')
      captureButton.textContent = 'Capture'
      captureButton.style.cssText = 'position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%); z-index: 1000; padding: 12px 24px; background: #ff8c42; color: white; border: none; border-radius: 8px; font-weight: 600; cursor: pointer;'
      
      const cancelButton = document.createElement('button')
      cancelButton.textContent = 'Cancel'
      cancelButton.style.cssText = 'position: fixed; bottom: 20px; left: calc(50% - 80px); transform: translateX(-50%); z-index: 1000; padding: 12px 24px; background: #666; color: white; border: none; border-radius: 8px; font-weight: 600; cursor: pointer;'

      const overlay = document.createElement('div')
      overlay.style.cssText = 'position: fixed; inset: 0; background: rgba(0,0,0,0.8); z-index: 999; display: flex; align-items: center; justify-content: center;'
      overlay.appendChild(video)
      overlay.appendChild(cancelButton)
      overlay.appendChild(captureButton)
      document.body.appendChild(overlay)

      const capture = () => {
        const canvas = document.createElement('canvas')
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        canvas.getContext('2d').drawImage(video, 0, 0)
        const base64 = canvas.toDataURL('image/jpeg').split(',')[1]
        setImage(base64)
        setImagePreview(canvas.toDataURL('image/jpeg'))
        setResult(null)
        setError(null)
        stream.getTracks().forEach(track => track.stop())
        document.body.removeChild(overlay)
      }

      const cancel = () => {
        stream.getTracks().forEach(track => track.stop())
        document.body.removeChild(overlay)
      }

      captureButton.onclick = capture
      cancelButton.onclick = cancel
    } catch (err) {
      setError('Camera access denied or not available')
    }
  }

  const handleIdentify = async () => {
    if (!image) {
      setError('Please select or capture an image first')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const response = await identifyLandmark(image, userId)
      console.log('Landmark identification response:', JSON.stringify(response, null, 2))
      if (response.success) {
        console.log('Landmark data:', response.landmark)
        console.log('Description value:', response.landmark?.description)
        console.log('Description type:', typeof response.landmark?.description)
        console.log('Raw identification:', response.raw_identification)
        
        if (response.landmark) {
          if (!response.landmark.description || response.landmark.description === 'Historic landmark' || response.landmark.description.trim() === '') {
            if (response.raw_identification) {
              const rawLines = response.raw_identification.split('\n')
              let descStartIdx = -1
              for (let i = 0; i < rawLines.length; i++) {
                if (rawLines[i].trim().startsWith('Description:')) {
                  descStartIdx = i
                  break
                }
              }
              if (descStartIdx !== -1) {
                const descParts = []
                const firstLine = rawLines[descStartIdx].replace(/^Description:\s*/i, '').trim()
                if (firstLine) descParts.push(firstLine)
                for (let i = descStartIdx + 1; i < rawLines.length; i++) {
                  const line = rawLines[i].trim()
                  if (!line || line.startsWith('Category:')) break
                  descParts.push(line)
                }
                if (descParts.length > 0) {
                  const extractedDesc = descParts.join(' ').trim()
                  console.log('Extracted description from raw:', extractedDesc)
                  response.landmark.description = extractedDesc
                }
              }
            }
          }
        }
        console.log('Final landmark description:', response.landmark?.description)
        setResult(response)
      } else {
        setError(response.error || 'Could not identify the landmark')
      }
    } catch (err) {
      console.error('Error identifying landmark:', err)
      setError(err.message || 'Failed to identify landmark')
    } finally {
      setLoading(false)
    }
  }

  const reset = () => {
    setImage(null)
    setImagePreview(null)
    setResult(null)
    setError(null)
  }

  return (
    <div className="page landmark-identify-page">
      <div className="landmark-container">
        <h1>Identify Landmark</h1>
        <p className="subtitle">Upload an image or capture with your camera to identify Indian landmarks and monuments</p>

        {!imagePreview && !result && (
          <div className="image-input-section">
            <div className="image-input-options">
              <label className="image-input-btn">
                <input type="file" accept="image/*" onChange={handleImageSelect} style={{ display: 'none' }} />
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Upload Image
              </label>
              <button className="image-input-btn" onClick={handleCameraCapture}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <circle cx="12" cy="13" r="4" stroke="currentColor" strokeWidth="2"/>
                </svg>
                Use Camera
              </button>
            </div>
          </div>
        )}

        {imagePreview && !result && (
          <div className="image-preview-section">
            <div className="image-preview-container">
              <img src={imagePreview} alt="Preview" className="preview-image" />
              <button className="btn btn-ghost" onClick={reset} style={{ marginTop: '1rem' }}>Change Image</button>
            </div>
            <button className="btn btn-primary" onClick={handleIdentify} disabled={loading} style={{ marginTop: '1rem', width: '100%', maxWidth: '300px' }}>
              {loading ? 'Identifying...' : 'Identify Landmark'}
            </button>
          </div>
        )}

        {loading && (
          <div className="loading-section">
            <div className="spinner"></div>
            <p>Analyzing image...</p>
          </div>
        )}

        {error && (
          <div className="error-section">
            <p className="error-message">{error}</p>
            <button className="btn btn-primary" onClick={reset}>Try Again</button>
          </div>
        )}

        {result && result.landmark && (
          <div className="result-section">
            <button className="btn btn-ghost" onClick={reset} style={{ marginBottom: '1rem' }}>Identify Another</button>
            
            <div className="landmark-card">
              <h2>{result.landmark.name}</h2>
              <div className="landmark-meta">
                <span className="meta-item">
                  <strong>City:</strong> {result.landmark.city}
                </span>
                {result.landmark.category && (
                  <span className="meta-item">
                    <strong>Category:</strong> {result.landmark.category}
                  </span>
                )}
                {result.landmark.entry_fee && (
                  <span className="meta-item">
                    <strong>Entry Fee:</strong> {result.landmark.entry_fee}
                  </span>
                )}
              </div>
              <div className="landmark-description">
                {result.landmark.description && result.landmark.description !== 'Historic landmark' ? (
                  <p>{result.landmark.description}</p>
                ) : result.raw_identification ? (
                  <p>{(() => {
                    const rawLines = result.raw_identification.split('\n')
                    let descStartIdx = -1
                    for (let i = 0; i < rawLines.length; i++) {
                      if (rawLines[i].trim().startsWith('Description:')) {
                        descStartIdx = i
                        break
                      }
                    }
                    if (descStartIdx !== -1) {
                      const descParts = []
                      const firstLine = rawLines[descStartIdx].replace(/^Description:\s*/i, '').trim()
                      if (firstLine) descParts.push(firstLine)
                      for (let i = descStartIdx + 1; i < rawLines.length; i++) {
                        const line = rawLines[i].trim()
                        if (!line || line.startsWith('Category:')) break
                        descParts.push(line)
                      }
                      return descParts.length > 0 ? descParts.join(' ').trim() : 'No description available'
                    }
                    return 'No description available'
                  })()}</p>
                ) : (
                  <p>No description available</p>
                )}
              </div>
              {imagePreview && (
                <div className="landmark-image">
                  <img src={imagePreview} alt={result.landmark.name} />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

