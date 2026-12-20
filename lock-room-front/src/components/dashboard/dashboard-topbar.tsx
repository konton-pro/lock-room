import { LogOut } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { useOperatorName } from '@/hooks/use-operator-name'
import { useLogout } from '@/hooks/use-logout'

export const DashboardTopBar = () => {
  const operator = useOperatorName()
  const logout = useLogout()
  return (
    <header>
      <Link className="brand" to="/dashboard">
        <span>[</span> LOCK-ROOM <span>]</span>
      </Link>
      <div className="operator">
        <svg viewBox="0 0 7 7" aria-hidden="true">
          <path
            fill="currentColor"
            d="M1 1h1v1H1zM3 1h1v2H3zM5 1h1v1H5zM2 2h1v1H2zM4 2h1v1H4zM1 3h2v2H1zM4 3h2v2H4zM2 5h3v1H2z"
          />
        </svg>
        <span>
          {operator === 'UNKNOWN' ? 'Account' : operator.toLowerCase()}
        </span>
      </div>
      <button
        className="logout"
        aria-label="Log out"
        onClick={() => void logout()}
      >
        <span>Log out</span>
        <LogOut />
      </button>
    </header>
  )
}
