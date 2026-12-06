import { Component } from 'react';
import type { ReactNode } from 'react';
import { Icon } from './Icon';

/**
 * Si una pantalla falla por un error inesperado, en vez de quedar en blanco
 * mostramos qué pasó y dos salidas claras: reintentar o volver al inicio.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error('Error en la pantalla:', error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    const home = import.meta.env.BASE_URL || '/';
    return (
      <div className="scr">
        <div className="content" style={{ justifyContent: 'center' }}>
          <div className="empty" role="alert">
            <div className="ill">
              <Icon name="alert" />
            </div>
            <h2 className="h-sec">Algo salió mal en esta pantalla</h2>
            <p className="muted">
              No es tu culpa. Tus datos están a salvo; vuelve a intentarlo o regresa al inicio.
            </p>
            <button type="button" className="btn btn-p" onClick={() => this.setState({ failed: false })}>
              Reintentar
            </button>
            <a className="btn btn-s" href={home}>
              Volver al inicio
            </a>
          </div>
        </div>
      </div>
    );
  }
}
