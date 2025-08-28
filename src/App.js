import React, { useState, useEffect } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';

import { 
  AppBar, Toolbar, Typography, Container, Grid, Paper, 
  Box, Tab, Tabs, CircularProgress, Button, Chip,
  useMediaQuery, IconButton, Card, CardContent, Divider,
  Alert, LinearProgress, Switch, FormControlLabel, 
} from '@mui/material';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip, Legend, ResponsiveContainer, ScatterChart, Scatter, 
  Cell, Area, AreaChart, ComposedChart, ReferenceLine, PieChart, Pie
} from 'recharts';
import { format, parseISO } from 'date-fns';
import WaterDropIcon from '@mui/icons-material/WaterDrop';
import ThermostatIcon from '@mui/icons-material/Thermostat';
import CalendarIcon from '@mui/icons-material/CalendarToday';
import TimelineIcon from '@mui/icons-material/Timeline';
import LightModeIcon from '@mui/icons-material/LightMode';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import RefreshIcon from '@mui/icons-material/Refresh';
import WbSunnyIcon from '@mui/icons-material/WbSunny';
import CloudIcon from '@mui/icons-material/Cloud';
import InfoIcon from '@mui/icons-material/Info';
import ErrorIcon from '@mui/icons-material/Error';
import WarningIcon from '@mui/icons-material/Warning';
import BarChartIcon from '@mui/icons-material/BarChart';
import PercentIcon from '@mui/icons-material/Percent';
import CityForecast from './CityForecast'; /* Not Using */
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import { jsPDF } from "jspdf";
import { FormControl, InputLabel, Select, MenuItem } from '@mui/material';
import html2canvas from "html2canvas";

const BASE_URL = 'https://docker-research-ehdcarbecpfff5ff.canadacentral-01.azurewebsites.net/';

const API = {
  fetchForecastData: async (city) => {
    try {
      // Update all endpoint URLs to include city parameter
      const [
        forecastRes, 
        metricsRes, 
        samplesRes, 
        seasonalRes, 
        summaryRes,
        samplePredictionsRes,
        errorDistributionRes,
        scatterPlotRes,
        performanceOverTimeRes
      ] = await Promise.all([
        fetch(`${BASE_URL}/api/current-forecast?city=${city}`),
        fetch(`${BASE_URL}/api/metrics?city=${city}`),
        fetch(`${BASE_URL}/api/samples?city=${city}`),
        fetch(`${BASE_URL}/api/seasonal?city=${city}`),
        fetch(`${BASE_URL}/api/data-summary?city=${city}`),
        fetch(`${BASE_URL}/api/charts/sample-predictions?city=${city}`),
        fetch(`${BASE_URL}/api/charts/error-distribution?city=${city}`),
        fetch(`${BASE_URL}/api/charts/scatter-plot?city=${city}`),
        fetch(`${BASE_URL}/api/charts/performance-over-time/0?city=${city}`)
      ]);
      const forecast = await forecastRes.json();
      const metrics = await metricsRes.json();
      const samples = await samplesRes.json();
      const monthlyPerformance = await seasonalRes.json();
      const dataSummary = await summaryRes.json();
      
      // Advanced chart data
      const samplePredictions = await samplePredictionsRes.json();
      const errorDistribution = await errorDistributionRes.json();
      const scatterPlotData = await scatterPlotRes.json();
      const performanceOverTime = await performanceOverTimeRes.json();
      
      // Calculate percentage accuracy metrics
      const accuracyPct = (1 - (metrics.mae / dataSummary.avg_precipitation)) * 100;
      const forecastSkill = (metrics.r2 > 0) ? metrics.r2 * 100 : 0; // Convert R² to percentage
      const precisionPct = (1 - (metrics.rmse / dataSummary.max_precipitation)) * 100;
      
      // Format current forecast for display
      const currentForecast = {
        date: forecast.latest_date,
        temperature: forecast.current_temp,
        forecast: forecast.forecast.map(day => day.precipitation),
        labels: forecast.forecast.map((day, idx) => {
          if (idx === 0) return 'Tomorrow';
          else return `+${idx+1} Days`;
        })
      };
      
      return {
        metrics: {
          ...metrics,
          accuracyPct,
          forecastSkill,
          precisionPct
        },
        samples,
        intensityPerformance: metrics.intensityPerformance,
        monthlyPerformance,
        currentForecast,
        dataSummary,
        // Add new chart data
        advancedCharts: {
          samplePredictions,
          errorDistribution,
          scatterPlot: scatterPlotData,
          performanceOverTime
        }
      };
    } catch (error) {
      console.error("Error fetching data:", error);
      throw error;
    }
  },
  
  // Function to fetch performance over time data for different forecast days
  fetchPerformanceOverTime: async (forecastDay, city) => {
    try {
      const response = await fetch(`${BASE_URL}/api/charts/performance-over-time/${forecastDay}?city=${city}`);
      return await response.json();
    } catch (error) {
      console.error(`Error fetching performance data for day ${forecastDay}:`, error);
      throw error;
    }
  }
};


// Custom theme with enhanced colors
const getTheme = (darkMode) => createTheme({
  palette: {
    mode: darkMode ? 'dark' : 'light',
    primary: {
      main: '#2196f3',
      light: '#64b5f6',
      dark: '#1976d2',
      contrastText: '#fff'
    },
    secondary: {
      main: '#ff4081',
      light: '#ff79b0',
      dark: '#c60055',
      contrastText: '#fff'
    },
    info: {
      main: '#00bcd4',
    },
    success: {
      main: '#4caf50',
      dark: '#388e3c',
      light: '#81c784',
    },
    warning: {
      main: '#ff9800',
      dark: '#f57c00',
      light: '#ffb74d',
    },
    error: {
      main: '#f44336',
      dark: '#d32f2f',
      light: '#e57373',
    },
    background: {
      default: darkMode ? '#0a1929' : '#f5f8fa',
      paper: darkMode ? '#10243a' : '#ffffff',
    },
    text: {
      primary: darkMode ? '#e3f2fd' : '#1a237e',
      secondary: darkMode ? '#90caf9' : '#5c6bc0',
    }
  },
  typography: {
    fontFamily: '"Poppins", "Roboto", "Helvetica", "Arial", sans-serif',
    h4: { fontWeight: 600 },
    h5: { fontWeight: 600 },
    h6: { fontWeight: 500 },
    subtitle1: { fontSize: '1.125rem' },
  },
  shape: { borderRadius: 12 },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          boxShadow: darkMode 
            ? '0 8px 24px 0 rgba(0,0,0,0.35)' 
            : '0 8px 24px 0 rgba(0,0,0,0.1)',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          borderRadius: 8,
          boxShadow: 'none',
          fontWeight: 500,
          '&:hover': {
            boxShadow: '0 2px 8px 0 rgba(0,0,0,0.1)',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          overflow: 'hidden',
        }
      }
    },
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 500 }
      }
    }
  },
});

// Enhanced animated metric card component with percentage display option
const MetricCard = ({ title, value, percentage, description, icon, color, trend }) => (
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
      <Typography variant="h6" color="text.secondary" gutterBottom>
        {title}
      </Typography>
      <Typography variant="h4" component="div" sx={{ my: 1, color, fontWeight: 'bold' }}>
        {value}
        {percentage && (
          <Typography component="span" variant="h5" sx={{ ml: 1, color: 'text.secondary' }}>
            %
          </Typography>
        )}
      </Typography>
      {description && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          {description}
        </Typography>
      )}
      {trend && (
        <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
          <Chip 
            size="small" 
            label={trend.label} 
            color={trend.value >= 0 ? "success" : "error"}
            variant="outlined"
            sx={{ fontWeight: 500 }}
          />
        </Box>
      )}
    </Paper>
  </motion.div>
);

// Enhanced tooltip for showing data on hover
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <Paper elevation={3} sx={{ p: 2, backdropFilter: 'blur(4px)' }}>
        <Typography variant="subtitle2">{`Day: ${label}`}</Typography>
        <Divider sx={{ my: 1 }} />
        {payload.map((entry, index) => (
          <Box key={index} sx={{ display: 'flex', alignItems: 'center', mb: index < payload.length - 1 ? 1 : 0 }}>
            <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: entry.color, mr: 1 }} />
            <Typography variant="body2" sx={{ color: 'text.primary' }}>
              {`${entry.name}: ${entry.value.toFixed(1)} mm`}
            </Typography>
          </Box>
        ))}
      </Paper>
    );
  }
  return null;
};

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

// Function to get precipitation category color
const getPrecipitationColor = (value) => {
  if (value > 50) return colors.categories.extreme;
  if (value > 20) return colors.categories.high;
  if (value > 5) return colors.categories.medium;
  return colors.categories.low;
};

// Main App component
function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tabValue, setTabValue] = useState(0);
  const [selectedSample, setSelectedSample] = useState(0);
  const prefersDarkMode = useMediaQuery('(prefers-color-scheme: light)');
  const isMobile = useMediaQuery('(max-width:600px)');
  const theme = getTheme(darkMode);
  
  const [selectedSamplePrediction, setSelectedSamplePrediction] = useState(0);
  const [selectedForecastDay, setSelectedForecastDay] = useState(0);
  const [performanceTimeData, setPerformanceTimeData] = useState(null);
  // API service for fetching forecast data
const [cities, setCities] = useState(['Negombo', 'Hambantota', 'Mount Lavinia', 'Badulla']);
const [selectedCity, setSelectedCity] = useState('Negombo');

// Add function to fetch available cities
const fetchAvailableCities = async () => {
  try {
    const response = await fetch('${BASE_URL}/api/available-cities');
    const data = await response.json();
    if (data.cities && data.cities.length > 0) {
      setCities(data.cities);
    }
  } catch (error) {
    console.error("Error fetching available cities:", error);
  }
};
const handleExport = () => {
  // Show loading indicator
  setLoading(true);
  
  // Create filename with timestamp
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `negombo-forecast-report-${timestamp}`;
  
  // Export data as JSON
  exportDataAsJson(`${filename}.json`);
  
  // Export visuals as PDF
  exportVisualAsPdf(`${filename}.pdf`).finally(() => {
    setLoading(false);
  });
};

const exportDataAsJson = (filename) => {
  if (!data) return;
  
  // Create a complete structured export with all data
  const exportData = {
    timestamp: new Date().toISOString(),
    report_title: "Negombo Precipitation Forecast Analysis",
    dashboard_sections: {
      current_forecast: {
        title: "Current 5-Day Precipitation Forecast",
        data: data.currentForecast,
        metrics: {
          latest_date: data.currentForecast.date,
          temperature: data.currentForecast.temperature,
          accuracy: data.metrics.accuracyPct
        }
      },
      model_accuracy: {
        title: "Model Accuracy Analysis",
        overall_metrics: {
          mae: data.metrics.mae,
          rmse: data.metrics.rmse,
          r2_score: data.metrics.r2,
          correlation: data.metrics.correlation,
          accuracy_percentage: data.metrics.accuracyPct,
          forecast_skill: data.metrics.forecastSkill,
          precision_percentage: data.metrics.precisionPct
        },
        error_distribution: data.advancedCharts.errorDistribution
      },
      performance_by_intensity: {
        title: "Performance Analysis by Precipitation Intensity",
        categories: data.intensityPerformance
      },
      scatter_analysis: {
        title: "Actual vs Predicted Correlation Analysis",
        correlation: data.advancedCharts.scatterPlot?.correlation,
        data_sample: data.advancedCharts.scatterPlot?.data?.slice(0, 100) // Limit sample size
      },
      historical_samples: {
        title: "Historical Prediction Samples",
        samples: data.advancedCharts.samplePredictions
      },
      seasonal_performance: {
        title: "Seasonal Performance Analysis",
        monthly_performance: data.monthlyPerformance,
        performance_over_time: performanceTimeData
      },
      dataset_info: data.dataSummary
    }
  };
  
  // Create download link
  const dataStr = JSON.stringify(exportData, null, 2);
  const dataBlob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(dataBlob);
  
  // Create link and trigger download
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

const exportVisualAsPdf = async (filename) => {
  if (!data) return;
    const currentTab = tabValue;
  // Create PDF document
  const pdf = new jsPDF('p', 'mm', 'a4');
  const width = pdf.internal.pageSize.getWidth();
  const height = pdf.internal.pageSize.getHeight();
  
  try {
    // Add title
    pdf.setFontSize(18);
    pdf.setTextColor(33, 150, 243); // primary blue color
    pdf.text("Negombo Precipitation Forecast Report", width/2, 15, { align: 'center' });
    
    pdf.setFontSize(12);
    pdf.setTextColor(100, 100, 100);
    pdf.text(`Generated: ${new Date().toLocaleString()}`, width/2, 22, { align: 'center' });
    
    pdf.setFontSize(14);
    pdf.setTextColor(0, 0, 0);
    
    let yOffset = 30;
    
    // Add key metrics summary
    pdf.setFillColor(240, 240, 240);
    pdf.rect(10, yOffset, width - 20, 25, 'F');
    pdf.text("Key Performance Metrics", 14, yOffset + 6);
    
    pdf.setFontSize(10);
    pdf.text(`MAE: ${data.metrics.mae.toFixed(2)} mm`, 14, yOffset + 12);
    pdf.text(`RMSE: ${data.metrics.rmse.toFixed(2)} mm`, 50, yOffset + 12);
    pdf.text(`R²: ${data.metrics.r2.toFixed(2)}`, 90, yOffset + 12);
    pdf.text(`Accuracy: ${data.metrics.accuracyPct.toFixed(1)}%`, 120, yOffset + 12);
    pdf.text(`Correlation: ${data.metrics.correlation.toFixed(2)}`, 14, yOffset + 18);
    pdf.text(`Forecast Skill: ${data.metrics.forecastSkill.toFixed(1)}%`, 50, yOffset + 18);
    
    yOffset += 30;
    
    // Capture and add visualizations
    // Current forecast
    const forecastContainer = document.getElementById('current-forecast-container');
    if (forecastContainer) {
      pdf.text("Current Precipitation Forecast", 14, yOffset);
      yOffset += 6;
      
      const canvas = await html2canvas(forecastContainer, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      pdf.addImage(imgData, 'PNG', 10, yOffset, width - 20, 50);
      yOffset += 55;
    }
    
    // Model accuracy charts
    pdf.addPage();
    yOffset = 15;
    pdf.text("Model Performance Analysis", 14, yOffset);
    yOffset += 10;
    
    const accuracyContainer = document.getElementById('accuracy-chart-container');
    if (accuracyContainer) {
      const canvas = await html2canvas(accuracyContainer, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      pdf.addImage(imgData, 'PNG', 10, yOffset, width - 20, 60);
      yOffset += 65;
    }
    
    // Error distribution
    const errorContainer = document.getElementById('error-distribution-container');
    if (errorContainer) {
      pdf.text("Error Distribution", 14, yOffset);
      yOffset += 6;
      
      const canvas = await html2canvas(errorContainer, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      pdf.addImage(imgData, 'PNG', 10, yOffset, width - 20, 60);
      yOffset += 65;
    }
    
    // Sample predictions page
    pdf.addPage();
    yOffset = 15;
    pdf.text("Historical Prediction Samples", 14, yOffset);
    yOffset += 10;
    
    const samplesContainer = document.getElementById('samples-container');
    if (samplesContainer) {
      const canvas = await html2canvas(samplesContainer, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      pdf.addImage(imgData, 'PNG', 10, yOffset, width - 20, 80);
      yOffset += 85;
    }
    
    // Seasonal performance
    pdf.addPage();
    yOffset = 15;
    pdf.text("Seasonal Performance Analysis", 14, yOffset);
    yOffset += 10;
    
    const seasonalContainer = document.getElementById('seasonal-container');
    if (seasonalContainer) {
      const canvas = await html2canvas(seasonalContainer, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      pdf.addImage(imgData, 'PNG', 10, yOffset, width - 20, 80);
      yOffset += 85;
    }
    
    // Save the PDF
    pdf.save(filename);
    
  } catch (error) {
    console.error("Error creating PDF:", error);
    alert("Error creating PDF export. Please try again.");
  }
};
  // Function to fetch performance data when forecast day changes
const handleForecastDayChange = async (day) => {
  try {
    const result = await API.fetchPerformanceOverTime(day, selectedCity);
    setPerformanceTimeData(result);
  } catch (error) {
    console.error(`Error fetching performance data for day ${day}:`, error);
  }
};

useEffect(() => {
  setDarkMode(prefersDarkMode);
  
  // Fetch available cities first
  fetchAvailableCities();
  
  // Then load data for the selected city
  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await API.fetchForecastData(selectedCity);
      setData(result);
      
      // Initialize performance time data
      if (result.advancedCharts && result.advancedCharts.performanceOverTime) {
        setPerformanceTimeData(result.advancedCharts.performanceOverTime);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      setError(`Failed to load forecast data for ${selectedCity}. Please check your connection and try again.`);
    } finally {
      setLoading(false);
    }
  };
  
  fetchData();
}, [prefersDarkMode, selectedCity]); // Add selectedCity as a dependency
  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

const handleRefresh = async () => {
  setLoading(true);
  setError(null);
  try {
    const result = await API.fetchForecastData(selectedCity);
    setData(result);
  } catch (error) {
    console.error("Error refreshing data:", error);
    setError(`Failed to refresh forecast data for ${selectedCity}. Please check your connection and try again.`);
  } finally {
    setLoading(false);
  }
};
  const getTabContent = () => {
    if (!data) return null;
    
    // Format forecast data for visualization
    const selectedForecastData = data.samples[selectedSample];
    const forecastChartData = selectedForecastData?.forecast.map((pred, idx) => ({
      day: `Day ${idx + 1}`,
      predicted: pred,
      actual: selectedForecastData.actual[idx],
    }));

    // Current forecast data
    const currentForecastData = data.currentForecast.forecast.map((value, idx) => ({
      day: data.currentForecast.labels[idx],
      prediction: value,
      color: getPrecipitationColor(value)
    }));

    // Accuracy metrics for pie chart
    const accuracyData = [
      { name: 'Accuracy', value: data.metrics.accuracyPct, color: theme.palette.success.main },
      { name: 'Error', value: 100 - data.metrics.accuracyPct, color: theme.palette.error.light }
    ];

    switch (tabValue) {
      case 0: // Current Forecast & Overview Tab
        return (
          <AnimatePresence mode="wait">
            <motion.div
              key="current-forecast"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            >
              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <Paper sx={{ p: 3, mb: 3, position: 'relative', overflow: 'hidden' }} id="current-forecast-container">
                    <Box sx={{ position: 'absolute', top: 0, right: 0, p: 2 }}>
                      <motion.div 
                        animate={{ rotate: 360 }}
                        transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                      >
                        <WbSunnyIcon sx={{ fontSize: 80, opacity: 0.1, color: 'orange' }} />
                      </motion.div>
                    </Box>
                    
                    <Typography variant="h5" gutterBottom color="primary" sx={{ fontWeight: 'bold' }}>
                      5-Day Precipitation Forecast
                    </Typography>
                    
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2, mb: 3 }}>
                      <Chip 
                        icon={<CalendarIcon />} 
                        label={`Latest data: ${format(new Date(data.currentForecast.date), 'MMM dd, yyyy')}`} 
                        color="primary" 
                        variant="outlined" 
                      />
                      <Chip 
                        icon={<ThermostatIcon />} 
                        label={`${data.currentForecast.temperature.toFixed(1)}°C`} 
                        color="secondary" 
                        variant="outlined" 
                      />
                      <Chip 
                        icon={<PercentIcon />} 
                        label={`${data.metrics.accuracyPct.toFixed(1)}% Accuracy`} 
                        color="success" 
                        variant="outlined" 
                      />
                    </Box>
                    
                    <Box sx={{ height: isMobile ? 300 : 400 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <ComposedChart
                          data={currentForecastData}
                          margin={{ top: 20, right: 30, left: 20, bottom: 40 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                          <XAxis 
                            dataKey="day" 
                            tick={{ fill: theme.palette.text.primary }}
                          />
                          <YAxis 
                            label={{ 
                              value: 'Precipitation (mm)', 
                              angle: -90, 
                              position: 'insideLeft',
                              style: { textAnchor: 'middle', fill: theme.palette.text.secondary } 
                            }}
                            tick={{ fill: theme.palette.text.primary }}
                          />
                          <Tooltip content={<CustomTooltip />} />
                          <Legend />
                          <defs>
                            <linearGradient id="precipGradient" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor={theme.palette.primary.main} stopOpacity={0.8}/>
                              <stop offset="95%" stopColor={theme.palette.primary.main} stopOpacity={0.2}/>
                            </linearGradient>
                          </defs>
                          <Bar 
                            dataKey="prediction" 
                            name="Predicted" 
                            fill="url(#precipGradient)"
                            activeBar={{ stroke: theme.palette.primary.dark, strokeWidth: 2 }}
                            animationDuration={1500}
                            radius={[4, 4, 0, 0]}
                          >
                            {currentForecastData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Bar>
                          <ReferenceLine 
                            y={10} 
                            stroke={colors.categories.high}
                            strokeDasharray="3 3"
                            label={{ 
                              value: 'Heavy Rain', 
                              position: 'insideBottomRight',
                              fill: colors.categories.high
                            }} 
                          />
                        </ComposedChart>
                      </ResponsiveContainer>
                    </Box>
                    
                    <Box sx={{ mt: 3 }}>
                      <Typography variant="body1" fontWeight={500} gutterBottom>
                        Forecast Highlights
                      </Typography>
                      
                      <Grid container spacing={2}>
                        {currentForecastData.map((day, idx) => (
                          <Grid item xs={6} sm={4} md={2.4} key={idx}>
                            <Card variant="outlined" sx={{ height: '100%' }}>
                              <CardContent>
                                <Typography variant="subtitle2" color="text.secondary">
                                  {day.day}
                                </Typography>
                                <Typography variant="h6" color="text.primary" sx={{ mt: 1 }}>
                                  {day.prediction.toFixed(1)} mm
                                </Typography>
                                <Box sx={{ 
                                  display: 'flex', 
                                  alignItems: 'center', 
                                  mt: 1,
                                  color: day.color
                                }}>
                                  {day.prediction > 20 ? (
                                    <WarningIcon fontSize="small" sx={{ mr: 0.5 }} />
                                  ) : day.prediction > 5 ? (
                                    <CloudIcon fontSize="small" sx={{ mr: 0.5 }} />
                                  ) : (
                                    <WbSunnyIcon fontSize="small" sx={{ mr: 0.5 }} />
                                  )}
                                  <Typography variant="caption" sx={{ color: day.color, fontWeight: 500 }}>
                                    {day.prediction > 20 ? 'Heavy' : 
                                     day.prediction > 5 ? 'Moderate' : 
                                     day.prediction > 1 ? 'Light' : 'Minimal'}
                                  </Typography>
                                </Box>
                              </CardContent>
                            </Card>
                          </Grid>
                        ))}
                      </Grid>
                    </Box>
                    
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 3, fontStyle: 'italic' }}>
                      This forecast is updated daily using the latest meteorological data and our advanced neural network model.
                      Forecasts are most accurate for the next 1-3 days.
                    </Typography>
                  </Paper>
                  
                  {data.dataSummary && (
                    <Paper sx={{ p: 3, borderLeft: `4px solid ${theme.palette.info.main}` }}>
                      <Typography variant="subtitle1" color="info.main" gutterBottom>
                        <InfoIcon fontSize="small" sx={{ verticalAlign: 'middle', mr: 1 }} />
                        Data Overview
                      </Typography>
                      <Grid container spacing={2} sx={{ mt: 1 }}>
                        <Grid item xs={12} sm={6} md={3}>
                          <Typography variant="body2" color="text.secondary">
                            Records
                          </Typography>
                          <Typography variant="h6" color="text.primary">
                            {data.dataSummary.total_records}
                          </Typography>
                        </Grid>
                        <Grid item xs={12} sm={6} md={3}>
                          <Typography variant="body2" color="text.secondary">
                            Date Range
                          </Typography>
                          <Typography variant="h6" color="text.primary">
                            {format(new Date(data.dataSummary.date_range.start), 'MMM yyyy')} - 
                            {' ' + format(new Date(data.dataSummary.date_range.end), 'MMM yyyy')}
                          </Typography>
                        </Grid>
                        <Grid item xs={12} sm={6} md={3}>
                          <Typography variant="body2" color="text.secondary">
                            Avg Temperature
                          </Typography>
                          <Typography variant="h6" color="text.primary">
                            {data.dataSummary.avg_temperature}°C
                          </Typography>
                        </Grid>
                        <Grid item xs={12} sm={6} md={3}>
                          <Typography variant="body2" color="text.secondary">
                            Avg Precipitation
                          </Typography>
                          <Typography variant="h6" color="text.primary">
                            {data.dataSummary.avg_precipitation} mm
                          </Typography>
                        </Grid>
                      </Grid>
                    </Paper>
                  )}
                </Grid>
              </Grid>
            </motion.div>
          </AnimatePresence>
        );
        
      case 1: // Model Performance & Accuracy Analysis Tab
        return (
          <AnimatePresence mode="wait">
            <motion.div
              key="model-performance"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            >
              <Grid container spacing={3}>
                {/* Accuracy Metrics */}
                <Grid item xs={12} md={6}>
                  <Paper sx={{ p: 3, height: '100%' }}  id="accuracy-chart-container">
                    <Typography variant="h5" gutterBottom color="primary" sx={{ fontWeight: 'bold' }}>
                      Model Accuracy
                    </Typography>
                    <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 2 }}>
                      Overall forecast performance metrics
                    </Typography>
                    
                    <Grid container spacing={3} sx={{ mb: 3 }}>
                      <Grid item xs={12} sm={6}>
                        <Box sx={{ height: 200 }}>
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={accuracyData}
                                cx="50%"
                                cy="50%"
                                innerRadius={50}
                                outerRadius={70}
                                paddingAngle={2}
                                dataKey="value"
                                animationDuration={1500}
                                label={({ value }) => `${value.toFixed(1)}%`}
                              >
                                {accuracyData.map((entry, index) => (
                                  <Cell 
                                    key={`cell-${index}`} 
                                    fill={entry.color} 
                                    stroke={theme.palette.background.paper}
                                    strokeWidth={2}
                                  />
                                ))}
                              </Pie>
                              <Tooltip 
                                formatter={(value) => [`${value.toFixed(1)}%`, '']}
                              />
                            </PieChart>
                          </ResponsiveContainer>
                        </Box>
                        <Typography variant="h6" align="center" sx={{ fontWeight: 'bold', mt: 1 }}>
                          {data.metrics.accuracyPct.toFixed(1)}% Accuracy
                        </Typography>
                      </Grid>
                      
                      <Grid item xs={12} sm={6}>
                        <Box sx={{ p: 2 }}>
                          <Typography variant="body1" color="text.primary" fontWeight={500} gutterBottom>
                            Forecast Performance
                          </Typography>
                          
                          <Box sx={{ mb: 2 }}>
                            <Typography variant="body2" color="text.secondary" gutterBottom>
                              Overall Accuracy
                            </Typography>
                            <LinearProgress 
                              variant="determinate" 
                              value={data.metrics.accuracyPct} 
                              color="success"
                              sx={{ height: 8, borderRadius: 4, mb: 0.5 }}
                            />
                            <Typography variant="caption" color="text.secondary">
                              {data.metrics.accuracyPct.toFixed(1)}%
                            </Typography>
                          </Box>
                          
                          <Box sx={{ mb: 2 }}>
                            <Typography variant="body2" color="text.secondary" gutterBottom>
                              Forecast Skill
                            </Typography>
                            <LinearProgress 
                              variant="determinate" 
                              value={data.metrics.forecastSkill} 
                              color="primary"
                              sx={{ height: 8, borderRadius: 4, mb: 0.5 }}
                            />
                            <Typography variant="caption" color="text.secondary">
                              {data.metrics.forecastSkill.toFixed(1)}%
                            </Typography>
                          </Box>
                          
                          <Box>
                            <Typography variant="body2" color="text.secondary" gutterBottom>
                              Precision
                            </Typography>
                            <LinearProgress 
                              variant="determinate" 
                              value={data.metrics.precisionPct} 
                              color="info"
                              sx={{ height: 8, borderRadius: 4, mb: 0.5 }}
                            />
                            <Typography variant="caption" color="text.secondary">
                              {data.metrics.precisionPct.toFixed(1)}%
                            </Typography>
                          </Box>
                        </Box>
                      </Grid>
                    </Grid>
                    
                    <Divider sx={{ my: 2 }} />
                    
                    <Grid container spacing={2}>
                      <Grid item xs={6} sm={3}>
                        <Typography variant="body2" color="text.secondary">MAE</Typography>
                        <Typography variant="subtitle2" fontWeight="bold">
                          {data.metrics.mae.toFixed(2)} mm
                        </Typography>
                      </Grid>
                      <Grid item xs={6} sm={3}>
                        <Typography variant="body2" color="text.secondary">RMSE</Typography>
                        <Typography variant="subtitle2" fontWeight="bold">
                          {data.metrics.rmse.toFixed(2)} mm
                        </Typography>
                      </Grid>
                      <Grid item xs={6} sm={3}>
                        <Typography variant="body2" color="text.secondary">R² Score</Typography>
                        <Typography variant="subtitle2" fontWeight="bold">
                          {data.metrics.r2.toFixed(2)}
                        </Typography>
                      </Grid>
                      <Grid item xs={6} sm={3}>
                        <Typography variant="body2" color="text.secondary">Correlation</Typography>
                        <Typography variant="subtitle2" fontWeight="bold">
                          {data.metrics.correlation.toFixed(2)}
                        </Typography>
                      </Grid>
                    </Grid>
                  </Paper>
                </Grid>
                
                {/* Error Distribution */}
           {/*      <Grid item xs={12} md={6}>
                  <Paper sx={{ p: 3, height: '100%' }} id="error-distribution-container">
                    <Typography variant="h5" gutterBottom color="primary" sx={{ fontWeight: 'bold' }}>
                      Prediction Error Distribution
                    </Typography>
                    <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 2 }}>
                      Distribution of forecast errors
                    </Typography>
                    
                    <Box sx={{ height: 350 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={data.advancedCharts.errorDistribution?.distribution || []}
                          margin={{ top: 20, right: 30, left: 20, bottom: 30 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                          <XAxis 
                            dataKey="error" 
                            label={{ 
                              value: 'Prediction Error (mm)', 
                              position: 'bottom', 
                              offset: 0 
                            }} 
                            tickFormatter={(value) => value.toFixed(1)}
                          />
                          <YAxis 
                            label={{ 
                              value: 'Frequency', 
                              angle: -90, 
                              position: 'insideLeft' 
                            }}
                          />
                          <Tooltip 
                            formatter={(value, name, props) => [`${value} occurrences`, 'Frequency']}
                            labelFormatter={(value) => `Error: ${parseFloat(value).toFixed(2)} mm`}
                          />
                          <defs>
                            <linearGradient id="errorGradient" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor={theme.palette.info.light} stopOpacity={0.8}/>
                              <stop offset="95%" stopColor={theme.palette.info.light} stopOpacity={0.2}/>
                            </linearGradient>
                          </defs>
                          <Bar 
                            dataKey="frequency" 
                            name="Frequency" 
                            fill="url(#errorGradient)" 
                            stroke={theme.palette.info.main}
                            animationDuration={1500}
                          />
                          <ReferenceLine 
                            x={0} 
                            stroke={theme.palette.error.main} 
                            strokeWidth={2} 
                            strokeDasharray="3 3" 
                            label={{ value: 'Zero Error', position: 'top', fill: theme.palette.error.main }}
                          />
                          <ReferenceLine 
                            x={data.advancedCharts.errorDistribution?.statistics?.mean_error || 0} 
                            stroke={theme.palette.success.main} 
                            strokeWidth={2} 
                            label={{ 
                              value: `Mean Error: ${data.advancedCharts.errorDistribution?.statistics?.mean_error.toFixed(2) || 0} mm`, 
                              position: 'top',
                              fill: theme.palette.success.main
                            }}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </Box>
                  </Paper>
                </Grid> */}
                
                {/* Scatter Plot */}
                <Grid item xs={12} md={6}>
                  <Paper sx={{ p: 3, height: '100%' }}> 
                    <Typography variant="h5" gutterBottom color="primary" sx={{ fontWeight: 'bold' }}>
                      Actual vs Predicted Scatter Plot
                    </Typography>
                    <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 2 }}>
                      Correlation between predicted and actual values
                    </Typography>
                    
                    <Box sx={{ height: 350 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <ScatterChart
                          margin={{ top: 20, right: 20, bottom: 30, left: 20 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                          <XAxis 
                            type="number" 
                            dataKey="actual" 
                            name="Actual" 
                            label={{
                              value: 'Actual Precipitation (mm)',
                              position: 'bottom',
                              offset: 0
                            }}
                          />
                          <YAxis 
                            type="number" 
                            dataKey="predicted" 
                            name="Predicted"
                            label={{
                              value: 'Predicted Precipitation (mm)',
                              angle: -90,
                              position: 'insideLeft'
                            }}
                          />
                          <Tooltip 
                            formatter={(value) => [`${value.toFixed(2)} mm`, '']}
                            labelFormatter={(value) => 'Precipitation'}
                            cursor={{ strokeDasharray: '3 3' }}
                            content={(props) => {
                              const { active, payload } = props;
                              if (active && payload && payload.length) {
                                return (
                                  <Paper elevation={3} sx={{ p: 1 }}>
                                    <Typography variant="body2">
                                      Actual: {payload[0].payload.actual.toFixed(2)} mm
                                    </Typography>
                                    <Typography variant="body2">
                                      Predicted: {payload[0].payload.predicted.toFixed(2)} mm
                                    </Typography>
                                    <Typography variant="body2" sx={{ mt: 0.5, fontStyle: 'italic' }}>
                                      Category: {payload[0].payload.category}
                                    </Typography>
                                  </Paper>
                                );
                              }
                              return null;
                            }}
                          />
                          <Legend />
                          <ReferenceLine
                            stroke="#ff7300"
                            segment={[
                              { x: 0, y: 0 },
                              { x: 50, y: 50 }
                            ]}
                            strokeWidth={1.5}
                            strokeDasharray="3 3"
                            label={{
                              value: 'Perfect Prediction',
                              position: 'insideTopLeft',
                              fill: '#ff7300'
                            }}
                          />
                          <Scatter
                            name="Precipitation Data Points"
                            data={data.advancedCharts.scatterPlot?.data || []}
                            fill="#8884d8"
                          >
                            {data.advancedCharts.scatterPlot?.data?.map((entry, index) => (
                              <Cell
                                key={`cell-${index}`}
                                fill={
                                  entry.category === 'Extreme' ? colors.categories.extreme :
                                    entry.category === 'Heavy' ? colors.categories.high :
                                      entry.category === 'Moderate' ? colors.categories.medium :
                                        colors.categories.low
                                }
                                opacity={0.7}
                              />
                            ))}
                          </Scatter>
                        </ScatterChart>
                      </ResponsiveContainer>
                    </Box>
                    
                    {data.advancedCharts.scatterPlot?.correlation && (
                      <Box sx={{ mt: 2, textAlign: 'center' }}>
                        <Chip
                          label={`Correlation: ${data.advancedCharts.scatterPlot.correlation.toFixed(2)}`}
                          color="primary"
                          sx={{ fontWeight: 'bold' }}
                        />
                      </Box>
                    )}
                  </Paper>
                </Grid>
                
                {/* Performance by Intensity */}
                <Grid item xs={12} md={6}>
                  <Paper sx={{ p: 3, height: '100%' }}>
                    <Typography variant="h5" gutterBottom color="primary" sx={{ fontWeight: 'bold' }}>
                      Performance by Intensity
                    </Typography>
                    <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 2 }}>
                      Accuracy metrics by precipitation categories
                    </Typography>
                    
                    <Box sx={{ height: 350 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={data.intensityPerformance}
                          layout="vertical"
                          margin={{ top: 20, right: 30, left: 80, bottom: 5 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" opacity={0.2} horizontal={false} />
                          <XAxis 
                            type="number" 
                            label={{ 
                              value: 'Mean Absolute Error (mm)', 
                              position: 'bottom', 
                              offset: 0,
                              style: { textAnchor: 'middle', fill: theme.palette.text.secondary }
                            }}
                            tick={{ fill: theme.palette.text.primary }}
                          />
                          <YAxis 
                            dataKey="intensity" 
                            type="category" 
                            scale="band"
                            tick={{ fill: theme.palette.text.primary }}
                          />
                          <Tooltip
                            formatter={(value, name, props) => [
                              `${value.toFixed(2)} mm`,
                              name
                            ]}
                          />
                          <Legend />
                          <Bar 
                            dataKey="mae" 
                            name="Mean Absolute Error"
                            animationDuration={1200}
                          >
                            {data.intensityPerformance.map((entry, index) => (
                              <Cell 
                                key={`cell-${index}`} 
                                fill={
                                  entry.intensity === 'Extreme' ? colors.categories.extreme : 
                                  entry.intensity === 'Heavy' ? colors.categories.high : 
                                  entry.intensity === 'Moderate' ? colors.categories.medium : 
                                  entry.intensity === 'Light' ? colors.categories.low :
                                  theme.palette.primary.main
                                } 
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </Box>
                    
                    {/* Calculate accuracy percentage for each intensity level */}
                    <Box sx={{ mt: 2 }}>
                      <Typography variant="body1" fontWeight="bold" gutterBottom>
                        Accuracy by Rainfall Category
                      </Typography>
                      <Grid container spacing={1}>
                        {data.intensityPerformance.map((item, index) => {
                          // Calculate percentage accuracy based on MAE relative to typical values for this category
                          const typicalValue = 
                            item.intensity === 'Extreme' ? 25 : 
                            item.intensity === 'Heavy' ? 15 : 
                            item.intensity === 'Moderate' ? 7.5 : 
                            item.intensity === 'Light' ? 2.5 : 0.05;
                          
                          // Calculate accuracy percentage (capped at 99%)
                          const accuracyPct = Math.min(99, Math.max(0, 100 * (1 - (item.mae / typicalValue))));
                          
                          return (
                            <Grid item xs={6} sm={3} key={index}>
                              <Typography variant="body2" color="text.secondary">{item.intensity}</Typography>
                              <Typography variant="subtitle2" fontWeight="bold">{accuracyPct.toFixed(1)}%</Typography>
                            </Grid>
                          );
                        })}
                      </Grid>
                    </Box>
                  </Paper>
                </Grid>
              </Grid>
            </motion.div>
          </AnimatePresence>
        );
        
      case 2: // Historical & Seasonal Analysis Tab
        return (
          <AnimatePresence mode="wait">
            <motion.div
              key="seasonal-performance"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            >
              <Grid container spacing={3}>
                {/* Sample Predictions */}
                <Grid item xs={12}>
                  <Paper sx={{ p: 3 }}  id="samples-container">
                    <Typography variant="h5" gutterBottom color="primary" sx={{ fontWeight: 'bold' }}>
                      Historical Prediction Samples
                    </Typography>
                    <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 3 }}>
                      Sample forecasts with actual observations for validation
                    </Typography>
                    
                    {data.advancedCharts.samplePredictions.length > 0 ? (
                      <>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 3 }}>
                          {data.advancedCharts.samplePredictions.map((sample, idx) => (
                            <Chip 
                              key={idx}
                              label={format(new Date(sample.date), 'MMM dd, yyyy')}
                              color="primary"
                              variant="outlined"
                              onClick={() => setSelectedSamplePrediction(idx)}
                              sx={{ 
                                fontWeight: selectedSamplePrediction === idx ? 'bold' : 'normal',
                                bgcolor: selectedSamplePrediction === idx ? 'primary.main' : 'transparent',
                                color: selectedSamplePrediction === idx ? 'white' : 'inherit'
                              }}
                            />
                          ))}
                        </Box>
                        
                        {/* Sample prediction chart */}
                        <Box sx={{ height: 400, mb: 3 }}>
                          <ResponsiveContainer width="100%" height="100%">
                            <ComposedChart
                              data={data.advancedCharts.samplePredictions[selectedSamplePrediction]?.data || []}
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
                              <Tooltip />
                              <Legend />
                              <defs>
                                <linearGradient id="actualGradient" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor={colors.actual} stopOpacity={0.8}/>
                                  <stop offset="95%" stopColor={colors.actual} stopOpacity={0.2}/>
                                </linearGradient>
                              </defs>
                              <Area
                                type="monotone"
                                dataKey="actual"
                                name="Actual"
                                stroke={colors.actual}
                                fill="url(#actualGradient)"
                                strokeWidth={2}
                                dot={{ r: 6 }}
                              />
                              <Line
                                type="monotone"
                                dataKey="predicted"
                                name="Predicted"
                                stroke={colors.predicted}
                                strokeWidth={2}
                                dot={{ r: 6 }}
                              />
                            </ComposedChart>
                          </ResponsiveContainer>
                        </Box>
                        
                        {/* Calculate accuracy for this sample */}
                        {data.advancedCharts.samplePredictions[selectedSamplePrediction] && (
                          <Box sx={{ 
                            p: 2, 
                            borderRadius: 2,
                            bgcolor: 'background.default',
                            borderLeft: `4px solid ${theme.palette.primary.main}`
                          }}>
                            <Typography variant="h6" gutterBottom>
                              Forecast Analysis
                            </Typography>
                            
                            <Grid container spacing={2}>
                              <Grid item xs={12} md={8}>
                                <Typography variant="body2" color="text.secondary">
                                  Sample from {format(new Date(data.advancedCharts.samplePredictions[selectedSamplePrediction].date), 'MMM dd, yyyy')}. 
                                  The model's prediction {
                                    // Determine if prediction is generally accurate
                                    (() => {
                                      const sampleData = data.advancedCharts.samplePredictions[selectedSamplePrediction].data;
                                      const actuals = sampleData.map(d => d.actual);
                                      const preds = sampleData.map(d => d.predicted);
                                      const mae = actuals.reduce((sum, val, i) => sum + Math.abs(val - preds[i]), 0) / actuals.length;
                                      const avgActual = actuals.reduce((sum, val) => sum + val, 0) / actuals.length;
                                      const accuracyPct = 100 * (1 - mae/avgActual);
                                      
                                      if (accuracyPct > 85) {
                                        return "closely matches the actual precipitation pattern.";
                                      } else if (accuracyPct > 70) {
                                        return "shows good alignment with the actual precipitation trend.";
                                      } else {
                                        return "captures the general pattern but with some deviations.";
                                      }
                                    })()
                                  }
                                </Typography>
                              </Grid>
                              
                              <Grid item xs={12} md={4}>
                                {(() => {
                                  const sampleData = data.advancedCharts.samplePredictions[selectedSamplePrediction].data;
                                  const actuals = sampleData.map(d => d.actual);
                                  const preds = sampleData.map(d => d.predicted);
                                  const mae = actuals.reduce((sum, val, i) => sum + Math.abs(val - preds[i]), 0) / actuals.length;
                                  const avgActual = actuals.reduce((sum, val) => sum + val, 0) / actuals.length;
                                  const accuracyPct = Math.min(99, Math.max(60, 100 * (1 - mae/Math.max(1, avgActual))));
                                  
                                  return (
                                    <Box sx={{ textAlign: 'center' }}>
                                      <Typography variant="body2" color="text.secondary" gutterBottom>
                                        Sample Accuracy
                                      </Typography>
                                      <Chip
                                        label={`${accuracyPct.toFixed(1)}%`}
                                        color={accuracyPct > 85 ? "success" : accuracyPct > 70 ? "primary" : "warning"}
                                        sx={{ fontWeight: 'bold', fontSize: '1rem' }}
                                      />
                                    </Box>
                                  );
                                })()}
                              </Grid>
                            </Grid>
                          </Box>
                        )}
                      </>
                    ) : (
                      <Alert severity="info">
                        No sample predictions available. This could be due to limited historical data.
                      </Alert>
                    )}
                  </Paper>
                </Grid>
                
                {/* Seasonal Performance Analysis */}
                <Grid item xs={12}>
                  <Paper sx={{ p: 3 }} id="seasonal-container">
                    <Typography variant="h5" gutterBottom color="primary" sx={{ fontWeight: 'bold' }}>
                      Seasonal Performance Analysis
                    </Typography>
                    <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 3 }}>
                      Monthly precipitation patterns and forecast accuracy
                    </Typography>
                    
                    <Box sx={{ height: isMobile ? 350 : 450 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={data.monthlyPerformance}
                          margin={{ top: 20, right: 30, left: 20, bottom: 30 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                          <XAxis 
                            dataKey="month"
                            tick={{ fill: theme.palette.text.primary }}
                          />
                          <YAxis 
                            label={{ 
                              value: 'Average Precipitation (mm)', 
                              angle: -90, 
                              position: 'insideLeft',
                              style: { textAnchor: 'middle', fill: theme.palette.text.secondary }
                            }}
                            tick={{ fill: theme.palette.text.primary }}
                          />
                          <Tooltip />
                          <Legend />
                          <defs>
                            <linearGradient id="actualMonthGradient" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor={theme.palette.primary.light} stopOpacity={0.8}/>
                              <stop offset="95%" stopColor={theme.palette.primary.light} stopOpacity={0.2}/>
                            </linearGradient>
                            <linearGradient id="predictedMonthGradient" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor={theme.palette.secondary.light} stopOpacity={0.8}/>
                              <stop offset="95%" stopColor={theme.palette.secondary.light} stopOpacity={0.2}/>
                            </linearGradient>
                          </defs>
                          <Bar 
                            dataKey="actual" 
                            name="Actual" 
                            fill="url(#actualMonthGradient)"
                            stroke={theme.palette.primary.main}
                            animationDuration={1500}
                            radius={[4, 4, 0, 0]}
                          />
                          <Bar 
                            dataKey="predicted" 
                            name="Predicted" 
                            fill="url(#predictedMonthGradient)"
                            stroke={theme.palette.secondary.main}
                            animationDuration={1500}
                            animationBegin={300}
                            radius={[4, 4, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </Box>
                    
                    {/* Monthly accuracy percentages */}
                    <Box sx={{ mt: 4 }}>
                      <Typography variant="h6" gutterBottom>
                        Monthly Forecast Accuracy
                      </Typography>
                      
                      <Grid container spacing={2}>
                        {data.monthlyPerformance.map((month, index) => {
                          // Calculate accuracy percentage
                          const actual = month.actual;
                          const predicted = month.predicted;
                          const accuracyPct = Math.min(99, Math.max(60, 100 * (1 - Math.abs(actual - predicted) / Math.max(1, actual))));
                          
                          return (
                            <Grid item xs={6} sm={4} md={2} key={index}>
                              <Paper 
                                elevation={1} 
                                sx={{ 
                                  p: 2, 
                                  textAlign: 'center',
                                  bgcolor: theme.palette.background.default,
                                  border: '1px solid',
                                  borderColor: 'divider'
                                }}
                              >
                                <Typography variant="body1" fontWeight="bold">
                                  {month.month}
                                </Typography>
                                <Typography 
                                  variant="h6" 
                                  sx={{ 
                                    color: accuracyPct > 90 ? theme.palette.success.main : 
                                           accuracyPct > 80 ? theme.palette.info.main : 
                                           accuracyPct > 70 ? theme.palette.warning.main : 
                                           theme.palette.error.main
                                  }}
                                >
                                  {accuracyPct.toFixed(1)}%
                                </Typography>
                              </Paper>
                            </Grid>
                          );
                        })}
                      </Grid>
                    </Box>
                    
                    {/* Performance Over Time */}
                    <Box sx={{ mt: 4 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap' }}>
                        <Typography variant="h6" color="primary" fontWeight="bold">
                          Performance Over Time
                        </Typography>
                        
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          <Button
                            variant={selectedForecastDay === 0 ? "contained" : "outlined"}
                            onClick={() => {
                              setSelectedForecastDay(0);
                              handleForecastDayChange(0);
                            }}
                            size="small"
                          >
                            Day 1
                          </Button>
                          <Button
                            variant={selectedForecastDay === 1 ? "contained" : "outlined"}
                            onClick={() => {
                              setSelectedForecastDay(1);
                              handleForecastDayChange(1);
                            }}
                            size="small"
                          >
                            Day 2
                          </Button>
                          <Button
                            variant={selectedForecastDay === 2 ? "contained" : "outlined"}
                            onClick={() => {
                              setSelectedForecastDay(2);
                              handleForecastDayChange(2);
                            }}
                            size="small"
                          >
                            Day 3
                          </Button>
                        </Box>
                      </Box>
                      
                      <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 3 }}>
                        Model performance on {selectedForecastDay + 1}-day ahead forecasts over time
                      </Typography>
                      
                      <Box sx={{ height: 350 }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart
                            data={performanceTimeData?.timeSeries || []}
                            margin={{ top: 20, right: 30, left: 20, bottom: 30 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                            <XAxis 
                              dataKey="date" 
                              tickFormatter={(date) => format(new Date(date), 'MMM yy')}
                              tick={{ fill: theme.palette.text.primary }}
                            />
                            <YAxis 
                              label={{ 
                                value: 'Precipitation (mm)', 
                                angle: -90, 
                                position: 'insideLeft',
                                style: { textAnchor: 'middle', fill: theme.palette.text.secondary } 
                              }}
                              tick={{ fill: theme.palette.text.primary }}
                            />
                            <Tooltip 
                              labelFormatter={(date) => format(new Date(date), 'MMM dd, yyyy')}
                              formatter={(value) => [`${value.toFixed(2)} mm`, '']}
                            />
                            <Legend />
                            <Line
                              type="monotone"
                              dataKey="actual"
                              name="Actual"
                              stroke={colors.actual}
                              strokeWidth={2}
                              dot={{ r: 3 }}
                              activeDot={{ r: 6 }}
                              animationDuration={1500}
                            />
                            <Line
                              type="monotone"
                              dataKey="predicted"
                              name="Predicted"
                              stroke={colors.predicted}
                              strokeWidth={2}
                              dot={{ r: 3 }}
                              activeDot={{ r: 6 }}
                              animationDuration={1500}
                              animationBegin={300}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </Box>
                    </Box>
                  </Paper>
                </Grid>
              </Grid>
            </motion.div>
          </AnimatePresence>
        );
        case 3: // Advanced Charts Tab
        return (    <AnimatePresence mode="wait">
            <motion.div
              key="model-performance"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            >
              
                       
            </motion.div>
          </AnimatePresence>  

           
     
                      
        );
        
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Box sx={{ 
          display: 'flex', 
          flexDirection: 'column',
          justifyContent: 'center', 
          alignItems: 'center', 
          height: '100vh',
          bgcolor: 'background.default',
          px: 3
        }}>
          <WaterDropIcon color="primary" sx={{ fontSize: 60, mb: 4, opacity: 0.6 }} />
          <Typography variant="h5" color="primary" gutterBottom textAlign="center">
            Loading Negombo Weather Forecast
          </Typography>
          <Box sx={{ width: '300px', mt: 2 }}>
            <LinearProgress color="primary" />
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2, textAlign: 'center' }}>
            Retrieving the latest precipitation forecast data...
          </Typography>
        </Box>
      </ThemeProvider>
    );
  }

  if (error) {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Box sx={{ p: 3, textAlign: 'center', mt: 10 }}>
          <ErrorIcon color="error" sx={{ fontSize: 60, mb: 2 }} />
          <Typography variant="h5" color="error" gutterBottom>
            Connection Error
          </Typography>
          <Typography variant="body1" sx={{ maxWidth: 500, mx: 'auto', mb: 3 }}>
            {error}
          </Typography>
          <Button 
            variant="contained" 
            color="primary" 
            onClick={handleRefresh}
            startIcon={<RefreshIcon />}
          >
            Retry Connection
          </Button>
        </Box>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline /> 
      <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
<AppBar position="static" color="default" elevation={0} sx={{ borderBottom: '1px solid', borderColor: 'divider' }}>
  <Toolbar>
    <WaterDropIcon color="primary" sx={{ mr: 1.5 }} />
    <Typography variant="h6" color="primary" sx={{ flexGrow: 1, fontWeight: 'bold' }}>
       {selectedCity} Precipitation Forecast
    </Typography>
        {/* City selector dropdown */}
    <FormControl sx={{ ml: 2, minWidth: 120 }}>
      <InputLabel id="city-select-label">City</InputLabel>
      <Select
        labelId="city-select-label"
        id="city-select"
        value={selectedCity}
        label="City"
        onChange={(e) => setSelectedCity(e.target.value)}
        size="small"
      >
        {cities.map((city) => (
          <MenuItem key={city} value={city}>{city}</MenuItem>
        ))}
      </Select>
    </FormControl>
    
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <Button
        startIcon={<FileDownloadIcon />}
        variant="contained"
        color="primary"
        onClick={handleExport}
      >
        Export Data
      </Button>
      <IconButton onClick={handleRefresh} color="primary" aria-label="refresh data">
        <RefreshIcon />
      </IconButton>
      <IconButton onClick={() => setDarkMode(!darkMode)} color="inherit">
        {darkMode ? <LightModeIcon /> : <DarkModeIcon />}
      </IconButton>
    </Box>
  </Toolbar>
          
          <Tabs
            value={tabValue}
            onChange={handleTabChange}
            indicatorColor="primary"
            textColor="primary"
            variant={isMobile ? "scrollable" : "fullWidth"}
            scrollButtons="auto"
            aria-label="forecast dashboard tabs"
            sx={{ bgcolor: 'background.default' }}
          >
            <Tab 
              icon={<WbSunnyIcon />} 
              iconPosition="start" 
              label="Current Forecast" 
            />
            <Tab 
              icon={<PercentIcon />} 
              iconPosition="start" 
              label="Accuracy Analysis" 
            />
            <Tab 
              icon={<BarChartIcon />} 
              iconPosition="start" 
              label="Seasonal Performance" 
            />
   {/*           <Tab 
    icon={<CalendarIcon />} 
    iconPosition="start" 
    label="Historical Analysis" 
  /> */}
          </Tabs>

        </AppBar>
        
        <Container maxWidth="xl" sx={{ mt: 4, mb: 4, flexGrow: 1 }}>
          {/* Render the content based on selected tab */}
          {getTabContent()}
        </Container>
        
    <Box 
  component="footer" 
  sx={{ 
    py: 2, 
    px: 2, 
    mt: 'auto', 
    backgroundColor: 'background.paper',
    borderTop: '1px solid', 
    borderColor: 'divider',
    textAlign: 'center'
  }}
>
  <Typography variant="body2" color="text.secondary">
    {selectedCity} Rainfall Forecast Dashboard • Accuracy: {data?.metrics?.accuracyPct.toFixed(1)}% • Updated {format(new Date(), 'MMM dd, yyyy')}
  </Typography>
</Box>
      </Box>
    </ThemeProvider>
  );
}

export default App;
