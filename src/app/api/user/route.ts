import { NextRequest, NextResponse } from 'next/server';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { stripe } from '@/lib/stripe';

export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json({ error: 'Server misconfiguration' }, { status: 500 });
    }
    const supabaseAdmin = createSupabaseClient(supabaseUrl, supabaseKey);

    // Cancel any paid subscription first, so a deleted account is never billed again
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('stripe_subscription_id')
      .eq('id', user.id)
      .maybeSingle();
    if (profile?.stripe_subscription_id) {
      try {
        await stripe.subscriptions.cancel(profile.stripe_subscription_id);
      } catch (e) {
        // Already cancelled or not found in this Stripe mode is fine; anything else stops the delete
        const code = (e as { code?: string; statusCode?: number });
        if (code.code !== 'resource_missing' && code.statusCode !== 404) {
          console.error('Cancelling subscription before account deletion failed:', e);
          return NextResponse.json({ error: "We couldn't cancel your subscription, so your account wasn't deleted. Please try again or contact support." }, { status: 500 });
        }
      }
    }

    // Notices to teachers ("Maria joined your class") keep the student's name even after the account
    // is gone, so they're removed first
    const { error: noticeError } = await supabaseAdmin.from('teacher_notifications').delete().eq('student_id', user.id);
    if (noticeError) {
      console.error('Removing notifications before account deletion failed:', noticeError);
      return NextResponse.json({ error: 'Failed to delete account' }, { status: 500 });
    }

    // Delete user using the admin client. This automatically triggers cascading deletes 
    // for all tables that have foreign keys referencing auth.users with ON DELETE CASCADE.
    const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(user.id);
    
    if (deleteError) {
      console.error('Failed to delete user:', deleteError);
      return NextResponse.json({ error: 'Failed to delete account' }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Account deletion error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
