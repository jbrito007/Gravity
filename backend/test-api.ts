async function main() {
    try {
        console.log('Logging in...');
        const loginRes = await fetch('http://localhost:3000/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: 'admin',
                password: 'admin123'
            })
        });

        if (!loginRes.ok) {
            throw new Error(`Login failed: ${loginRes.status} ${loginRes.statusText}`);
        }

        const loginData = await loginRes.json();
        const token = loginData.access_token;
        console.log('Got token:', token.substring(0, 20) + '...');

        console.log('Fetching Sales Chart...');
        const chartRes = await fetch('http://localhost:3000/reports/sales-chart?startDate=2026-02-01T00:00:00.000Z&endDate=2026-02-28T23:59:59.999Z', {
            headers: { Authorization: `Bearer ${token}` }
        });

        if (!chartRes.ok) {
            throw new Error(`Chart fetch failed: ${chartRes.status}`);
        }

        const chartData = await chartRes.json();
        console.log('Sales Chart Data:', JSON.stringify(chartData, null, 2));

        console.log('Fetching Top Products...');
        const topRes = await fetch('http://localhost:3000/reports/top-products?startDate=2026-02-01T00:00:00.000Z&endDate=2026-02-28T23:59:59.999Z', {
            headers: { Authorization: `Bearer ${token}` }
        });

        const topData = await topRes.json();
        console.log('Top Products Data:', JSON.stringify(topData, null, 2));

    } catch (error) {
        console.error('Error:', error);
    }
}

main();
