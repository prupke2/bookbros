import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { ResponsiveScatterPlot, type ScatterPlotNodeData } from '@nivo/scatterplot';
import './ScatterPlotChart.scss';
import ChartTooltip from './ChartTooltip/ChartTooltip';
import { getLegends, type ScatterPointDatum, type ScatterSeries } from '../utils';

interface ScatterPlotChartProps {
  data: ScatterSeries[];
  mean: string;
}

interface TooltipOverlayHandle {
  show: (
    node: ScatterPlotNodeData<ScatterPointDatum>,
    clientX: number,
    clientY: number,
  ) => void;
  hide: () => void;
}

const TOOLTIP_PADDING = 10;
const TOOLTIP_OFFSET = 14;
const NAVBAR_SAFE_TOP = 58;

const renderEmptyTooltip = () => null;

const ScatterPlotTooltipOverlay = forwardRef<TooltipOverlayHandle>((_, ref) => {
  const [activeNode, setActiveNode] =
    useState<ScatterPlotNodeData<ScatterPointDatum> | null>(null);
  const portalRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const updatePosition = useCallback(() => {
    const el = portalRef.current;
    if (!el) return;
    const width = el.offsetWidth;
    const height = el.offsetHeight;
    if (width === 0 || height === 0) return;

    const { x, y } = pointerRef.current;
    const maxLeft = Math.max(TOOLTIP_PADDING, window.innerWidth - width - TOOLTIP_PADDING);
    const left = Math.max(TOOLTIP_PADDING, Math.min(maxLeft, x - width / 2));

    let top = y - height - TOOLTIP_OFFSET;
    if (top < NAVBAR_SAFE_TOP) {
      top = y + TOOLTIP_OFFSET;
    }
    const maxTop = Math.max(TOOLTIP_PADDING, window.innerHeight - height - TOOLTIP_PADDING);
    top = Math.max(TOOLTIP_PADDING, Math.min(maxTop, top));

    el.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`;
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      show: (node, clientX, clientY) => {
        pointerRef.current = { x: clientX, y: clientY };
        if (portalRef.current) {
          updatePosition();
        }
        setActiveNode((prev) =>
          prev &&
          prev.id === node.id &&
          prev.data.firestoreBookId === node.data.firestoreBookId
            ? prev
            : node,
        );
      },
      hide: () => {
        setActiveNode(null);
      },
    }),
    [updatePosition],
  );

  useLayoutEffect(() => {
    if (activeNode) {
      updatePosition();
    }
  }, [activeNode, updatePosition]);

  useEffect(() => {
    if (!activeNode) return;
    const handleDismiss = () => setActiveNode(null);
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target?.closest('.scatterplot-chart-wrapper')) {
        setActiveNode(null);
      }
    };
    window.addEventListener('scroll', handleDismiss, { passive: true, capture: true });
    window.addEventListener('resize', handleDismiss, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleDismiss, true);
      window.removeEventListener('resize', handleDismiss);
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [activeNode]);

  if (!activeNode || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <div ref={portalRef} className="scatterplot-tooltip-portal">
      <ChartTooltip slice={activeNode} />
    </div>,
    document.body,
  );
});

ScatterPlotTooltipOverlay.displayName = 'ScatterPlotTooltipOverlay';

const ScatterPlotChart: React.FC<ScatterPlotChartProps> = ({ data, mean }) => {
  const meanNumeric = parseFloat(mean) || 0;
  const tooltipRef = useRef<TooltipOverlayHandle | null>(null);
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 800 : false,
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 800px)');
    const handleChange = () => setIsMobile(mq.matches);
    handleChange();
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const legends = useMemo(() => getLegends(data, isMobile), [data, isMobile]);
  const chartMargin = useMemo(
    () => ({
      top: isMobile ? 64 : 70,
      right: isMobile ? 18 : 80,
      bottom: isMobile ? 64 : 70,
      left: isMobile ? 46 : 80,
    }),
    [isMobile],
  );
  const legendOffset = isMobile ? -34 : -50;

  const handleNodePointer = useCallback(
    (node: ScatterPlotNodeData<ScatterPointDatum>, event: React.MouseEvent<unknown>) => {
      tooltipRef.current?.show(node, event.clientX, event.clientY);
    },
    [],
  );

  const handleNodeLeave = useCallback(() => {
    tooltipRef.current?.hide();
  }, []);

  return (
    <div className="scatterplot-chart-wrapper" onMouseLeave={handleNodeLeave}>
      <div className="scatterplot-chart-canvas">
        <ResponsiveScatterPlot<ScatterPointDatum>
          data={data}
          margin={chartMargin}
          nodeSize={isMobile ? 13 : 18}
          colors={{ scheme: 'set1' }}
          animate={true}
          useMesh={true}
          xScale={{
            type: 'time',
            format: '%Y-%m-%d',
            precision: 'month',
            useUTC: false,
          }}
          xFormat="time:%b %Y"
          yScale={{ type: 'linear', min: 0, max: 10 }}
          yFormat=">-.2f"
          blendMode="multiply"
          axisRight={null}
          axisLeft={{
            legend: 'Rating',
            legendPosition: 'middle',
            legendOffset,
          }}
          axisBottom={{
            format: '%b %Y',
            tickSize: 5,
            tickPadding: 5,
            tickRotation: -45,
            tickValues: isMobile ? 5 : undefined,
          }}
          markers={[
            {
              axis: 'y',
              value: meanNumeric,
              lineStyle: {
                stroke: 'rgba(0, 0, 0, 0.3)',
                strokeWidth: 1,
                strokeDasharray: '10',
              },
              legend: `Mean: ${mean}`,
              legendPosition: 'top-right',
              legendOrientation: 'horizontal',
              textStyle: { fontSize: 12 },
            },
          ]}
          legends={legends}
          tooltip={renderEmptyTooltip}
          onMouseEnter={handleNodePointer}
          onMouseMove={handleNodePointer}
          onMouseLeave={handleNodeLeave}
          onClick={handleNodePointer}
        />
      </div>
      <ScatterPlotTooltipOverlay ref={tooltipRef} />
    </div>
  );
};

export default ScatterPlotChart;
