/**
 * app/api/auth/logout/route.ts
 * Logout API endpoint for MeetUp app
 */

import { NextRequest, NextResponse } from 'next/server';
import { logout } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    // Call logout function
    const result = await logout();

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      );
    }

    // Create response
    const response = NextResponse.json(
      {
        success: true,
        message: result.message,
      },
      { status: 200 }
    );

    // Clear auth cookie
    response.cookies.delete('sb-auth');

    return response;
  } catch (error: any) {
    console.error('Logout error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
