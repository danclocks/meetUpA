/**
 * app/api/auth/google/callback/route.ts
 * Handle Google OAuth callback - WITH DEBUGGING
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

export async function GET(request: NextRequest) {
  try {
    console.log('\n========== GOOGLE CALLBACK ENDPOINT ==========');
    console.log('🔵 Received GET request to /api/auth/google/callback');

    // Get all query parameters
    const code = request.nextUrl.searchParams.get('code');
    const error = request.nextUrl.searchParams.get('error');
    const errorDescription = request.nextUrl.searchParams.get('error_description');
    const state = request.nextUrl.searchParams.get('state');

    console.log('\nQuery Parameters:');
    console.log('  code:', code ? `✓ Present (${code.substring(0, 20)}...)` : '❌ Missing');
    console.log('  error:', error || 'None');
    console.log('  error_description:', errorDescription || 'None');
    console.log('  state:', state ? `✓ Present` : '❌ Missing');

    // Check for OAuth errors from Google
    if (error) {
      console.error('\n❌ OAuth Error from Google:');
      console.error('  Error:', error);
      console.error('  Description:', errorDescription);

      const errorUrl = `/auth/login?error=${encodeURIComponent(error)}&description=${encodeURIComponent(errorDescription || '')}`;
      console.log('  Redirecting to:', errorUrl);

      return NextResponse.redirect(new URL(errorUrl, request.url));
    }

    if (!code) {
      console.error('\n❌ No authorization code received from Google');
      return NextResponse.redirect(
        new URL('/auth/login?error=No authorization code', request.url)
      );
    }

    console.log('\n📝 Exchanging code for session...');

    // Exchange code for session
    const { data, error: exchangeError } = await supabaseAdmin.auth.exchangeCodeForSession(code);

    if (exchangeError) {
      console.error('❌ Session Exchange Error:', {
        message: exchangeError.message,
        code: exchangeError.code,
        status: exchangeError.status,
      });

      return NextResponse.redirect(
        new URL(`/auth/login?error=${encodeURIComponent(exchangeError.message)}`, request.url)
      );
    }

    if (!data.user) {
      console.error('❌ No user data returned after code exchange');
      return NextResponse.redirect(
        new URL('/auth/login?error=Failed to get user data', request.url)
      );
    }

    console.log('\n✅ User authenticated:');
    console.log('  User ID:', data.user.id);
    console.log('  Email:', data.user.email);
    console.log('  Provider:', data.user.app_metadata?.providers?.[0] || 'unknown');

    // Check if profile exists
    console.log('\n🔍 Checking if profile exists...');

    const { data: existingProfile, error: profileFetchError } = await supabaseAdmin
      .from('profiles')
      .select('id, username')
      .eq('id', data.user.id)
      .single();

    if (profileFetchError && profileFetchError.code !== 'PGRST116') {
      console.error('❌ Error checking profile:', profileFetchError);
    }

    if (existingProfile) {
      console.log('✅ Profile exists for user');
      console.log('  Username:', existingProfile.username);
    } else {
      console.log('📝 Profile does NOT exist - creating new profile');

      const username = data.user.email?.split('@')[0] || `user_${Date.now()}`;
      const fullName = data.user.user_metadata?.full_name || data.user.email || 'User';
      const avatarUrl = data.user.user_metadata?.avatar_url || null;

      console.log('  Creating profile with:');
      console.log('    Username:', username);
      console.log('    Full Name:', fullName);
      console.log('    Avatar URL:', avatarUrl ? '✓ Present' : 'None');

      const { error: profileError } = await supabaseAdmin
        .from('profiles')
        .insert([
          {
            id: data.user.id,
            username,
            full_name: fullName,
            bio: null,
            profile_picture_url: avatarUrl,
            age: null,
            gender: null,
            interests: [],
            verified: false,
          },
        ]);

      if (profileError) {
        console.error('❌ Profile creation error:', {
          message: profileError.message,
          code: profileError.code,
          details: profileError.details,
        });

        return NextResponse.redirect(
          new URL(`/auth/login?error=Failed to create profile`, request.url)
        );
      }

      console.log('✅ Profile created successfully');

      // Create default preferences
      console.log('\n📝 Creating default preferences...');

      const { error: prefError } = await supabaseAdmin
        .from('preferences')
        .insert([
          {
            user_id: data.user.id,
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
        console.error('⚠️  Preferences creation error (non-critical):', prefError.message);
      } else {
        console.log('✅ Preferences created successfully');
      }
    }

    // Create response and set session cookies
    console.log('\n🍪 Setting session cookies...');

    const response = NextResponse.redirect(new URL('/dashboard', request.url));

    if (data.session) {
      console.log('  Access Token:', `✓ Present (${data.session.access_token.substring(0, 20)}...)`);
      console.log('  Refresh Token:', `✓ Present (${data.session.refresh_token.substring(0, 20)}...)`);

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

      console.log('✅ Cookies set successfully');
    } else {
      console.error('❌ No session returned');
    }

    console.log('\n✅ CALLBACK SUCCESS - Redirecting to /dashboard');
    console.log('=========== END GOOGLE CALLBACK ===========\n');

    return response;
  } catch (error: any) {
    console.error('\n❌ GOOGLE CALLBACK ERROR:');
    console.error('  Error Type:', error.constructor.name);
    console.error('  Message:', error.message);
    console.error('  Stack:', error.stack);
    console.error('========== END GOOGLE CALLBACK ==========\n');

    return NextResponse.redirect(
      new URL(`/auth/login?error=${encodeURIComponent(error.message)}`, request.url)
    );
  }
}