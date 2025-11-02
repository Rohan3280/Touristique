import { useState, useEffect } from 'react'
import mapIcon from '../pics/map.svg'

async function fetchWeather(city, place) {
  if (!city && !place) return null
  try {
    // Using weatherapi.com API - you'll need to set VITE_WEATHER_API_KEY in .env
    const apiKey = import.meta.env.VITE_WEATHER_API_KEY
    if (!apiKey) {
      console.warn('Weather API key not configured')
      return null
    }
    // Try with city name first, then with place name if city lookup fails
    let query = city ? `${city},India` : `${place},India`
    let response = await fetch(
      `https://api.weatherapi.com/v1/current.json?key=${apiKey}&q=${encodeURIComponent(query)}&aqi=no`
    )
    
    // If city lookup fails and we have a place name, try with place
    if (!response.ok && place && city) {
      const placeOnly = place.split('-')[0]?.trim() || place
      if (placeOnly !== city) {
        query = `${placeOnly},India`
        response = await fetch(
          `https://api.weatherapi.com/v1/current.json?key=${apiKey}&q=${encodeURIComponent(query)}&aqi=no`
        )
      }
    }
    
    if (response.ok) {
      const data = await response.json()
      return {
        temp: Math.round(data.current.temp_c),
        condition: data.current.condition.text,
        icon: `https:${data.current.condition.icon}`,
        city: data.location.name
      }
    }
  } catch (error) {
    console.error('Error fetching weather:', error)
  }
  return null
}

function LocationIcon({ city, place }) {
  const handleClick = (e) => {
    e.stopPropagation()
    const query = `${place || ''} ${city || ''} India`.trim()
    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
    window.open(mapsUrl, '_blank')
  }

  return (
    <button 
      onClick={handleClick}
      className="location-icon-btn"
      title={`Open ${place || city} on Google Maps`}
      aria-label={`Open location on Google Maps`}
    >
      <img src={mapIcon} alt="Location" className="location-icon-img" />
    </button>
  )
}

export function PersonalizedCards({ items }) {
  if (!items || !items.length) return null
  
  return (
    <section className="page recommendations" aria-label="Personalized recommendations">
      <div className="card-grid">
        {items.map((item, idx) => (
          <ItineraryCard key={item.id || idx} item={item} />
        ))}
      </div>
    </section>
  )
}

function ItineraryCard({ item }) {
  const [weather, setWeather] = useState(null)
  const [weatherLoading, setWeatherLoading] = useState(false)
  const [weatherError, setWeatherError] = useState(false)
  
  // Extract city from item - prioritize explicit city field, then parse from place
  const city = item.city || item.place?.split('-')?.[0]?.trim() || ''
  const place = item.place || ''

  useEffect(() => {
    // Only fetch weather if we have a city or place name
    if (city || place) {
      setWeatherLoading(true)
      setWeatherError(false)
      fetchWeather(city, place).then(data => {
        if (data) {
          setWeather(data)
          setWeatherError(false)
        } else {
          setWeatherError(true)
        }
        setWeatherLoading(false)
      }).catch(() => {
        setWeatherError(true)
        setWeatherLoading(false)
      })
    }
  }, [city, place])

  return (
    <div className="rec-card">
      <div className="rec-body">
        <div className="rec-card-header">
          <h3>Day {item.day}</h3>
          <LocationIcon city={city} place={place} />
        </div>
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{item.place || '—'}</span>
          <span>₹{Number(item.cost || 0).toLocaleString('en-IN')}</span>
        </div>
        {weather && (
          <div className="weather-info">
            {weather.icon && (
              <img 
                src={weather.icon}
                alt={weather.condition}
                className="weather-icon"
              />
            )}
            <span className="weather-temp">{weather.temp}°C</span>
            <span className="weather-condition">{weather.condition}</span>
          </div>
        )}
        {weatherLoading && (city || place) && (
          <div className="weather-loading">Loading weather...</div>
        )}
        {weatherError && !weatherLoading && (city || place) && (
          <div className="weather-error">Weather unavailable</div>
        )}
      </div>
    </div>
  )
}


