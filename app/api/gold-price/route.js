import { NextResponse } from 'next/server';

export async function GET() {
    try {
        const response = await fetch('https://data-asg.goldprice.org/dbXRates/USD', {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            }
        });

        if (!response.ok) {
            throw new Error(`Upstream API responded with ${response.status}`);
        }

        const data = await response.json();
        return NextResponse.json(data);
    } catch (error) {
        console.error('Gold Price Proxy Error:', error);
        return NextResponse.json({ error: 'Failed to fetch gold price' }, { status: 500 });
    }
}
