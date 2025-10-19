
import { supabase, Profile } from './supabaseClient';

// ============================================
// USER SIGNUP
// ============================================
export async function signUp(
  email: string,
  password: string,
  username: string,
  fullName: string
) {
  try {
    // 1. Create user with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          username,
        },
      },
    });

    if (authError) throw authError;
    if (!authData.user) throw new Error('User creation failed');

    // 2. Create user profile
    const { error: profileError } = await supabase.from('profiles').insert([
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

    if (profileError) throw profileError;

    // 3. Create default preferences
    const { error: prefError } = await supabase.from('preferences').insert([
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

    if (prefError) throw prefError;

    return {
      success: true,
      user: authData.user,
      message: 'Account created successfully. Please check your email to confirm.',
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Sign up failed',
    };
  }
}

// ============================================
// USER LOGIN
// ============================================
export async function login(email: string, password: string) {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;
    if (!data.user) throw new Error('Login failed');

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();

    if (profileError) throw profileError;

    return {
      success: true,
      user: data.user,
      profile,
      session: data.session,
      message: 'Logged in successfully',
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Login failed',
    };
  }
}

// ============================================
// USER LOGOUT
// ============================================
export async function logout() {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;

    return {
      success: true,
      message: 'Logged out successfully',
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Logout failed',
    };
  }
}

// ============================================
// GET CURRENT SESSION
// ============================================
export async function getSession() {
  try {
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();

    if (error) throw error;

    if (!session) {
      return {
        success: false,
        session: null,
        user: null,
        message: 'No active session',
      };
    }

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .single();

    if (profileError) {
      // Profile might not exist yet, return just user info
      return {
        success: true,
        session,
        user: session.user,
        profile: null,
      };
    }

    return {
      success: true,
      session,
      user: session.user,
      profile,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Failed to get session',
      session: null,
      user: null,
    };
  }
}

// ============================================
// GET CURRENT USER
// ============================================
export async function getCurrentUser() {
  try {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return {
        success: false,
        user: null,
        error: error?.message || 'No user logged in',
      };
    }

    return {
      success: true,
      user,
    };
  } catch (error: any) {
    return {
      success: false,
      user: null,
      error: error.message || 'Failed to get user',
    };
  }
}

// ============================================
// GET USER PROFILE
// ============================================
export async function getUserProfile(userId: string) {
  try {
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) throw error;

    return {
      success: true,
      profile,
    };
  } catch (error: any) {
    return {
      success: false,
      profile: null,
      error: error.message || 'Failed to get profile',
    };
  }
}

// ============================================
// UPDATE USER PROFILE
// ============================================
export async function updateProfile(
  userId: string,
  updates: Partial<Profile>
) {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userId)
      .select()
      .single();

    if (error) throw error;

    return {
      success: true,
      profile: data,
      message: 'Profile updated successfully',
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Failed to update profile',
    };
  }
}

// ============================================
// UPDATE USER PASSWORD
// ============================================
export async function updatePassword(newPassword: string) {
  try {
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) throw error;

    return {
      success: true,
      message: 'Password updated successfully',
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Failed to update password',
    };
  }
}

// ============================================
// RESET PASSWORD REQUEST
// ============================================
export async function resetPasswordRequest(email: string) {
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/reset-password`,
    });

    if (error) throw error;

    return {
      success: true,
      message: 'Password reset email sent. Check your inbox.',
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Failed to send password reset email',
    };
  }
}

// ============================================
// SIGN IN WITH GOOGLE (OAuth)
// ============================================
export async function signInWithGoogle() {
  try {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`,
      },
    });

    if (error) throw error;

    return {
      success: true,
      url: data.url,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Failed to sign in with Google',
    };
  }
}

// ============================================
// SIGN IN WITH GITHUB (OAuth)
// ============================================
export async function signInWithGitHub() {
  try {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'github',
      options: {
        redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`,
      },
    });

    if (error) throw error;

    return {
      success: true,
      url: data.url,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Failed to sign in with GitHub',
    };
  }
}

// ============================================
// DELETE ACCOUNT
// ============================================
export async function deleteAccount(userId: string) {
  try {
    // Delete profile first (cascades to other tables)
    const { error: deleteError } = await supabase
      .from('profiles')
      .delete()
      .eq('id', userId);

    if (deleteError) throw deleteError;

    // Sign out
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) throw signOutError;

    return {
      success: true,
      message: 'Account deleted successfully',
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Failed to delete account',
    };
  }
}

// ============================================
// CHECK USERNAME AVAILABILITY
// ============================================
export async function checkUsernameAvailability(username: string) {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id')
      .eq('username', username)
      .single();

    if (error && error.code === 'PGRST116') {
      // No row found = username is available
      return {
        success: true,
        available: true,
      };
    }

    if (error) throw error;

    // Row found = username is taken
    return {
      success: true,
      available: false,
    };
  } catch (error: any) {
    return {
      success: false,
      available: null,
      error: error.message || 'Failed to check username',
    };
  }
}

// ============================================
// CHECK EMAIL AVAILABILITY
// ============================================
export async function checkEmailAvailability(email: string) {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: 'dummy_password_to_check',
    });

    // If we get "Invalid login credentials", email exists
    // If we get other error, it might be available
    if (error?.message === 'Invalid login credentials') {
      return {
        success: true,
        available: false, // Email exists
      };
    }

    return {
      success: true,
      available: true, // Email doesn't exist
    };
  } catch (error: any) {
    return {
      success: false,
      available: null,
      error: error.message || 'Failed to check email',
    };
  }
}