import { NextResponse } from 'next/server';
import nacl from 'tweetnacl';

export async function GET() {
  const apiKey = process.env.ROBINHOOD_API_KEY;
  const privateKeyBase64 = process.env.ROBINHOOD_PRIVATE_KEY;

  if (!apiKey || !privateKeyBase64) {
    return NextResponse.json({ error: 'Missing API keys' }, { status: 500 });
  }

  try {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const method = 'GET';
    const path = '/api/v1/crypto/marketdata/best_bid_ask/?symbol=BTC-USD';
    const body = ''; 

    const message = `${apiKey}${timestamp}${path}${method}${body}`;
    const messageBuffer = Buffer.from(message, 'utf-8');

    const privateKeyBuffer = Buffer.from(privateKeyBase64, 'base64');
    const signatureBuffer = nacl.sign.detached(messageBuffer, privateKeyBuffer);
    const signatureBase64 = Buffer.from(signatureBuffer).toString('base64');

    const response = await fetch(`https://trading.robinhood.com${path}`, {
      method: 'GET',
      headers: {
        'x-api-key': apiKey,
        'x-signature': signatureBase64,
        'x-timestamp': timestamp,
      },
    });

    // This grabs the exact error message Robinhood is sending back
    const responseText = await response.text();
    
    if (!response.ok) {
      return NextResponse.json({ 
        error: 'Robinhood rejected the request', 
        statusCode: response.status, 
        details: responseText 
      }, { status: response.status });
    }

    return NextResponse.json(JSON.parse(responseText));

  } catch (error: any) {
    return NextResponse.json({ error: 'System crashed', details: error.message }, { status: 500 });
  }
}
