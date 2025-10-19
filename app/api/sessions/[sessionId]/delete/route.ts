// app/api/sessions/[sessionId]/delete/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

export async function POST(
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

    // Verify user is the session creator
    const { data: session, error: sessionError } = await supabaseAdmin
      .from('sessions')
      .select('team_lead_id')
      .eq('id', sessionId)
      .single();

    if (sessionError || !session) {
      return NextResponse.json(
        { error: 'Session not found' },
        { status: 404 }
      );
    }

    if (session.team_lead_id !== user.id) {
      return NextResponse.json(
        { error: 'Only the session creator can delete this session' },
        { status: 403 }
      );
    }

    // Delete the session (soft delete - set is_active to false)
    const { error: deleteError } = await supabaseAdmin
      .from('sessions')
      .update({ is_active: false })
      .eq('id', sessionId);

    if (deleteError) {
      console.error('Session deletion error:', deleteError);
      return NextResponse.json(
        { error: 'Failed to delete session' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Session deleted successfully',
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Error deleting session:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}