// src/components/Sidebar.tsx

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { ScrollArea } from '@/components/ui/scroll-area'
import ControlPanel from '@/widgets/ControlPanel'
import ResultsPanel from '@/widgets/ResultsPanel'
import { useTransitSearch } from '@/features/useTransitSearch'
import { Auth } from '@/features/Auth'

// props 타입을 useTransitSearch의 반환 타입으로 정의
type SidebarProps = ReturnType<typeof useTransitSearch>

const Sidebar: React.FC<SidebarProps> = (props) => {
  const supabase = createClient()
  const [session, setSession] =
    useState<import('@supabase/supabase-js').Session | null>(null)

  useEffect(() => {
    const fetchSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      setSession(session)
    }

    fetchSession()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [supabase.auth])

  return (
    <aside className="w-full md:w-[400px] flex-shrink-0 border-r md:h-full">
      <ScrollArea className="h-[50vh] md:h-full p-6">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-bold">여루</h1>
          <Auth />
        </div>
        {session ? (
          <>
            <ControlPanel
              points={props.points}
              uiState={props.uiState}
              actions={props.actions}
            />
            <ResultsPanel results={props.results} actions={props.actions} points={props.points} />
          </>
        ) : (
          <div className="text-center text-gray-500">
            <p>로그인하고 경로를 검색해보세요.</p>
          </div>
        )}
      </ScrollArea>
    </aside>
  )
}

export default Sidebar
