import React from 'react';
import { ResponsiveScatterPlot, type ScatterPlotNodeData } from '@nivo/scatterplot';
import './ScatterPlotChart.scss';
import ChartTooltip from './ChartTooltip/ChartTooltip';
import { getLegends, mobileUser, type ScatterPointDatum, type ScatterSeries } from '../utils';

interface ScatterPlotChartProps {
  data: ScatterSeries[];
  mean: string;
}

const sideMargin = mobileUser ? 40 : 80;
const legendOffset = mobileUser ? -25 : -50;

const ScatterPlotChart: React.FC<ScatterPlotChartProps> = ({ data, mean }) => {
  const meanNumeric = parseFloat(mean) || 0;

  return (
    <div className="scatterplot-chart-wrapper">
      <div className="scatterplot-chart-canvas">
        <ResponsiveScatterPlot<ScatterPointDatum>
          data={data}
          margin={{ top: 70, right: sideMargin, bottom: 70, left: sideMargin }}
          nodeSize={18}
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
          legends={getLegends(data)}
          tooltip={({ node }: { node: ScatterPlotNodeData<ScatterPointDatum> }) => (
            <ChartTooltip slice={node} />
          )}
        />
      </div>
    </div>
  );
};

export default ScatterPlotChart;
