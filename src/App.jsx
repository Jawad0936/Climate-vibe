import { useEffect, useState } from "react";
import "./App.css";

function App() {
  const [weather, setWeather] = useState(null);
  const [message, setMessage] = useState("Loading vibes...");
  const [loading, setLoading] = useState(true);
  const [city, setCity] = useState("");

  const [forecast, setForecast] = useState([]);
  const [dayIndex, setDayIndex] = useState(0);

  useEffect(() => {
    getLocation();
  }, []);

  const getLocation = () => {
    setLoading(true);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        fetchWeather(pos.coords.latitude, pos.coords.longitude);
      },
      () => {
        setMessage("Location blocked.");
        setLoading(false);
      }
    );
  };

  /* -------- CITY DETECTION -------- */
  const fetchCity = async (lat, lon) => {
    try {
      const res = await fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`
      );

      const data = await res.json();
      setCity(data.city || data.locality || "Your Area");
    } catch {
      setCity("Your Area");
    }
  };

  /* -------- WEATHER FETCH -------- */
  const fetchWeather = async (lat, lon) => {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&daily=temperature_2m_max,temperature_2m_min,weathercode&timezone=auto`;

    try {
      const res = await fetch(url);
      const data = await res.json();

      console.log("Full API Response:", data);
      console.log("Daily weathercode array:", data.daily.weathercode);
      console.log("Today's weathercode (index 0):", data.daily.weathercode[0]);

      fetchCity(lat, lon);

      const minTemp = data.daily.temperature_2m_min[0];
      const maxTemp = data.daily.temperature_2m_max[0];
      const avgTemp = ((minTemp + maxTemp) / 2).toFixed(1);

      // Use today's daily weathercode
      const condition = getCondition(data.daily.weathercode[0]);

      console.log("Detected condition:", condition);

      setWeather({
        avgTemp,
        minTemp,
        maxTemp,
        condition,
      });

      /* full forecast including condition */
      setForecast(
        data.daily.temperature_2m_max.map((max, i) => ({
          max,
          min: data.daily.temperature_2m_min[i],
          condition: getCondition(data.daily.weathercode[i]),
        }))
      );

      setMessage(getGenZMessage(condition));
      setLoading(false);
    } catch (error) {
      console.error("Weather fetch error:", error);
      setMessage("Error fetching weather");
      setLoading(false);
    }
  };

  /* -------- WEATHER CONDITION MAP -------- */
  /* WMO Weather interpretation codes */
  const getCondition = (code) => {
    // 0: Clear sky, 1: Mainly clear
    if (code === 0 || code === 1) return "Clear";
    // 2: Partly cloudy, 3: Overcast
    if (code === 2 || code === 3) return "Cloudy";
    // 45: Foggy, 48: Depositing rime fog
    if (code === 45 || code === 48) return "Cloudy";
    // 51-67: Drizzle
    if (code >= 51 && code <= 67) return "Cloudy";
    // 71-77: Snow
    if (code >= 71 && code <= 77) return "Heavy Rain";
    // 80-82: Rain showers
    if (code >= 80 && code <= 82) return "Cloudy";
    // 85-86: Snow showers
    if (code === 85 || code === 86) return "Heavy Rain";
    // 95-99: Thunderstorm
    if (code >= 95) return "Storm";
    // 61-67: Rain
    if (code >= 61 && code <= 67) return "Rain";
    return "Cloudy";
  };

  const getGenZMessage = (condition) => {
    const vibes = {
      Clear: "Sun out, main character energy ☀️",
      Cloudy: "Sky feeling mysterious ☁️",
      Rain: "Perfect chai + rain combo 🌧",
      "Heavy Rain": "Rain going emotional damage mode 🌧",
      Storm: "Nature dropping bass ⛈",
    };
    return vibes[condition];
  };

  const iconMap = {
    Clear: "☀️",
    Cloudy: "☁️",
    Rain: "🌧",
    "Heavy Rain": "🌧",
    Storm: "⛈",
  };

  /* -------- BACKGROUND PER DAY -------- */
  const bgClass = forecast[dayIndex]
    ? forecast[dayIndex].condition
        .replace(" ", "")
        .toLowerCase()
    : "default";

  /* -------- UPDATE MESSAGE WHEN DAY CHANGES -------- */
  const currentDayMessage = getGenZMessage(
    forecast[dayIndex]?.condition || "Cloudy"
  );

  return (
    <div className={`app ${bgClass}`}>
      {/* Rain animation */}
      {forecast[dayIndex]?.condition === "Rain" && (
        <div className="rain"></div>
      )}

      <div className="card">
        <h1>Climate Vibes</h1>

        {loading ? (
          <div className="loader">Loading weather...</div>
        ) : (
          weather && (
            <>
              <h2>{city}</h2>

              {/* CURRENT TEMP */}
              <div className="temp">
                {weather.avgTemp}°C
              </div>

              <div className="range">
                🔺 {weather.maxTemp}° 🔻 {weather.minTemp}°
              </div>

              <p className="message">{currentDayMessage}</p>

              {/* FORECAST SLIDER */}
              <div className="forecastSlide">
                <button
                  onClick={() =>
                    setDayIndex(Math.max(0, dayIndex - 1))
                  }
                >
                  ◀
                </button>

                <div className="slideContent">
                  <div className="icon">
                    {iconMap[
                      forecast[dayIndex]?.condition
                    ]}
                  </div>

                  <h3>
                    {forecast[dayIndex]?.condition}
                  </h3>

                  <div className="range">
                    🔺 {forecast[dayIndex]?.max}°
                    🔻 {forecast[dayIndex]?.min}°
                  </div>
                </div>

                <button
                  onClick={() =>
                    setDayIndex(
                      Math.min(
                        forecast.length - 1,
                        dayIndex + 1
                      )
                    )
                  }
                >
                  ▶
                </button>
              </div>

              <button onClick={getLocation}>
                Refresh Weather
              </button>
            </>
          )
        )}
      </div>
    </div>
  );
}

export default App;
