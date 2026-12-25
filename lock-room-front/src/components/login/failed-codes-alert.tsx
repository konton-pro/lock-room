import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { AuthLayout } from '@/components/auth/auth-layout'
import { useI18n } from '@/lib/i18n'

/** Shown once, after a sign-in, when someone else got the codes wrong. */
export function FailedCodesAlert({ count }: { count: number }) {
  const { t, tPlural } = useI18n()
  return (
    <AuthLayout screen="failedCodes">
      <div className="two-factor-login">
        <p className="auth-error two-factor-alert" role="alert">
          {tPlural('auth.failedCodes.count', count)}{' '}
          {t('auth.failedCodes.advice')}
        </p>
        <Link className="site-button primary" to="/settings/security">
          {t('auth.failedCodes.changePassword')} <ArrowRight size={20} />
        </Link>
      </div>
      <div className="auth-switch">
        <Link to="/dashboard">{t('auth.failedCodes.itWasMe')}</Link>
      </div>
    </AuthLayout>
  )
}
