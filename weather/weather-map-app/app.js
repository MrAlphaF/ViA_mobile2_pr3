import React, { useState } from 'react';
import { StyleSheet, View, Alert, useWindowDimensions } from 'react-native';
import MapView, { Marker, UrlTile } from 'react-native-maps';
import * as Location from 'expo-location';
import { Button, Card, Paragraph, Provider as PaperProvider } from 'react-native-paper';

// OpenWeather API key
const API_KEY = 'YOUR_OPENWEATHER_API_KEY';

// Using OpenTopoMap
const MAP_TILE_URL = 'https://tile.opentopomap.org/{z}/{x}/{y}.png';

export default function App() {
  const [location, setLocation] = useState(null);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showWeather, setShowWeather] = useState(false);

  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;

  const fetchLocationAndWeather = async () => {
    setLoading(true);
    try {
      // 1. Ask for location permission
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Allow location access to use this app.');
        setLoading(false);
        return;
      }

      // 2. Get Device Location
      let loc = await Location.getCurrentPositionAsync({});
      setLocation(loc.coords);
      const { latitude, longitude } = loc.coords;

      // 3. Fetch Weather from OpenWeather API
      const url = `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&units=metric&appid=${API_KEY}`;
      const response = await fetch(url);
      const data = await response.json();

      if (data.cod === 200) {
        setWeather(data);
        setShowWeather(true);
      } else {
        Alert.alert('Error fetching weather', data.message);
      }
    } catch (error) {
      Alert.alert('Error', 'Could not fetch location or weather. Ensure GPS is enabled.');
    }
    setLoading(false);
  };

  const cardStyle = isLandscape
    ? { top: 10, right: 20, minWidth: 220 }
    : { top: 120, right: 20, minWidth: 200 };

  const buttonTop = isLandscape ? 10 : 50;

  return (
    <PaperProvider>
      <View style={styles.container}>

        <MapView
          style={styles.map}
          mapType="none"
          initialRegion={{
            latitude: 57.5,
            longitude: 25.4,
            latitudeDelta: 5,
            longitudeDelta: 5,
          }}
          region={
            location
              ? {
                  latitude: location.latitude,
                  longitude: location.longitude,
                  latitudeDelta: 0.05,
                  longitudeDelta: 0.05,
                }
              : undefined
          }
        >
          {/* OpenTopoMap - free tile provider that works in Expo Go */}
          <UrlTile
            urlTemplate={MAP_TILE_URL}
            maximumZ={17}
            flipY={false}
            shouldReplaceMapContent={true}
          />

          {location && (
            <Marker
              coordinate={{
                latitude: location.latitude,
                longitude: location.longitude,
              }}
              title={weather ? weather.name : 'Your Location'}
            />
          )}
        </MapView>

        {/* Show Weather Button */}
        <View style={[styles.buttonContainer, { top: buttonTop }]}>
          <Button
            mode="contained"
            loading={loading}
            onPress={fetchLocationAndWeather}
            buttonColor="#00A2FF"
          >
            Show weather
          </Button>
        </View>

        {/* Weather Information Card */}
        {showWeather && weather && (
          <Card style={[styles.weatherCard, cardStyle]}>
            <Card.Content>
              <Paragraph>• Place: {weather.name}</Paragraph>
              <Paragraph>• Latitude: {location.latitude.toFixed(3)}</Paragraph>
              <Paragraph>• Longitude: {location.longitude.toFixed(3)}</Paragraph>
              <Paragraph>• Temp: {weather.main.temp} °C</Paragraph>
              <Paragraph>• Pressure: {weather.main.pressure} hPa</Paragraph>
              <Paragraph>• Humidity: {weather.main.humidity}%</Paragraph>
              <Paragraph>
                • Description: {weather.weather[0].main} ({weather.weather[0].description})
              </Paragraph>
            </Card.Content>
          </Card>
        )}

      </View>
    </PaperProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  buttonContainer: {
    position: 'absolute',
    alignSelf: 'center',
    zIndex: 10,
  },
  weatherCard: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    elevation: 4,
    zIndex: 10,
  },
});