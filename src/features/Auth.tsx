// src/components/Auth.jsx

"use client"; // 클라이언트 컴포넌트로 명시해야 합니다.

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client'; // createClient 함수를 가져옵니다. (경로는 실제 파일 위치에 맞게 수정해주세요)
import { Button } from "@/components/ui/button";

export function Auth() {
  // 컴포넌트 내에서 supabase 클라이언트를 생성합니다.
  const supabase = createClient(); 
  const [session, setSession] = useState<import('@supabase/supabase-js').Session | null>(null);

  useEffect(() => {
    // 페이지 로드 시 현재 세션 정보를 가져오는 비동기 함수
    const fetchSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
    };

    fetchSession();

    // auth 상태가 변경될 때마다(로그인, 로그아웃 등) 세션을 업데이트합니다.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    // 컴포넌트가 언마운트될 때 subscription을 해제합니다.
    return () => subscription.unsubscribe();
  }, [supabase.auth]); // supabase.auth 객체가 변경될 때마다 useEffect를 다시 실행하도록 의존성 배열에 추가

  // 소셜 로그인 함수 (카카오, 깃허브 등)
interface SignInWithProviderOptions {
    provider: 'kakao' | 'github';
}

async function signInWithProvider(provider: SignInWithProviderOptions['provider']): Promise<void> {
    const { error } = await supabase.auth.signInWithOAuth({
        provider: provider,
        options: {
            // 로그인 후 리디렉션될 페이지를 지정합니다.
            redirectTo: `${window.location.origin}/auth/callback`,
        },
    });
    if (error) console.log("Error: ", error.message);
}

  // 로그아웃 함수
  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) console.log("Error: ", error.message);
  }

  // 로그인 되어 있지 않은 경우
  if (!session) {
    return (
      <div className="flex items-center gap-x-2">
        <Button onClick={() => signInWithProvider('kakao')} variant="outline" className="bg-yellow-400 text-white border-yellow-400 hover:bg-yellow-500">
          카카오 로그인
        </Button>
        <Button onClick={() => signInWithProvider('github')} variant="outline" className='bg-black text-white border-black hover:bg-gray-100'>
          GitHub 로그인
        </Button>
      </div>
    );
  }

  // 로그인 되어 있는 경우
  return (
    <div className="flex items-center gap-x-4">
      <p>{session.user.user_metadata?.preferred_username || session.user.email}</p>
      <Button onClick={signOut} variant="outline">
        로그아웃
      </Button>
    </div>
  );
}