import React, { createContext, useContext, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../config/supabase';
import { UserProfile } from '../types/models';

interface AuthContextValue {
  session: Session | null;
  profile: UserProfile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (fullName: string, email: string, phone: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateProfile: (fullName: string, phoneNumber: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchOrCreateUserProfile = async (authUser: User) => {
    const { data } = await supabase
      .from('users')
      .select('*')
      .eq('user_id', authUser.id)
      .maybeSingle();

    if (data) {
      setProfile(data as UserProfile);
      return;
    }

    // Auto-create the public.users row if the DB trigger didn't run
    const { data: created, error: upsertError } = await supabase
      .from('users')
      .upsert({
        user_id: authUser.id,
        full_name: authUser.user_metadata?.full_name || 'ReWear Member',
        email: authUser.email || '',
        phone_number: authUser.user_metadata?.phone_number || '',
        role: 'user',
      })
      .select()
      .single();

    if (upsertError) {
      Alert.alert('Profile Sync Error', upsertError.message);
      return;
    }

    if (created) {
      setProfile(created as UserProfile);
    }
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: activeSession } }) => {
      setSession(activeSession);
      if (activeSession?.user) {
        fetchOrCreateUserProfile(activeSession.user).finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession?.user) {
        fetchOrCreateUserProfile(nextSession.user);
      } else {
        setProfile(null);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw new Error(error.message);
    if (data.user) {
      setSession(data.session);
      await fetchOrCreateUserProfile(data.user);
    }
  };

  const signUp = async (fullName: string, email: string, phone: string, password: string) => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          phone_number: phone.trim(),
        },
      },
    });
    if (error) throw new Error(error.message);
    if (!data.session) {
      throw new Error(
        'Email confirmation is still enabled in Supabase. Turn off "Confirm email" in Authentication -> Providers -> Email.'
      );
    }
    if (data.user) {
      setSession(data.session);
      await fetchOrCreateUserProfile(data.user);
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setSession(null);
  };

  const refreshProfile = async () => {
    if (session?.user) await fetchOrCreateUserProfile(session.user);
  };

  const updateProfile = async (fullName: string, phoneNumber: string) => {
    if (!profile) throw new Error('Not logged in.');
    const { error } = await supabase
      .from('users')
      .update({ full_name: fullName.trim(), phone_number: phoneNumber.trim() })
      .eq('user_id', profile.user_id);

    if (error) throw new Error(error.message);
    if (session?.user) await fetchOrCreateUserProfile(session.user);
  };

  return (
    <AuthContext.Provider
      value={{ session, profile, loading, signIn, signUp, signOut, refreshProfile, updateProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};