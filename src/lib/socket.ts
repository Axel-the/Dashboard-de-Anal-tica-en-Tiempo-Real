import { Server } from 'socket.io';

interface MetricData {
  timestamp: string;
  value: number;
  metric: string;
}

interface AlertData {
  id: string;
  type: 'warning' | 'error' | 'success';
  message: string;
  timestamp: string;
  metric: string;
  value: number;
  threshold: number;
}

interface KPICard {
  title: string;
  value: number;
  change: number;
  icon: string;
  unit: string;
}

// Data generation functions
const generateRandomMetric = (metric: string, baseValue: number, variance: number): number => {
  return Math.floor(baseValue + (Math.random() - 0.5) * variance);
};

const generateMetricData = (metric: string): MetricData => {
  const baseValues: Record<string, number> = {
    'users': 1250,
    'revenue': 4500,
    'performance': 85,
    'cpu': 65,
    'memory': 72,
    'requests': 320
  };
  
  const variances: Record<string, number> = {
    'users': 200,
    'revenue': 800,
    'performance': 15,
    'cpu': 20,
    'memory': 15,
    'requests': 100
  };

  return {
    timestamp: new Date().toISOString(),
    value: generateRandomMetric(metric, baseValues[metric] || 100, variances[metric] || 50),
    metric
  };
};

const generateKPIData = (): KPICard[] => {
  return [
    {
      title: 'Usuarios Activos',
      value: generateRandomMetric('users', 1250, 200),
      change: Math.floor(Math.random() * 20) - 10,
      icon: 'users',
      unit: ''
    },
    {
      title: 'Ingresos',
      value: generateRandomMetric('revenue', 4500, 800),
      change: Math.floor(Math.random() * 15) - 5,
      icon: 'dollar',
      unit: '$'
    },
    {
      title: 'Rendimiento',
      value: generateRandomMetric('performance', 85, 15),
      change: Math.floor(Math.random() * 10) - 5,
      icon: 'zap',
      unit: '%'
    },
    {
      title: 'Peticiones',
      value: generateRandomMetric('requests', 320, 100),
      change: Math.floor(Math.random() * 25) - 10,
      icon: 'activity',
      unit: '/s'
    }
  ];
};

const checkAlerts = (metric: string, value: number): AlertData | null => {
  const thresholds: Record<string, { warning: number; error: number }> = {
    'cpu': { warning: 80, error: 90 },
    'memory': { warning: 85, error: 95 },
    'performance': { warning: 70, error: 60 },
    'requests': { warning: 400, error: 500 },
    'users': { warning: 1400, error: 1500 },
    'revenue': { warning: 5000, error: 5500 }
  };

  const threshold = thresholds[metric];
  if (!threshold) return null;

  if (value >= threshold.error) {
    return {
      id: `alert-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type: 'error',
      message: `¡Crítico! ${metric} ha superado el umbral de error`,
      timestamp: new Date().toISOString(),
      metric,
      value,
      threshold: threshold.error
    };
  }

  if (value >= threshold.warning) {
    return {
      id: `alert-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type: 'warning',
      message: `Advertencia: ${metric} está cerca del límite`,
      timestamp: new Date().toISOString(),
      metric,
      value,
      threshold: threshold.warning
    };
  }

  return null;
};

export const setupSocket = (io: Server) => {
  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);
    
    // Send initial data
    socket.emit('kpi-update', generateKPIData());
    
    // Handle messages
    socket.on('message', (msg: { text: string; senderId: string }) => {
      // Echo: broadcast message only the client who send the message
      socket.emit('message', {
        text: `Echo: ${msg.text}`,
        senderId: 'system',
        timestamp: new Date().toISOString(),
      });
    });

    // Start sending real-time data
    const metricsInterval = setInterval(() => {
      const metrics = ['users', 'revenue', 'performance', 'cpu', 'memory', 'requests'];
      const randomMetric = metrics[Math.floor(Math.random() * metrics.length)];
      const metricData = generateMetricData(randomMetric);
      
      // Send metric data
      socket.emit('metrics', metricData);
      
      // Send real-time chart data
      socket.emit('realtime-data', {
        timestamp: metricData.timestamp,
        value: metricData.value,
        metric: randomMetric
      });
      
      // Send performance data
      if (randomMetric === 'performance' || randomMetric === 'cpu' || randomMetric === 'memory') {
        socket.emit('performance-data', {
          timestamp: metricData.timestamp,
          performance: metricData.value,
          metric: randomMetric
        });
      }
      
      // Check for alerts
      const alert = checkAlerts(randomMetric, metricData.value);
      if (alert) {
        socket.emit('alert', alert);
      }
    }, 2000);

    // Send KPI updates every 10 seconds
    const kpiInterval = setInterval(() => {
      socket.emit('kpi-update', generateKPIData());
    }, 10000);

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
      clearInterval(metricsInterval);
      clearInterval(kpiInterval);
    });

    // Send welcome message
    socket.emit('message', {
      text: '¡Bienvenido al Dashboard de Analítica en Tiempo Real!',
      senderId: 'system',
      timestamp: new Date().toISOString(),
    });
  });
};