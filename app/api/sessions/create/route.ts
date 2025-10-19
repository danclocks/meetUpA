// app/api/sessions/create/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Create service role client
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

interface CreateSessionRequest {
  title: string;
  description?: string;
  location?: string;
  latitude?: number;
  longitude?: number;
  maxMembers?: number;
}

export async function POST(request: NextRequest) {
  try {
    // Get access token from cookies (same as auth/session endpoint)
    const accessToken = request.cookies.get('sb-access-token')?.value;

    if (!accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Verify user with token
    const { data: { user }, error: userError } = await supabaseAdmin.auth.getUser(accessToken);

    if (userError || !user) {
      console.error('Auth error:', userError?.message);
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user is a team lead
    const { data: roleData } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'team_lead')
      .single();

    if (!roleData) {
      return NextResponse.json(
        { error: 'Only team leads can create sessions' },
        { status: 403 }
      );
    }

    const body: CreateSessionRequest = await request.json();

    // Validate required fields
    if (!body.title) {
      return NextResponse.json(
        { error: 'Session title is required' },
        { status: 400 }
      );
    }

    // Create session
    const { data: session, error: sessionError } = await supabaseAdmin
      .from('sessions')
      .insert({
        team_lead_id: user.id,
        title: body.title,
        description: body.description || null,
        location: body.location || null,
        latitude: body.latitude || null,
        longitude: body.longitude || null,
        max_members: body.maxMembers || 50,
        is_active: true,
      })
      .select()
      .single();

    if (sessionError) {
      console.error('Session creation error:', sessionError);
      return NextResponse.json(
        { error: 'Failed to create session' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { 
        success: true, 
        session,
        message: 'Session created successfully'
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Error creating session:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}