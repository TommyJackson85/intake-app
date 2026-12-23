'use client'

import { useEffect, useState } from 'react'
import {
  DEFAULT_FINCEN_FIRM_SETTINGS,
  DEMO_FINCEN_FIRM_SETTINGS_EVENT,
  readDemoFincenFirmSettings,
  type DemoFincenFirmSettings,
} from '@/lib/demo/demoFincenFirmSettings'
import { DEMO_FINCEN_FIRM_SETTINGS_STORAGE_KEY } from '@/lib/demo/demoPersistence'

export function useDemoFincenFirmSettings(): DemoFincenFirmSettings {
  const [settings, setSettings] = useState(DEFAULT_FINCEN_FIRM_SETTINGS)

  useEffect(() => {
    const sync = () => setSettings(readDemoFincenFirmSettings())
    sync()
    const onStorage = (event: StorageEvent) => {
      if (event.key && event.key !== DEMO_FINCEN_FIRM_SETTINGS_STORAGE_KEY) return
      sync()
    }
    window.addEventListener(DEMO_FINCEN_FIRM_SETTINGS_EVENT, sync)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(DEMO_FINCEN_FIRM_SETTINGS_EVENT, sync)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  return settings
}
