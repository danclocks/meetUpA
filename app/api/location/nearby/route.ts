/**
 * app/api/location/nearby/route.ts
 * Get nearby users based on current location
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

export async function GET(request: NextRequest) {
  try {
    console.log('=== NEARBY USERS START ===');

    // Get query parameters
    const latitude = request.nextUrl.searchParams.get('latitude');
    const longitude = request.nextUrl.searchParams.get('longitude');
    const radius = request.nextUrl.searchParams.get('radius') || '5';
    const user_id = request.nextUrl.searchParams.get('user_id');
     const radiusMeters = parseInt(radius);

    console.log('Query params:', {
      latitude,
      longitude,
      radius,
      user_id,
    });

    // Validate required fields
    if (!latitude || !longitude) {
      console.error('Missing latitude or longitude');
      return NextResponse.json(
        { error: 'latitude and longitude are required' },
        { status: 400 }
      );
    }

    const lat = parseFloat(latitude);
    const lon = parseFloat(longitude);
    const radiusKm = parseInt(radius);

    // Validate coordinates
    if (isNaN(lat) || isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      console.error('Invalid coordinates');
      return NextResponse.json(
        { error: 'Invalid latitude or longitude values' },
        { status: 400 }
      );
    }

    if (isNaN(radiusMeters) || radiusMeters < 5 || radiusMeters > 200) {
  console.error('Invalid radius');
  return NextResponse.json(
    { error: 'Radius must be between 5 and 200 meters' },
    { status: 400 }
  );
}

    console.log('Calling PostGIS function: get_nearby_users');

    // Call the PostGIS function
    const { data, error } = await supabaseAdmin.rpc('get_nearby_users', {
      user_lat: lat,
      user_lon: lon,
      radius_km: radiusKm,
    });

    if (error) {
      console.error('RPC call error:', {
        message: error.message,
        code: error.code,
        details: error.details,
      });
      return NextResponse.json( 
        { error: error.message || 'Failed to get nearby users' },
        { status: 400 }
      );
    }

    console.log('Found nearby users:', data?.length || 0);

    // Filter out blocked users if user_id is provided
    let nearbyUsers = data || [];

    if (user_id) {
      console.log('Filtering blocked users for user:', user_id);

      const { data: blocks, error: blocksError } = await supabaseAdmin
        .from('blocks')
        .select('blocked_id')
        .eq('blocker_id', user_id);

      if (blocksError) {
        console.error('Error fetching blocks:', blocksError.message);
      } else {
        const blockedIds = blocks?.map(b => b.blocked_id) || [];
        nearbyUsers = nearbyUsers.filter((user: any) => !blockedIds.includes(user.user_id));
        console.log('After filtering blocks:', nearbyUsers.length);
      }
    }

    console.log('=== NEARBY USERS SUCCESS ===');

    return NextResponse.json(
      {
        success: true,
        count: nearbyUsers.length,
        users: nearbyUsers,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('=== NEARBY USERS ERROR ===');
    console.error('Error:', error.message);
    console.error('Stack:', error.stack);

    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}