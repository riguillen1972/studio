import { NextRequest, NextResponse } from 'next/server';
import { stripe, tierForPriceId, billingPlanForPriceId } from '@/lib/stripe';
import { createClient } from '@supabase/supabase-js';

// Use service role key for admin operations (webhook runs without user context)
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get('stripe-signature');

  if (!signature) {
    return NextResponse.json({ error: 'Missing stripe-signature header' }, { status: 400 });
  }

  let event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('Webhook signature verification failed:', message);
    return NextResponse.json({ error: `Webhook Error: ${message}` }, { status: 400 });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        const userId = session.metadata?.user_id;
        const tier = session.metadata?.tier;

        if (userId && tier) {
          // Update the user's tier and store stripe customer ID (Standard Subscription Upgrade)
          await supabaseAdmin
            .from('profiles')
            .update({
              tier,
              billing_plan: billingPlanForPriceId(session.metadata?.price_id),
              stripe_customer_id: session.customer as string,
              stripe_subscription_id: session.subscription as string,
            })
            .eq('id', userId);

          console.log(`✅ User ${userId} upgraded to ${tier}`);
        } else if (userId && session.metadata?.type === 'session_overage') {
          // It's a one-off payment for an extra AI Teacher Session
          const currentMonth = new Date().toISOString().slice(0, 7) + '-01'; // YYYY-MM-01
          
          // Use Postgres ON CONFLICT to increment the overage sessions
          const { error } = await supabaseAdmin.rpc('increment_overage_sessions', {
            p_teacher_id: userId,
            p_billing_period: currentMonth
          });

          // Fallback if RPC doesn't exist yet: just insert/update manually
          if (error) {
            console.log("RPC increment_overage_sessions not found, performing manual update");
            const { data: countData } = await supabaseAdmin
              .from('monthly_session_counts')
              .select('overage_sessions')
              .eq('teacher_id', userId)
              .eq('billing_period', currentMonth)
              .single();
            
            if (countData) {
              await supabaseAdmin
                .from('monthly_session_counts')
                .update({ overage_sessions: (countData.overage_sessions || 0) + 1 })
                .eq('teacher_id', userId)
                .eq('billing_period', currentMonth);
            } else {
              await supabaseAdmin
                .from('monthly_session_counts')
                .insert({
                  teacher_id: userId,
                  billing_period: currentMonth,
                  session_count: 0,
                  overage_sessions: 1
                });
            }
          }
          console.log(`✅ User ${userId} purchased an overage session.`);
        }
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object;
        const customerId = subscription.customer as string;

        // Find user by stripe_customer_id
        const { data: profile } = await supabaseAdmin
          .from('profiles')
          .select('id')
          .eq('stripe_customer_id', customerId)
          .single();

        if (profile) {
          // Determine tier from the price ID
          const priceId = subscription.items.data[0]?.price?.id;
          const newTier = tierForPriceId(priceId);

          // If subscription is active or trialing, set the tier; otherwise downgrade
          if (subscription.status === 'active' || subscription.status === 'trialing') {
            await supabaseAdmin
              .from('profiles')
              .update({ tier: newTier, billing_plan: billingPlanForPriceId(priceId), stripe_subscription_id: subscription.id })
              .eq('id', profile.id);
            console.log(`✅ User ${profile.id} subscription updated to ${newTier}`);
          } else if (['canceled', 'unpaid', 'incomplete_expired'].includes(subscription.status)) {
            // Payment failed for good (or the subscription ended without a delete event): back to free
            await supabaseAdmin
              .from('profiles')
              .update({ tier: 'free', billing_plan: null })
              .eq('id', profile.id);
            console.log(`✅ User ${profile.id} downgraded to free (subscription ${subscription.status})`);
          }
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object;
        const customerId = subscription.customer as string;

        // Find user and downgrade to free
        const { data: profile } = await supabaseAdmin
          .from('profiles')
          .select('id')
          .eq('stripe_customer_id', customerId)
          .single();

        if (profile) {
          await supabaseAdmin
            .from('profiles')
            .update({ tier: 'free', billing_plan: null, stripe_subscription_id: null })
            .eq('id', profile.id);
          console.log(`✅ User ${profile.id} downgraded to free (subscription cancelled)`);
        }
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }
  } catch (error) {
    console.error('Error processing webhook:', error);
    return NextResponse.json({ error: 'Webhook handler failed' }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
