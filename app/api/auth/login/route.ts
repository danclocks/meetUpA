/**
 * app/api/auth/login/route.ts
 * Login API endpoint for MeetUp app - WITH DEBUGGING
 * 
 * Uses service role key on server side with detailed error logging
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Create service role client (server-side only)
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

export async function POST(request: NextRequest) {
  try {
    console.log('=== LOGIN ROUTE START ===');
    
    const body = await request.json();
    const { email, password } = body;
    console.log('Request body received:', { email, password: '***' });

    // Validate required fields
    if (!email || !password) {
      console.error('Missing email or password');
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      console.error('Invalid email format:', email);
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 }
      );
    }

    console.log('Attempting to sign in user:', email);

    // Sign in user using service role key
    const { data, error } = await supabaseAdmin.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      console.error('Auth sign in error:', {
        message: error.message,
        code: error.code,
        status: error.status,
      });
      return NextResponse.json(
        { error: error.message || 'Invalid email or password' },
        { status: 401 }
      );
    }

    if (!data.user) {
      console.error('No user returned after sign in');
      return NextResponse.json(
        { error: 'Login failed - no user data' },
        { status: 401 }
      );
    }

    console.log('User authenticated successfully:', {
      userId: data.user.id,
      email: data.user.email,
      emailConfirmed: data.user.email_confirmed_at,
    });

    // Get user profile
    console.log('Fetching profile for user:', data.user.id);

    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single() as any;

    if (profileError) {
      console.error('Profile fetch error:', {
        message: profileError.message,
        code: profileError.code,
        details: profileError.details,
        hint: profileError.hint,
        status: profileError.status,
      });

      // Check if profile doesn't exist
      if (profileError.code === 'PGRST116') {
        console.error('Profile does not exist for user:', data.user.id);
        return NextResponse.json(
          { error: 'Profile not found. Please contact support.' },
          { status: 404 }
        );
      }

      // Check if it's an RLS policy error
      if (profileError.code === 'PGRST301') {
        console.error('RLS policy blocked profile access for user:', data.user.id);
        return NextResponse.json(
          { error: 'Permission denied accessing profile' },
          { status: 403 }
        );
      }

      console.error('Failed to load profile');
      return NextResponse.json(
        { error: profileError.message || 'Failed to load profile' },
        { status: 400 }
      );
    }

    if (!profile) {
      console.error('Profile query returned no data for user:', data.user.id);
      return NextResponse.json(
        { error: 'Profile not found' },
        { status: 404 }
      );
    }

    console.log('Profile loaded successfully:', {
      id: profile.id,
      username: profile.username,
    });

    // Create response with user data
    const response = NextResponse.json(
      {
        success: true,
        message: 'Logged in successfully',
        user: {
          id: data.user.id,
          email: data.user.email,
        },
        profile,
        session: data.session,
      },
      { status: 200 }
    );

    // Set session cookie
    if (data.session) {
      console.log('Setting session cookies');
      response.cookies.set('sb-access-token', data.session.access_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7, // 7 days
      });

      response.cookies.set('sb-refresh-token', data.session.refresh_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 30, // 30 days
      });
    }

    console.log('=== LOGIN ROUTE SUCCESS ===');
    return response;
  } catch (error: any) {
    console.error('=== LOGIN ROUTE ERROR ===');
    console.error('Error type:', error.constructor.name);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    console.error('Full error object:', JSON.stringify(error, null, 2));

    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}