// app/api/sessions/join/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

interface JoinSessionRequest {
  passkey: string;
}

export async function POST(request: NextRequest) {
  try {
    const accessToken = request.cookies.get('sb-access-token')?.value;

    if (!accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: { user }, error } = await supabaseAdmin.auth.getUser(accessToken);

    if (error || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body: JoinSessionRequest = await request.json();

    if (!body.passkey) {
      return NextResponse.json(
        { error: 'Passkey is required' },
        { status: 400 }
      );
    }

    const normalizedPasskey = body.passkey.replace(/[-\s]/g, '').toUpperCase();

    const { data: passkeyData, error: passkeyError } = await supabaseAdmin
      .from('session_passkeys')
      .select('id, session_id, max_uses, current_uses, expires_at, is_active')
      .eq('passkey', normalizedPasskey)
      .single();

    if (passkeyError || !passkeyData) {
      return NextResponse.json(
        { error: 'Invalid passkey' },
        { status: 400 }
      );
    }

    if (!passkeyData.is_active) {
      return NextResponse.json(
        { error: 'This passkey is no longer active' },
        { status: 400 }
      );
    }

    if (passkeyData.expires_at && new Date(passkeyData.expires_at) < new Date()) {
      return NextResponse.json(
        { error: 'This passkey has expired' },
        { status: 400 }
      );
    }

    if (
      passkeyData.max_uses &&
      passkeyData.current_uses >= passkeyData.max_uses
    ) {
      return NextResponse.json(
        { error: 'This passkey has reached its usage limit' },
        { status: 400 }
      );
    }

    const { data: existingMember } = await supabaseAdmin
      .from('session_members')
      .select('id')
      .eq('session_id', passkeyData.session_id)
      .eq('user_id', user.id)
      .single();

    if (existingMember) {
      return NextResponse.json(
        { error: 'You are already a member of this session' },
        { status: 400 }
      );
    }

    const { data: sessionMember, error: memberError } = await supabaseAdmin
      .from('session_members')
      .insert({
        session_id: passkeyData.session_id,
        user_id: user.id,
        passkey_id: passkeyData.id,
        is_active: true,
      })
      .select()
      .single();

    if (memberError) {
      console.error('Error joining session:', memberError);
      return NextResponse.json(
        { error: 'Failed to join session' },
        { status: 500 }
      );
    }

    await supabaseAdmin
      .from('session_passkeys')
      .update({ current_uses: passkeyData.current_uses + 1 })
      .eq('id', passkeyData.id);

    const { data: session } = await supabaseAdmin
      .from('sessions')
      .select('*')
      .eq('id', passkeyData.session_id)
      .single();

    return NextResponse.json(
      {
        success: true,
        message: 'Successfully joined session',
        session,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Error joining session:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}