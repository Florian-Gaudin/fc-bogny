import { MODULES, type AppModule } from '../../config/modules'
import { useBuvetteAccess } from '../buvette/access'
import { useAuth } from './authContext'

/** Modules que le compte peut ouvrir. */
export function useModules(): AppModule[] {
  const { isStaff, role } = useAuth()
  const buvette = useBuvetteAccess() === 'oui'
  return MODULES.filter((m) => {
    if (m.audience === 'dirigeants') return isStaff
    if (m.audience === 'equipes') return isStaff || role === 'coach'
    if (m.audience === 'buvette') return buvette
    return true
  })
}
