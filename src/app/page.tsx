'use client';

import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { LineChart, Line, BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Activity, TrendingUp, TrendingDown, AlertTriangle, Users, Database, Zap, Wifi, WifiOff, Filter, Clock, RefreshCw, Settings, BarChart3, PieChart as PieChartIcon } from 'lucide-react';
import { motion } from 'framer-motion';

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
  icon: React.ReactNode;
  unit: string;
}

const chartConfig = {
  value: {
    label: 'Valor',
    color: 'hsl(142, 71%, 45%)',
  },
  users: {
    label: 'Usuarios',
    color: 'hsl(217, 91%, 60%)',
  },
  revenue: {
    label: 'Ingresos',
    color: 'hsl(343, 77%, 49%)',
  },
  performance: {
    label: 'Rendimiento',
    color: 'hsl(48, 96%, 53%)',
  },
  cpu: {
    label: 'CPU',
    color: 'hsl(280, 65%, 60%)',
  },
  memory: {
    label: 'Memoria',
    color: 'hsl(200, 84%, 60%)',
  },
  requests: {
    label: 'Peticiones',
    color: 'hsl(14, 86%, 60%)',
  },
};

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: {
      duration: 0.5
    }
  }
};

const pulseVariants = {
  pulse: {
    scale: [1, 1.05, 1],
    transition: {
      duration: 2,
      repeat: Infinity,
      ease: "easeInOut"
    }
  }
};

export default function AnalyticsDashboard() {
  const [isConnected, setIsConnected] = useState(false);
  const [metrics, setMetrics] = useState<MetricData[]>([]);
  const [alerts, setAlerts] = useState<AlertData[]>([]);
  const [kpiData, setKpiData] = useState<KPICard[]>([]);
  const [realtimeData, setRealtimeData] = useState<any[]>([]);
  const [performanceData, setPerformanceData] = useState<any[]>([]);
  
  // Filter states
  const [timeRange, setTimeRange] = useState<string>('1h');
  const [selectedMetric, setSelectedMetric] = useState<string>('all');
  const [alertFilter, setAlertFilter] = useState<string>('all');

  // Filter functions
  const filterDataByTimeRange = (data: any[], range: string) => {
    const now = new Date();
    const cutoffTime = new Date();
    
    switch (range) {
      case '5m':
        cutoffTime.setMinutes(now.getMinutes() - 5);
        break;
      case '15m':
        cutoffTime.setMinutes(now.getMinutes() - 15);
        break;
      case '1h':
        cutoffTime.setHours(now.getHours() - 1);
        break;
      case '24h':
        cutoffTime.setHours(now.getHours() - 24);
        break;
      default:
        cutoffTime.setHours(now.getHours() - 1);
    }
    
    return data.filter(item => new Date(item.timestamp) >= cutoffTime);
  };

  const filterAlertsByType = (alerts: AlertData[], type: string) => {
    if (type === 'all') return alerts;
    return alerts.filter(alert => alert.type === type);
  };

  const filteredRealtimeData = filterDataByTimeRange(realtimeData, timeRange);
  const filteredPerformanceData = filterDataByTimeRange(performanceData, timeRange);
  const filteredMetrics = filterDataByTimeRange(metrics, timeRange);
  const filteredAlerts = filterAlertsByType(alerts, alertFilter);

  useEffect(() => {
    const socket = io({
      path: '/api/socketio',
    });

    socket.on('connect', () => {
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('metrics', (data: MetricData) => {
      setMetrics(prev => {
        const newMetrics = [...prev, data];
        return newMetrics.slice(-50); // Keep last 50 metrics
      });
    });

    socket.on('alert', (alert: AlertData) => {
      setAlerts(prev => [alert, ...prev].slice(0, 10)); // Keep last 10 alerts
    });

    socket.on('kpi-update', (data: KPICard[]) => {
      setKpiData(data);
    });

    socket.on('realtime-data', (data: any) => {
      setRealtimeData(prev => {
        const newData = [...prev, data];
        return newData.slice(-20); // Keep last 20 data points
      });
    });

    socket.on('performance-data', (data: any) => {
      setPerformanceData(prev => {
        const newData = [...prev, data];
        return newData.slice(-15); // Keep last 15 data points
      });
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString('es-ES');
  };

  const formatValue = (value: number, unit: string) => {
    return `${value.toLocaleString('es-ES')} ${unit}`;
  };

  const getAlertIcon = (type: AlertData['type']) => {
    switch (type) {
      case 'error':
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      case 'success':
        return <TrendingUp className="h-4 w-4 text-green-500" />;
      default:
        return <AlertTriangle className="h-4 w-4" />;
    }
  };

  const getIconComponent = (iconName: string) => {
    switch (iconName) {
      case 'users':
        return <Users className="h-5 w-5 text-blue-500" />;
      case 'dollar':
        return <TrendingUp className="h-5 w-5 text-green-500" />;
      case 'zap':
        return <Zap className="h-5 w-5 text-yellow-500" />;
      case 'activity':
        return <Activity className="h-5 w-5 text-purple-500" />;
      default:
        return <Database className="h-5 w-5 text-gray-500" />;
    }
  };

  const getAlertVariant = (type: AlertData['type']) => {
    switch (type) {
      case 'error':
        return 'destructive';
      case 'warning':
        return 'default';
      case 'success':
        return 'default';
      default:
        return 'default';
    }
  };

  const getKPIColor = (change: number) => {
    if (change > 0) return 'text-green-600';
    if (change < 0) return 'text-red-600';
    return 'text-gray-600';
  };

  const getKPIBgColor = (change: number) => {
    if (change > 0) return 'bg-green-50 border-green-200';
    if (change < 0) return 'bg-red-50 border-red-200';
    return 'bg-gray-50 border-gray-200';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 p-4 md:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0"
        >
          <div className="space-y-2">
            <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Dashboard de Analítica en Tiempo Real
            </h1>
            <p className="text-muted-foreground text-lg">
              Monitoreo continuo de métricas y alertas inteligentes
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <motion.div
              animate={isConnected ? "pulse" : ""}
              variants={pulseVariants}
            >
              <Badge variant={isConnected ? "default" : "destructive"} className="flex items-center space-x-2 px-3 py-1">
                {isConnected ? <Wifi className="h-4 w-4" /> : <WifiOff className="h-4 w-4" />}
                <span className="font-medium">{isConnected ? "Conectado" : "Desconectado"}</span>
              </Badge>
            </motion.div>
            <Badge variant="outline" className="flex items-center space-x-2 px-3 py-1 border-blue-200 text-blue-700">
              <Activity className="h-4 w-4" />
              <span className="font-medium">En Vivo</span>
            </Badge>
          </div>
        </motion.div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center space-x-2 text-lg">
                <Filter className="h-5 w-5 text-blue-600" />
                <span>Filtros y Controles</span>
              </CardTitle>
              <CardDescription className="text-base">
                Personaliza la visualización de datos
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center space-x-1 text-gray-700">
                    <Clock className="h-4 w-4" />
                    <span>Rango de Tiempo</span>
                  </label>
                  <Select value={timeRange} onValueChange={setTimeRange}>
                    <SelectTrigger className="border-gray-200 focus:border-blue-400 focus:ring-blue-400">
                      <SelectValue placeholder="Seleccionar rango" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="5m">Últimos 5 minutos</SelectItem>
                      <SelectItem value="15m">Últimos 15 minutos</SelectItem>
                      <SelectItem value="1h">Última hora</SelectItem>
                      <SelectItem value="24h">Últimas 24 horas</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Métrica</label>
                  <Select value={selectedMetric} onValueChange={setSelectedMetric}>
                    <SelectTrigger className="border-gray-200 focus:border-blue-400 focus:ring-blue-400">
                      <SelectValue placeholder="Seleccionar métrica" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas las métricas</SelectItem>
                      <SelectItem value="users">Usuarios</SelectItem>
                      <SelectItem value="revenue">Ingresos</SelectItem>
                      <SelectItem value="performance">Rendimiento</SelectItem>
                      <SelectItem value="cpu">CPU</SelectItem>
                      <SelectItem value="memory">Memoria</SelectItem>
                      <SelectItem value="requests">Peticiones</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Tipo de Alertas</label>
                  <Select value={alertFilter} onValueChange={setAlertFilter}>
                    <SelectTrigger className="border-gray-200 focus:border-blue-400 focus:ring-blue-400">
                      <SelectValue placeholder="Filtrar alertas" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas las alertas</SelectItem>
                      <SelectItem value="error">Errores</SelectItem>
                      <SelectItem value="warning">Advertencias</SelectItem>
                      <SelectItem value="success">Éxitos</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* KPI Cards */}
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {kpiData.map((kpi, index) => (
            <motion.div key={index} variants={itemVariants}>
              <Card className={`border-0 shadow-lg hover:shadow-xl transition-all duration-300 ${getKPIBgColor(kpi.change)} backdrop-blur-sm`}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-sm font-medium text-gray-700">{kpi.title}</CardTitle>
                  <motion.div
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    {getIconComponent(kpi.icon)}
                  </motion.div>
                </CardHeader>
                <CardContent className="pt-0">
                  <motion.div 
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: index * 0.1 }}
                    className="text-3xl font-bold bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent"
                  >
                    {formatValue(kpi.value, kpi.unit)}
                  </motion.div>
                  <div className="flex items-center space-x-2 text-sm mt-2">
                    <motion.div
                      animate={{ rotate: kpi.change > 0 ? 0 : 180 }}
                      transition={{ duration: 0.5 }}
                    >
                      {kpi.change > 0 ? (
                        <TrendingUp className={`h-4 w-4 ${getKPIColor(kpi.change)}`} />
                      ) : (
                        <TrendingDown className={`h-4 w-4 ${getKPIColor(kpi.change)}`} />
                      )}
                    </motion.div>
                    <span className={`font-medium ${getKPIColor(kpi.change)}`}>
                      {Math.abs(kpi.change)}%
                    </span>
                    <span className="text-gray-500">vs última hora</span>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Charts Section */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="lg:col-span-2 space-y-6"
          >
            <Tabs defaultValue="realtime" className="space-y-4">
              <TabsList className="grid w-full grid-cols-3 bg-white/80 backdrop-blur-sm p-1 rounded-lg shadow-sm">
                <TabsTrigger value="realtime" className="data-[state=active]:bg-blue-100 data-[state=active]:text-blue-700 transition-all duration-200">
                  <Activity className="h-4 w-4 mr-2" />
                  Tiempo Real
                </TabsTrigger>
                <TabsTrigger value="performance" className="data-[state=active]:bg-green-100 data-[state=active]:text-green-700 transition-all duration-200">
                  <BarChart3 className="h-4 w-4 mr-2" />
                  Rendimiento
                </TabsTrigger>
                <TabsTrigger value="metrics" className="data-[state=active]:bg-purple-100 data-[state=active]:text-purple-700 transition-all duration-200">
                  <PieChartIcon className="h-4 w-4 mr-2" />
                  Métricas
                </TabsTrigger>
              </TabsList>

              <TabsContent value="realtime" className="space-y-4">
                <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2 text-lg">
                      <Activity className="h-5 w-5 text-blue-600" />
                      <span>Datos en Tiempo Real</span>
                    </CardTitle>
                    <CardDescription className="text-base">
                      Actualización continua de métricas clave
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ChartContainer config={chartConfig} className="h-[300px]">
                      <LineChart data={filteredRealtimeData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis 
                          dataKey="timestamp" 
                          tickFormatter={(value) => new Date(value).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
                          stroke="#6b7280"
                        />
                        <YAxis stroke="#6b7280" />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Line 
                          type="monotone" 
                          dataKey="value" 
                          stroke="url(#colorValue)" 
                          strokeWidth={3}
                          dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }}
                          activeDot={{ r: 6, fill: '#1d4ed8' }}
                        />
                        <defs>
                          <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.1}/>
                          </linearGradient>
                        </defs>
                      </LineChart>
                    </ChartContainer>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="performance" className="space-y-4">
                <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2 text-lg">
                      <BarChart3 className="h-5 w-5 text-green-600" />
                      <span>Rendimiento del Sistema</span>
                    </CardTitle>
                    <CardDescription className="text-base">
                      Métricas de rendimiento y uso de recursos
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ChartContainer config={chartConfig} className="h-[300px]">
                      <AreaChart data={filteredPerformanceData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis 
                          dataKey="timestamp" 
                          tickFormatter={(value) => new Date(value).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
                          stroke="#6b7280"
                        />
                        <YAxis stroke="#6b7280" />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Area 
                          type="monotone" 
                          dataKey="performance" 
                          stroke="url(#colorPerformance)" 
                          fill="url(#colorPerformance)"
                          strokeWidth={3}
                        />
                        <defs>
                          <linearGradient id="colorPerformance" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0.1}/>
                          </linearGradient>
                        </defs>
                      </AreaChart>
                    </ChartContainer>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="metrics" className="space-y-4">
                <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2 text-lg">
                      <PieChartIcon className="h-5 w-5 text-purple-600" />
                      <span>Métricas Detalladas</span>
                    </CardTitle>
                    <CardDescription className="text-base">
                      Análisis completo de todas las métricas
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ChartContainer config={chartConfig} className="h-[300px]">
                      <BarChart data={filteredMetrics.slice(-10)}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis 
                          dataKey="timestamp" 
                          tickFormatter={(value) => new Date(value).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
                          stroke="#6b7280"
                        />
                        <YAxis stroke="#6b7280" />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Bar 
                          dataKey="value" 
                          fill="url(#colorBar)" 
                          radius={[4, 4, 0, 0]}
                        />
                        <defs>
                          <linearGradient id="colorBar" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8}/>
                            <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                          </linearGradient>
                        </defs>
                      </BarChart>
                    </ChartContainer>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </motion.div>

          {/* Alerts Section */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="space-y-6"
          >
            <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2 text-lg">
                  <AlertTriangle className="h-5 w-5 text-orange-600" />
                  <span>Alertas Inteligentes</span>
                </CardTitle>
                <CardDescription className="text-base">
                  Notificaciones en tiempo real
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[400px] w-full">
                  <div className="space-y-3">
                    {filteredAlerts.length === 0 ? (
                      <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-center text-muted-foreground py-8"
                      >
                        <AlertTriangle className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                        <p className="text-lg font-medium">No hay alertas activas</p>
                        <p className="text-sm">Todo está funcionando correctamente</p>
                      </motion.div>
                    ) : (
                      filteredAlerts.map((alert, index) => (
                        <motion.div
                          key={alert.id}
                          initial={{ opacity: 0, x: 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.1 }}
                        >
                          <Alert 
                            variant={getAlertVariant(alert.type)} 
                            className={`border-l-4 ${
                              alert.type === 'error' ? 'border-red-500 bg-red-50' :
                              alert.type === 'warning' ? 'border-yellow-500 bg-yellow-50' :
                              'border-green-500 bg-green-50'
                            }`}
                          >
                            <div className="flex items-start space-x-3">
                              {getAlertIcon(alert.type)}
                              <div className="flex-1 space-y-1">
                                <AlertDescription className="text-sm">
                                  <div className="font-medium text-gray-800">{alert.message}</div>
                                  <div className="text-xs text-gray-600 mt-1 bg-white/50 rounded px-2 py-1 inline-block">
                                    {alert.metric}: {alert.value} (Umbral: {alert.threshold})
                                  </div>
                                  <div className="text-xs text-gray-500 mt-1">
                                    {formatTimestamp(alert.timestamp)}
                                  </div>
                                </AlertDescription>
                              </div>
                            </div>
                          </Alert>
                        </motion.div>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2 text-lg">
                  <Settings className="h-5 w-5 text-blue-600" />
                  <span>Estado del Sistema</span>
                </CardTitle>
                <CardDescription className="text-base">
                  Información general del dashboard
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm font-medium text-gray-700">Conexión WebSocket</span>
                  <Badge variant={isConnected ? "default" : "destructive"} className="flex items-center space-x-1">
                    {isConnected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                    <span>{isConnected ? "Activa" : "Inactiva"}</span>
                  </Badge>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm font-medium text-gray-700">Métricas Recibidas</span>
                  <span className="text-sm font-mono bg-blue-100 text-blue-700 px-2 py-1 rounded">
                    {filteredMetrics.length}
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm font-medium text-gray-700">Alertas Activas</span>
                  <span className="text-sm font-mono bg-orange-100 text-orange-700 px-2 py-1 rounded">
                    {filteredAlerts.length}
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm font-medium text-gray-700">Última Actualización</span>
                  <span className="text-sm font-mono bg-green-100 text-green-700 px-2 py-1 rounded">
                    {filteredMetrics.length > 0 ? formatTimestamp(filteredMetrics[filteredMetrics.length - 1].timestamp) : 'N/A'}
                  </span>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  );
}