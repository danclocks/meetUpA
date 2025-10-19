/**
 * app/api/auth/session/route.ts
 * Check user session and return authenticated status
 * UPDATED: Now includes team lead role detection
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { jwtVerify } from 'jose';

// Create service role client
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

export async function GET(request: NextRequest) {
  try {
    console.log('=== SESSION CHECK START ===');

    // Get access token from cookies
    const accessToken = request.cookies.get('sb-access-token')?.value;
    console.log('Access token from cookie:', accessToken ? 'Found' : 'Not found');

    if (!accessToken) {
      console.log('No access token found');
      return NextResponse.json(
        {
          authenticated: false,
          user: null,
          profile: null,
          isTeamLead: false,
        },
        { status: 200 }
      );
    }

    // Verify token with Supabase
    const { data: { user }, error } = await supabaseAdmin.auth.getUser(accessToken);

    if (error || !user) {
      console.log('Token verification failed:', error?.message);
      return NextResponse.json(
        {
          authenticated: false,
          user: null,
          profile: null,
          isTeamLead: false,
        },
        { status: 200 }
      );
    }

    console.log('User authenticated:', user.email);

    // Get user profile
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (profileError) {
      console.error('Profile fetch error:', profileError.message);
      return NextResponse.json(
        {
          authenticated: false,
          user: null,
          profile: null,
          isTeamLead: false,
        },
        { status: 200 }
      );
    }

    // ========================================
    // NEW: Check if user is a team lead
    // ========================================
    const { data: roleData, error: roleError } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'team_lead')
      .single();

    const isTeamLead = !!roleData && !roleError;
    console.log('Team lead check:', isTeamLead ? 'IS TEAM LEAD' : 'Regular user');

    console.log('=== SESSION CHECK SUCCESS ===');

    return NextResponse.json(
      {
        authenticated: true,
        user: {
          id: user.id,
          email: user.email,
        },
        profile,
        isTeamLead: isTeamLead, // ← Added this!
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Session check error:', error);
    return NextResponse.json(
      {
        authenticated: false,
        user: null,
        profile: null,
        isTeamLead: false,
      },
      { status: 200 }
    );
  }
}