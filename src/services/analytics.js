// BigQuery analytics service via quick.dw

export async function requestBQPermissions() {
  if (typeof quick === 'undefined' || !quick.auth) throw new Error('Analytics requires Quick platform');
  return quick.auth.requestScopes(['https://www.googleapis.com/auth/bigquery']);
}

export async function queryBQ(sql, params, opts = {}) {
  if (typeof quick === 'undefined' || !quick.dw) throw new Error('Analytics requires Quick platform');
  return quick.dw.querySync(sql, params, { timeoutMs: 60000, maxResults: 1000, ...opts });
}

// Pre-built queries
export async function getHiringFunnel(dateRange) {
  // This would be customized per org's BQ schema
  return queryBQ(`
    SELECT stage, COUNT(*) as count
    FROM \`dataset.candidates\`
    WHERE created_at >= @start_date
    GROUP BY stage
    ORDER BY CASE stage
      WHEN 'Sourced' THEN 1
      WHEN 'Contacted' THEN 2
      WHEN 'Screening' THEN 3
      WHEN 'Interview' THEN 4
      WHEN 'Offer' THEN 5
      WHEN 'Hired' THEN 6
    END
  `, { name: 'start_date', value: dateRange || '2025-01-01' });
}

export async function getActivityOverTime() {
  return queryBQ(`
    SELECT DATE(timestamp) as date, action, COUNT(*) as count
    FROM \`dataset.activity_log\`
    WHERE timestamp >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 30 DAY)
    GROUP BY date, action
    ORDER BY date
  `);
}
