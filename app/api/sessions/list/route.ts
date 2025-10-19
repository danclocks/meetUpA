// app/api/sessions/list/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

export async function GET(request: NextRequest) {
  try {
    const accessToken = request.cookies.get('sb-access-token')?.value;

    if (!accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: { user }, error } = await supabaseAdmin.auth.getUser(accessToken);

    if (error || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get sessions created by user
    const { data: createdSessions, error: createdError } = await supabaseAdmin
      .from('sessions')
      .select(`
        id,
        title,
        description,
        location,
        latitude,
        longitude,
        max_members,
        is_active,
        created_at,
        updated_at,
        team_lead_id,
        session_members (
          id,
          user_id,
          is_active
        ),
        session_passkeys (
          id,
          passkey,
          is_active,
          current_uses,
          max_uses,
          expires_at
        )
      `)
      .eq('team_lead_id', user.id)
      .eq('is_active', true);

    // Get sessions user is a member of
    const { data: memberSessions, error: memberError } = await supabaseAdmin
      .from('session_members')
      .select(`
        session_id,
        sessions (
          id,
          title,
          description,
          location,
          latitude,
          longitude,
          max_members,
          is_active,
          created_at,
          updated_at,
          team_lead_id,
          session_members (
            id,
            user_id,
            is_active
          )
        )
      `)
      .eq('user_id', user.id)
      .eq('is_active', true);

    const sessionsMap = new Map();

    if (createdSessions) {
      createdSessions.forEach((session: any) => {
        sessionsMap.set(session.id, {
          ...session,
          isCreator: true,
          memberCount: session.session_members?.length || 0,
          passkeys: session.session_passkeys || [],
        });
      });
    }

    if (memberSessions) {
      memberSessions.forEach((member: any) => {
        if (member.sessions && !sessionsMap.has(member.sessions.id)) {
          sessionsMap.set(member.sessions.id, {
            ...member.sessions,
            isCreator: false,
            memberCount: member.sessions.session_members?.length || 0,
          });
        }
      });
    }

    const sessions = Array.from(sessionsMap.values());

    return NextResponse.json(
      {
        success: true,
        sessions,
        totalCount: sessions.length,
        createdCount: createdSessions?.length || 0,
        memberCount: memberSessions?.length || 0,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Error fetching sessions:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}