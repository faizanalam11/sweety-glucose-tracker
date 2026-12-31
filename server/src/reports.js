export function summarizeReadings(readings) {
  if (!readings.length) {
    return {
      count: 0,
      average: null,
      highest: null,
      lowest: null,
      empty: true,
    };
  }

  const values = readings.map((row) => row.value);
  const sum = values.reduce((total, value) => total + value, 0);
  const average = Math.round((sum / values.length) * 10) / 10;

  return {
    count: values.length,
    average,
    highest: Math.max(...values),
    lowest: Math.min(...values),
    empty: false,
  };
}
