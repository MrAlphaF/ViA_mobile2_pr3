import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Alert, FlatList, TouchableOpacity, Text } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { Button, Card, Paragraph, Title, Provider as PaperProvider } from 'react-native-paper';

// IMPORTANT: Replace with your actual OpenWeather API key
const WEATHER_API_KEY = 'b0abc8c7dd47e60355c6f9b5fbc0d1fe';

export default function App() {
  // Navigation State
  const [currentScreen, setCurrentScreen] = useState('Map');

  // Map & Weather States
  const [location, setLocation] = useState(null);
  const [weather, setWeather] = useState(null);
  const [loadingWeather, setLoadingWeather] = useState(false);
  const [showWeather, setShowWeather] = useState(false);

  // News States
  const [news, setNews] = useState([]);
  const [loadingNews, setLoadingNews] = useState(false);
  const [expandedNewsUrl, setExpandedNewsUrl] = useState(null); // Keeps track of which news item is open

  // Vidzemes Augstskola Coordinates
  const viaCesu4 = { latitude: 57.5349, longitude: 25.4243 };
  const viaTerbatas10 = { latitude: 57.5416, longitude: 25.4281 };

  // --- 1. Fetch Location and Weather ---
  const fetchLocationAndWeather = async () => {
    setLoadingWeather(true);
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Allow location access to use this app.');
        setLoadingWeather(false);
        return;
      }

      let loc = await Location.getCurrentPositionAsync({});
      setLocation(loc.coords);
      const { latitude, longitude } = loc.coords;

      const url = `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&units=metric&appid=${WEATHER_API_KEY}`;
      const response = await fetch(url);
      const data = await response.json();

      if (data.cod === 200) {
        setWeather(data);
        setShowWeather(true); // Open weather card
      } else {
        Alert.alert('Error fetching weather', data.message);
      }
    } catch (error) {
      Alert.alert('Error', 'Could not fetch location or weather. Ensure GPS is enabled.');
    }
    setLoadingWeather(false);
  };

  // --- 2. Fetch Latvian News (LSM.lv via RSS2JSON API) ---
  const fetchNews = async () => {
    setLoadingNews(true);
    try {
      // We use a free RSS-to-JSON service pointing to Latvian public news (LSM)
      const rssUrl = 'https://www.lsm.lv/rss/';
      const response = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${rssUrl}`);
      const data = await response.json();

      if (data.status === 'ok') {
        setNews(data.items); // Save the news items
      } else {
        Alert.alert('Error', 'Failed to parse news feed.');
      }
    } catch (error) {
      Alert.alert('Error', 'Could not fetch news. Check internet connection.');
    }
    setLoadingNews(false);
  };

  // Automatically fetch news when the user navigates to the News tab
  useEffect(() => {
    if (currentScreen === 'News') {
      fetchNews();
    }
  }, [currentScreen]);

  // Helper function to remove HTML tags that might come from the news API summary
  const cleanSummaryText = (htmlText) => {
    if (!htmlText) return '';
    return htmlText.replace(/<[^>]+>/g, ''); // Removes tags like <p>, <a>, etc.
  };

  return (
    <PaperProvider>
      <View style={styles.container}>

        {/* --- Top Navigation Bar --- */}
        <View style={styles.navBar}>
          <Button
            mode={currentScreen === 'Map' ? 'contained' : 'outlined'}
            onPress={() => setCurrentScreen('Map')}
            style={styles.navButton}
            buttonColor={currentScreen === 'Map' ? '#00A2FF' : undefined}
          >
            Map
          </Button>
          <Button
            mode={currentScreen === 'News' ? 'contained' : 'outlined'}
            onPress={() => setCurrentScreen('News')}
            style={styles.navButton}
            buttonColor={currentScreen === 'News' ? '#00A2FF' : undefined}
          >
            LV News
          </Button>
        </View>

        {/* --- SCREEN 1: MAP --- */}
        {currentScreen === 'Map' && (
          <View style={styles.screen}>
            <MapView
              style={styles.map}
              initialRegion={{
                latitude: 57.538,
                longitude: 25.426,
                latitudeDelta: 0.03,
                longitudeDelta: 0.03,
              }}
            >
              {/* User Location */}
              {location && (
                <Marker
                  coordinate={{ latitude: location.latitude, longitude: location.longitude }}
                  pinColor="blue"
                  title="Your Location"
                />
              )}

              {/* ViA Pins */}
              <Marker coordinate={viaCesu4} title="ViA - Cēsu iela 4" pinColor="red" />
              <Marker coordinate={viaTerbatas10} title="ViA - Tērbatas iela 10" pinColor="green" />
            </MapView>

            <View style={styles.buttonContainer}>
              <Button
                mode="contained"
                loading={loadingWeather}
                onPress={fetchLocationAndWeather}
                buttonColor="#00A2FF"
              >
                Get Current Weather
              </Button>
            </View>

            {/* Weather Pop-up Window */}
            {showWeather && weather && location && (
              <Card style={styles.weatherCard}>
                <Card.Content>
                  <View style={styles.cardHeader}>
                    <Text style={styles.cardTitle}>Weather Info</Text>
                    {/* CLOSE BUTTON */}
                    <TouchableOpacity onPress={() => setShowWeather(false)} style={styles.closeButton}>
                      <Text style={styles.closeText}>X</Text>
                    </TouchableOpacity>
                  </View>

                  <Paragraph>• Place: {weather.name}</Paragraph>
                  <Paragraph>• Latitude: {location.latitude.toFixed(3)}</Paragraph>
                  <Paragraph>• Longitude: {location.longitude.toFixed(3)}</Paragraph>
                  <Paragraph>• Temp: {weather.main.temp} °C</Paragraph>
                  <Paragraph>• Pressure: {weather.main.pressure} hPa</Paragraph>
                  <Paragraph>• Humidity: {weather.main.humidity}%</Paragraph>
                  <Paragraph>• Description: {weather.weather[0].main}</Paragraph>
                </Card.Content>
              </Card>
            )}
          </View>
        )}

        {/* --- SCREEN 2: NEWS FEED --- */}
        {currentScreen === 'News' && (
          <View style={styles.newsScreen}>
            <Title style={styles.newsTitle}>Latest Latvian News (LSM)</Title>
            <FlatList
              data={news}
              keyExtractor={(item) => item.link} // Unique ID for each article
              refreshing={loadingNews}
              onRefresh={fetchNews}
              renderItem={({ item }) => (
                // TouchableOpacity makes the whole card clickable
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => {
                    // Toggle opening and closing the specific news item summary
                    if (expandedNewsUrl === item.link) {
                      setExpandedNewsUrl(null); // Close it if it's already open
                    } else {
                      setExpandedNewsUrl(item.link); // Open it
                    }
                  }}
                >
                  <Card style={styles.newsCard}>
                    <Card.Content>
                      <Title style={styles.newsCardTitle}>{item.title}</Title>
                      <Paragraph style={styles.newsDate}>{item.pubDate}</Paragraph>

                      {/* Only show the summary if THIS specific article is clicked */}
                      {expandedNewsUrl === item.link && (
                        <View style={styles.summaryContainer}>
                          <Text style={styles.summaryText}>
                            {cleanSummaryText(item.description)}
                          </Text>
                        </View>
                      )}
                    </Card.Content>
                  </Card>
                </TouchableOpacity>
              )}
            />
          </View>
        )}

      </View>
    </PaperProvider>
  );
}

// --- STYLES ---
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f0f0' },
  navBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 50, // Pushes UI below the phone status bar
    paddingBottom: 10,
    backgroundColor: '#fff',
    elevation: 4,
    zIndex: 20,
  },
  navButton: { width: '45%' },
  screen: { flex: 1 },
  map: { ...StyleSheet.absoluteFillObject },
  buttonContainer: {
    position: 'absolute',
    top: 20,
    alignSelf: 'center',
    zIndex: 10,
  },
  weatherCard: {
    position: 'absolute',
    top: 80,
    right: 20,
    minWidth: 200,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    elevation: 6,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
    paddingBottom: 5,
  },
  cardTitle: { fontWeight: 'bold', fontSize: 16 },
  closeButton: {
    backgroundColor: '#ff4444',
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeText: { color: 'white', fontWeight: 'bold', fontSize: 12 },
  newsScreen: { flex: 1, padding: 10 },
  newsTitle: { textAlign: 'center', marginBottom: 10, fontWeight: 'bold' },
  newsCard: { marginBottom: 10 },
  newsCardTitle: { fontSize: 16, lineHeight: 22 },
  newsDate: { color: '#888', fontSize: 12, marginTop: 4 },
  summaryContainer: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  summaryText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  }
});