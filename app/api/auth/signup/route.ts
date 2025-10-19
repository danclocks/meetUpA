/**
 * app/api/auth/signup/route.ts
 * Signup API endpoint for MeetUp app - FIXED VERSION
 * 
 * Uses Supabase service role key to bypass RLS during signup
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Create service role client (bypasses RLS)
// This is safe because we validate inputs before using it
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
    const body = await request.json();
    const { email, password, username, fullName } = body;

    // Validate required fields
    if (!email || !password || !username || !fullName) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 }
      );
    }

    // Validate password length
    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters' },
        { status: 400 }
      );
    }

    // Validate username length
    if (username.length < 3 || username.length > 50) {
      return NextResponse.json(
        { error: 'Username must be between 3 and 50 characters' },
        { status: 400 }
      );
    }

    // Validate username format (alphanumeric and underscore)
    const usernameRegex = /^[a-zA-Z0-9_]+$/;
    if (!usernameRegex.test(username)) {
      return NextResponse.json(
        { error: 'Username can only contain letters, numbers, and underscores' },
        { status: 400 }
      );
    }

    // Check if username already exists
    const { data: existingUser } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('username', username)
      .single();

    if (existingUser) {
      return NextResponse.json(
        { error: 'Username already taken' },
        { status: 409 }
      );
    }

    // 1. Create user with Supabase Auth using service role
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: false, // User must confirm email
      user_metadata: {
        full_name: fullName,
        username,
      },
    });

    if (authError) {
      console.error('Auth error:', authError);
      return NextResponse.json(
        { error: authError.message || 'Failed to create user' },
        { status: 400 }
      );
    }

    if (!authData.user) {
      return NextResponse.json(
        { error: 'User creation failed' },
        { status: 400 }
      );
    }

    // 2. Create user profile (using service role to bypass RLS)
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .insert([
        {
          id: authData.user.id,
          username,
          full_name: fullName,
          bio: null,
          profile_picture_url: null,
          age: null,
          gender: null,
          interests: [],
          verified: false,
        },
      ]);

    if (profileError) {
      console.error('Profile creation error:', profileError);
      
      // If profile creation fails, delete the auth user
      await supabaseAdmin.auth.admin.deleteUser(authData.user.id);
      
      return NextResponse.json(
        { error: profileError.message || 'Failed to create profile' },
        { status: 400 }
      );
    }

    // 3. Create default preferences
    const { error: prefError } = await supabaseAdmin
      .from('preferences')
      .insert([
        {
          user_id: authData.user.id,
          discovery_radius_km: 5,
          location_sharing_enabled: true,
          show_online_status: true,
          age_min: 18,
          age_max: 100,
          gender_filter: [],
          interests_filter: [],
          allow_messages_from_strangers: true,
          allow_location_history: false,
        },
      ]);

    if (prefError) {
      console.error('Preferences creation error:', prefError);
      
      // If preferences creation fails, delete the profile and auth user
      await supabaseAdmin.from('profiles').delete().eq('id', authData.user.id);
      await supabaseAdmin.auth.admin.deleteUser(authData.user.id);
      
      return NextResponse.json(
        { error: prefError.message || 'Failed to create preferences' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Account created successfully. Please check your email to confirm.',
        userId: authData.user.id,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Signup error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}