import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { ErrorBanner, Field } from '../components/UI';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';

export function Login() {
  const { user, login } = useAuth();
  const { toast } = useToast();
  const greet = (nextUser: any) =>
    toast(`Hola, ${String(nextUser?.name || '').split(' ')[0]}. Ingresaste a tu cuenta.`);
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // Las cuentas de prueba solo existen si el servidor las ofrece (no en producción).
  const [demoAccounts, setDemoAccounts] = useState<any>(null);

  useEffect(() => {
    let alive = true;
    api('/auth/demo-accounts', { auth: false })
      .then((data) => alive && setDemoAccounts(data))
      .catch(() => alive && setDemoAccounts(null));
    return () => {
      alive = false;
    };
  }, []);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) {
    const from = (location.state as any)?.from;
    return (
      <Navigate
        to={from || (user.role === 'seller' ? '/vendedor' : '/')}
        replace
      />
    );
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (!email.trim()) return setError('Escribe tu correo electrónico.');
    if (!password) return setError('Escribe tu contraseña.');
    setLoading(true);
    try {
      const nextUser = await login(email.trim(), password);
      greet(nextUser);
      const from = (location.state as any)?.from;
      navigate(from || (nextUser.role === 'seller' ? '/vendedor' : '/'), {
        replace: true,
      });
    } catch (err: any) {
      setError(err.message || 'No pudimos ingresar.');
    } finally {
      setLoading(false);
    }
  };

  const demo = async (role: 'client' | 'seller') => {
    const account = demoAccounts?.[role];
    if (!account) return;
    setEmail(account.email);
    setPassword(account.password);
    setError('');
    setLoading(true);
    try {
      const nextUser = await login(account.email, account.password);
      greet(nextUser);
      navigate(nextUser.role === 'seller' ? '/vendedor' : '/', {
        replace: true,
      });
    } catch (err: any) {
      setError(err.message || 'No pudimos ingresar con la cuenta de prueba.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="scr">
      <div className="content" style={{ justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }} className="stack">
          <div
            style={{
              margin: '0 auto',
              width: 72,
              height: 72,
              borderRadius: 20,
              background: 'var(--canela)',
              color: '#fff',
              display: 'grid',
              placeItems: 'center',
              font: '800 26px var(--f)',
            }}
          >
            ÑÑ
          </div>
          <h1 className="h-tit" style={{ fontSize: 28, lineHeight: '34px' }}>
            Ñam Ñam
          </h1>
          <p className="muted">Pide hoy, recoge cuando quieras</p>
        </div>
        <ErrorBanner error={error} />
        <form className="stack" onSubmit={submit}>
          <Field label="Correo electrónico" htmlFor="email">
            <input
              className="inp"
              id="email"
              type="email"
              value={email}
              autoComplete="email"
              placeholder="ejemplo@correo.com"
              onChange={(event) => setEmail(event.target.value)}
            />
          </Field>
          <Field label="Contraseña" htmlFor="password">
            <div className="inp-wrap">
              <input
                className="inp"
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                autoComplete="current-password"
                placeholder="Tu contraseña"
                onChange={(event) => setPassword(event.target.value)}
              />
              <button
                type="button"
                className="ibtn"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                <Icon name={showPassword ? 'eyeoff' : 'eye'} />
              </button>
            </div>
          </Field>
          <button className="btn btn-p" type="submit" disabled={loading}>
            {loading ? 'Ingresando…' : 'Ingresar'}
          </button>
        </form>
        {demoAccounts ? (
        <div className="stack">
          <p className="lbl">Cuentas de prueba</p>
          <div className="grid2">
            <button
              type="button"
              className="btn btn-s"
              onClick={() => demo('client')}
              disabled={loading}
            >
              Cliente
            </button>
            <button
              type="button"
              className="btn btn-s"
              onClick={() => demo('seller')}
              disabled={loading}
            >
              Vendedor
            </button>
          </div>
          <p className="hint">
            <Icon name="info" />
            <span>Entras con datos de ejemplo. Solo para probar la app.</span>
          </p>
        </div>
        ) : null}
        <p className="muted" style={{ textAlign: 'center' }}>
          ¿No tienes cuenta?{' '}
          <Link className="link" to="/registro">
            Crear cuenta
          </Link>
        </p>
        <p className="muted" style={{ textAlign: 'center', margin: 0 }}>
          <Link className="link" to="/privacidad">
            Cómo usamos tus datos
          </Link>
        </p>
      </div>
    </div>
  );
}
