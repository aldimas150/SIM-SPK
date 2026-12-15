import assert from 'node:assert/strict';
import test from 'node:test';
import {findImportForPeriod} from '../src/lib/server/services/summary.js';

const imports=[
  {id:4,report_year:2027,report_month:1},
  {id:3,report_year:2026,report_month:12},
  {id:2,report_year:2026,report_month:11},
];

test('period lookup matches both year and month across year boundaries',()=>{
  assert.equal(findImportForPeriod(imports,2026,12)?.id,3);
  assert.equal(findImportForPeriod(imports,2027,1)?.id,4);
});

test('period lookup returns no match instead of falling back to another import',()=>{
  assert.equal(findImportForPeriod(imports,2026,10),null);
});
