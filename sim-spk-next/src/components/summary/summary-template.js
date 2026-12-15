import { createSummaryModel } from './summary-template-model.js';
import { renderSummaryHead } from './summary-head.js';
import { renderSummaryControls } from './summary-controls.js';
import { renderActivityMatrix } from './summary-matrix.js';
import { renderOpenDetails } from './summary-details.js';
import { renderSummaryCharts } from './summary-charts.js';

export function summary(ctx) {
  const model = createSummaryModel(ctx);
  return renderSummaryHead(model) + renderSummaryControls(model) + renderActivityMatrix(model) + renderOpenDetails(model) + renderSummaryCharts(model);
}