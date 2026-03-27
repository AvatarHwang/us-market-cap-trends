// utils.js

function convertDataToCSV(data, metricsObj, selectedMetric) {
    if (!data || !data.length) return "";
    
    const suffix = metricsObj[selectedMetric]?.suffix || '';
    const headers = ['date', 'displayDate'];
    
    // Get stock symbols from the first data point
    const firstRow = data[0];
    for (let key in firstRow) {
        if (key !== 'date' && key !== 'displayDate' && key.endsWith(suffix) && !key.includes('_scaled')) {
            headers.push(key);
        }
    }
    
    const csvRows = [];
    csvRows.push(headers.join(','));
    
    for (const row of data) {
        const values = headers.map(header => {
            const val = row[header];
            return val !== undefined ? `"${val}"` : '""';
        });
        csvRows.push(values.join(','));
    }
    
    return csvRows.join('\n');
}

// Export for Node.js testing, otherwise attach to window for browser
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { convertDataToCSV };
} else {
    window.convertDataToCSV = convertDataToCSV;
}
