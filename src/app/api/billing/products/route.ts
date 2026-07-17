import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { validateOrigin } from '@/lib/api-utils';
import { withSecurityHeaders } from '@/lib/security-headers';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    // Origin validation to prevent abuse/scraping
    if (!validateOrigin(request)) {
      return withSecurityHeaders(NextResponse.json({ error: 'Forbidden' }, { status: 403 }));
    }
    const products = await stripe.products.list({
      active: true,
      expand: ['data.default_price'],
    });

    const prices = await stripe.prices.list({
      active: true,
      expand: ['data.product'],
    });

    const formattedProducts = products.data.map(product => {
      const productPrices = prices.data.filter(p => 
        (typeof p.product === 'string' ? p.product : p.product.id) === product.id
      );

      return {
        id: product.id,
        name: product.name,
        description: product.description,
        metadata: product.metadata,
        prices: productPrices.map(price => ({
          id: price.id,
          unit_amount: price.unit_amount,
          currency: price.currency,
          type: price.type,
          recurring: price.recurring,
          metadata: price.metadata,
        })),
      };
    });

    return withSecurityHeaders(NextResponse.json({ products: formattedProducts }));
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.warn('Failed to fetch Stripe products (using mock data fallback):', message);
    
    // Fallback to mock products if API key is invalid or network fails
    const mockProducts = [
      {
        id: 'prod_mock_starter',
        name: 'Starter Tier',
        description: 'For small clinics starting with AI diagnostics.',
        metadata: { credits: '100' },
        prices: [
          {
            id: 'price_mock_starter',
            unit_amount: 2900,
            currency: 'usd',
            type: 'recurring',
            recurring: { interval: 'month' },
            metadata: {},
          }
        ]
      },
      {
        id: 'prod_mock_pro',
        name: 'Pro Tier',
        description: 'For busy clinics requiring higher volume and priority support.',
        metadata: { credits: '500' },
        prices: [
          {
            id: 'price_mock_pro',
            unit_amount: 9900,
            currency: 'usd',
            type: 'recurring',
            recurring: { interval: 'month' },
            metadata: {},
          }
        ]
      }
    ];

    return withSecurityHeaders(NextResponse.json({ products: mockProducts }));
  }
}
