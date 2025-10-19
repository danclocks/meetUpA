/**
 * app/api/auth/google/login/route.ts
 * Initiate Google OAuth login flow - WITH DEBUGGING
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

export async function POST(request: NextRequest) {
  try {
    console.log('\n========== GOOGLE LOGIN ENDPOINT ==========');
    console.log('🔵 Received POST request to /api/auth/google/login');

    // Check environment variables
    console.log('Checking environment variables:');
    console.log('  NEXT_PUBLIC_SUPABASE_URL:', process.env.NEXT_PUBLIC_SUPABASE_URL ? '✓ Set' : '❌ Missing');
    console.log('  SUPABASE_SERVICE_ROLE_KEY:', process.env.SUPABASE_SERVICE_ROLE_KEY ? '✓ Set' : '❌ Missing');
    console.log('  NEXT_PUBLIC_APP_URL:', process.env.NEXT_PUBLIC_APP_URL || 'Using default (localhost:3000)');

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const redirectUrl = `${appUrl}/api/auth/google/callback`;

    console.log('\nOAuth Configuration:');
    console.log('  App URL:', appUrl);
    console.log('  Redirect URL:', redirectUrl);

    console.log('\nCalling Supabase signInWithOAuth...');

    const { data, error } = await supabaseAdmin.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectUrl,
      },
    });

    if (error) {
      console.error('❌ OAuth Error:', {
        message: error.message,
        code: error.code,
        status: error.status,
      });

      return NextResponse.json(
        { success: false, error: error.message || 'Failed to initiate Google login' },
        { status: 400 }
      );
    }

    if (!data || !data.url) {
      console.error('❌ No URL returned from Supabase OAuth');
      return NextResponse.json(
        { success: false, error: 'No authentication URL generated' },
        { status: 400 }
      );
    }

    console.log('✅ OAuth URL generated successfully');
    console.log('  URL:', data.url.substring(0, 50) + '...');

    console.log('========== END GOOGLE LOGIN ENDPOINT ==========\n');

    return NextResponse.json(
      {
        success: true,
        url: data.url,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('\n❌ GOOGLE LOGIN ERROR:');
    console.error('  Error Type:', error.constructor.name);
    console.error('  Message:', error.message);
    console.error('  Stack:', error.stack);
    console.error('=========================================\n');

    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}