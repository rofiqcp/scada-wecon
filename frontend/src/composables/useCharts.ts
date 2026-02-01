// ============================================
// SCADA WECON - ECharts Composable
// Realtime Chart Management
// ============================================

import { ref, onMounted, onUnmounted, watch, type Ref, shallowRef } from 'vue';
import * as echarts from 'echarts';
import type { EChartsOption, ECharts } from 'echarts';

// ====== Chart Theme Colors ======
export const SCADA_CHART_COLORS = {
  primary: '#10C5BD',
  success: '#67C23A',
  warning: '#E6A23C',
  danger: '#F56C6C',
  info: '#409EFF',
  series: ['#10C5BD', '#67C23A', '#E6A23C', '#409EFF', '#F56C6C', '#9C27B0', '#FF5722'],
};

// ====== Base Chart Options ======
export const BASE_CHART_OPTIONS: Partial<EChartsOption> = {
  backgroundColor: 'transparent',
  textStyle: {
    fontFamily: 'Avenir, Helvetica Neue, Arial, sans-serif',
    color: '#606266',
  },
  grid: {
    left: '3%',
    right: '4%',
    bottom: '3%',
    top: '15%',
    containLabel: true,
  },
  tooltip: {
    trigger: 'axis',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderColor: '#EBEEF5',
    borderWidth: 1,
    textStyle: {
      color: '#303133',
    },
    axisPointer: {
      type: 'cross',
      label: {
        backgroundColor: '#10C5BD',
      },
    },
  },
};

// ====== Chart Hook ======
export function useECharts(
  containerRef: Ref<HTMLElement | null>,
  options?: Partial<EChartsOption>
) {
  const chartInstance = shallowRef<ECharts | null>(null);
  const isLoading = ref(false);

  function initChart(): void {
    if (!containerRef.value) return;
    
    // Dispose existing instance
    if (chartInstance.value) {
      chartInstance.value.dispose();
    }
    
    // Create new instance
    chartInstance.value = echarts.init(containerRef.value, undefined, {
      renderer: 'canvas',
    });
    
    // Set initial options
    if (options) {
      chartInstance.value.setOption({ ...BASE_CHART_OPTIONS, ...options });
    }
  }

  function setOption(option: EChartsOption, notMerge = false): void {
    if (chartInstance.value) {
      chartInstance.value.setOption(option, { notMerge });
    }
  }

  function resize(): void {
    chartInstance.value?.resize();
  }

  function showLoading(): void {
    isLoading.value = true;
    chartInstance.value?.showLoading({
      text: 'Loading...',
      color: SCADA_CHART_COLORS.primary,
      textColor: '#606266',
      maskColor: 'rgba(255, 255, 255, 0.8)',
    });
  }

  function hideLoading(): void {
    isLoading.value = false;
    chartInstance.value?.hideLoading();
  }

  function dispose(): void {
    if (chartInstance.value) {
      chartInstance.value.dispose();
      chartInstance.value = null;
    }
  }

  // Auto resize on window resize
  const handleResize = (): void => {
    resize();
  };

  onMounted(() => {
    initChart();
    window.addEventListener('resize', handleResize);
  });

  onUnmounted(() => {
    window.removeEventListener('resize', handleResize);
    dispose();
  });

  // Re-init on container change
  watch(containerRef, () => {
    initChart();
  });

  return {
    chartInstance,
    isLoading,
    initChart,
    setOption,
    resize,
    showLoading,
    hideLoading,
    dispose,
  };
}

// ====== Realtime Line Chart Hook ======
export function useRealtimeLineChart(
  containerRef: Ref<HTMLElement | null>,
  options?: {
    maxDataPoints?: number;
    updateInterval?: number;
    yAxisName?: string;
    seriesNames?: string[];
  }
) {
  const maxDataPoints = options?.maxDataPoints || 60;
  const yAxisName = options?.yAxisName || '';
  const seriesNames = options?.seriesNames || ['Value'];
  
  const { chartInstance, setOption, ...chartMethods } = useECharts(containerRef);
  
  // Data storage for each series
  const seriesData = ref<Map<string, { time: string; value: number }[]>>(new Map());
  
  // Initialize data storage
  seriesNames.forEach(name => {
    seriesData.value.set(name, []);
  });

  function initRealtimeChart(): void {
    const series = seriesNames.map((name, index) => ({
      name,
      type: 'line' as const,
      smooth: true,
      symbol: 'none',
      sampling: 'lttb',
      lineStyle: {
        width: 2,
        color: SCADA_CHART_COLORS.series[index % SCADA_CHART_COLORS.series.length],
      },
      areaStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: `${SCADA_CHART_COLORS.series[index % SCADA_CHART_COLORS.series.length]}40` },
          { offset: 1, color: `${SCADA_CHART_COLORS.series[index % SCADA_CHART_COLORS.series.length]}05` },
        ]),
      },
      data: [] as [string, number][],
    }));

    setOption({
      ...BASE_CHART_OPTIONS,
      legend: {
        show: seriesNames.length > 1,
        top: 5,
        right: 10,
        textStyle: { color: '#606266' },
      },
      xAxis: {
        type: 'time',
        splitLine: { show: false },
        axisLine: { lineStyle: { color: '#DCDFE6' } },
        axisLabel: { color: '#909399' },
      },
      yAxis: {
        type: 'value',
        name: yAxisName,
        nameTextStyle: { color: '#909399' },
        splitLine: { lineStyle: { color: '#EBEEF5', type: 'dashed' } },
        axisLine: { show: false },
        axisLabel: { color: '#909399' },
      },
      series,
    });
  }

  function addDataPoint(seriesName: string, value: number, time?: Date): void {
    const data = seriesData.value.get(seriesName);
    if (!data) return;
    
    const timestamp = time || new Date();
    const timeStr = timestamp.toISOString();
    
    data.push({ time: timeStr, value });
    
    // Remove old data points
    while (data.length > maxDataPoints) {
      data.shift();
    }
    
    updateChart();
  }

  function addMultipleDataPoints(values: { name: string; value: number }[], time?: Date): void {
    const timestamp = time || new Date();
    const timeStr = timestamp.toISOString();
    
    values.forEach(({ name, value }) => {
      const data = seriesData.value.get(name);
      if (data) {
        data.push({ time: timeStr, value });
        while (data.length > maxDataPoints) {
          data.shift();
        }
      }
    });
    
    updateChart();
  }

  function updateChart(): void {
    const series = seriesNames.map(name => {
      const data = seriesData.value.get(name) || [];
      return {
        name,
        data: data.map(d => [d.time, d.value] as [string, number]),
      };
    });
    
    setOption({ series });
  }

  function clearData(): void {
    seriesNames.forEach(name => {
      seriesData.value.set(name, []);
    });
    updateChart();
  }

  onMounted(() => {
    setTimeout(initRealtimeChart, 100);
  });

  return {
    chartInstance,
    seriesData,
    initRealtimeChart,
    addDataPoint,
    addMultipleDataPoints,
    clearData,
    ...chartMethods,
  };
}

// ====== Gauge Chart Hook ======
export function useGaugeChart(
  containerRef: Ref<HTMLElement | null>,
  options?: {
    min?: number;
    max?: number;
    unit?: string;
    title?: string;
    thresholds?: { value: number; color: string }[];
  }
) {
  const min = options?.min || 0;
  const max = options?.max || 100;
  const unit = options?.unit || '';
  const title = options?.title || '';
  const thresholds = options?.thresholds || [
    { value: 30, color: '#67C23A' },
    { value: 70, color: '#E6A23C' },
    { value: 100, color: '#F56C6C' },
  ];

  const { chartInstance, setOption, ...chartMethods } = useECharts(containerRef);
  const currentValue = ref(0);

  function initGaugeChart(): void {
    const axisLine = {
      lineStyle: {
        width: 20,
        color: thresholds.map((t, i) => {
          const prevValue = i === 0 ? min : thresholds[i - 1].value;
          return [(t.value - min) / (max - min), t.color] as [number, string];
        }),
      },
    };

    setOption({
      series: [
        {
          type: 'gauge',
          min,
          max,
          splitNumber: 10,
          axisLine,
          pointer: {
            itemStyle: {
              color: 'auto',
            },
          },
          axisTick: {
            distance: -20,
            length: 8,
            lineStyle: {
              color: '#fff',
              width: 2,
            },
          },
          splitLine: {
            distance: -25,
            length: 20,
            lineStyle: {
              color: '#fff',
              width: 4,
            },
          },
          axisLabel: {
            color: '#909399',
            distance: 30,
            fontSize: 12,
          },
          detail: {
            valueAnimation: true,
            formatter: `{value}${unit}`,
            color: 'inherit',
            fontSize: 24,
            fontWeight: 'bold',
          },
          title: {
            show: !!title,
            offsetCenter: [0, '70%'],
            fontSize: 14,
            color: '#606266',
          },
          data: [{ value: currentValue.value, name: title }],
        },
      ],
    });
  }

  function setValue(value: number): void {
    currentValue.value = Math.max(min, Math.min(max, value));
    setOption({
      series: [{ data: [{ value: currentValue.value, name: title }] }],
    });
  }

  onMounted(() => {
    setTimeout(initGaugeChart, 100);
  });

  return {
    chartInstance,
    currentValue,
    initGaugeChart,
    setValue,
    ...chartMethods,
  };
}

// ====== Pie/Donut Chart Hook ======
export function usePieChart(
  containerRef: Ref<HTMLElement | null>,
  options?: {
    isDonut?: boolean;
    title?: string;
  }
) {
  const isDonut = options?.isDonut ?? true;
  const title = options?.title || '';

  const { chartInstance, setOption, ...chartMethods } = useECharts(containerRef);

  function initPieChart(data: { name: string; value: number; color?: string }[]): void {
    setOption({
      ...BASE_CHART_OPTIONS,
      title: title ? {
        text: title,
        left: 'center',
        textStyle: { fontSize: 14, color: '#303133' },
      } : undefined,
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c} ({d}%)',
      },
      legend: {
        orient: 'vertical',
        right: 10,
        top: 'center',
        textStyle: { color: '#606266' },
      },
      series: [
        {
          type: 'pie',
          radius: isDonut ? ['40%', '70%'] : '70%',
          center: ['40%', '50%'],
          avoidLabelOverlap: false,
          itemStyle: {
            borderRadius: isDonut ? 6 : 0,
            borderColor: '#fff',
            borderWidth: 2,
          },
          label: {
            show: false,
          },
          emphasis: {
            label: {
              show: true,
              fontSize: 14,
              fontWeight: 'bold',
            },
          },
          data: data.map((d, i) => ({
            ...d,
            itemStyle: d.color ? { color: d.color } : { color: SCADA_CHART_COLORS.series[i % SCADA_CHART_COLORS.series.length] },
          })),
        },
      ],
    });
  }

  function updateData(data: { name: string; value: number; color?: string }[]): void {
    setOption({
      series: [{
        data: data.map((d, i) => ({
          ...d,
          itemStyle: d.color ? { color: d.color } : { color: SCADA_CHART_COLORS.series[i % SCADA_CHART_COLORS.series.length] },
        })),
      }],
    });
  }

  return {
    chartInstance,
    initPieChart,
    updateData,
    ...chartMethods,
  };
}

export default {
  SCADA_CHART_COLORS,
  BASE_CHART_OPTIONS,
  useECharts,
  useRealtimeLineChart,
  useGaugeChart,
  usePieChart,
};
