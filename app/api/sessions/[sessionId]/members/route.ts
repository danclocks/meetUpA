// app/api/sessions/[sessionId]/members/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

export async function GET(
  request: NextRequest,
  { params }: { params: { sessionId: string } }
) {
  try {
    const accessToken = request.cookies.get('sb-access-token')?.value;

    if (!accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: { user }, error } = await supabaseAdmin.auth.getUser(accessToken);

    if (error || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const sessionId = params.sessionId;

    // Verify user has access to this session
    const { data: sessionAccess } = await supabaseAdmin
      .from('sessions')
      .select('id')
      .eq('id', sessionId)
      .or(`team_lead_id.eq.${user.id},id.in.(
        select session_id from session_members 
        where user_id = '${user.id}' and is_active = true
      )`)
      .single();

    if (!sessionAccess) {
      return NextResponse.json(
        { error: 'You do not have access to this session' },
        { status: 403 }
      );
    }

    // Get all active members with their profile info
    const { data: members, error: membersError } = await supabaseAdmin
      .from('session_members')
      .select(`
        id,
        user_id,
        joined_at,
        profiles (
          id,
          username,
          full_name,
          bio,
          age,
          gender
        ),
        auth.users (
          id,
          email
        )
      `)
      .eq('session_id', sessionId)
      .eq('is_active', true);

    if (membersError) {
      console.error('Error fetching members:', membersError);
      return NextResponse.json(
        { error: 'Failed to fetch members' },
        { status: 500 }
      );
    }

    // Format member data
    const formattedMembers = members?.map((m: any) => ({
      id: m.user_id,
      username: m.profiles?.username || 'Unknown',
      email: m.auth?.users?.[0]?.email || 'N/A',
      full_name: m.profiles?.full_name,
      bio: m.profiles?.bio,
      age: m.profiles?.age,
      gender: m.profiles?.gender,
      joined_at: m.joined_at,
    })) || [];

    return NextResponse.json(
      {
        success: true,
        members: formattedMembers,
        totalMembers: formattedMembers.length,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Error fetching session members:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}