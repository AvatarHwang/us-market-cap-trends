// test.js
const assert = require('assert');
const { convertDataToCSV } = require('./utils.js');

function runTests() {
    console.log("Running Unit Tests for convertDataToCSV...");
    
    const mockData = [
        { date: '2023-01', displayDate: "Jan '23", AAPL: 2000, MSFT: 1900 },
        { date: '2023-02', displayDate: "Feb '23", AAPL: 2100, MSFT: 1950 }
    ];
    
    const mockMetrics = {
        marketCap: { suffix: '' },
        revenue: { suffix: '_revenue' }
    };
    
    try {
        const csvOutput = convertDataToCSV(mockData, mockMetrics, 'marketCap');
        
        // Test 1: Contains headers
        assert.ok(csvOutput.includes('date,displayDate,AAPL,MSFT'), 'Headers are incorrect');
        
        // Test 2: Contains data
        assert.ok(csvOutput.includes('"2023-01","Jan \'23","2000","1900"'), 'First row data is incorrect');
        assert.ok(csvOutput.includes('"2023-02","Feb \'23","2100","1950"'), 'Second row data is incorrect');
        
        // Test 3: Empty data test
        const emptyOutput = convertDataToCSV([], mockMetrics, 'marketCap');
        assert.strictEqual(emptyOutput, "", 'Empty data should return empty string');
        
        console.log("✅ All tests passed successfully!");
    } catch (error) {
        console.error("❌ Test Failed:", error.message);
        process.exit(1);
    }
}

runTests();
