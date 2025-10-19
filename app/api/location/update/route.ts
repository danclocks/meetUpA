/**
 * app/api/location/update/route.ts
 * Save or update user's current location
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

export async function POST(request: NextRequest) {
  try {
    console.log('=== LOCATION UPDATE START ===');

    const body = await request.json();
    const { user_id, latitude, longitude, accuracy, altitude, heading, speed } = body;

    console.log('Request body:', {
      user_id,
      latitude,
      longitude,
      accuracy,
    });

    // Validate required fields
    if (!user_id || latitude === undefined || longitude === undefined) {
      console.error('Missing required fields');
      return NextResponse.json(
        { error: 'user_id, latitude, and longitude are required' },
        { status: 400 }
      );
    }

    // Validate coordinates
    if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
      console.error('Invalid coordinates');
      return NextResponse.json(
        { error: 'Invalid latitude or longitude' },
        { status: 400 }
      );
    }

    console.log('Inserting location for user:', user_id);

    // Insert location into database
    const { data, error } = await supabaseAdmin
      .from('locations')
      .insert([
        {
          user_id,
          latitude,
          longitude,
          accuracy: accuracy || null,
          altitude: altitude || null,
          heading: heading || null,
          speed: speed || null,
          is_active: true,
          location_source: 'gps',
        },
      ])
      .select();

    if (error) {
      console.error('Database insert error:', {
        message: error.message,
        code: error.code,
        details: error.details,
      });
      return NextResponse.json(
        { error: error.message || 'Failed to save location' },
        { status: 400 }
      );
    }

    console.log('Location saved successfully:', {
      id: data?.[0]?.id,
      timestamp: data?.[0]?.timestamp,
    });

    console.log('=== LOCATION UPDATE SUCCESS ===');

    return NextResponse.json(
      {
        success: true,
        message: 'Location updated successfully',
        location: data?.[0],
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('=== LOCATION UPDATE ERROR ===');
    console.error('Error:', error.message);
    console.error('Stack:', error.stack);

    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}