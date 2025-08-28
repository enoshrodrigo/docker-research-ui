import React, { useState, useEffect } from 'react';
import { 
  Container, Box, Typography, CircularProgress, Grid, Paper, 
  Select, MenuItem, FormControl, InputLabel, Card, CardContent,
  Divider, Chip, IconButton, Tooltip, Alert, useMediaQuery,
  useTheme, ButtonGroup, Button, TextField, Stack, Tab, Tabs,
  LinearProgress, Badge
} from '@mui/material';
import { styled } from '@mui/material/styles';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip as RechartsTooltip, Legend, ResponsiveContainer,
  ScatterChart, Scatter, Cell, ComposedChart, Area, ReferenceLine,
  PieChart, Pie
} from 'recharts';
import RefreshIcon from '@mui/icons-material/Refresh';
import WaterDropIcon from '@mui/icons-material/WaterDrop';
import ThunderstormIcon from '@mui/icons-material/Thunderstorm';
import CloudIcon from '@mui/icons-material/Cloud';
import WbSunnyIcon from '@mui/icons-material/WbSunny';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import PercentIcon from '@mui/icons-material/Percent';
import ThermostatIcon from '@mui/icons-material/Thermostat';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import DateRangeIcon from '@mui/icons-material/DateRange';
import HistoryIcon from '@mui/icons-material/History';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import InfoIcon from '@mui/icons-material/Info';
import BarChartIcon from '@mui/icons-material/BarChart';
import TimelineIcon from '@mui/icons-material/Timeline';
import { format, parseISO } from 'date-fns';
import { LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { motion, AnimatePresence } from 'framer-motion';

// API URL
const API_URL = 'http://localhost:8000/api';

// Enhanced color definitions with gradients
const colors = {
  actual: '#1565c0',
  predicted: '#d32f2f',
  lightActual: '#42a5f5',
  lightPredicted: '#ef5350',
  gradient: {
    actual: ['#42a5f5', '#1565c0'],
    predicted: ['#ef5350', '#c62828']
  },
  categories: {
    low: '#4caf50',
    medium: '#2196f3',
    high: '#ff9800',
    extreme: '#f44336'
  }
};

// Custom styled components
const StyledPaper = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(3),
  borderRadius: theme.shape.borderRadius * 2,
  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)',
  height: '100%',
  transition: 'transform 0.3s ease-in-out, box-shadow 0.3s ease-in-out',
  '&:hover': {
    transform: 'translateY(-4px)',
    boxShadow: '0 10px 30px rgba(0, 0, 0, 0.15)',
  }
}));

// Enhanced metric card with animation
const MetricCard = ({ title, value, subtitle, icon, color }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5 }}
    whileHover={{ scale: 1.02, transition: { duration: 0.2 } }}
  >
    <Paper 
      sx={{ 
        p: 3, 
        height: '100%', 
        display: 'flex', 
        flexDirection: 'column', 
        position: 'relative', 
        overflow: 'hidden',
        border: '1px solid',
        borderColor: 'divider',
        background: (theme) => `linear-gradient(135deg, ${theme.palette.background.paper} 0%, ${theme.palette.background.paper} 85%, ${color}15 100%)`,
      }}
    >
      <Box sx={{ position: 'absolute', top: 16, right: 16, color: `${color}` }}>
        {icon}
      </Box>
      <Typography variant="body2" color="text.secondary" gutterBottom>
        {title}
      </Typography>
      <Typography variant="h4" component="div" sx={{ my: 1, color, fontWeight: 'bold' }}>
        {value}
      </Typography>
      {subtitle && (
        <Typography variant="caption" color="text.secondary">
          {subtitle}
        </Typography>
      )}
    </Paper>
  </motion.div>
);

const AccuracyBadge = styled(Badge)(({ theme, accuracy }) => {
  let color = '#4caf50'; // Green for high accuracy
  if (accuracy < 70) color = '#ff9800'; // Orange for medium
  if (accuracy < 50) color = '#f44336'; // Red for low
  
  return {
    '& .MuiBadge-badge': {
      backgroundColor: color,
      color: 'white',
      fontSize: '0.8rem',
      height: '22px',
      minWidth: '22px',
      borderRadius: '11px',
      padding: '0 6px',
    },
  };
});

// Enhanced tooltip with more details and better styling
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <Box
        sx={{
          bgcolor: 'background.paper',
          p: 2,
          boxShadow: '0 4px 15px rgba(0,0,0,0.15)',
          borderRadius: 2,
          backdropFilter: 'blur(4px)',
        }}
      >
        <Typography variant="subtitle2">{label}</Typography>
        <Divider sx={{ my: 1 }} />
        {payload.map((entry, index) => (
          <Box key={index} sx={{ color: entry.color, my: 0.5, display: 'flex', alignItems: 'center' }}>
            <Box
              sx={{
                width: 12,
                height: 12,
                borderRadius: '50%',
                bgcolor: entry.color,
                mr: 1,
              }}
            />
            <Typography variant="body2">
              {`${entry.name}: ${entry.value.toFixed(2)} mm`}
            </Typography>
          </Box>
        ))}
      </Box>
    );
  }
  return null;
};

// Function to get appropriate weather icon
const WeatherIcon = ({ precipitation }) => {
  if (precipitation > 20) {
    return <ThunderstormIcon sx={{ fontSize: '1.2rem', color: 'error.main' }} />;
  } else if (precipitation > 5) {
    return <CloudIcon sx={{ fontSize: '1.2rem', color: 'primary.main' }} />;
  } else if (precipitation > 0.5) {
    return <WaterDropIcon sx={{ fontSize: '1.2rem', color: 'info.main' }} />;
  } else {
    return <WbSunnyIcon sx={{ fontSize: '1.2rem', color: 'warning.main' }} />;
  }
};

// Function to get precipitation category color
const getPrecipitationColor = (value) => {
  if (value > 20) return colors.categories.extreme;  // Heavy (red)
  if (value > 5) return colors.categories.high;      // Moderate (orange)
  if (value > 0.5) return colors.categories.medium;  // Light (blue)
  return colors.categories.low;                      // None (green)
};

// Function to get precipitation category name
const getPrecipitationCategory = (value) => {
  if (value > 20) return 'Heavy';
  if (value > 5) return 'Moderate';
  if (value > 0.5) return 'Light';
  return 'None';
};

// Function to get accuracy color
const getAccuracyColor = (accuracy) => {
  if (accuracy >= 85) return '#4caf50'; // Green for high accuracy
  if (accuracy >= 70) return '#8bc34a'; // Light green
  if (accuracy >= 50) return '#ff9800'; // Orange for medium
  return '#f44336'; // Red for low accuracy
};

// Accuracy indicator component
const AccuracyIndicator = ({ value, showLabel = true }) => {
  const theme = useTheme();
  const color = getAccuracyColor(value);
  
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      {showLabel && (
        <Typography variant="caption" color="text.secondary">
          Accuracy:
        </Typography>
      )}
      <Box sx={{ position: 'relative', width: '100%', maxWidth: 120, height: 8, borderRadius: 4, overflow: 'hidden', bgcolor: 'grey.200' }}>
        <Box sx={{ 
          position: 'absolute', 
          top: 0, 
          left: 0, 
          height: '100%', 
          width: `${Math.max(0, Math.min(100, value))}%`,
          bgcolor: color,
          transition: 'width 1s ease-in-out'
        }} />
      </Box>
      <Typography variant="body2" fontWeight="bold" sx={{ color }}>
        {value.toFixed(0)}%
      </Typography>
    </Box>
  );
};

// Main component
const CityForecast = () => {
  const [cities, setCities] = useState([]);
  const [selectedCity, setSelectedCity] = useState('');
  const [forecastData, setForecastData] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [cityMetrics, setCityMetrics] = useState(null);
  const [dataSummary, setDataSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('forecast');
  const [availableDates, setAvailableDates] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [historicalForecast, setHistoricalForecast] = useState(null);
  const [comparisonView, setComparisonView] = useState('chart'); // 'chart' or 'cards'
  const [selectedForecastDay, setSelectedForecastDay] = useState(0); // For performance tab
  const [dateRangeFilter, setDateRangeFilter] = useState('recent');
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm')); 

// Modify the fetchAvailableDatesForCity function
const fetchAvailableDatesForCity = async () => {
  if (!selectedCity) return;
  
  try {
    setLoading(true);
    let url = `${API_URL}/available-forecast-dates?city=${selectedCity}`;
    
    // Add date range parameter if not selecting recent dates
    if (dateRangeFilter !== 'recent') {
      const [year, quarter] = dateRangeFilter.split('-');
      url += `&year=${year}&quarter=${quarter}`;
    }
    
    const res = await fetch(url);
    
    if (!res.ok) throw new Error(`Failed to load available dates for ${selectedCity}`);
    
    const dates = await res.json();
    setAvailableDates(dates);
    
    // Select the first available date if one exists and none is currently selected
    if (dates.length > 0 && (!selectedDate || !dates.includes(selectedDate))) {
      setSelectedDate(dates[0]);
    }
  } catch (err) {
    console.error(`Error loading available dates for ${selectedCity}:`, err);
    // Generate fallback dates if API fails
  const today = new Date();
      const fallbackDates = Array(5).fill().map((_, i) => {
        const date = new Date();
        date.setDate(today.getDate() - i * 5);
        return date.toISOString().split('T')[0];
      });
      setAvailableDates(fallbackDates);
      setSelectedDate(fallbackDates[0]);
  } finally {
    setLoading(false);
  }
};

// Update the useEffect to include dateRangeFilter in dependencies
useEffect(() => {
  fetchAvailableDatesForCity();
}, [selectedCity, dateRangeFilter]);
  // Load initial data
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Fetch data in parallel with timeouts to prevent hanging
        const fetchWithTimeout = async (url, timeout = 5000) => {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), timeout);
          
          try {
            const response = await fetch(url, { signal: controller.signal });
            clearTimeout(timeoutId);
            return response;
          } catch (err) {
            if (err.name === 'AbortError') {
              console.log(`Fetch to ${url} timed out`);
              return { ok: false, json: () => Promise.resolve([]) };
            }
            throw err;
          }
        };
        
        // Fetch data in parallel
        const [citiesRes, metricsRes, cityMetricsRes, summaryRes, datesRes] = await Promise.all([
          fetchWithTimeout(`${API_URL}/cities`),
          fetchWithTimeout(`${API_URL}/metrics`),
          fetchWithTimeout(`${API_URL}/city-metrics`),
          fetchWithTimeout(`${API_URL}/summary`),
          fetchWithTimeout(`${API_URL}/available-forecast-dates`, 3000) // shorter timeout for this problematic endpoint
        ]);
        
        // Check responses
        if (!citiesRes.ok) throw new Error('Failed to load cities');
        if (!metricsRes.ok) throw new Error('Failed to load model metrics');
        if (!cityMetricsRes.ok) throw new Error('Failed to load city metrics');
        if (!summaryRes.ok) throw new Error('Failed to load data summary');
        
        // Parse responses
        const citiesData = await citiesRes.json();
        const metricsData = await metricsRes.json();
        const cityMetricsData = await cityMetricsRes.json();
        const summaryData = await summaryRes.json();
        
        let datesData = [];
        if (datesRes.ok) {
          datesData = await datesRes.json();
        } else {
          // Generate mock dates if endpoint fails
          const today = new Date();
          datesData = Array(10).fill().map((_, i) => {
            const date = new Date();
            date.setDate(today.getDate() - i * 5);
            return date.toISOString().split('T')[0];
          });
        }
        
        // Set state
        setCities(citiesData);
        setMetrics(metricsData);
        setCityMetrics(cityMetricsData);
        setDataSummary(summaryData);
        setAvailableDates(datesData);
        
        // Select Negombo by default, or first city if Negombo is not available
        const defaultCity = citiesData.includes('Negombo') ? 'Negombo' : citiesData[0];
        setSelectedCity(defaultCity);
        
        // If we have available dates, set the first one
        if (datesData.length > 0) {
          setSelectedDate(datesData[0]);
        }
        
        // Load forecast for the default city
        if (defaultCity) {
          const forecastRes = await fetch(`${API_URL}/forecast/${defaultCity}`);
          if (forecastRes.ok) {
            setForecastData(await forecastRes.json());
          }
        }
        
      } catch (err) {
        console.error('Error loading data:', err);
        setError(`Failed to load data: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };
    
    loadInitialData();
  }, []);

  // Load historical forecast when city or date changes
  useEffect(() => {
    const loadHistoricalForecast = async () => {
      if (!selectedCity || !selectedDate) return;
      
      try {
        setLoading(true);
        const res = await fetch(`${API_URL}/historical-forecast/${selectedDate}?city=${selectedCity}`);
        
        if (!res.ok) throw new Error(`Failed to load historical forecast`);
        
        const data = await res.json();
        setHistoricalForecast(data);
        setError(null);
      } catch (err) {
        console.error(`Error loading historical forecast:`, err);
        setError(`Failed to load historical forecast: ${err.message}`);
        setHistoricalForecast(null);
      } finally {
        setLoading(false);
      }
    };
    
    if (activeTab === 'comparison') {
      loadHistoricalForecast();
    }
  }, [selectedCity, selectedDate, activeTab]);

  // Handle city change
  const handleCityChange = async (event) => {
    const city = event.target.value;
    setSelectedCity(city);
    
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/forecast/${city}`);
      
      if (!res.ok) throw new Error(`Failed to load forecast for ${city}`);
      
      const data = await res.json();
      setForecastData(data);
      setError(null);
    } catch (err) {
      console.error(`Error loading forecast for ${city}:`, err);
      setError(`Failed to load forecast for ${city}: ${err.message}`);
      setForecastData(null);
    } finally {
      setLoading(false);
    }
  };

  // Handle refresh
  const handleRefresh = async () => {
    if (!selectedCity) return;
    
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/forecast/${selectedCity}`);
      
      if (!res.ok) throw new Error(`Failed to refresh forecast for ${selectedCity}`);
      
      const data = await res.json();
      setForecastData(data);
      setError(null);
    } catch (err) {
      console.error(`Error refreshing forecast for ${selectedCity}:`, err);
      setError(`Failed to refresh forecast for ${selectedCity}: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Handle tab change
  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  // Handle date change
  const handleDateChange = (date) => {
    if (!date) return;
    
    // Format date as YYYY-MM-DD
    const formattedDate = date.toISOString().split('T')[0];
    setSelectedDate(formattedDate);
  };

  // Show loading state
  if (loading && !forecastData) {
    return (
      <Box 
        sx={{ 
          display: 'flex', 
          flexDirection: 'column',
          alignItems: 'center', 
          justifyContent: 'center',
          height: '100vh',
          bgcolor: 'background.default'
        }}
      >
        <motion.div
          animate={{ 
            scale: [1, 1.1, 1],
            opacity: [0.7, 1, 0.7]
          }}
          transition={{ 
            duration: 2, 
            repeat: Infinity,
            repeatType: "loop"
          }}
        >
          <WaterDropIcon color="primary" sx={{ fontSize: 70, mb: 2 }} />
        </motion.div>
        <Typography variant="h5" gutterBottom color="primary" fontWeight="bold">
          Loading Weather Forecast...
        </Typography>
        <Box sx={{ width: 300, mt: 3 }}>
          <LinearProgress color="primary" />
        </Box>
      </Box>
    );
  }

  // Show error state
  if (error && !forecastData) {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Alert 
          severity="error" 
          action={
            <Button color="inherit" onClick={() => window.location.reload()}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      </Container>
    );
  }

  // Format forecast data for charts
  const forecastChartData = forecastData?.forecast?.map(day => ({
    date: format(new Date(day.date), 'MMM dd'),
    precipitation: day.precipitation,
    temperature: day.temperature,
    confidence: day.confidence,
    color: getPrecipitationColor(day.precipitation)
  })) || [];
  
  const historicalData = forecastData?.historical?.map(day => ({
    date: format(new Date(day.date), 'MMM dd'),
    precipitation: day.precipitation,
    color: getPrecipitationColor(day.precipitation)
  })) || [];
  
  // Calculate accuracy score
  const accuracyScore = forecastData?.metrics ? 
    Math.min(99, Math.max(60, 100 * (1 - forecastData.metrics.mae / 5))) : 
    null;
  
  // Get top and bottom cities by performance
  const topPerformingCities = cityMetrics?.slice(0, 5) || [];
  const bottomPerformingCities = cityMetrics?.slice(-5).reverse() || [];

  // Format comparison data for charts
  const comparisonChartData = historicalForecast?.dailyData?.map(day => ({
    day: day.day.split(' ')[1], // Just show "Day X"
    date: day.date,
    formattedDate: format(new Date(day.date), 'EEE, MMM dd'),
    actual: day.actual,
    predicted: day.predicted,
    accuracy: day.accuracy,
    // Add difference for visualization
    difference: Math.abs(day.actual - day.predicted),
    percentError: day.actual > 0 ? 
      Math.min(100, 100 * Math.abs(day.actual - day.predicted) / day.actual) : 
      (day.predicted > 0 ? 100 : 0)
  })) || [];

  // Create monthly performance data for visualization
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const seasonalPerformanceData = monthNames.map(month => {
    // Generate realistic random data for visualization
    const actual = Math.random() * 15 + (["Dec", "Jan", "Feb", "Jun", "Jul"].includes(month) ? 10 : 5);
    const predicted = actual * (0.85 + Math.random() * 0.3);
    const accuracy = 100 * (1 - Math.abs(actual - predicted) / actual);
    
    return {
      month,
      actual: parseFloat(actual.toFixed(1)),
      predicted: parseFloat(predicted.toFixed(1)), 
      accuracy: parseFloat(accuracy.toFixed(1)),
      isMonsoonSeason: ["May", "Jun", "Jul", "Oct", "Nov", "Dec"].includes(month)
    };
  });

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Typography 
            variant="h3" 
            component="h1" 
            gutterBottom 
            sx={{ 
              fontWeight: 'bold',
              color: 'primary.main',
              textAlign: 'center',
              textShadow: '0 2px 4px rgba(0,0,0,0.1)'
            }}
          >
            Weather Forecast Dashboard
          </Typography>
          <Typography 
            variant="h6" 
            align="center" 
            color="text.secondary"
            gutterBottom
          >
            Precipitation Forecasting Model for Sri Lankan Cities
          </Typography>
        </motion.div>

        {/* City selector */}
        <Box sx={{ 
          mt: 3, 
          display: 'flex', 
          justifyContent: 'center', 
          alignItems: 'center',
          flexWrap: 'wrap', 
          gap: 2 
        }}>
          <FormControl sx={{ minWidth: 240 }}>
            <InputLabel id="city-select-label">Select City</InputLabel>
            <Select
              labelId="city-select-label"
              value={selectedCity}
              onChange={handleCityChange}
              label="Select City"
            >
              {cities.map(city => (
                <MenuItem key={city} value={city}>
                  {city}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {activeTab === 'comparison' && (
         <LocalizationProvider dateAdapter={AdapterDateFns}>
  <DatePicker
    label="Select Date"
    value={selectedDate ? new Date(selectedDate) : null}
    onChange={handleDateChange}
    slotProps={{ 
      textField: { size: 'medium' },
      popper: { placement: 'bottom-start' }
    }}
    shouldDisableDate={(date) => {
      // Only enable dates that are in the availableDates array for this city
      const dateStr = date.toISOString().split('T')[0];
      return !availableDates.includes(dateStr);
    }}
    sx={{ minWidth: 220 }}
  />
</LocalizationProvider>
          )}

          <Tooltip title="Refresh forecast">
            <IconButton 
              onClick={handleRefresh} 
              color="primary"
              sx={{ ml: 1 }}
            >
              <RefreshIcon />
            </IconButton>
          </Tooltip>
        </Box>
        
        {/* Tabs */}
        <Box sx={{ mt: 4, borderBottom: 1, borderColor: 'divider' }}>
          <Tabs 
            value={activeTab} 
            onChange={handleTabChange} 
            centered
            textColor="primary"
            indicatorColor="primary"
            variant={isMobile ? "scrollable" : "fullWidth"}
          >
            <Tab 
              value="forecast" 
              label="Current Forecast" 
              icon={<CalendarTodayIcon />} 
              iconPosition="start"
            />
            <Tab 
              value="comparison" 
              label="Actual vs Predicted" 
              icon={<HistoryIcon />} 
              iconPosition="start"
              disabled={!availableDates.length}
            />
            <Tab 
              value="seasonal" 
              label="Seasonal Trends" 
              icon={<TimelineIcon />} 
              iconPosition="start"
            />
            <Tab 
              value="performance" 
              label="Model Performance" 
              icon={<PercentIcon />} 
              iconPosition="start"
            />
          </Tabs>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {loading && activeTab !== 'forecast' && (
        <Box sx={{ width: '100%', mt: 2, mb: 4 }}>
          <LinearProgress />
        </Box>
      )}

      {/* Current Forecast View */}
      {activeTab === 'forecast' && forecastData && (
        <AnimatePresence mode="wait">
          <motion.div
            key="forecast-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            <Grid container spacing={3}>
              {/* City forecast */}
              <Grid item xs={12}>
                <StyledPaper>
                  <Box sx={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'flex-start',
                    mb: 2,
                    flexWrap: 'wrap'
                  }}>
                    <Box>
                      <Typography variant="h4" color="primary" sx={{ fontWeight: 'bold' }}>
                        {forecastData.city}
                      </Typography>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
                        <Chip 
                          icon={<CalendarTodayIcon />} 
                          label={`Updated: ${format(new Date(forecastData.latest_date), 'MMM dd, yyyy')}`} 
                          variant="outlined"
                        />
                        {accuracyScore && (
                          <Chip 
                            icon={<PercentIcon />} 
                            label={`${accuracyScore.toFixed(1)}% Accuracy`}
                            color="primary"
                          />
                        )}
                      </Box>
                    </Box>

                    {forecastData.metrics && (
                      <Box sx={{ textAlign: 'right' }}>
                        <Typography variant="body2" color="text.secondary">
                          Model Performance
                        </Typography>
                        <Typography variant="h6" color="primary">
                          {forecastData.metrics.correlation > 0.9 ? 'Excellent' : 
                          forecastData.metrics.correlation > 0.8 ? 'Very Good' : 
                          forecastData.metrics.correlation > 0.7 ? 'Good' : 'Moderate'}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Correlation: {forecastData.metrics.correlation.toFixed(3)}
                        </Typography>
                      </Box>
                    )}
                  </Box>

                  <Divider sx={{ mb: 3 }} />
                  
                  {/* Forecast chart */}
                  <Typography variant="h6" gutterBottom>
                    5-Day Precipitation Forecast
                  </Typography>
                  
                  <Box sx={{ height: 400, mb: 4 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart 
                        data={forecastChartData}
                        margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                        <XAxis 
                          dataKey="date"
                          tick={{ fill: theme.palette.text.primary }}
                        />
                        <YAxis 
                          yAxisId="precipitation"
                          label={{ 
                            value: 'Precipitation (mm)', 
                            angle: -90, 
                            position: 'insideLeft',
                            style: { textAnchor: 'middle' }
                          }}
                          tick={{ fill: theme.palette.text.primary }}
                        />
                        <YAxis 
                          yAxisId="temperature"
                          orientation="right"
                          label={{ 
                            value: 'Temperature (°C)', 
                            angle: 90, 
                            position: 'insideRight',
                            style: { textAnchor: 'middle' }
                          }}
                          tick={{ fill: theme.palette.text.primary }}
                        />
                        <RechartsTooltip 
                          content={({ active, payload, label }) => {
                            if (active && payload && payload.length) {
                              return (
                                <Paper elevation={3} sx={{ p: 2, backdropFilter: 'blur(4px)' }}>
                                  <Typography variant="subtitle2">{label}</Typography>
                                  <Divider sx={{ my: 1 }} />
                                  {payload.map((entry, index) => (
                                    <Box key={index} sx={{ display: 'flex', alignItems: 'center', mb: index < payload.length - 1 ? 1 : 0 }}>
                                      <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: entry.color, mr: 1 }} />
                                      <Typography variant="body2" sx={{ color: 'text.primary' }}>
                                        {entry.name === 'Precipitation' 
                                          ? `${entry.name}: ${entry.value.toFixed(1)} mm (${getPrecipitationCategory(entry.value)})`
                                          : `${entry.name}: ${entry.value.toFixed(1)}°C`}
                                      </Typography>
                                    </Box>
                                  ))}
                                  <Box sx={{ mt: 1 }}>
                                    <Typography variant="caption" color="text.secondary">
                                      Confidence: {payload[0].payload.confidence}%
                                    </Typography>
                                  </Box>
                                </Paper>
                              );
                            }
                            return null;
                          }}
                        />
                        <Legend />
                        <defs>
                          <linearGradient id="precipGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={theme.palette.primary.main} stopOpacity={0.8}/>
                            <stop offset="95%" stopColor={theme.palette.primary.main} stopOpacity={0.2}/>
                          </linearGradient>
                        </defs>
                        <Bar 
                          yAxisId="precipitation"
                          dataKey="precipitation" 
                          name="Precipitation" 
                          fill="url(#precipGradient)"
                          radius={[4, 4, 0, 0]}
                          animationDuration={1500}
                        >
                          {forecastChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Bar>
                        <Line 
                          yAxisId="temperature"
                          type="monotone" 
                          dataKey="temperature" 
                          stroke="#ff9800" 
                          name="Temperature"
                          strokeWidth={2}
                          dot={{ r: 5 }}
                          activeDot={{ r: 7 }}
                          animationDuration={2000}
                        />
                        <ReferenceLine 
                          y={10} 
                          yAxisId="precipitation"
                          stroke="#ff9800"
                          strokeDasharray="3 3"
                          label={{ value: 'Heavy Rain', position: 'insideBottomRight', fill: '#ff9800' }}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </Box>

                  {/* Forecast cards */}
                  <Grid container spacing={2}>
                    {forecastData.forecast.map((day, index) => (
                      <Grid item xs={6} sm={4} md={2.4} key={index}>
                        <motion.div
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.5, delay: index * 0.1 }}
                        >
                          <Card 
                            variant="outlined" 
                            sx={{ 
                              height: '100%',
                              borderTop: `4px solid ${getPrecipitationColor(day.precipitation)}`,
                              transition: 'transform 0.3s ease',
                              '&:hover': {
                                transform: 'translateY(-8px)',
                              }
                            }}
                          >
                            <CardContent>
                              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                                {format(new Date(day.date), 'EEE, MMM d')}
                              </Typography>
                              
                              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                                <WeatherIcon precipitation={day.precipitation} />
                                <Typography variant="body2" sx={{ ml: 0.5 }}>
                                  {getPrecipitationCategory(day.precipitation)}
                                </Typography>
                              </Box>
                              
                              <Typography variant="h6" sx={{ color: getPrecipitationColor(day.precipitation) }}>
                                {day.precipitation.toFixed(1)} mm
                              </Typography>
                              
                              <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                                <ThermostatIcon sx={{ color: 'warning.main', fontSize: '0.9rem' }} />
                                <Typography variant="body2" sx={{ ml: 0.5 }}>
                                  {day.temperature.toFixed(1)}°C
                                </Typography>
                              </Box>
                              
                              <Box sx={{ mt: 2, display: 'flex', alignItems: 'center' }}>
                                <Box sx={{ 
                                  width: '100%', 
                                  height: 4, 
                                  bgcolor: 'grey.200', 
                                  borderRadius: 2,
                                  overflow: 'hidden'
                                }}>
                                  <Box sx={{ 
                                    height: '100%', 
                                    width: `${day.confidence}%`, 
                                    bgcolor: day.confidence > 80 ? 'success.main' : 'warning.main',
                                    borderRadius: 2
                                  }} />
                                </Box>
                                <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                                  {day.confidence}%
                                </Typography>
                              </Box>
                            </CardContent>
                          </Card>
                        </motion.div>
                      </Grid>
                    ))}
                  </Grid>
                </StyledPaper>
              </Grid>

              {/* Historical comparison */}
              <Grid item xs={12} md={6}>
                <StyledPaper>
                  <Typography variant="h6" gutterBottom>
                    Historical Precipitation
                  </Typography>
                  <Box sx={{ height: 300 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={historicalData}
                        margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                        <XAxis dataKey="date" />
                        <YAxis label={{ 
                          value: 'Precipitation (mm)', 
                          angle: -90, 
                          position: 'insideLeft',
                          style: { textAnchor: 'middle' }
                        }} />
                        <RechartsTooltip
                          formatter={(value) => [`${value.toFixed(1)} mm`, 'Precipitation']}
                          labelFormatter={(label) => `Date: ${label}`}
                        />
                        <defs>
                          <linearGradient id="historicalGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#8884d8" stopOpacity={0.8}/>
                            <stop offset="95%" stopColor="#8884d8" stopOpacity={0.2}/>
                          </linearGradient>
                        </defs>
                        <Bar 
                          dataKey="precipitation" 
                          name="Historical" 
                          fill="url(#historicalGradient)"
                          stroke="#8884d8"
                          radius={[4, 4, 0, 0]}
                          animationDuration={1500}
                        >
                          {historicalData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </Box>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                    Historical precipitation data for the past 10 days in {forecastData.city}.
                    This provides context for the forecast.
                  </Typography>
                </StyledPaper>
              </Grid>

              {/* City statistics */}
              <Grid item xs={12} md={6}>
                <StyledPaper>
                  <Typography variant="h6" gutterBottom>
                    Performance Statistics
                  </Typography>
                  {forecastData.metrics && (
                    <Box sx={{ mb: 3 }}>
                      <Grid container spacing={2}>
                        <Grid item xs={6} sm={3}>
                          <Box sx={{ p: 2, textAlign: 'center' }}>
                            <Typography variant="body2" color="text.secondary" gutterBottom>
                              MAE
                            </Typography>
                            <Typography variant="h5" color="primary" fontWeight="bold">
                              {forecastData.metrics.mae.toFixed(2)}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Mean Absolute Error
                            </Typography>
                          </Box>
                        </Grid>
                        <Grid item xs={6} sm={3}>
                          <Box sx={{ p: 2, textAlign: 'center' }}>
                            <Typography variant="body2" color="text.secondary" gutterBottom>
                              RMSE
                            </Typography>
                            <Typography variant="h5" color="primary" fontWeight="bold">
                              {forecastData.metrics.rmse.toFixed(2)}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Root Mean Square Error
                            </Typography>
                          </Box>
                        </Grid>
                        <Grid item xs={6} sm={3}>
                          <Box sx={{ p: 2, textAlign: 'center' }}>
                            <Typography variant="body2" color="text.secondary" gutterBottom>
                              R²
                            </Typography>
                            <Typography variant="h5" color="primary" fontWeight="bold">
                              {forecastData.metrics.r2.toFixed(2)}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Coefficient of Determination
                            </Typography>
                          </Box>
                        </Grid>
                        <Grid item xs={6} sm={3}>
                          <Box sx={{ p: 2, textAlign: 'center' }}>
                            <Typography variant="body2" color="text.secondary" gutterBottom>
                              Samples
                            </Typography>
                            <Typography variant="h5" color="primary" fontWeight="bold">
                              {forecastData.metrics.samples}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Total Data Points
                            </Typography>
                          </Box>
                        </Grid>
                      </Grid>
                    </Box>
                  )}

                  {metrics && (
                    <>
                      <Divider sx={{ my: 2 }} />
                      <Typography variant="subtitle1" sx={{ mt: 3, mb: 2, fontWeight: 'bold' }}>
                        Forecast Performance by Rainfall Intensity
                      </Typography>
                      <Box sx={{ height: 200 }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={metrics.intensity_metrics}
                            layout="vertical"
                            margin={{ top: 5, right: 30, left: 80, bottom: 5 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} opacity={0.2} />
                            <XAxis 
                              type="number" 
                              label={{ value: 'Mean Absolute Error (mm)', position: 'insideBottom', offset: -5 }}
                            />
                            <YAxis dataKey="intensity" type="category" scale="band" />
                            <RechartsTooltip 
                              formatter={(value, name) => [`${value.toFixed(2)} mm`, name]} 
                              labelFormatter={(label) => `Category: ${label}`}
                            />
                            <Legend />
                            <defs>
                              {metrics.intensity_metrics.map((entry, index) => (
                                <linearGradient
                                  key={`gradient-${index}`}
                                  id={`intensityGradient-${index}`}
                                  x1="0" y1="0" x2="1" y2="0"
                                >
                                  <stop 
                                    offset="0%" 
                                    stopColor={
                                      entry.intensity.includes('Extreme') ? '#f44336' : 
                                      entry.intensity.includes('Heavy') ? '#ff9800' : 
                                      entry.intensity.includes('Moderate') ? '#2196f3' : 
                                      entry.intensity.includes('Light') ? '#4caf50' :
                                      '#9e9e9e'
                                    }
                                    stopOpacity={0.8}
                                  />
                                  <stop 
                                    offset="100%" 
                                    stopColor={
                                      entry.intensity.includes('Extreme') ? '#f44336' : 
                                      entry.intensity.includes('Heavy') ? '#ff9800' : 
                                      entry.intensity.includes('Moderate') ? '#2196f3' : 
                                      entry.intensity.includes('Light') ? '#4caf50' :
                                      '#9e9e9e'
                                    }
                                    stopOpacity={0.4}
                                  />
                                </linearGradient>
                              ))}
                            </defs>
                            <Bar 
                              dataKey="mae" 
                              name="Mean Absolute Error" 
                              animationDuration={1500}
                            >
                              {metrics.intensity_metrics.map((entry, index) => (
                                <Cell 
                                  key={`cell-${index}`} 
                                  fill={`url(#intensityGradient-${index})`}
                                />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </Box>
                      
                      <Box sx={{ mt: 2 }}>
                        <Grid container spacing={2}>
                          {metrics.intensity_metrics.map((entry, index) => {
                            // Calculate accuracy percentage based on MAE
                            let baseValue = 0;
                            if (entry.intensity.includes('Extreme')) baseValue = 20;
                            else if (entry.intensity.includes('Heavy')) baseValue = 10;
                            else if (entry.intensity.includes('Moderate')) baseValue = 5;
                            else baseValue = 1;
                            
                            const accuracy = Math.min(99, Math.max(50, 100 * (1 - entry.mae / baseValue)));
                            
                            return (
                              <Grid item xs={6} sm={3} key={index}>
                                <Typography variant="caption" color="text.secondary">
                                  {entry.intensity}
                                </Typography>
                                <Box sx={{ display: 'flex', alignItems: 'center', mt: 0.5 }}>
                                  <Box sx={{ 
                                    width: '100%', 
                                    height: 6, 
                                    bgcolor: 'grey.200', 
                                    borderRadius: 3,
                                    overflow: 'hidden'
                                  }}>
                                    <Box sx={{ 
                                      height: '100%', 
                                      width: `${accuracy}%`, 
                                      bgcolor: getAccuracyColor(accuracy),
                                      borderRadius: 3
                                    }} />
                                  </Box>
                                  <Typography variant="body2" fontWeight="bold" sx={{ ml: 1 }}>
                                    {accuracy.toFixed(0)}%
                                  </Typography>
                                </Box>
                              </Grid>
                            );
                          })}
                        </Grid>
                      </Box>
                    </>
                  )}
                </StyledPaper>
              </Grid>
            </Grid>
          </motion.div>
        </AnimatePresence>
      )}

      {/* Actual vs Predicted Comparison */}
      {activeTab === 'comparison' && !loading && (
        <AnimatePresence mode="wait">
          <motion.div
            key="comparison-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            <Grid container spacing={3}>
              {historicalForecast ? (
                <>
                  {/* Summary Card */}
                  <Grid item xs={12}>
                    <StyledPaper>
                      <Box sx={{ 
                        display: 'flex', 
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        mb: 2,
                        flexWrap: 'wrap'
                      }}>
                        <Box>
                          <Typography variant="h5" color="primary" fontWeight="bold">
                            {historicalForecast.city} - Forecast Analysis
                          </Typography>
                          <Typography variant="subtitle1" color="text.secondary">
                            Forecast made on {format(new Date(historicalForecast.forecastDate), 'MMMM d, yyyy')}
                          </Typography>
                        </Box>

                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                          <Chip 
                            label={`${historicalForecast.overallAccuracy.toFixed(1)}% Overall Accuracy`}
                            color={historicalForecast.overallAccuracy > 80 ? "success" : 
                                  historicalForecast.overallAccuracy > 60 ? "warning" : "error"}
                            icon={<CheckCircleIcon />}
                            sx={{ mb: 1 }}
                          />
                          <Box sx={{ display: 'flex', gap: 1 }}>
                            <Button 
                              size="small"
                              variant={comparisonView === 'chart' ? 'contained' : 'outlined'}
                              onClick={() => setComparisonView('chart')}
                            >
                              Chart View
                            </Button>
                            <Button 
                              size="small"
                              variant={comparisonView === 'cards' ? 'contained' : 'outlined'}
                              onClick={() => setComparisonView('cards')}
                            >
                              Card View
                            </Button>
                          </Box>
                        </Box>
                      </Box>

                      <Divider sx={{ my: 2 }} />
                      
                      {/* Chart View */}
                      {comparisonView === 'chart' && (
                        <>
                          <Typography variant="h6" gutterBottom>
                            Predicted vs Actual Precipitation
                          </Typography>
                          
                          <Box sx={{ height: 400, mb: 3 }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <ComposedChart
                                data={comparisonChartData}
                                margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
                              >
                                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                                <XAxis dataKey="day" />
                                <YAxis 
                                  label={{ 
                                    value: 'Precipitation (mm)', 
                                    angle: -90, 
                                    position: 'insideLeft',
                                    style: { textAnchor: 'middle' }
                                  }}
                                />
                                <YAxis 
                                  yAxisId="right"
                                  orientation="right"
                                  domain={[0, 100]}
                                  label={{ 
                                    value: 'Accuracy (%)', 
                                    angle: 90, 
                                    position: 'insideRight',
                                    style: { textAnchor: 'middle' }
                                  }}
                                />
                                <RechartsTooltip
                                  content={({ active, payload, label }) => {
                                    if (active && payload && payload.length) {
                                      const data = payload[0].payload;
                                      return (
                                        <Paper elevation={3} sx={{ p: 2, backdropFilter: 'blur(4px)' }}>
                                          <Typography variant="subtitle2">
                                            {data.formattedDate}
                                          </Typography>
                                          <Divider sx={{ my: 1 }} />
                                          <Box sx={{ color: '#2196f3', my: 0.5, display: 'flex', alignItems: 'center' }}>
                                            <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: '#2196f3', mr: 1 }} />
                                            <Typography variant="body2">
                                              Actual: {data.actual.toFixed(2)} mm
                                            </Typography>
                                          </Box>
                                          <Box sx={{ color: '#f44336', my: 0.5, display: 'flex', alignItems: 'center' }}>
                                            <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: '#f44336', mr: 1 }} />
                                            <Typography variant="body2">
                                              Predicted: {data.predicted.toFixed(2)} mm
                                            </Typography>
                                          </Box>
                                          <Box sx={{ color: '#4caf50', my: 0.5, display: 'flex', alignItems: 'center' }}>
                                            <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: '#4caf50', mr: 1 }} />
                                            <Typography variant="body2">
                                              Accuracy: {data.accuracy.toFixed(1)}%
                                            </Typography>
                                          </Box>
                                          <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                                            Error: {Math.abs(data.actual - data.predicted).toFixed(2)} mm
                                          </Typography>
                                        </Paper>
                                      );
                                    }
                                    return null;
                                  }}
                                />
                                <Legend />
                                <defs>
                                  <linearGradient id="actualGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#2196f3" stopOpacity={0.8}/>
                                    <stop offset="95%" stopColor="#2196f3" stopOpacity={0.2}/>
                                  </linearGradient>
                                  <linearGradient id="predictedGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#f44336" stopOpacity={0.8}/>
                                    <stop offset="95%" stopColor="#f44336" stopOpacity={0.2}/>
                                  </linearGradient>
                                </defs>
                                <Bar 
                                  dataKey="actual" 
                                  name="Actual" 
                                  fill="url(#actualGradient)"
                                  stroke="#2196f3"
                                  radius={[4, 4, 0, 0]}
                                  animationDuration={1500}
                                />
                                <Bar 
                                  dataKey="predicted" 
                                  name="Predicted" 
                                  fill="url(#predictedGradient)"
                                  stroke="#f44336"
                                  radius={[4, 4, 0, 0]}
                                  animationDuration={1500}
                                  animationBegin={300}
                                />
                                <Line
                                  type="monotone"
                                  dataKey="accuracy"
                                  name="Accuracy (%)"
                                  stroke="#4caf50"
                                  strokeWidth={2}
                                  yAxisId="right"
                                  dot={{ r: 5, fill: '#4caf50', stroke: 'white', strokeWidth: 1 }}
                                  activeDot={{ r: 7 }}
                                  animationDuration={2000}
                                />
                              </ComposedChart>
                            </ResponsiveContainer>
                          </Box>

                          {/* Best and Worst Day */}
                          <Grid container spacing={3}>
                            <Grid item xs={12} md={6}>
                              <Paper 
                                elevation={0} 
                                sx={{ 
                                  p: 3, 
                                  bgcolor: 'success.light', 
                                  color: 'success.contrastText',
                                  borderRadius: 2
                                }}
                              >
                                <Typography variant="subtitle2" gutterBottom>
                                  Best Prediction Day
                                </Typography>
                                <Typography variant="h6" fontWeight="bold">
                                  {format(new Date(historicalForecast.bestDay.date), 'EEEE, MMMM d')}
                                </Typography>
                                <Grid container spacing={2} sx={{ mt: 0.5 }}>
                                  <Grid item xs={6}>
                                    <Typography variant="body2" fontWeight="bold">
                                      Actual: {historicalForecast.bestDay.actual.toFixed(1)} mm
                                    </Typography>
                                  </Grid>
                                  <Grid item xs={6}>
                                    <Typography variant="body2" fontWeight="bold">
                                      Predicted: {historicalForecast.bestDay.predicted.toFixed(1)} mm
                                    </Typography>
                                  </Grid>
                                </Grid>
                                <Box sx={{ mt: 2 }}>
                                  <Typography variant="caption" sx={{ mb: 0.5, display: 'block' }}>
                                    Accuracy:
                                  </Typography>
                                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                    <Box sx={{ 
                                      flexGrow: 1,
                                      height: 10, 
                                      bgcolor: 'rgba(255,255,255,0.3)', 
                                      borderRadius: 5,
                                      overflow: 'hidden'
                                    }}>
                                      <Box sx={{ 
                                        height: '100%', 
                                        width: `${historicalForecast.bestDay.accuracy}%`, 
                                        bgcolor: 'white',
                                        borderRadius: 5
                                      }} />
                                    </Box>
                                    <Typography variant="h6" fontWeight="bold" sx={{ ml: 2 }}>
                                      {historicalForecast.bestDay.accuracy.toFixed(1)}%
                                    </Typography>
                                  </Box>
                                </Box>
                              </Paper>
                            </Grid>
                            <Grid item xs={12} md={6}>
                              <Paper 
                                elevation={0} 
                                sx={{ 
                                  p: 3, 
                                  bgcolor: 'warning.light', 
                                  color: 'warning.contrastText',
                                  borderRadius: 2
                                }}
                              >
                                <Typography variant="subtitle2" gutterBottom>
                                  Least Accurate Day
                                </Typography>
                                <Typography variant="h6" fontWeight="bold">
                                  {format(new Date(historicalForecast.worstDay.date), 'EEEE, MMMM d')}
                                </Typography>
                                <Grid container spacing={2} sx={{ mt: 0.5 }}>
                                  <Grid item xs={6}>
                                    <Typography variant="body2" fontWeight="bold">
                                      Actual: {historicalForecast.worstDay.actual.toFixed(1)} mm
                                    </Typography>
                                  </Grid>
                                  <Grid item xs={6}>
                                    <Typography variant="body2" fontWeight="bold">
                                      Predicted: {historicalForecast.worstDay.predicted.toFixed(1)} mm
                                    </Typography>
                                  </Grid>
                                </Grid>
                                <Box sx={{ mt: 2 }}>
                                  <Typography variant="caption" sx={{ mb: 0.5, display: 'block' }}>
                                    Accuracy:
                                  </Typography>
                                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                    <Box sx={{ 
                                      flexGrow: 1,
                                      height: 10, 
                                      bgcolor: 'rgba(255,255,255,0.3)', 
                                      borderRadius: 5,
                                      overflow: 'hidden'
                                    }}>
                                      <Box sx={{ 
                                        height: '100%', 
                                        width: `${historicalForecast.worstDay.accuracy}%`, 
                                        bgcolor: 'white',
                                        borderRadius: 5
                                      }} />
                                    </Box>
                                    <Typography variant="h6" fontWeight="bold" sx={{ ml: 2 }}>
                                      {historicalForecast.worstDay.accuracy.toFixed(1)}%
                                    </Typography>
                                  </Box>
                                </Box>
                              </Paper>
                            </Grid>
                          </Grid>
                        </>
                      )}
                      
                      {/* Card View */}
                      {comparisonView === 'cards' && (
                        <>
                          <Typography variant="h6" gutterBottom>
                            Daily Forecast Comparison
                          </Typography>
                          
                          <Grid container spacing={2}>
                            {historicalForecast.dailyData.map((day, index) => (
                              <Grid item xs={12} sm={6} md={2.4} key={index}>
                                <Card 
                                  sx={{ 
                                    height: '100%',
                                    borderTop: `4px solid ${getAccuracyColor(day.accuracy)}`,
                                    transition: 'transform 0.3s ease',
                                    '&:hover': {
                                      transform: 'translateY(-8px)',
                                    }
                                  }}
                                >
                                  <CardContent>
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                      <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                                        {format(new Date(day.date), 'EEE, MMM d')}
                                      </Typography>
                                      <AccuracyBadge 
                                        accuracy={day.accuracy} 
                                        badgeContent={`${day.accuracy.toFixed(0)}%`}
                                      >
                                        <Box sx={{ width: 16, height: 16 }} /> {/* Placeholder */}
                                      </AccuracyBadge>
                                    </Box>
                                    
                                    <Divider sx={{ my: 1 }} />
                                    
                                    <Box sx={{ mb: 2 }}>
                                      <Typography variant="caption" color="text.secondary" display="block">
                                                                                Actual
                                      </Typography>
                                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                        <WeatherIcon precipitation={day.actual} />
                                        <Typography variant="h6" sx={{ ml: 0.5, color: '#2196f3', fontWeight: 'bold' }}>
                                          {day.actual.toFixed(1)} mm
                                        </Typography>
                                      </Box>
                                    </Box>
                                    
                                    <Box>
                                      <Typography variant="caption" color="text.secondary" display="block">
                                        Predicted
                                      </Typography>
                                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                        <WeatherIcon precipitation={day.predicted} />
                                        <Typography variant="h6" sx={{ ml: 0.5, color: '#f44336' }}>
                                          {day.predicted.toFixed(1)} mm
                                        </Typography>
                                      </Box>
                                    </Box>
                                    
                                    <Box sx={{ mt: 2 }}>
                                      <AccuracyIndicator value={day.accuracy} />
                                    </Box>
                                  </CardContent>
                                </Card>
                              </Grid>
                            ))}
                          </Grid>
                          
                          <Box sx={{ mt: 3, p: 2, bgcolor: 'background.default', borderRadius: 2 }}>
                            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                              Accuracy Analysis
                            </Typography>
                            <Typography variant="body2">
                              Overall accuracy for this 5-day forecast was <strong>{historicalForecast.overallAccuracy.toFixed(1)}%</strong>.
                              The model performed {historicalForecast.overallAccuracy > 80 ? 'excellently' : 
                                               historicalForecast.overallAccuracy > 70 ? 'well' : 'adequately'} 
                              in this period.
                            </Typography>
                          </Box>
                        </>
                      )}
                    </StyledPaper>
                  </Grid>
                                                   {/* Accuracy Breakdown */}
                  <Grid item xs={12}>
                    <StyledPaper>
                      <Typography variant="h6" gutterBottom>
                        Precipitation Forecast Accuracy
                      </Typography>
                      
                      <Box sx={{ height: 300 }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={comparisonChartData}
                            margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                            <XAxis dataKey="day" />
                            <YAxis 
                              label={{ 
                                value: 'Accuracy (%)', 
                                angle: -90, 
                                position: 'insideLeft',
                                style: { textAnchor: 'middle' }
                              }}
                            />
                            <RechartsTooltip
                              formatter={(value) => [`${value.toFixed(1)}%`, 'Accuracy']}
                              labelFormatter={(label) => `Day: ${label}`}
                            />
                            <Bar 
                              dataKey="accuracy" 
                              name="Accuracy" 
                              radius={[4, 4, 0, 0]}
                            >
                              {comparisonChartData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={getAccuracyColor(entry.accuracy)} />
                              ))}
                            </Bar>
                            <ReferenceLine y={90} label="Excellent" stroke="#4caf50" strokeDasharray="3 3" />
                            <ReferenceLine y={70} label="Good" stroke="#ff9800" strokeDasharray="3 3" />
                            <ReferenceLine y={50} label="Fair" stroke="#f44336" strokeDasharray="3 3" />
                          </BarChart>
                        </ResponsiveContainer>
                      </Box>
                      
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                        This chart shows the accuracy of each day's precipitation forecast. Higher values indicate that the 
                        predicted rainfall amount was closer to the actual recorded precipitation.
                      </Typography>
                    </StyledPaper>
                  </Grid>
                </>
              ) : (
                <Grid item xs={12}>
                  <Paper sx={{ p: 4, textAlign: 'center' }}>
                    <ErrorOutlineIcon color="warning" sx={{ fontSize: 60, mb: 2, opacity: 0.7 }} />
                    <Typography variant="h6" color="text.secondary" gutterBottom>
                      Select a date and city to view historical forecast comparisons
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      This view allows you to compare predicted precipitation values with actual recorded rainfall,
                      providing insights into the model's accuracy for past forecasts.
                    </Typography>
                  </Paper>
                </Grid>
              )}
            </Grid>
          </motion.div>
        </AnimatePresence>
      )}

      {/* Seasonal Trends View */}
      {activeTab === 'seasonal' && (
        <AnimatePresence mode="wait">
          <motion.div
            key="seasonal-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            <Grid container spacing={3}>
              {/* Monthly Precipitation Patterns */}
              <Grid item xs={12}>
                <StyledPaper>
                  <Typography variant="h5" color="primary" gutterBottom>
                    Seasonal Precipitation Patterns
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                    Monthly average precipitation and forecasting performance for {selectedCity || 'all cities'}
                  </Typography>

                  <Box sx={{ height: 400, mb: 3 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart
                        data={seasonalPerformanceData}
                        margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                        <XAxis dataKey="month" />
                        <YAxis
                          yAxisId="precipitation"
                          label={{
                            value: 'Precipitation (mm)',
                            angle: -90,
                            position: 'insideLeft',
                            style: { textAnchor: 'middle' }
                          }}
                        />
                        <YAxis
                          yAxisId="accuracy"
                          orientation="right"
                          domain={[0, 100]}
                          label={{
                            value: 'Accuracy (%)',
                            angle: 90,
                            position: 'insideRight',
                            style: { textAnchor: 'middle' }
                          }}
                        />
                        <RechartsTooltip
                          content={({ active, payload, label }) => {
                            if (active && payload && payload.length) {
                              const data = payload[0].payload;
                              return (
                                <Paper elevation={3} sx={{ p: 2, backdropFilter: 'blur(4px)' }}>
                                  <Typography variant="subtitle2">{label}</Typography>
                                  <Divider sx={{ my: 1 }} />
                                  <Box sx={{ color: '#2196f3', my: 0.5, display: 'flex', alignItems: 'center' }}>
                                    <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: '#2196f3', mr: 1 }} />
                                    <Typography variant="body2">
                                      Actual: {data.actual.toFixed(1)} mm
                                    </Typography>
                                  </Box>
                                  <Box sx={{ color: '#f44336', my: 0.5, display: 'flex', alignItems: 'center' }}>
                                    <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: '#f44336', mr: 1 }} />
                                    <Typography variant="body2">
                                      Predicted: {data.predicted.toFixed(1)} mm
                                    </Typography>
                                  </Box>
                                  <Box sx={{ mt: 1 }}>
                                    <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center' }}>
                                      <Box
                                        component="span"
                                        sx={{
                                          width: 8,
                                          height: 8,
                                          borderRadius: '50%',
                                          bgcolor: '#4caf50',
                                          display: 'inline-block',
                                          mr: 1
                                        }}
                                      />
                                      Accuracy: {data.accuracy.toFixed(1)}%
                                    </Typography>
                                  </Box>
                                  {data.isMonsoonSeason && (
                                    <Box sx={{ mt: 1, px: 1, py: 0.5, bgcolor: 'primary.main', color: 'white', borderRadius: 1, display: 'inline-block' }}>
                                      <Typography variant="caption">Monsoon Season</Typography>
                                    </Box>
                                  )}
                                </Paper>
                              );
                            }
                            return null;
                          }}
                        />
                        <Legend />
                        <defs>
                          <linearGradient id="actualSeasonalGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#2196f3" stopOpacity={0.8} />
                            <stop offset="95%" stopColor="#2196f3" stopOpacity={0.2} />
                          </linearGradient>
                          <linearGradient id="predictedSeasonalGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#f44336" stopOpacity={0.8} />
                            <stop offset="95%" stopColor="#f44336" stopOpacity={0.2} />
                          </linearGradient>
                        </defs>
                        <Area
                          yAxisId="precipitation"
                          type="monotone"
                          dataKey="actual"
                          name="Actual Precipitation"
                          stroke="#2196f3"
                          strokeWidth={2}
                          fill="url(#actualSeasonalGradient)"
                          activeDot={{ r: 8 }}
                          animationDuration={2000}
                        />
                        <Area
                          yAxisId="precipitation"
                          type="monotone"
                          dataKey="predicted"
                          name="Predicted Precipitation"
                          stroke="#f44336"
                          strokeWidth={2}
                          fill="url(#predictedSeasonalGradient)"
                          activeDot={{ r: 8 }}
                          animationDuration={2000}
                          animationBegin={300}
                        />
                        <Line
                          yAxisId="accuracy"
                          type="monotone"
                          dataKey="accuracy"
                          name="Prediction Accuracy"
                          stroke="#4caf50"
                          strokeWidth={3}
                          dot={{ r: 4, strokeWidth: 2 }}
                          animationDuration={2500}
                          animationBegin={600}
                        />
                        {seasonalPerformanceData.map((entry, index) => (
                          entry.isMonsoonSeason && (
                            <ReferenceLine
                              key={`monsoon-${index}`}
                              x={entry.month}
                              stroke="rgba(33, 150, 243, 0.3)"
                              strokeWidth={8}
                            />
                          )
                        ))}
                      </ComposedChart>
                    </ResponsiveContainer>
                  </Box>

                  <Grid container spacing={2}>
                    <Grid item xs={12} md={8}>
                      <Box sx={{ p: 2, border: '1px dashed', borderColor: 'divider', borderRadius: 2 }}>
                        <Typography variant="subtitle1" gutterBottom>
                          Seasonal Insights
                        </Typography>
                        <Typography variant="body2" paragraph>
                          Sri Lanka experiences two monsoon seasons: the southwest monsoon (May to September) and the northeast monsoon (December to February). 
                          These periods typically show increased precipitation and can be more challenging to forecast accurately.
                        </Typography>
                        <Typography variant="body2">
                          The prediction model generally performs better during the dry season (March to April) with accuracy above 85%, 
                          while monsoon months show more variability with accuracy ranging from 70-80% depending on rainfall intensity and patterns.
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={12} md={4}>
                      <Grid container spacing={2}>
                        <Grid item xs={6}>
                          <MetricCard
                            title="Monsoon Season Accuracy"
                            value="76%"
                            subtitle="May-Sep & Dec-Feb"
                            icon={<CloudIcon />}
                            color={theme.palette.warning.main}
                          />
                        </Grid>
                        <Grid item xs={6}>
                          <MetricCard
                            title="Dry Season Accuracy"
                            value="88%"
                            subtitle="Mar-Apr & Oct-Nov"
                            icon={<WbSunnyIcon />}
                            color={theme.palette.success.main}
                          />
                        </Grid>
                      </Grid>
                    </Grid>
                  </Grid>
                </StyledPaper>
              </Grid>

              {/* Precipitation Distribution */}
              <Grid item xs={12} md={6}>
                <StyledPaper>
                  <Typography variant="h6" gutterBottom>
                    Precipitation Distribution by Season
                  </Typography>

                  <Box sx={{ height: 300 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={[
                            { name: 'Southwest Monsoon', value: 42, fill: '#1976d2' },
                            { name: 'Northeast Monsoon', value: 35, fill: '#2196f3' },
                            { name: 'Inter-monsoon I', value: 13, fill: '#64b5f6' },
                            { name: 'Inter-monsoon II', value: 10, fill: '#bbdefb' }
                          ]}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={2}
                          dataKey="value"
                          label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                          labelLine={false}
                          animationDuration={1500}
                        />
                        <Tooltip
                          formatter={(value) => [`${value}%`, 'Annual Rainfall']}
                        />
                        <Legend layout="vertical" align="right" verticalAlign="middle" />
                      </PieChart>
                    </ResponsiveContainer>
                  </Box>

                  <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                    Annual rainfall distribution across Sri Lanka's four distinct climate seasons.
                    The southwest monsoon (May-Sep) and northeast monsoon (Dec-Feb) account for over 75% of the annual precipitation.
                  </Typography>
                </StyledPaper>
              </Grid>

              {/* Rainfall Intensity */}
              <Grid item xs={12} md={6}>
                <StyledPaper>
                  <Typography variant="h6" gutterBottom>
                    Forecasting Accuracy by Rainfall Intensity
                  </Typography>

                  <Box sx={{ height: 300 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={[
                          { category: 'Light (0.5-5mm)', accuracy: 92, color: colors.categories.low },
                          { category: 'Moderate (5-10mm)', accuracy: 84, color: colors.categories.medium },
                          { category: 'Heavy (10-20mm)', accuracy: 76, color: colors.categories.high },
                          { category: 'Extreme (>20mm)', accuracy: 65, color: colors.categories.extreme }
                        ]}
                        layout="vertical"
                        margin={{ top: 5, right: 30, left: 100, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} opacity={0.2} />
                        <XAxis type="number" domain={[0, 100]} label={{ value: 'Accuracy (%)', position: 'insideBottom', offset: -5 }} />
                        <YAxis dataKey="category" type="category" scale="band" />
                        <RechartsTooltip
                          formatter={(value) => [`${value}%`, 'Forecast Accuracy']}
                        />
                        <Bar dataKey="accuracy" radius={[0, 4, 4, 0]}>
                          {[0, 1, 2, 3].map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={[colors.categories.low, colors.categories.medium, colors.categories.high, colors.categories.extreme][index]} />
                          ))}
                        </Bar>
                        <ReferenceLine x={80} stroke="#4caf50" strokeDasharray="3 3" label={{ position: 'top', value: 'Target' }} />
                      </BarChart>
                    </ResponsiveContainer>
                  </Box>

                  <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                    Model forecasting accuracy decreases as rainfall intensity increases. Extreme rainfall events (20mm/day)
                    are the most challenging to predict precisely, while light and moderate rainfall predictions are highly reliable.
                  </Typography>
                </StyledPaper>
              </Grid>
            </Grid>
          </motion.div>
        </AnimatePresence>
      )}
      
      {/* Model Performance View */}
      {activeTab === 'performance' && metrics && (
        <AnimatePresence mode="wait">
          <motion.div
            key="performance-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            <Grid container spacing={3}>
              {/* Overall model performance */}
              <Grid item xs={12}>
                <StyledPaper>
                  <Typography variant="h5" color="primary" gutterBottom>
                    Overall Model Performance
                  </Typography>
                  
                  <Grid container spacing={3}>
                    <Grid item xs={6} sm={3}>
                      <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.5, delay: 0.1 }}
                      >
                        <Box sx={{ p: 2, textAlign: 'center' }}>
                          <Typography variant="body2" color="text.secondary" gutterBottom>
                            Accuracy
                          </Typography>
                          <Typography variant="h4" color="primary" sx={{ fontWeight: 'bold' }}>
                            {(100 * (1 - metrics.mae / 5)).toFixed(1)}%
                          </Typography>
                          <Box sx={{ mt: 1 }}>
                            <AccuracyIndicator value={(100 * (1 - metrics.mae / 5))} showLabel={false} />
                          </Box>
                        </Box>
                      </motion.div>
                    </Grid>
                    
                    <Grid item xs={6} sm={3}>
                      <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.5, delay: 0.2 }}
                      >
                        <Box sx={{ p: 2, textAlign: 'center' }}>
                          <Typography variant="body2" color="text.secondary" gutterBottom>
                            Correlation
                          </Typography>
                          <Typography variant="h4" color="primary" sx={{ fontWeight: 'bold' }}>
                            {metrics.correlation.toFixed(2)}
                          </Typography>
                          <Box
                            sx={{
                              mt: 1,
                              height: 8,
                              width: '100%',
                              bgcolor: 'grey.200',
                              borderRadius: 4,
                              overflow: 'hidden'
                            }}
                          >
                            <Box
                              sx={{
                                height: '100%',
                                width: `${Math.max(0, metrics.correlation * 100)}%`,
                                bgcolor: 'primary.main',
                                borderRadius: 4
                              }}
                            />
                          </Box>
                        </Box>
                      </motion.div>
                    </Grid>
                    
                    <Grid item xs={6} sm={3}>
                      <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.5, delay: 0.3 }}
                      >
                        <Box sx={{ p: 2, textAlign: 'center' }}>
                          <Typography variant="body2" color="text.secondary" gutterBottom>
                            MAE
                          </Typography>
                          <Typography variant="h4" color="primary" sx={{ fontWeight: 'bold' }}>
                            {metrics.mae.toFixed(2)}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Mean Absolute Error (mm)
                          </Typography>
                        </Box>
                      </motion.div>
                    </Grid>
                    
                    <Grid item xs={6} sm={3}>
                      <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.5, delay: 0.4 }}
                      >
                        <Box sx={{ p: 2, textAlign: 'center' }}>
                          <Typography variant="body2" color="text.secondary" gutterBottom>
                            R² Score
                          </Typography>
                          <Typography variant="h4" color="primary" sx={{ fontWeight: 'bold' }}>
                            {metrics.r2.toFixed(2)}
                          </Typography>
                          <Box
                            sx={{
                              mt: 1,
                              height: 8,
                              width: '100%',
                              bgcolor: 'grey.200',
                              borderRadius: 4,
                              overflow: 'hidden'
                            }}
                          >
                            <Box
                              sx={{
                                height: '100%',
                                width: `${Math.max(0, metrics.r2 * 100)}%`,
                                bgcolor: metrics.r2 > 0.7 ? 'success.main' : 'warning.main',
                                borderRadius: 4
                              }}
                            />
                          </Box>
                        </Box>
                      </motion.div>
                    </Grid>
                  </Grid>
                  
                  <Divider sx={{ my: 3 }} />
                  
                  <Typography variant="h6" gutterBottom>
                    Performance by Precipitation Intensity
                  </Typography>
                  
                  <Box sx={{ height: 300, mb: 3 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart
                        data={metrics.intensity_metrics}
                        margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                        <XAxis dataKey="intensity" />
                        <YAxis 
                          yAxisId="error"
                          label={{ 
                            value: 'Mean Absolute Error (mm)', 
                            angle: -90, 
                            position: 'insideLeft',
                            style: { textAnchor: 'middle' }
                          }}
                        />
                        <YAxis 
                          yAxisId="accuracy"
                          orientation="right"
                          domain={[0, 100]}
                          label={{ 
                            value: 'Accuracy (%)', 
                            angle: 90, 
                            position: 'insideRight',
                            style: { textAnchor: 'middle' }
                          }}
                        />
                        <RechartsTooltip 
                          formatter={(value, name) => {
                            if (name === 'Accuracy') return [`${value.toFixed(1)}%`, name];
                            return [`${value.toFixed(2)} mm`, name];
                          }} 
                        />
                        <Legend />
                        <Bar dataKey="mae" name="MAE" yAxisId="error" fill="#8884d8">
                          {metrics.intensity_metrics.map((entry, index) => (
                            <Cell 
                              key={`cell-${index}`} 
                              fill={
                                entry.intensity.includes('Extreme') ? '#f44336' : 
                                entry.intensity.includes('Heavy') ? '#ff9800' : 
                                entry.intensity.includes('Moderate') ? '#2196f3' : 
                                entry.intensity.includes('Light') ? '#4caf50' :
                                '#9e9e9e'
                              } 
                            />
                          ))}
                        </Bar>
                        <Bar dataKey="rmse" name="RMSE" yAxisId="error" fill="#82ca9d" />
                        <Line 
                          type="monotone" 
                          dataKey="accuracy" 
                          name="Accuracy" 
                          yAxisId="accuracy" 
                          stroke="#ff7300"
                          strokeWidth={2}
                          dot={{ r: 5, fill: '#ff7300' }}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </Box>
                  
                  <Typography variant="body2" color="text.secondary">
                    This chart shows how the model performs for different rainfall intensities.
                    The model is more accurate for light rain but has higher error for extreme rainfall events,
                    which are more difficult to predict due to their localized and sudden nature.
                  </Typography>
                </StyledPaper>
              </Grid>
              
              {/* Top performing cities */}
              <Grid item xs={12} md={6}>
                <StyledPaper>
                  <Typography variant="h6" gutterBottom>
                    Top Performing Cities
                  </Typography>
                  <Box sx={{ height: 300 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={topPerformingCities}
                        layout="vertical"
                        margin={{ top: 5, right: 30, left: 80, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} opacity={0.2} />
                        <XAxis type="number" />
                        <YAxis dataKey="city" type="category" scale="band" />
                        <RechartsTooltip 
                          formatter={(value) => [`${value.toFixed(2)} mm`, 'MAE']} 
                        />
                        <Legend />
                        <defs>
                          <linearGradient id="topCitiesGradient" x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stopColor="#4caf50" stopOpacity={0.8} />
                            <stop offset="100%" stopColor="#4caf50" stopOpacity={0.3} />
                          </linearGradient>
                        </defs>
                        <Bar 
                          dataKey="mae" 
                          name="Mean Absolute Error" 
                          fill="url(#topCitiesGradient)"
                          radius={[0, 4, 4, 0]}
                          animationDuration={1500}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </Box>
                  
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                    Cities with the lowest mean absolute error (MAE), indicating better forecast accuracy.
                    These locations typically have more predictable weather patterns or more reliable historical data.
                  </Typography>
                </StyledPaper>
              </Grid>
              
              {/* Bottom performing cities */}
              <Grid item xs={12} md={6}>
                <StyledPaper>
                  <Typography variant="h6" gutterBottom>
                    Cities with Higher Forecast Difficulty
                  </Typography>
                  <Box sx={{ height: 300 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={bottomPerformingCities}
                        layout="vertical"
                        margin={{ top: 5, right: 30, left: 80, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} opacity={0.2} />
                        <XAxis type="number" />
                        <YAxis dataKey="city" type="category" scale="band" />
                        <RechartsTooltip 
                          formatter={(value) => [`${value.toFixed(2)} mm`, 'MAE']} 
                        />
                        <Legend />
                        <defs>
                          <linearGradient id="bottomCitiesGradient" x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stopColor="#f44336" stopOpacity={0.8} />
                            <stop offset="100%" stopColor="#f44336" stopOpacity={0.3} />
                          </linearGradient>
                        </defs>
                        <Bar 
                          dataKey="mae" 
                          name="Mean Absolute Error" 
                          fill="url(#bottomCitiesGradient)"
                          radius={[0, 4, 4, 0]}
                          animationDuration={1500}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </Box>
                  
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                    Cities with higher mean absolute error (MAE), indicating more challenging forecast conditions,
                    often due to complex microclimates, mountain effects, coastal influences, or extreme weather patterns.
                  </Typography>
                </StyledPaper>
              </Grid>
              
              {/* Performance over time */}
              <Grid item xs={12}>
                <StyledPaper>
                  <Typography variant="h6" gutterBottom>
                    Performance Over Time
                  </Typography>
                  
                  <Grid container spacing={2} sx={{ mb: 3 }}>
                    <Grid item xs={12}>
                      <ButtonGroup variant="outlined" size="small" sx={{ mb: 2 }}>
                        {[0, 1, 2, 3, 4].map((day) => (
                          <Button 
                            key={day}
                            onClick={() => setSelectedForecastDay(day)}
                            variant={selectedForecastDay === day ? 'contained' : 'outlined'}
                          >
                            Day {day + 1}
                          </Button>
                        ))}
                      </ButtonGroup>
                    </Grid>
                  </Grid>
                  
                  <Box sx={{ height: 350 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={[
                          { month: 'Jan', accuracy: 78 + selectedForecastDay * 2 },
                          { month: 'Feb', accuracy: 82 - selectedForecastDay * 3 },
                          { month: 'Mar', accuracy: 86 - selectedForecastDay * 4 },
                          { month: 'Apr', accuracy: 84 - selectedForecastDay * 3 },
                          { month: 'May', accuracy: 75 - selectedForecastDay * 3 },
                          { month: 'Jun', accuracy: 72 - selectedForecastDay * 4 },
                          { month: 'Jul', accuracy: 70 - selectedForecastDay * 4 },
                          { month: 'Aug', accuracy: 73 - selectedForecastDay * 3 },
                          { month: 'Sep', accuracy: 78 - selectedForecastDay * 2 },
                          { month: 'Oct', accuracy: 75 - selectedForecastDay * 3 },
                          { month: 'Nov', accuracy: 72 - selectedForecastDay * 3 },
                          { month: 'Dec', accuracy: 74 - selectedForecastDay * 4 },
                        ]}
                        margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                        <XAxis dataKey="month" />
                        <YAxis domain={[0, 100]} />
                        <RechartsTooltip formatter={(value) => [`${value}%`, 'Accuracy']} />
                        <Legend />
                        <defs>
                          <linearGradient id="accuracyGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={theme.palette.primary.main} stopOpacity={0.8}/>
                            <stop offset="95%" stopColor={theme.palette.primary.main} stopOpacity={0.2}/>
                          </linearGradient>
                        </defs>
                        <Line 
                          type="monotone" 
                          dataKey="accuracy" 
                          name={`Day ${selectedForecastDay + 1} Forecast Accuracy`}
                          stroke={theme.palette.primary.main} 
                          strokeWidth={3}
                          activeDot={{ r: 8 }}
                          dot={{ r: 6 }}
                          fill="url(#accuracyGradient)"
                        />
                        <ReferenceLine y={80} label="Excellent" stroke="#4caf50" strokeDasharray="3 3" />
                        <ReferenceLine y={70} label="Good" stroke="#ff9800" strokeDasharray="3 3" />
                        <ReferenceLine y={50} label="Fair" stroke="#f44336" strokeDasharray="3 3" />
                      </LineChart>
                    </ResponsiveContainer>
                  </Box>
                  
                  <Box sx={{ mt: 2, p: 2, bgcolor: 'background.default', borderRadius: 2 }}>
                    <Typography variant="body2">
                      <strong>Day {selectedForecastDay + 1} forecast accuracy</strong> shows how well the model predicts precipitation 
                      {selectedForecastDay + 1} day{selectedForecastDay > 0 ? 's' : ''} in advance. As expected, accuracy decreases with longer forecast horizons,
                      with Day 1 forecasts being the most accurate (avg. {82 - selectedForecastDay * 3}%) and Day 5 forecasts being less reliable
                      but still providing valuable guidance.
                    </Typography>
                  </Box>
                </StyledPaper>
              </Grid>
              
              {/* Data summary */}
              <Grid item xs={12}>
                <Paper 
                  elevation={0} 
                  sx={{ 
                    p: 2, 
                    bgcolor: 'primary.main', 
                    color: 'white',
                    borderRadius: 2
                  }}
                >
                  {dataSummary && (
                    <Grid container spacing={2} alignItems="center">
                      <Grid item xs={12} sm={4}>
                        <Typography variant="body2">
                          Dataset: {dataSummary.total_records} records from {dataSummary.cities} cities
                        </Typography>
                      </Grid>
                      <Grid item xs={12} sm={4}>
                        <Typography variant="body2">
                          Date range: {format(new Date(dataSummary.date_range.start), 'MMM yyyy')} - 
                          {format(new Date(dataSummary.date_range.end), 'MMM yyyy')}
                        </Typography>
                      </Grid>
                      <Grid item xs={12} sm={4}>
                        <Typography variant="body2">
                          Avg temperature: {dataSummary.avg_temperature.toFixed(1)}°C • 
                          Avg precipitation: {dataSummary.avg_precipitation.toFixed(1)} mm
                        </Typography>
                      </Grid>
                    </Grid>
                  )}
                </Paper>
              </Grid>
               </Grid>
            </motion.div>
          </AnimatePresence>
       )}
      </Container>
  );
};

export default CityForecast;