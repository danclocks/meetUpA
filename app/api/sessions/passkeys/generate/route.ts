// app/api/sessions/passkeys/generate/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

interface GeneratePasskeyRequest {
  sessionId: string;
  maxUses?: number;
  expiresInHours?: number;
}

function generateUniquePasskey(): string {
  return crypto
    .randomBytes(9)
    .toString('hex')
    .toUpperCase()
    .replace(/(.{4})/g, '$1-')
    .slice(0, -1);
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

    const body: GeneratePasskeyRequest = await request.json();

    if (!body.sessionId) {
      return NextResponse.json(
        { error: 'Session ID is required' },
        { status: 400 }
      );
    }

    const { data: session, error: sessionError } = await supabaseAdmin
      .from('sessions')
      .select('team_lead_id')
      .eq('id', body.sessionId)
      .single();

    if (sessionError || !session) {
      return NextResponse.json(
        { error: 'Session not found' },
        { status: 404 }
      );
    }

    if (session.team_lead_id !== user.id) {
      return NextResponse.json(
        { error: 'Only the session creator can generate passkeys' },
        { status: 403 }
      );
    }

    // Generate passkey with dashes for display
    const passkeyWithDashes = generateUniquePasskey();
    // Store without dashes to match the join search logic
    const passkey = passkeyWithDashes.replace(/[-\s]/g, '');
    
    const expiresAt = body.expiresInHours
      ? new Date(Date.now() + body.expiresInHours * 60 * 60 * 1000)
      : null;

    const { data: newPasskey, error: passkeyError } = await supabaseAdmin
      .from('session_passkeys')
      .insert({
        session_id: body.sessionId,
        passkey: passkey,  // Store without dashes
        max_uses: body.maxUses || null,
        expires_at: expiresAt,
        is_active: true,
        current_uses: 0,
      })
      .select()
      .single();

    if (passkeyError) {
      console.error('Passkey generation error:', passkeyError);
      return NextResponse.json(
        { error: 'Failed to generate passkey' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        passkey: newPasskey,
        displayPasskey: passkeyWithDashes,  // Display WITH dashes
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Error generating passkey:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}